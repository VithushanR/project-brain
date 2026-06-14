import os
from functools import lru_cache

from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()


def env_bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


class Settings(BaseModel):
    app_name: str = "Project Brain"
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./project_brain.db")
    ai_provider: str = os.getenv("AI_PROVIDER", "gemini")
    ai_api_key: str | None = os.getenv("AI_API_KEY")
    ai_model: str = os.getenv("AI_MODEL", "gemini-2.5-flash")
    ai_mock_mode: bool = env_bool("AI_MOCK_MODE")
    iq_provider: str = os.getenv("IQ_PROVIDER", "local")
    azure_search_endpoint: str | None = os.getenv("AZURE_SEARCH_ENDPOINT")
    azure_search_api_key: str | None = os.getenv("AZURE_SEARCH_API_KEY")
    azure_search_index_name: str = os.getenv("AZURE_SEARCH_INDEX_NAME", "project-brain-index")
    azure_search_api_version: str = os.getenv("AZURE_SEARCH_API_VERSION", "2024-07-01")
    azure_search_knowledge_base_name: str | None = os.getenv("AZURE_SEARCH_KNOWLEDGE_BASE_NAME")
    azure_search_knowledge_base_api_version: str = os.getenv("AZURE_SEARCH_KNOWLEDGE_BASE_API_VERSION", "2026-05-01-preview")
    azure_foundry_project_endpoint: str | None = os.getenv("AZURE_FOUNDRY_PROJECT_ENDPOINT")
    azure_foundry_model_deployment: str | None = os.getenv("AZURE_FOUNDRY_MODEL_DEPLOYMENT")
    frontend_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("FRONTEND_ORIGINS", os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")).split(",")
        if origin.strip()
    ]
    max_chat_message_chars: int = int(os.getenv("MAX_CHAT_MESSAGE_CHARS", "8000"))
    max_note_chars: int = int(os.getenv("MAX_NOTE_CHARS", "50000"))
    max_document_chars: int = int(os.getenv("MAX_DOCUMENT_CHARS", "100000"))
    max_project_description_chars: int = int(os.getenv("MAX_PROJECT_DESCRIPTION_CHARS", "20000"))
    max_task_description_chars: int = int(os.getenv("MAX_TASK_DESCRIPTION_CHARS", "10000"))
    max_milestone_description_chars: int = int(os.getenv("MAX_MILESTONE_DESCRIPTION_CHARS", "10000"))
    max_timeline_description_chars: int = int(os.getenv("MAX_TIMELINE_DESCRIPTION_CHARS", "10000"))
    chat_rate_limit_requests: int = int(os.getenv("CHAT_RATE_LIMIT_REQUESTS", "10"))
    chat_rate_limit_window_seconds: int = int(os.getenv("CHAT_RATE_LIMIT_WINDOW_SECONDS", "60"))
    chat_context_recent_messages: int = int(os.getenv("CHAT_CONTEXT_RECENT_MESSAGES", "12"))
    chat_summary_trigger_messages: int = int(os.getenv("CHAT_SUMMARY_TRIGGER_MESSAGES", "30"))
    chat_summary_max_chars: int = int(os.getenv("CHAT_SUMMARY_MAX_CHARS", "3000"))


@lru_cache
def get_settings() -> Settings:
    return Settings()
