# MeetMind AI — Multilingual Audio & Video RAG Workspace

MeetMind AI is a full-stack AI meeting and video intelligence application combining a **React + Vite** frontend, a **Node.js / Express + MongoDB** API gateway, and a **Python / FastAPI + LangChain + ChromaDB** AI engine.

It accepts **YouTube URLs** or **offline audio/video uploads** (`.mp4`, `.mov`, `.mkv`, `.avi`, `.webm`, `.mp3`, `.wav`, `.m4a`, etc.), automatically detects the spoken language, routes speech-to-text to the best model, outputs **English-only** insights, indexes chunks in **ChromaDB**, and supports a **continuous RAG Q&A loop** until the user enters `exit`.

---

## Key Features

- **Smart Language-Based STT Routing**
  - **Hindi / Hinglish / Indic audio** → **Sarvam AI** (`saaras:v4`, `mode="translate"`), automatically sliced into 25-second segments to respect Sarvam's 30-second REST API limit and translated directly into English.
  - **English audio** → **Google Gemini** (`gemini-3.5-flash-lite` free tier) via `google-genai` Files API.
  - **Auto-Detection** → Uses OpenAI **Whisper** (`detect_language`) on the first 30 seconds when no language hint is provided.
- **Offline Video & YouTube Support**
  - Downloads YouTube audio via `yt-dlp` into isolated per-run directories.
  - Extracts 16kHz mono WAV audio directly from offline video/audio files (up to `500 MB`) using `ffmpeg`.
- **AI Meeting Insights (Gemini + LangChain LCEL)**
  - Generates **Title**, **Map-Reduce Summary**, **Actionable Items**, **Decisions**, and **Questions**.
  - Supports exporting and copying full Markdown reports (`.md`).
- **Per-Session RAG Vector Search**
  - Splits transcripts into 1,000-character chunks (200-character overlap), embeds with `sentence-transformers/all-MiniLM-L6-v2`, and stores them in an isolated **ChromaDB** collection per session.
  - Supports continuous multi-turn Q&A in both the web chat UI and the Python CLI (`while True` loop until `exit` or `quit`).
- **Authentication & Persistence**
  - Email/password registration and login (`bcryptjs` password hashing + JWT bearer tokens).
  - Stores users, meeting insights, and Q&A history in **MongoDB** (`MONGO_URI`), with automatic fallback to local JSON storage (`server/data/`) if MongoDB is unreachable.

---

## Architecture

```text
React + Vite Frontend (:5173)
        │  (/api proxy)
        ▼
Node.js + Express Gateway (:5001)
  ├── Auth (bcryptjs + JWT)
  ├── Multer File Uploads (up to 500 MB)
  └── MongoDB (User & Meeting models) / JSON fallback
        │
        ▼
Python FastAPI AI Engine (:8000)
  ├── utils/audio_processor.py  (yt-dlp + ffmpeg + 10-min chunking)
  ├── core/transcriber.py       (Whisper detect + Sarvam AI / Gemini STT)
  ├── core/summarize.py         (Gemini map-reduce summary & title)
  ├── core/extractor.py         (Action items, decisions, questions)
  └── core/vector_stores.py & core/rag_engine.py (ChromaDB + MiniLM RAG)
```

---

## Project Structure

```text
Rag_Project/
├── api_server.py                 # FastAPI AI & RAG server (:8000)
├── main.py                       # CLI pipeline with continuous Q&A loop ('exit' to quit)
├── test.py                       # End-to-end test script
├── start_app.sh                  # Starts FastAPI (:8000), Express (:5001), and Vite (:5173)
├── Requirements.txt              # Python dependencies
├── core/
│   ├── llm.py                    # Shared Gemini API key, model & ChatGoogleGenerativeAI config
│   ├── transcriber.py            # Language detection & Sarvam AI / Gemini STT routing
│   ├── summarize.py              # Map-reduce summarization & title generation
│   ├── extractor.py              # Action items, decisions & questions extraction
│   ├── vector_stores.py          # ChromaDB + HuggingFace MiniLM-L6-v2 embeddings
│   └── rag_engine.py             # Retrieval-augmented Q&A chain
├── utils/
│   └── audio_processor.py        # YouTube downloader, ffmpeg audio extractor & WAV chunker
├── server/
│   ├── index.js                  # Express gateway, auth routes, MongoDB & Python proxy (:5001)
│   ├── middleware/auth.js        # JWT verification middleware
│   ├── models/User.js            # Mongoose User schema
│   ├── models/Meeting.js         # Mongoose Meeting & Q&A schema
│   └── package.json
└── frontend/
    ├── index.html
    ├── vite.config.js            # Vite config & /api proxy to :5001
    ├── package.json
    └── src/
        ├── App.jsx               # Main shell, auth session management & routing
        ├── index.css             # Dark grid theme, glassmorphism & responsive layout
        ├── utils/helpers.js
        └── components/
            ├── AuthView.jsx      # Sign In / Create Account screen
            ├── Sidebar.jsx       # Navigation, recent sessions, pipeline status & logout
            ├── IngestPanel.jsx   # YouTube URL & drag-and-drop video/audio uploader
            ├── DashboardView.jsx # Hero, marquee, active session & architecture cards
            ├── WorkspaceView.jsx # Tabbed insights + continuous RAG Q&A chat
            └── LibraryView.jsx   # Searchable saved sessions repository
```

