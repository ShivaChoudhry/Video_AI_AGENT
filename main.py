from dotenv import load_dotenv

from core.extractor import (
    extract_actionable_items,
    extract_decisions,
    extract_questions,
)
from core.rag_engine import ask_question, build_rag_chain
from core.summarize import generate_title, summarize
from core.transcriber import transcribe_all
from utils.audio_processor import process_input

load_dotenv(override=True)


def run_pipeline(
    source: str,
    language: str | None = None,
    question: str | None = None,
    interactive: bool = True,
) -> dict:
    """
    Run the complete pipeline: process input, transcribe, summarize, extract information,
    and run a continuous RAG Q&A loop until the user types 'exit'.
    """
    print(f"Processing source: {source} with language: {language or 'auto'}")

    chunks = process_input(source)
    transcript = transcribe_all(chunks, language=language)

    print("\nFirst 300 characters of the Transcript:")
    print(transcript[:300])

    title = generate_title(transcript)
    print("\nTitle:")
    print(title)

    summary = summarize(transcript)
    print("\nSummary:")
    print(summary)

    actionable_items = extract_actionable_items(transcript)
    print("\nActionable Items:")
    print(actionable_items)

    decisions = extract_decisions(transcript)
    print("\nDecisions:")
    print(decisions)

    questions = extract_questions(transcript)
    print("\nQuestions:")
    print(questions)

    rag_chain = build_rag_chain(transcript)
    qa_history = []

    if question is not None:
        answer = ask_question(rag_chain, question)
        print(f"\nAnswer to '{question}':")
        print(answer)
        qa_history.append({"question": question, "answer": answer})

    if interactive:
        print("\n--- Interactive RAG Q&A (type 'exit' to quit) ---")
        while True:
            user_question = input("\nAsk a question (or type 'exit' to quit): ").strip()
            if not user_question:
                continue
            if user_question.lower() in {"exit", "quit"}:
                print("Exiting Q&A session. Goodbye!")
                break
            answer = ask_question(rag_chain, user_question)
            print(f"\nAnswer:\n{answer}")
            qa_history.append({"question": user_question, "answer": answer})

    return {
        "transcript": transcript,
        "title": title,
        "summary": summary,
        "actionable_items": actionable_items,
        "decisions": decisions,
        "questions": questions,
        "rag_answer": qa_history[-1]["answer"] if qa_history else "",
        "qa_history": qa_history,
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Run the AI Meeting Assistant pipeline.")
    parser.add_argument("--source", help="YouTube URL or local audio/video file path")
    parser.add_argument("--language", default=None, help="Optional language hint (e.g., en, hinglish)")
    parser.add_argument("--question", default=None, help="Optional initial question")
    parser.add_argument(
        "--no-interactive",
        action="store_true",
        help="Exit after answering --question instead of starting continuous loop",
    )
    args = parser.parse_args()

    input_source = args.source or input("Enter YouTube URL or audio file path: ").strip()
    run_pipeline(
        source=input_source,
        language=args.language,
        question=args.question,
        interactive=not args.no_interactive,
    )
