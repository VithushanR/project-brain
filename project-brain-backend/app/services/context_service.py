from app.core.config import get_settings
from app.models.chat import ChatMessage


def build_extractive_summary(messages: list[ChatMessage], existing: str | None = None) -> str:
    settings = get_settings()
    lines = [existing.strip()] if existing else []
    lines.extend(f"{message.role}: {message.content.strip()}" for message in messages)
    summary = "\n".join(line for line in lines if line)
    return summary[-settings.chat_summary_max_chars :]


def trim_chat_context(messages: list[ChatMessage]) -> tuple[list[ChatMessage], list[ChatMessage]]:
    recent_count = max(1, get_settings().chat_context_recent_messages)
    if len(messages) <= recent_count:
        return [], messages
    return messages[:-recent_count], messages[-recent_count:]
