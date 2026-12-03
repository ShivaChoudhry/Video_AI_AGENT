from utils.audio_processor import process_input
from core.transcriber import transcribe_all

source = "https://youtu.be/-uf_y25If9s?si=yTV_HGPGCEJm51pa"
language = "hinglish"

chunks = process_input(source)
transcript = transcribe_all(chunks, language=language)

print("Final Transcript:")
print(transcript)
