"""The one place that knows which LLM provider we use. Swap providers here."""

from langchain_core.language_models import BaseChatModel
from langchain_ollama import ChatOllama

from app.core.config import get_settings


def get_llm() -> BaseChatModel:
    settings = get_settings()
    return ChatOllama(
        model=settings.ollama_model,
        base_url=settings.ollama_base_url,
        temperature=settings.llm_temperature,
    )
