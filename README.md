<div align="center">

# 🇮🇳 SAARTHI AI

### *Your Intelligent Copilot for Everyday India*

Multilingual conversational AI, real-time voice interaction, document & image intelligence, RAG search, and Indian citizen services—unified in one workspace.

</div>

---
---

## Application Preview

<div align="center">
  <video src="assets/Screen Recording.mp4" controls width="860"></video>
</div>

| Home | AI Assistant |
| :---: | :---: |
| <img src="assets/Home.png" alt="Home Page" width="420" /> | <img src="assets/AI Assistant.png" alt="AI Assistant Page" width="420" /> |

| India Services | Knowledge Base |
| :---: | :---: |
| <img src="assets/India Services.png" alt="India Services Page" width="420" /> | <img src="assets/Knowledge Base.png" alt="Knowledge Base Page" width="420" /> |

## ✨ What SAARTHI AI Can Do

| Capability | Description | Powered By |
| :--- | :--- | :--- |
| **💬 Multilingual Assistant** | Converse naturally in English and Indian languages with rolling conversation memory. | `sarvam-105b-conversations` |
| **🎙️ Voice-In, Voice-Out** | Speak with a live audio waveform visualizer and listen to spoken replies on demand. | `saaras:v4` (STT) · `bulbul:v3` (TTS) |
| **🧠 Private RAG Knowledge Base** | Digitise PDFs, images, and ZIPs into clean Markdown, chunk text, and run semantic retrieval. | Sarvam Doc AI · Ollama `bge-m3` · ChromaDB |
| **📎 Live File & Image Q&A** | Attach up to **5 documents** (`.pdf`, `.zip`) or **5 images** (`.jpg`, `.jpeg`, `.png`) per turn. | Sarvam Document AI & OCR |
| **🏛️ India Services Hub** | Browse and filter central schemes (*PM-KISAN*, *PM MUDRA*, *PMAY*, *PM SVANidhi*, *PM-JAY*, *KCC*) and ask AI to break down eligibility. | Curated Directory + SAARTHI Agent |
| **🔐 Google Sign-In** | Verify Google ID tokens and manage authenticated user sessions cleanly. | Google Identity Services · Flask Session |

---

## 🧭 Architecture at a Glance

```text
  Browser UI (HTML/CSS/JS + Web Audio)
                 │
                 ▼
      Flask Async App (`app.py`)
       ├── Auth & Sessions ──▶ MySQL (`users`, `files`, `file_chunks`)
       ├── Agent (`chat.py`) ──▶ Sarvam LLM + Live Docs/Images + RAG
       └── Services          ──▶ STT / TTS / Doc AI ──▶ ChromaDB (`bge-m3`)
```

---

## 🔗 Models, Databases & Tools (Downloads & Portals)

