from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda

from core.llm import get_gemini_llm
from core.vector_stores import (
    COLLECTION_NAME,
    build_vector_store,
    get_retriever,
    load_vector_store,
)


def get_llm():
    """Get the Gemini LLM instance."""
    return get_gemini_llm(temperature=0.3)


def format_docs(docs) -> str:
    return "\n\n".join(doc.page_content for doc in docs)


def _create_rag_chain(vector_store):
    retriever = get_retriever(vector_store, k=4)
    llm = get_llm()
    parser = StrOutputParser()

    prompt_template = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                "You are an expert meeting assistant. Answer the user's question based only on the context provided. "
                "If the answer is not in the context, say 'I don't know'.",
            ),
            (
                "human",
                "Answer the following question based on the context:\n\n{context}\n\nQuestion: {question}\n\nAnswer:",
            ),
        ]
    )

    extract_question = RunnableLambda(
        lambda x: x["question"] if isinstance(x, dict) else x
    )

    return (
        {
            "context": extract_question | retriever | RunnableLambda(format_docs),
            "question": extract_question,
        }
        | prompt_template
        | llm
        | parser
    )


def build_rag_chain(transcripts: str, collection_name: str = COLLECTION_NAME):
    vector_store = build_vector_store(transcripts, collection_name=collection_name)
    return _create_rag_chain(vector_store)


def load_rag_chain(collection_name: str = COLLECTION_NAME):
    vector_store = load_vector_store(collection_name=collection_name)
    return _create_rag_chain(vector_store)


def ask_question(rag_chain, question: str) -> str:
    """Ask a question to the RAG chain and get the answer."""
    print(f"Asking question: {question}")
    return rag_chain.invoke(question)
