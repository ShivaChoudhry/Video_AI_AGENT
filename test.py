from core.extractor import (
    extract_actionable_items,
    extract_decisions,
    extract_questions,
)
from core.rag_engine import ask_question, build_rag_chain
from core.summarize import generate_title, summarize
from core.transcriber import transcribe_all
from utils.audio_processor import process_input

source = "https://youtu.be/etRcxxm3Cco?si=K9ig21gpR74od7Yq"

chunks = process_input(source)
transcript = transcribe_all(chunks)

print("\nFinal Transcript:")
print(transcript)

print("\nTitle:")
print(generate_title(transcript))

print("\nSummary:")
print(summarize(transcript))

print("\nActionable Items:")
print(extract_actionable_items(transcript))

print("\nDecisions:")
print(extract_decisions(transcript))

print("\nQuestions:")
print(extract_questions(transcript))

rag_chain = build_rag_chain(transcript)
print("\nRAG Answer:")
print(ask_question(rag_chain, "What life advice did Shah Rukh Khan give to young people?"))
