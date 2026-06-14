import asyncio

import httpx
import pytest
from google.genai import errors

from app.core.config import get_settings
from app.services import llm_service


def run_copilot(context: str = "Project context", question: str = "Question?"):
    return asyncio.run(llm_service.generate_copilot_result(context, question))


def test_missing_api_key_is_handled_safely(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", None)

    result = run_copilot()

    assert result.reply == llm_service.NOT_CONFIGURED_RESPONSE
    assert result.error_kind == "missing_api_key"


def test_valid_command_uses_exactly_one_gemini_call(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")
    calls = []

    def fake_generate(api_key, model, context, question):
        calls.append((api_key, model, context, question))
        return '{"intent":"brainstorm","reply":"A useful answer","sources":[],"actions":[]}'

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", fake_generate)
    result = run_copilot("Risk: weather", "Improve this idea")

    assert result.reply == "A useful answer"
    assert result.command is not None
    assert calls == [("test-key", "gemini-2.5-flash", "Risk: weather", "Improve this idea")]


def test_copilot_prompt_resolves_active_project_references():
    prompt = llm_service.COMMAND_PROMPT

    assert '"this idea"' in prompt
    assert "active project baseline first" in prompt
    assert "Do not ask the user what the" in prompt


def test_quota_error_returns_clear_message_without_retry(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")
    calls = 0

    def quota_failure(*_args):
        nonlocal calls
        calls += 1
        raise errors.ClientError(429, {"error": {"message": "RESOURCE_EXHAUSTED"}})

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", quota_failure)
    result = run_copilot()

    assert result.reply == llm_service.QUOTA_RESPONSE
    assert result.error_kind == "quota"
    assert calls == 1


def test_network_failure_is_handled_without_retry(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")
    calls = 0

    def network_failure(*_args):
        nonlocal calls
        calls += 1
        raise httpx.NetworkError("network unavailable")

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", network_failure)
    result = run_copilot()

    assert result.reply == llm_service.AI_ERROR_RESPONSE
    assert result.error_kind == "network"
    assert calls == 1


def test_invalid_json_returns_usable_text_without_retry(monkeypatch, caplog):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")
    calls = 0

    def invalid_json(*_args):
        nonlocal calls
        calls += 1
        return "## Useful response\n\n- No structured action was returned."

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", invalid_json)
    result = run_copilot()

    assert result.reply.startswith("## Useful response")
    assert result.error_kind == "invalid_json"
    assert calls == 1
    assert "invalid structured JSON" in caplog.text
    assert "quota" not in caplog.text.lower()


def test_invalid_command_envelope_uses_reply_instead_of_raw_json(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")

    def invalid_command(*_args):
        return '{"intent":"unsupported","reply":"## Useful reply\\n\\n- Keep this text","actions":[]}'

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", invalid_command)
    result = run_copilot()

    assert result.reply == "## Useful reply\n\n- Keep this text"
    assert result.error_kind == "invalid_json"


def test_fenced_structured_json_preserves_clean_reply_sources_and_actions(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")

    def fenced_command(*_args):
        return """```json
{"intent":"create_tasks","reply":"## Clean plan\\n\\n- First task","sources":["Source: Campaign Brief (document)"],"actions":[{"type":"create_tasks","items":[{"title":"Validate campaign","status":"backlog","priority":"high"}]}]}
```"""

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", fenced_command)
    result = run_copilot()

    assert result.reply == "## Clean plan\n\n- First task"
    assert result.command is not None
    assert result.command.sources == ["Source: Campaign Brief (document)"]
    assert result.command.actions[0].type == "create_tasks"
    assert result.error_kind is None


def test_nested_json_string_extracts_reply_without_showing_envelope(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")

    def nested_command(*_args):
        return '"{\\"intent\\":\\"brainstorm\\",\\"reply\\":\\"Clean nested reply\\",\\"sources\\":[],\\"actions\\":[]}"'

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", nested_command)
    result = run_copilot()

    assert result.reply == "Clean nested reply"
    assert result.command is not None
    assert result.error_kind is None


@pytest.mark.parametrize(
    ("question", "intent", "action_type"),
    [
        ("Make a timeline", "create_timeline", "create_timeline_items"),
        ("Create tasks", "create_tasks", "create_tasks"),
        ("Create milestones", "create_milestones", "create_milestones"),
        ("Generate a proposal document", "create_document", "create_document"),
        ("Identify risks", "identify_risks", None),
        ("Improve this idea", "brainstorm", None),
        ("What can you do?", "explain_capabilities", None),
    ],
)
def test_mock_mode_is_deterministic_and_never_calls_gemini(monkeypatch, question, intent, action_type):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", True)

    def should_not_run(*_args):
        raise AssertionError("Gemini must not be called in mock mode")

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", should_not_run)
    result = run_copilot(question=question)

    assert result.command is not None
    assert result.command.intent == intent
    if action_type:
        assert result.command.actions[0].type == action_type
