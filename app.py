from flask import Flask, render_template, redirect, url_for, request, jsonify, session
from functools import wraps
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from agent.chat import chat_agent
from service.speech_text import transcribe_audio
from service.text_speech import text_to_speech
from service.document_intelligence import save_document_to_db, delete_document_from_db, get_documents_from_db
import json
from config.mysql_db import get_db_connection
import os
from dotenv import load_dotenv
import inspect

load_dotenv()

app = Flask(__name__)


app.secret_key = os.environ.get("FLASK_SECRET_KEY")

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID")


def login_required(view):

    @wraps(view)
    async def async_wrapper(*args, **kwargs):

        if "user_id" not in session:

            if request.path.startswith("/api/"):
                return jsonify({
                    "error": "Authentication required"
                }), 401

            return redirect(url_for("login"))

        return await view(*args, **kwargs)

    @wraps(view)
    def sync_wrapper(*args, **kwargs):

        if "user_id" not in session:

            if request.path.startswith("/api/"):
                return jsonify({
                    "error": "Authentication required"
                }), 401

            return redirect(url_for("login"))

        return view(*args, **kwargs)

    if inspect.iscoroutinefunction(view):
        return async_wrapper

    return sync_wrapper

@app.route("/login")
def login():
    # Already logged in
    if "user_id" in session:
        return redirect(url_for("home"))
    return render_template(
        "login.html",
        google_client_id=GOOGLE_CLIENT_ID
    )

@app.route("/auth/google", methods=["POST"])
def google_login():
    try:
        credential = request.form.get("credential")
        # If you later use JSON instead:
        if not credential:
            data = request.get_json(silent=True) or {}
            credential = data.get("credential")
            
        if not credential:
            return jsonify({"error": "Google credential is missing"}), 400
        
        google_user = id_token.verify_oauth2_token(credential,google_requests.Request(),GOOGLE_CLIENT_ID)
        google_sub = google_user.get("sub")
        email = google_user.get("email")
        username = google_user.get("name")        
        print(google_user)

        db = get_db_connection()
        if db is None:return jsonify({"error": "Database connection failed"}), 500
        
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            """SELECT id, google_sub, username, email FROM users WHERE google_sub = %s """,
            (google_sub,)
        )
        user = cursor.fetchone()
        if user:
            user_id = user["id"]
            # Keep username/email updated
            cursor.execute(
                """UPDATE users SET username = %s WHERE  email = %s and id = %s """,
                (username,email,user_id)
            )
            db.commit()
        else:
            cursor.execute(
                """ INSERT INTO users (google_sub,username,email) VALUES (%s,%s,%s) """, (google_sub,username,email) )
            db.commit()
            user_id = cursor.lastrowid
        cursor.close()
        db.close()
        session.clear()
        session["user_id"] = user_id
        session["username"] = username
        session["email"] = email
        session["google_sub"] = google_sub
        return redirect(url_for("home"))

    except ValueError:
        # Invalid Google token
        return jsonify({"error": "Invalid Google authentication token"}), 401
    except Exception as e:
        print(f"Google login error: {e}")
        return jsonify({"error": "Google authentication failed"}), 500

@app.route("/")
def root():
    if "user_id" in session:
        return redirect(url_for("home"))
    return redirect(url_for("login"))

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

@app.route("/home")
@login_required
def home():
    return render_template("home.html")

@app.route("/ai-assistant")
@login_required
def ai_assistant():
    return render_template("ai_assistant.html")

@app.route("/india-services")
@login_required
def india_services():
    return render_template("india_services.html")

@app.route("/knowledge-base")
@login_required
def knowledge_base():
    return render_template("knowledge_base.html")

@app.route("/api/chat", methods=["POST"])
@login_required
async def api_chat():
    message = request.form.get("message", "").strip()
    voice = request.form.get("voice", "false").lower() == "true"
    knowledge_base = json.loads(
        request.form.get("knowledge_base", "[]")
    )

    images = [
        json.loads(image)
        for image in request.form.getlist("image")
    ]

    uploaded_files = request.files.getlist("file")

    if not message and not knowledge_base and not images and not uploaded_files:
        return jsonify({"error": "Message or attachment is required"}), 400

    try:
        response = await chat_agent(
            message,
            knowledge_base=knowledge_base,
            images=images,
            uploaded_files=uploaded_files
        )

        response_text = response.get("response")
        audio_file = None

        if voice:
            audio_base64 = text_to_speech(response_text)
            audio_file = f"data:audio/wav;base64,{audio_base64}"

        return jsonify({
            "response": response_text,
            "audio_file": audio_file
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/speech-to-text", methods=["POST"])
@login_required
async def api_speech_to_text():
    audio = request.files.get("audio")

    if not audio:
        return jsonify({"error": "No audio is provided"}), 400

    try:
        message = transcribe_audio(audio)
        return jsonify({"text": message})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/text-to-speech", methods=["POST"])
@login_required
async def api_text_to_speech():
    data = request.get_json()
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"error": "Text is required"}), 400

    try:
        audio_base64 = text_to_speech(text)
        audio_file = f"data:audio/wav;base64,{audio_base64}"

        return jsonify({
            "audio_file": audio_file
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/save-document", methods=["POST"])
@login_required
def api_save_document():
    uploaded_file = request.files.get("file")

    if not uploaded_file or uploaded_file.filename == "":
        return jsonify({"error": "No file selected or uploaded"}), 400

    try:
        file_bytes = uploaded_file.read()
        file_name = uploaded_file.filename

        file_type = (
            uploaded_file.content_type.split("/")[-1]
            if uploaded_file.content_type and "/" in uploaded_file.content_type
            else "unknown"
        )

        category = request.form.get("category", "public").strip()

        success = save_document_to_db(
            file_bytes,
            file_name,
            file_type,
            category
        )

        if success:
            return jsonify({
                "message": "File processed and saved successfully",
                "filename": file_name,
                "status": "success"
            }), 200

        else:
            return jsonify({"error": "Failed to save document"}), 500

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/documents", methods=["GET"])
@login_required
def api_get_documents():
    try:
        category = request.args.get("category", "public").strip()

        documents = get_documents_from_db(category)

        return jsonify({
            "documents": documents,
            "status": "success"
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/delete-document", methods=["DELETE"])
@login_required
def api_delete_document():
    try:
        data = request.get_json()

        file_name = data.get("file_name", "").strip()
        category = data.get("category", "public").strip()

        if not file_name:
            return jsonify({"error": "File name is required"}), 400

        delete_document_from_db(file_name, category)

        return jsonify({
            "message": "Document deleted successfully",
            "filename": file_name,
            "status": "success"
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)