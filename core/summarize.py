from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_text_splitters import RecursiveCharacterTextSplitter

from core.llm import get_gemini_llm


def get_llm():
    """Get the Gemini LLM instance."""
    return get_gemini_llm(temperature=0.3)


def split_transcript(transcript: str) -> list[str]:
    """Split the transcript into chunks with overlap."""
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=3000,
        chunk_overlap=200,
    )
    return text_splitter.split_text(transcript)


def summarize(transcript: str) -> str:
    """Summarize the given transcript using Gemini."""
    if not transcript.strip():
        return ""

    llm = get_llm()
    parser = StrOutputParser()

    map_prompt = ChatPromptTemplate.from_messages(
        [
            ("system", "Summarize this transcript into a concise summary."),
            ("human", "Summarize the following transcript:\n\n{transcript}\n\nSummary:"),
        ]
    )
    map_chain = map_prompt | llm | parser

    chunks = split_transcript(transcript)
    chunk_summaries = [map_chain.invoke({"transcript": chunk}) for chunk in chunks]

    if len(chunk_summaries) == 1:
        return chunk_summaries[0]

    combined = "\n\n".join(chunk_summaries)
    combine_prompt = ChatPromptTemplate.from_messages(
        [
            ("system", "Combine the following summaries into a single concise summary."),
            ("human", "Combine the following summaries:\n\n{summaries}\n\nFinal Summary:"),
        ]
    )
    combine_chain = combine_prompt | llm | parser

    return combine_chain.invoke({"summaries": combined})


def generate_title(transcript: str) -> str:
    """Generate a title for the given transcript using Gemini."""
    if not transcript.strip():
        return ""

    llm = get_llm()
    title_prompt = ChatPromptTemplate.from_messages(
        [
            ("system", "Generate a concise and relevant title for the following transcript."),
            ("human", "Generate a title for the following transcript:\n\n{transcript}\n\nTitle:"),
        ]
    )
    title_chain = title_prompt | llm | StrOutputParser()

    return title_chain.invoke({"transcript": transcript})