| Component | Role in SAARTHI AI | Download / Portal Link |
| :--- | :--- | :--- |
| **Ollama (`bge-m3`)** | Local multilingual embedding model used for ChromaDB vector indexing & semantic retrieval | [Ollama `bge-m3` Model](https://ollama.com/library/bge-m3) · [Ollama Download](https://ollama.com/download) |
| **Sarvam AI Models** | Cloud chat (`sarvam-105b-conversations`), STT (`saaras:v4`), TTS (`bulbul:v3`), and Document AI | [Sarvam AI Dashboard](https://dashboard.sarvam.ai) · [Sarvam API Docs](https://docs.sarvam.ai/) |
| **MySQL Community Server** | Relational database (`saarthi`) for users, digitized Markdown files, and chunk metadata | [MySQL Community Downloads](https://dev.mysql.com/downloads/mysql/8.0.html) |
| **ChromaDB** | Embedded local vector store (`./chromadb/{category}`) managed via `chromadb` & `langchain-chroma` | [ChromaDB Docs](https://docs.trychroma.com/) · [Chroma on PyPI](https://pypi.org/project/chromadb/) |
| **Python 3.13+** | Runtime environment for Flask (`3.1.3` async) and LangChain (`1.3.16`) | [Python Official Downloads](https://www.python.org/downloads/) |
| **Google Cloud Console** | OAuth 2.0 Client ID for Google Sign-In (`GOOGLE_CLIENT_ID`) | [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials) |

---

## 🛠️ Complete Installation Guide

### Step 1: Prerequisites & System Tools

Before setting up the Python environment, install the core external tools:

1. **Python 3.13+** — Download and install from [python.org/downloads](https://www.python.org/downloads/). On Windows, check **"Add python.exe to PATH"** during installation.
2. **Git** — Download from [git-scm.com](https://git-scm.com/downloads) if cloning the repository.
3. **Ollama** — Download and install from [ollama.com/download](https://ollama.com/download). Once installed, Ollama runs as a background service (or can be started via `ollama serve`).
4. **MySQL Server (8.0+)** — Download from [dev.mysql.com/downloads](https://dev.mysql.com/downloads/mysql/8.0.html) and ensure the MySQL service is running.

### Step 2: Clone the Repository

Open your terminal or command prompt and clone the project:

```bash
git clone <your-repository-url>
cd Sarthi
```

### Step 3: Create & Activate a Virtual Environment

Isolate project packages in a virtual environment (`myenv`):

```bash
# Windows (Command Prompt)
python -m venv myenv
myenv\Scripts\activate.bat

# Windows (PowerShell)
python -m venv myenv
.\myenv\Scripts\Activate.ps1

# macOS / Linux
python3 -m venv myenv
source myenv/bin/activate
```

Verify that `python` and `pip` point to your virtual environment:

```bash
python --version
which pip   # macOS/Linux
where pip   # Windows
```

### Step 4: Install Python Dependencies

Upgrade `pip` and install all dependencies listed in `requirement.txt`:

```bash
python -m pip install --upgrade pip
pip install -r requirement.txt
```

> **Note:** `requirement.txt` contains comment lines starting with `##`. `pip install -r requirement.txt` automatically ignores them and installs `langchain`, `langchain-sarvam`, `langchain-text-splitters`, `langchain_ollama`, `langchain_chroma`, `python-dotenv`, `flask[async]`, `chromadb`, `mysql-connector-python`, and `google-auth`.

### Step 5: Pull the Ollama Embedding Model (`bge-m3`)

With Ollama running, download the `bge-m3` embedding model used for indexing and querying your Knowledge Base in ChromaDB:

```bash
ollama pull bge-m3:latest
```

Verify the model is installed locally:

```bash
ollama list
```

### Step 6: Set Up the MySQL Database (`saarthi`)

1. Log in to your MySQL server:

   ```bash
   mysql -u root -p
   ```

2. Create the `saarthi` database and (optionally) a dedicated user matching `config/mysql_db.py`:

   ```sql
   CREATE DATABASE IF NOT EXISTS saarthi;
   CREATE USER IF NOT EXISTS 'mohnish'@'localhost' IDENTIFIED BY '123456';
   GRANT ALL PRIVILEGES ON saarthi.* TO 'mohnish'@'localhost';
   FLUSH PRIVILEGES;
   EXIT;
   ```

   > **Security Tip:** For production or shared environments, use a strong password and update `config/mysql_db.py` (or load credentials from environment variables).

3. Import the database tables (`users`, `files`, `file_chunks`) from `sql_bkp/all_tables.sql`:

   ```bash
   # Using the 'mohnish' user
   mysql -u mohnish -p saarthi < sql_bkp/all_tables.sql

   # Or using 'root'
   mysql -u root -p saarthi < sql_bkp/all_tables.sql
   ```

### Step 7: Obtain API Keys & Configure Google Sign-In

1. **Sarvam AI API Key**:
   - Sign in to the [Sarvam AI Dashboard](https://dashboard.sarvam.ai) and generate an API subscription key.

2. **Google OAuth Client ID**:
   - Open [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials) and select/create a project.
   - Configure the **OAuth consent screen** if prompted.
   - Create an **OAuth client ID** (Web application).
   - Under **Authorized JavaScript origins**, add your local development URLs:
     - `http://localhost:5000`
     - `http://127.0.0.1:5000`
   - Copy the generated **Client ID** (`*.apps.googleusercontent.com`).

3. **Create `.env` in the Project Root**:

   ```env
   SARVAM_API_KEY="your_sarvam_api_key_here"
   FLASK_SECRET_KEY="replace_with_a_long_random_secret_key"
   GOOGLE_CLIENT_ID="your_google_client_id.apps.googleusercontent.com"
   ```

### Step 8: Run & Verify the Application

1. Start the Flask development server:

   ```bash
   python app.py
   ```

2. Open **`http://127.0.0.1:5000`** in your browser.
3. Sign in with your Google account on `/login`.
4. Verify core features:
   - **Knowledge Base (`/knowledge-base`)**: Upload a PDF or image (such as `files/sample_rag.pdf`) and confirm it appears in **Documents** and creates embeddings under `./chromadb/public`.
   - **AI Assistant (`/ai-assistant`)**: Send a text prompt, attach a document/image, test voice recording (`🎙️`), or select a document from the Knowledge Base (`🗄️`).
   - **India Services (`/india-services`)**: Search or filter government schemes and open details or ask SAARTHI AI about a scheme.

### Troubleshooting Common Setup Issues

- **Ollama connection / embedding errors**: Ensure Ollama is running (`ollama serve`) and `bge-m3:latest` is pulled (`ollama pull bge-m3:latest`).
- **MySQL connection refused**: Confirm the MySQL service is started and `host`, `user`, `password`, and `database` in `config/mysql_db.py` match your server.
- **Google Sign-In origin mismatch**: Make sure both `http://localhost:5000` and `http://127.0.0.1:5000` are added to **Authorized JavaScript origins** in Google Cloud Console, and access the app using a matching URL.
- **Microphone / Voice input blocked**: Allow browser microphone permissions for `127.0.0.1` / `localhost`.

---

## 🔌 API Reference

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `GET` | `/login` | Google Sign-In screen |
| `POST` | `/auth/google` | Verify Google ID token & start session |
| `GET` | `/logout` | Clear session & log out |
| `GET` | `/home`, `/ai-assistant`, `/india-services`, `/knowledge-base` | Main application views |
| `POST` | `/api/chat` | Send prompt, RAG docs, files, or images (with optional TTS) |
| `POST` | `/api/speech-to-text` | Transcribe recorded audio (`audio/webm`) |
| `POST` | `/api/text-to-speech` | Generate Base64 WAV speech from text |
| `POST` | `/api/save-document` | Digitise, chunk, embed & store a knowledge base file |
| `GET` | `/api/documents` | Fetch user documents for a category |
| `DELETE` | `/api/delete-document` | Delete a document from MySQL & ChromaDB |

---
## 🗂️ Project Layout

```text
Sarthi/
├── agent/
│   └── chat.py                        # LangChain + Sarvam chat agent
├── assets/
│   ├── AI Assistant.png               # UI screenshot
│   ├── Home.png                       # UI screenshot
│   ├── India Services.png             # UI screenshot
│   └── Knowledge Base.png             # UI screenshot
├── chromadb/                          # Persistent ChromaDB vector store (local/ignored)
│   └── public/
│       └── chroma.sqlite3
├── config/
│   ├── client.py                      # Sarvam client setup
│   └── mysql_db.py                    # MySQL connection & DB helpers
├── files/
│   ├── multilingual_doc.pdf           # Sample multilingual PDF
│   └── sample_rag.pdf                 # Sample RAG test PDF
├── service/
│   ├── document_intelligence.py       # Document AI / parsing logic
│   ├── image_text.py                  # Image OCR / vision text extraction
│   ├── speech_to_text.py              # STT service (`saaras:v4`)
│   ├── test.py                        # Service test script
│   └── text_speech.py                 # TTS service (`bulbul:v3`)
├── sql_bkp/
│   └── all_tables.sql                 # MySQL DDL / table definitions
├── static/
│   ├── css/                           # Page stylesheets
│   └── js/
│       ├── ai_assistant.js
│       ├── home.js
│       ├── index.js
│       ├── india_services.js
│       └── knowledge_base.js
├── templates/
│   ├── ai_assistant.html
│   ├── home.html
│   ├── index.html
│   ├── india_services.html
│   ├── knowledge_base.html
│   └── login.html
├── .env                               # Local secrets (ignored in Git)
├── .gitignore                         # Git ignore rules
├── app.py                             # Flask application entry point & routes
├── README.md                          # Project overview & setup guide
├── requirement.txt                    # Python package dependencies
└── SOLUTION_DESIGN.md                 # Architecture & page-level design doc
```