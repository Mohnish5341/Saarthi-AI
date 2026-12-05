<div align="center">

# 📐 SAARTHI AI — Solution Design Document

### *System Architecture, Page-by-Page Design, Data & RAG Flows & Engineering Roadmap*

**Multilingual Conversational AI · Voice-In / Voice-Out · Document & Image Intelligence · Semantic RAG · Citizen Services**

</div>

---

## 📌 1. Executive Summary & Core Principles

**SAARTHI AI** is a full-stack AI workspace engineered for everyday India. It brings together conversational reasoning, Indian language speech synthesis and transcription, document and image digitization, semantic retrieval-augmented generation (RAG), and citizen scheme exploration inside a unified **Flask** application.

| Principle | How It Works in SAARTHI AI |
| ----- | ----- |
| **🧭 Unified Multimodal Workspace** | Combines chat (`sarvam-105b-conversations`), STT (`saaras:v4`), TTS (`bulbul:v3`), Document AI, and local vector search (`bge-m3` + ChromaDB) behind one backend. |
| **🎯 Deterministic Context Grounding** | `agent/chat.py` pre-fetches selected RAG chunks, digitises live files, and extracts image text upfront, injecting everything under `CRITICAL ACTIVE CONTEXT` in `system_prompt` before invoking `ChatSarvam`. |
| **🗄️ Hybrid Relational + Vector Storage** | Stores structured user accounts, digitised Markdown files, and chunk records in **MySQL** (`saarthi`) alongside dense embeddings in **ChromaDB** (`./chromadb/{category}`). |
| **🔐 Async-Ready Auth & Session Guard** | Supports both sync and `async def` routes in `app.py`, guarded by `@login_required` which returns `401` JSON for `/api/*` endpoints and redirects unauthenticated page requests to `/login`. |

---

## 🏗️ 2. High-Level System Architecture

```text
+---------------------------------------------------------------------------------------------------+
|                                        CLIENT / BROWSER                                         |
|  Jinja2 HTML Templates + CSS3 + Vanilla JS                                                        |
|  - Shared Layout Shell (index.html / index.js / index.css)                                      |
|  - Page Controllers: home.js, ai_assistant.js, india_services.js, knowledge_base.js              |
|  - sessionStorage Chat & Attachment State | MediaRecorder + Web Audio AnalyserNode Waveform       |
+-------------------------------------------------+-------------------------------------------------+
                                                  | HTTP (HTML / JSON / FormData)
                                                  v
+---------------------------------------------------------------------------------------------------+
|                                     FLASK APPLICATION SERVER                                      |
|  app.py                                                                                           |
|  - Google OAuth2 ID Token Verification (google.oauth2.id_token.verify_oauth2_token)               |
|  - Session Management & Async/Sync @login_required Decorator                                      |
|  - Page Routes: /login, /, /home, /ai-assistant, /india-services, /knowledge-base                |
|  - API Routes: /auth/google, /api/chat, /api/speech-to-text, /api/text-to-speech,                |
|                /api/save-document, /api/documents, /api/delete-document                             |
+----------------------+---------------------------+---------------------------+----------------------+
                       |                           |                           |
            +----------+                +----------+                +----------+
            v                           v                           v
+-----------------------+   +-----------------------+   +-----------------------------------------+
|      AGENT LAYER      |   |     SERVICE LAYER     |   |        STORAGE & VECTOR LAYER           |
|  agent/chat.py        |   |  service/*.py         |   |                                         |
|  - ChatSarvam         |   |  - digitise_document  |   |  +------------------+  +-------------+  |
|    (sarvam-105b-      |   |  - analyze_image      |   |  |      MySQL       |  |  ChromaDB   |  |
|     conversations)    |   |  - transcribe_audio   |   |  |    (saarthi)     |  |(./chromadb) |  |
|  - Context Injection  |   |    (saaras:v4)        |   |  |  - users         |  | - bge-m3    |  |
|  - Rolling 12-msg     |   |  - text_to_speech     |   |  |  - files         |  |   embeddings|  |
|    History            |   |    (bulbul:v3)        |   |  |  - file_chunks   |  |   via Ollama|  |
+-----------------------+   +-----------+-----------+   +--+---------------+--+-------------+--+
                                        |
                                        v
                          +---------------------------+
                          |     EXTERNAL SERVICES     |
                          |  - Sarvam AI Cloud APIs   |
                          |  - Google Identity APIs   |
                          +---------------------------+
```

