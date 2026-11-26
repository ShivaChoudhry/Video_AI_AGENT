from streamlit import title
import yt_dlp
from pydub import AudioSegment
import os
from pathlib import Path

DOWNLOAD_DIR="downloads"

os.makedirs(DOWNLOAD_DIR, exist_ok=True)


def download_youtube_audio(url: str) -> str:

    output_path = os.path.join(
        DOWNLOAD_DIR,
        "%(title).200B [%(id)s].%(ext)s"
    )

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": output_path,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "wav",
            }
        ],
        "quiet": True,
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info).replace(".webm", ".wav").replace(".m4a", ".wav")
        return filename



data = download_youtube_audio("https://youtu.be/PvvXMe8E40E?si=oZNF9gqg2EaFG2z8")


def convert_to_wav(input_file: str) -> str:
    """
    Convert an audio file to WAV format.
    """
    output_path = os.path.splitext(input_file)[0] + "_converted.wav"
    audio = AudioSegment.from_file(input_file)
    audio=audio.set_channels(1).set_frame_rate(16000) 
    audio.export(output_path, format="wav")
    return output_path

data_final = convert_to_wav(data)


def chunk_audio(wav_path:str, chunk_minutes: int = 10)->List:
    """
    Chunk a WAV audio file into smaller segments of specified duration.
    """
    audio=AudioSegment.from_wav(wav_path)

    chunk_ms = chunk_minutes * 60 * 1000  # Convert minutes to milliseconds

    chunks = []

    for i,start in enumerate(range(0, len(audio), chunk_ms)):
        chunk = audio[start:start + chunk_ms]
        chunk_path = f"{wav_path}_chunk_{i}.wav"
        chunk.export(chunk_path, format="wav")
        chunks.append(chunk_path)

    return chunks

chunks = chunk_audio(data_final, chunk_minutes=10)
print(chunks);




# 2. Create at least 