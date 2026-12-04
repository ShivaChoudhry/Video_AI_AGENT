import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv(override=True)

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


def get_gemini_api_key() -> str:
    """Return the configured Gemini API key or raise a clear configuration error."""
    load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY (or GOOGLE_API_KEY) is not set in environment variables. "
            "Create a free API key at https://aistudio.google.com/apikey and add GEMINI_API_KEY=... to .env."
        )
    return api_key


def get_gemini_model_name() -> str:
    """Return the configured Gemini model name."""
    load_dotenv(override=True)
    return os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL)


def get_gemini_llm(temperature: float = 0.3) -> ChatGoogleGenerativeAI:
    """Create a ChatGoogleGenerativeAI instance using the configured free-tier Gemini model."""
    return ChatGoogleGenerativeAI(
        model=get_gemini_model_name(),
        google_api_key=get_gemini_api_key(),
        temperature=temperature,
    )