---

## 🖥️ 3. Page-by-Page Design Specification

### 3.1 🔐 Login Page (`/login`)
* **Templates & Assets**: `templates/login.html`, `static/css/login.css`
* **Access Control**: Public entry route; authenticated sessions (`user_id` in `session`) redirect straight to `/home`.
* **Layout & Visual Structure**:
  * Centered card (`login-container` / `login-card`) set on a soft gradient backdrop with a subtle dot pattern and **SAARTHI AI** (`AI for Bharat`) identity.
  * Displays the `S` brand mark, product title, subtitle, concise value description, Google Sign-In button (`#g_id_onload` and `.g_id_signin`), and a `Built for India` footer.
* **Interaction & Backend Flow**:
  1. Loads Google Identity Services from `https://accounts.google.com/gsi/client` configured with `data-client_id="{{ google_client_id }}"`.
  2. `handleGoogleCredential(response)` sends `POST /auth/google` with `{ credential: response.credential }`.
  3. `app.py` verifies the token via `id_token.verify_oauth2_token(...)`, upserts the user record into `saarthi.users`, sets `session` (`user_id`, `username`, `email`, `google_sub`), and navigates to `/home`.

### 3.2 🧩 Shared Layout Shell (`index.html`)
* **Templates & Assets**: `templates/index.html`, `static/js/index.js`, `static/css/index.css`
* **Purpose & Layout**:
  * Wraps every authenticated view (`home.html`, `ai_assistant.html`, `india_services.html`, `knowledge_base.html`) inside `.app-shell`.
  * **Sidebar (`#sidebar`)**: Shows the `SAARTHI` / `AI for Bharat` brand header, active-highlighted navigation links (`#mainNav`), a `Built for India / Multilingual AI` badge, and a user footer with the user's initial from `session.username`, `Personal workspace`, and `/logout`.
  * **Top Bar (`<header>`)**: Includes the mobile menu toggle (`#hamb`) for screens `<= 850px`, dynamic page title (`{% block page_title %}`), and status indicator icon.
  * **Main Stage & Toast (`<main>` / `#page-root` & `#toast`)**: Renders child page content and shared toast notifications.
* **Client Behavior (`index.js`)**: Toggles `.open` on `#sidebar` when `#hamb` is clicked on mobile viewports.

### 3.3 🏠 Home Page (`/` and `/home`)
* **Templates & Assets**: `templates/home.html`, `static/js/home.js`, `static/css/home.css`
* **Access Control**: Protected (`@login_required`).
* **Layout & Visual Structure**:
  * **Hero Band (`.home-hero`)**: Two-column layout featuring the `🇮🇳 AI FOR EVERY INDIAN` tag, main headline (*"Your intelligent SAARTHI for everyday India."*), overview text, quick search bar (`#homeSearchForm` + `#homeInput`), and a decorative sun + `नमस्ते / Your AI companion` floating card on desktop.
  * **Feature Cards (`.features-section`)**: Direct entry cards into **AI Assistant** (`/ai-assistant`), **India Services** (`/india-services`), and **Knowledge Base** (`/knowledge-base`).
* **Interaction & Backend Flow**:
  * Submitting `#homeSearchForm` trims `#homeInput` and routes to `/ai-assistant?q=<encoded_prompt>`. On load, `ai_assistant.js` reads `q` and triggers the prompt once (guarded via `saarthiAiLastQuery` in `sessionStorage`).

