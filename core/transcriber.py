import io
import os
import requests
import whisper
from dotenv import load_dotenv
from google import genai
from pydub import AudioSegment

from core.llm import get_gemini_api_key, get_gemini_model_name

load_dotenv(override=True)

# ---------------- CONFIGURATION ----------------

WHISPER_MODEL = os.getenv("WHISPER_MODEL", "base")

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY")
SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_MODEL = os.getenv("SARVAM_STT_MODEL", "saaras:v4")
SARVAM_MAX_CHUNK_MS = 25 * 1000  # Sarvam REST API supports up to 30s per request

HINDI_ALIASES = {"hi", "hin", "hindi", "hinglish", "hi-in", "ur", "urdu"}
ENGLISH_ALIASES = {"en", "eng", "english", "en-in", "en-us", "en-gb"}

_model = None


# ---------------- LANGUAGE DETECTION ----------------

def load_model():
    global _model
    if _model is None:
        print(f"Loading Whisper model for language detection: {WHISPER_MODEL}....")
        _model = whisper.load_model(WHISPER_MODEL)
        print("Whisper model loaded successfully 👍.")
    return _model


def detect_audio_language(audio_path: str) -> str:
    """Detect the spoken language code (e.g., 'en', 'hi') from an audio file."""
    model = load_model()
    audio = whisper.load_audio(audio_path)
    audio = whisper.pad_or_trim(audio)
    mel = whisper.log_mel_spectrogram(audio, n_mels=model.dims.n_mels).to(model.device)
    _, probs = model.detect_language(mel)
    detected = max(probs, key=probs.get)
    print(f"Detected audio language: {detected}")
    return detected


def select_provider(language: str | None = None, audio_path: str | None = None) -> tuple[str, str]:
    """
    Route audio to Sarvam AI for Hindi/Hinglish or Gemini for English.
    Returns (provider, normalized_language_code).
    """
    lang = (language or "").strip().lower()
    if not lang or lang == "auto":
        if not audio_path:
            raise ValueError("audio_path is required when language is not specified.")
        lang = detect_audio_language(audio_path).lower()

    if lang in ENGLISH_ALIASES:
        return "gemini", "en"
    if lang in HINDI_ALIASES:
        return "sarvam", "hi-IN"

    # Non-English / other Indic languages default to Sarvam translation to English
    return "sarvam", "unknown"


# ---------------- SARVAM AI (HINDI -> ENGLISH) ----------------

def transcribe_chunk_sarvam(
    audio_path: str,
    language_code: str = "hi-IN",
) -> str:
    """
    Transcribe and translate a Hindi/Hinglish audio chunk to English using Sarvam AI.
    Splits chunks longer than 25s to stay within Sarvam's 30s REST API limit.
    """
    if not SARVAM_API_KEY:
        raise ValueError("SARVAM_API_KEY is not set in environment variables.")

    print(f"Calling Sarvam AI ({SARVAM_MODEL}) for audio-to-text...")
    headers = {"api-subscription-key": SARVAM_API_KEY}
    audio = AudioSegment.from_file(audio_path)
    transcripts = []

    for start_ms in range(0, len(audio), SARVAM_MAX_CHUNK_MS):
        segment = audio[start_ms:start_ms + SARVAM_MAX_CHUNK_MS]
        if len(segment) == 0:
            continue

        buf = io.BytesIO()
        segment.export(buf, format="wav")
        buf.seek(0)

        files = {"file": ("audio_chunk.wav", buf, "audio/wav")}
        data = {
            "model": SARVAM_MODEL,
            "mode": "translate",  # Always output English text
            "language_code": language_code,
        }

        response = requests.post(
            SARVAM_STT_URL,
            headers=headers,
            files=files,
            data=data,
            timeout=300,
        )
        if not response.ok:
            raise RuntimeError(
                f"Sarvam AI transcription failed ({response.status_code}): {response.text}"
            )

        text = response.json().get("transcript", "").strip()
        if text:
            transcripts.append(text)

    return " ".join(transcripts).strip()


# ---------------- GEMINI AI (ENGLISH -> ENGLISH) ----------------

def transcribe_chunk_gemini(audio_path: str) -> str:
    """
    Transcribe an English audio chunk to English text using Gemini.
    """
    gemini_model = get_gemini_model_name()
    print(f"Calling Gemini ({gemini_model}) for audio-to-text...")

    client = genai.Client(api_key=get_gemini_api_key())
    with open(audio_path, "rb") as f:
        uploaded_file = client.files.upload(
            file=f,
            config={"mime_type": "audio/wav", "display_name": "audio_chunk.wav"},
        )
    try:
        response = client.models.generate_content(
            model=gemini_model,
            contents=[
                uploaded_file,
                "Transcribe the spoken audio accurately in English text only. "
                "Return only the transcript without extra commentary.",
            ],
        )
        return (response.text or "").strip()
    finally:
        try:
            client.files.delete(name=uploaded_file.name)
        except Exception:
            pass


# ---------------- COMMON TRANSCRIPTION ----------------

def transcribe_chunks(
    chunk_path: str,
    translate: bool = False,
    language: str | None = None,
) -> str:
    """
    Transcribe a single audio chunk and always return English text:
    - Hindi / Hinglish audio -> Sarvam AI (mode='translate')
    - English audio -> Gemini (free-tier model)
    """
    provider, lang_code = select_provider(language=language, audio_path=chunk_path)
    if provider == "sarvam":
        return transcribe_chunk_sarvam(chunk_path, language_code=lang_code)
    return transcribe_chunk_gemini(chunk_path)


# ---------------- TRANSCRIBE ALL ----------------

def transcribe_all(
    chunks: list,
    translate: bool = False,
    language: str | None = None,
) -> str:
    """
    Transcribe all audio chunks into English text, routing Hindi to Sarvam AI
    and English to Gemini.
    """
    if not chunks:
        return ""

    provider, lang_code = select_provider(language=language, audio_path=chunks[0])
    print(f"Using {provider.upper()} AI for English transcription (language={lang_code})...")

    full_transcript = []
    for chunk in chunks:
        if provider == "sarvam":
            text = transcribe_chunk_sarvam(chunk, language_code=lang_code)
        else:
            text = transcribe_chunk_gemini(chunk)
        if text:
            full_transcript.append(text)

    print("Transcription completed successfully 👍.")
    return " ".join(full_transcript).strip()