---

## Prerequisites

- **Python** `3.10+` (project runs with `.venv` / `uv`)
- **Node.js** `20+` and **npm**
- **FFmpeg & FFprobe** installed on your system (`brew install ffmpeg` on macOS)
- API Keys:
  - **Google Gemini API Key** (free tier via [Google AI Studio](https://aistudio.google.com/apikey))
  - **Sarvam AI API Key** (for Hindi / Hinglish speech-to-text & English translation)
  - **MongoDB URI** *(optional — falls back to local JSON store if omitted or unreachable)*

---

## Setup & Installation

### 1. Configure `.env`
Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

SARVAM_API_KEY=your_sarvam_api_key
SARVAM_STT_MODEL=saaras:v4

WHISPER_MODEL=small

# Optional MongoDB connection & JWT secret
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/meetmind_ai?retryWrites=true&w=majority
JWT_SECRET=your_random_secret_string
PORT=5001
PYTHON_API_URL=http://127.0.0.1:8000
```

### 2. Install Python Dependencies
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r Requirements.txt
```
*(Or using `uv`: `uv pip install --python .venv/bin/python -r Requirements.txt`)*

### 3. Install Node Dependencies
```bash
npm install --prefix server
npm install --prefix frontend
```

---

## Running the Project

### Option A: Start All Services Together
```bash
./start_app.sh
```
Then open **http://localhost:5173/** in your browser.

### Option B: Start Services Individually
```bash
# Terminal 1 — Python FastAPI AI Engine
.venv/bin/uvicorn api_server:app --host 127.0.0.1 --port 8000

# Terminal 2 — Node.js / Express MERN Gateway
npm --prefix server start

# Terminal 3 — React + Vite Frontend
npm --prefix frontend run dev
```

### Option C: Run via Python CLI
Run the interactive CLI pipeline (enters a continuous Q&A loop until you type `exit`):
```bash
.venv/bin/python main.py --source "https://youtu.be/etRcxxm3Cco"
```
Optional flags:
- `--language` (`auto`, `en`, `hinglish`, `hi`)
- `--question "..."` (initial question)
- `--no-interactive` (exit immediately after answering `--question`)

Or run the verification script:
```bash
.venv/bin/python test.py
```

---

## API Endpoints

### Express Gateway (`http://127.0.0.1:5001`)
- `GET /api/health` — Returns Express, storage (`mongodb` or `json-store`), and Python engine status.
- `POST /api/auth/register` — Register with `{ name, email, password }`.
- `POST /api/auth/login` — Login with `{ email, password }`, returns JWT + user.
- `GET /api/auth/me` — Validate bearer token and return current user.
- `POST /api/auth/logout` — Logout endpoint.
- `GET /api/meetings` — List authenticated user's saved sessions.
- `POST /api/meetings/process` — Process YouTube URL (`source`) or uploaded file (`file`) + `language`.
- `POST /api/meetings/:id/ask` — Ask a RAG question against a session (`question: "exit"` ends loop).
- `DELETE /api/meetings/:id` — Delete a saved session.

### Python FastAPI Engine (`http://127.0.0.1:8000`)
- `GET /api/health` — Engine health check.
- `POST /api/process` — Runs audio processing, STT routing, insight extraction, and ChromaDB indexing.
- `POST /api/ask` — Executes RAG retrieval + Gemini answer generation for a `collection_name`.