### 3.4 💬 AI Assistant Page (`/ai-assistant`)
* **Templates & Assets**: `templates/ai_assistant.html`, `static/js/ai_assistant.js`, `static/css/ai_assistant.css`
* **Access Control**: Protected (`@login_required`).
* **Layout & Visual Structure**:
  * **Header & Reset**: Page header paired with `#newConversationBtn` (*"＋ New conversation"*).
  * **Chat Panel (`.chat-container`)**:
    * **Header**: `S` avatar, `SAARTHI / AI Assistant` title, and green `Online` badge.
    * **Message Stream (`#chatMessages`)**: Begins with an assistant welcome message. Assistant bubbles include a `.speak-button` for TTS playback; user bubbles display text, inline image thumbnails, and file pills.
    * **Composer (`#chatForm`)**: Voice record button (`#voiceButton`) with 32-bar animated waveform (`#voiceWave`), Knowledge Base selector (`#attachmentButton`), document picker (`#fileUploadButton` + `#chatFile` accepting `.pdf`, `.zip`; up to 5 files, 20 MB each), image picker (`#imageButton` + `#imageFile` accepting `.jpg`, `.jpeg`, `.png`; up to 5 images, 10 MB each), text input (`#chatInput`), `#processingIndicator`, and `Send ↑` button (`.send-button`).
    * **Attachment Tray (`#attachmentPreview`)**: Displays active Knowledge Base selections, file chips, and image previews with `×` removal buttons.
  * **Quick Actions (`.quick-actions`)**: Shortcut buttons (*"🏛 Government schemes"*, *"📄 Understand document"*, *"💼 Jobs & career"*, *"◈ Search knowledge"*) that fill and focus `#chatInput`.
* **Interaction & Backend Flow**:
  * **Multimodal Chat**: `send()` builds `FormData` with `message`, `voice`, `knowledge_base` JSON, `image` JSON (Base64 data URLs), and `file` uploads, then calls `POST /api/chat`. `setProcessingState(true)` locks controls and shows `#processingIndicator` while awaiting the response.
  * **Voice Input & Auto-TTS**: `startRecording()` captures mic input via `MediaRecorder` and drives `#voiceWave` with Web Audio `AnalyserNode`. Stopping uploads `recording.webm` to `POST /api/speech-to-text` (`saaras:v4`), populates `#chatInput`, and flags the turn as voice so `/api/chat` can return WAV audio (`data:audio/wav;base64,...`) for playback.
  * **On-Demand TTS**: Clicking `.speak-button` posts `{ text }` to `POST /api/text-to-speech` (`bulbul:v3`) and toggles audio playback.
  * **Session Persistence**: Persists conversation state, input, and Knowledge Base selections in `sessionStorage` under `saarthiAiAssistantState` (outside active processing) and resets cleanly via `#newConversationBtn`.

### 3.5 🏛️ India Services Page (`/india-services`)
* **Templates & Assets**: `templates/india_services.html`, `static/js/india_services.js`, `static/css/india_services.css`
* **Access Control**: Protected (`@login_required`).
* **Layout & Visual Structure**:
  * **Hero & Search (`.india-hero`)**: Introduces citizen services alongside `#serviceSearch` and `#searchBtn`.
  * **Service Categories (`.service-categories`)**: 6 cards (*Government Schemes*, *Education*, *Jobs & Careers*, *Agriculture*, *Finance*, *Citizen Services*) with a live `#serviceCount` badge (`6 categories`).
  * **Popular Government Schemes (`.popular-section`)**: Category filter (`#schemeFilter`: `All`, `Agriculture`, `Finance`, `Housing`, `Health`) and 6 cards (*PM-KISAN*, *PM MUDRA Yojana*, *PMAY*, *PM SVANidhi*, *Ayushman Bharat PM-JAY*, *Kisan Credit Card*), plus a `#noResults` fallback block.
  * **AI CTA Banner (`.india-ai-section`)**: Direct link to `/ai-assistant`.
  * **Scheme Detail Modal (`#schemeModal`)**: Shows category pill, title, overview, Ministry, Eligibility, Benefits, Documents, an `Official Website ↗` link, and an `Ask AI About This` link (`/ai-assistant?q=Explain%20...`).
