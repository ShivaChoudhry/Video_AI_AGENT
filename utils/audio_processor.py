import os
import shutil
import subprocess
import tempfile
import yt_dlp
from pydub import AudioSegment

DOWNLOAD_DIR = "downloads"

os.makedirs(DOWNLOAD_DIR, exist_ok=True)


def download_youtube_audio(url: str) -> str:
    os.makedirs(DOWNLOAD_DIR, exist_ok=True)
    run_dir = tempfile.mkdtemp(dir=DOWNLOAD_DIR)
    output_path = os.path.join(
        run_dir,
        "%(title).200B [%(id)s].%(ext)s"
    )

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": output_path,
        "restrictfilenames": True,
        "retries": 10,
        "fragment_retries": 10,
        "socket_timeout": 30,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "wav",
            }
        ],
        "quiet": True,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = os.path.splitext(ydl.prepare_filename(info))[0] + ".wav"
            return filename
    except Exception:
        shutil.rmtree(run_dir, ignore_errors=True)
        raise


def convert_to_wav(input_file: str) -> str:
    """
    Extract and convert audio from any audio or video file to 16kHz mono WAV using ffmpeg.
    """
    output_path = os.path.splitext(input_file)[0] + "_converted.wav"
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_file,
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-acodec",
        "pcm_s16le",
        output_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not os.path.exists(output_path):
        err = (result.stderr or "").strip()
        if "does not contain any stream" in err or "Output file does not contain any stream" in err:
            raise ValueError("The uploaded video does not contain an audio track.")
        raise RuntimeError(f"FFmpeg audio extraction failed: {err[-400:]}")
    return output_path


def chunk_audio(wav_path: str, chunk_minutes: int = 10) -> list:
    """
    Chunk a WAV audio file into smaller segments of specified duration.
    """
    audio = AudioSegment.from_wav(wav_path)

    chunk_ms = chunk_minutes * 60 * 1000  # Convert minutes to milliseconds

    chunks = []

    for i, start in enumerate(range(0, len(audio), chunk_ms)):
        chunk = audio[start:start + chunk_ms]
        chunk_path = f"{wav_path}_chunk_{i}.wav"
        chunk.export(chunk_path, format="wav")
        chunks.append(chunk_path)

    return chunks


def process_input(source: str) -> list:
    """
    Process the input source (YouTube URL or local file) and return a list of audio chunks.
    """
    if source.startswith("http://") or source.startswith("https://"):
        # Download and convert YouTube audio
        downloaded_file = download_youtube_audio(source)
        wav_file = convert_to_wav(downloaded_file)
    else:
        # Assume it's a local file path
        wav_file = convert_to_wav(source)

    # Chunk the audio file
    chunks = chunk_audio(wav_file, chunk_minutes=10)
    return chunks