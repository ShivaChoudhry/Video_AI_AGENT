import os
import shutil
import tempfile
import uuid
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from core.extractor import (
    extract_actionable_items,
    extract_decisions,
    extract_questions,
)
from core.rag_engine import ask_question, build_rag_chain, load_rag_chain
from core.summarize import generate_title, summarize
from core.transcriber import select_provider, transcribe_all
from utils.audio_processor import DOWNLOAD_DIR, process_input

load_dotenv(override=True)

app = FastAPI(title="AI Meeting Assistant Python Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cache built RAG chains per collection_name for fast continuous Q&A
_rag_chains: dict = {}


class AskRequest(BaseModel):
    question: str
    collection_name: str


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "python-rag-engine"}


@app.post("/api/process")
async def process_meeting(
    source: Optional[str] = Form(default=None),
    language: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
):
    if not source and not file:
        raise HTTPException(
            status_code=400,
            detail="Provide either a YouTube URL ('source') or an audio/video file ('file').",
        )

    lang_hint = None if not language or language.strip().lower() in {"", "auto"} else language.strip()
    upload_dir = None

    try:
        if file is not None:
            os.makedirs(DOWNLOAD_DIR, exist_ok=True)
            upload_dir = tempfile.mkdtemp(dir=DOWNLOAD_DIR)
            safe_name = os.path.basename(file.filename or "upload.wav")
            saved_path = os.path.join(upload_dir, safe_name)
            with open(saved_path, "wb") as out:
                shutil.copyfileobj(file.file, out)
            input_source = saved_path
        else:
            input_source = source.strip()

        chunks = process_input(input_source)
        if not chunks:
            raise HTTPException(status_code=400, detail="No audio chunks were produced.")

        provider, lang_code = select_provider(language=lang_hint, audio_path=chunks[0])
        transcript = transcribe_all(chunks, language=lang_code)

        if not transcript:
            raise HTTPException(
                status_code=422,
                detail="Transcription produced empty text.",
            )

        title = generate_title(transcript)
        summary = summarize(transcript)
        actionable_items = extract_actionable_items(transcript)
        decisions = extract_decisions(transcript)
        questions = extract_questions(transcript)

        collection_name = f"meeting_{uuid.uuid4().hex[:12]}"
        _rag_chains[collection_name] = build_rag_chain(
            transcript, collection_name=collection_name
        )

        return {
            "collection_name": collection_name,
            "provider": provider,
            "language_code": lang_code,
            "title": title,
            "transcript": transcript,
            "summary": summary,
            "actionable_items": actionable_items,
            "decisions": decisions,
            "questions": questions,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        if upload_dir:
            shutil.rmtree(upload_dir, ignore_errors=True)


@app.post("/api/ask")
def ask_meeting_question(payload: AskRequest):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    if question.lower() in {"exit", "quit"}:
        return {
            "answer": "Q&A session ended. Start a new question anytime or process another recording.",
            "exited": True,
        }

    try:
        chain = _rag_chains.get(payload.collection_name)
        if chain is None:
            chain = load_rag_chain(collection_name=payload.collection_name)
            _rag_chains[payload.collection_name] = chain

        answer = ask_question(chain, question)
        return {"answer": answer, "exited": False}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