* **Interaction & Backend Flow**:
  * `india_services.js` filters scheme cards by `data-category` and `data-search` and matches category cards on search/click, scrolling smoothly to `.popular-section`. Clicking `View Details →` opens `#schemeModal` populated from the `schemes` map.

### 3.6 🧠 Knowledge Base Page (`/knowledge-base`)
* **Templates & Assets**: `templates/knowledge_base.html`, `static/css/knowledge_base.css` (plus `static/js/knowledge_base.js` in the project tree)
* **Access Control**: Protected (`@login_required`).
* **Layout & Visual Structure**:
  * **Header (`.knowledge-intro`)**: Explains the RAG pipeline (*"Upload documents, chunk them, create embeddings and store them in ChromaDB for retrieval."*).
  * **Two-Column Grid (`.knowledge-layout`)**:
    * **Upload Card (`.knowledge-upload-card`)**: Drop zone label (`for="knowledgeFiles"`) linked to `<input type="file" id="knowledgeFiles" hidden multiple accept=".pdf,.jpg,.jpeg,.png,.zip">`.
    * **Documents Card (`.documents-card`)**: Displays `#documentCount` (`0 documents`) and `#documentList` (with `.empty-documents` empty state and `.kb-document-row` / `.kb-delete` styles for entries).
  * **RAG Pipeline Strip (`.rag-flow-card`)**: Visualizes `Document → Chunking → Ollama Embeddings → ChromaDB → Semantic Search`.
* **Backend Integration**:
  * Connects to `POST /api/save-document`, `GET /api/documents`, and `DELETE /api/delete-document` in `app.py` and `service/document_intelligence.py` to digitise uploads to Markdown, store metadata/chunks in MySQL (`files`, `file_chunks`), and index `bge-m3` embeddings into `./chromadb/{category}`.

---

## ⚙️ 4. Backend Modules, Storage & Workflows

### 4.1 Backend Module Responsibilities

| Module | Key Symbols | Core Responsibility |
| ----- | ----- | ----- |
| `app.py` | `app`, `login_required`, route handlers | Configures Flask, sessions, Google OAuth token check, HTML page routes, and `/api/*` endpoints for chat, STT, TTS, and document CRUD. |
| `config/client.py` | `get_client()` | Instantiates and returns a `SarvamAI` client using `SARVAM_API_KEY`. |
| `config/mysql_db.py` | `get_db_connection()` | Opens a connection to MySQL database `saarthi` (`localhost`, user `mohnish`) or returns `None` on failure. |
| `agent/chat.py` | `chat_agent()`, `conversation_history` | Resolves RAG chunks, digitises attached files, extracts image OCR text, builds `system_prompt`, runs `create_agent` with `ChatSarvam(model="sarvam-105b-conversations", temperature=0)`, and maintains a rolling 12-item `conversation_history`. |
| `service/document_intelligence.py` | `chunk_markdown()`, `generate_embeddings()`, `digitise_document()`, `save_document_to_db()`, `get_documents_from_db()`, `get_form_rag()`, `delete_document_from_db()` | Digitises files via Sarvam Doc AI, extracts `.md` from ZIP outputs, strips image tags, chunks text (`800` chars, `120` overlap), computes Ollama `bge-m3` embeddings, writes to MySQL & ChromaDB, queries scoped chunks, and deletes records/vectors. |
| `service/image_text.py` | `analyze_image()` | Sends image bytes to `client.doc_ai.digitise(..., language="hi-IN", output_format="md")`, unpacks Markdown from the ZIP response, strips image tags, and formats extracted text per image. |
| `service/speech_text.py` | `transcribe_audio()` | Calls `client.speech_to_text.transcribe(file=audio_file, model="saaras:v4", mode="transcribe")` and returns `response.transcript`. |
| `service/text_speech.py` | `text_to_speech()` | Calls `client.text_to_speech.convert(text=text, language_code="en-IN", model="bulbul:v3", speaker="shubh")` and returns `response.audios[0]`. |

