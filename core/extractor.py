# Actionable items, decisions, questions
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough

from core.llm import get_gemini_llm


def get_llm():
    """Get the Gemini LLM instance."""
    return get_gemini_llm(temperature=0.2)


def build_chain(system_prompt: str):
    """Build an extraction chain expecting a transcript string."""
    llm = get_llm()
    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", system_prompt),
            ("human", "Transcript: {transcript}"),
        ]
    )
    return {"transcript": RunnablePassthrough()} | prompt | llm | StrOutputParser()


def extract_actionable_items(transcript: str) -> str:
    chain = build_chain(
        "You are an expert meeting analyst. Extract actionable items from the transcript. "
        "Provide a list of actionable items with clear descriptions and responsible parties if mentioned. "
        "For each provide:\n- Actionable Item\n- Description\n- Responsible Party (if mentioned)\n"
        "- Priority (if mentioned)\n- Deadline (if mentioned)\n\nFormat the output as a structured list."
    )
    return chain.invoke(transcript)


def extract_decisions(transcript: str) -> str:
    chain = build_chain(
        "You are an expert meeting analyst. Extract decisions made during the meeting from the transcript. "
        "Provide a list of decisions with clear descriptions and any relevant context. "
        "For each provide:\n- Decision\n- Description\n- Context (if mentioned)\n\nFormat the output as a structured list."
    )
    return chain.invoke(transcript)


def extract_questions(transcript: str) -> str:
    chain = build_chain(
        "You are an expert meeting analyst. Extract questions raised during the meeting from the transcript. "
        "Provide a list of questions with clear descriptions and any relevant context. "
        "For each provide:\n- Question\n- Description\n- Context (if mentioned)\n\nFormat the output as a structured list."
    )
    return chain.invoke(transcript)