### 4.2 Database & Vector Store Design

* **MySQL (`sql_bkp/all_tables.sql` — Database `saarthi`)**:
  * `users`: `id` (PK, auto-increment), `google_sub` (unique), `username` (unique), `email` (unique), `created_at`.
  * `files`: `id` (PK, auto-increment), `email` (FK -> `users.email` `ON DELETE CASCADE`, indexed), `file_name`, `file_data` (`LONGBLOB`), `file_type` (`"markdown"` during ingestion), `file_size`, `category`, `is_public` (`BOOLEAN`), `created_at`.
  * `file_chunks`: `id` (PK, auto-increment), `file_id` (FK -> `files.id` `ON DELETE CASCADE`), `chroma_doc_id` (unique, `file_{file_id}_chunk_{index}`), `chunk_index`, `chunk_text` (`LONGTEXT`), `chunk_metadata` (`JSON`), `created_at`.
* **ChromaDB (`./chromadb/{category}`)**:
  * Persists vectors created by `OllamaEmbeddings(model="bge-m3")` inside collection `category` (default `"public"`).
  * Stores metadata per chunk: `filename`, `category`, `file_id` (string), and `chunk_index`.

### 4.3 End-to-End Execution Flows

1. **Document Ingestion (`POST /api/save-document`)**:
   Upload bytes -> `digitise_document()` polls Sarvam Doc AI until terminal status -> downloads ZIP and extracts first `.md` file -> inserts into `saarthi.files` -> `chunk_markdown()` splits Markdown -> indexes chunks + `file_{file_id}_chunk_{index}` IDs in ChromaDB -> inserts rows into `saarthi.file_chunks` -> commits MySQL transaction.
2. **Scoped RAG Query (`get_form_rag`)**:
   Embeds `user_message` via `bge-m3` -> queries ChromaDB collection `category` with `n_results=3` and `where={"file_id": {"$in": [...]}}` -> returns top matching chunk texts.
3. **Agent Turn (`POST /api/chat`)**:
   Gathers selected `knowledge_base` chunks, digitises attached `uploaded_files` to Markdown, runs `analyze_image()` on `images`, appends grounded context to `system_prompt`, runs the LangChain agent (`sarvam-105b-conversations`) with recent `conversation_history`, updates history, and optionally returns WAV audio via `text_to_speech()` when `voice=true`.

---

## 🛠️ 5. Engineering Gaps & Hardening Roadmap

| Area | Current Behavior in Codebase | Recommended Hardening |
| ----- | ----- | ----- |
| **DB Credentials** | `config/mysql_db.py` hardcodes `host`, `user`, `password`, and `database`. | Load MySQL connection parameters from `.env` / environment variables. |
| **Conversation Scope** | `conversation_history` in `agent/chat.py` is a global list shared across sessions. | Scope or persist conversation history per user/session (e.g., MySQL or Redis). |
| **Document Ownership** | `get_documents_from_db()` filters by `session["email"]`, while `delete_document_from_db()` and `get_form_rag()` do not. | Enforce owner email filtering across document retrieval, RAG queries, and deletion. |
| **External Polling & Timeouts** | `digitise_document()` and `analyze_image()` poll `get_status()` in an unbounded `while True` loop and call `requests.get()` without a timeout. | Add bounded retry/timeout limits, short sleep intervals between polls, and explicit HTTP request timeouts. |
| **Runtime & Secrets** | `app.run(debug=True)` is set in `app.py`, and `.env` uses a default `FLASK_SECRET_KEY`. | Disable debug mode in production and inject a strong, environment-specific `FLASK_SECRET_KEY`. |