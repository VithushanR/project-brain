import json

from app.api.routes import chat as chat_route
from app.core.config import get_settings
from app.models.chat import ChatMessage
from app.schemas.workspace import WorkspaceCommand
from app.services.context_service import build_extractive_summary, trim_chat_context
from app.services import llm_service
from app.services.llm_service import CopilotResult


def test_chat_endpoint_uses_exactly_one_provider_call(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", False)
    monkeypatch.setattr(settings, "ai_api_key", "test-key")
    project = create_project(description="A useful project")
    calls = 0

    def fake_generate(*_args):
        nonlocal calls
        calls += 1
        return '{"intent":"brainstorm","reply":"A useful reply","sources":[],"actions":[]}'

    monkeypatch.setattr(llm_service, "_generate_raw_with_gemini", fake_generate)
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve the project"})

    assert response.status_code == 200
    assert response.json()["answer"] == "A useful reply"
    assert calls == 1


def test_mock_mode_executes_real_workspace_actions(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "ai_mock_mode", True)
    monkeypatch.setattr(settings, "chat_rate_limit_requests", 100)
    project = create_project(description="A useful project")
    base = f"/api/v1/projects/{project['id']}"

    timeline = client.post(f"{base}/chat", json={"message": "Make a 4-week timeline"}).json()
    tasks = client.post(f"{base}/chat", json={"message": "Create tasks"}).json()
    document = client.post(f"{base}/chat", json={"message": "Generate a proposal"}).json()

    assert len(timeline["created_timeline_items"]) == 4
    assert len(tasks["created_tasks"]) == 5
    assert len(document["created_documents"]) == 1
    assert len(client.get(f"{base}/timeline-items").json()) == 4
    assert len(client.get(f"{base}/tasks").json()) == 5
    assert len(client.get(f"{base}/documents").json()) == 1


def test_rate_limit_returns_429_without_calling_ai(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "chat_rate_limit_requests", 1)
    monkeypatch.setattr(settings, "chat_rate_limit_window_seconds", 60)
    project = create_project(description="A useful project")
    calls = 0

    async def fake_result(_context, _question):
        nonlocal calls
        calls += 1
        command = WorkspaceCommand(intent="brainstorm", reply="Useful reply")
        return CopilotResult(reply=command.reply, command=command)

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_result)
    first = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve this project"})
    second = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve it again"})

    assert first.status_code == 200
    assert second.status_code == 429
    assert second.json()["detail"] == "Too many chat requests. Please wait and try again."
    assert calls == 1


def test_chat_context_uses_summary_and_latest_messages(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "chat_rate_limit_requests", 100)
    monkeypatch.setattr(settings, "chat_context_recent_messages", 2)
    monkeypatch.setattr(settings, "chat_summary_trigger_messages", 5)
    project = create_project(description="Long running project")
    captured_contexts = []

    async def fake_result(context, _question):
        captured_contexts.append(json.loads(context))
        command = WorkspaceCommand(intent="brainstorm", reply="Useful reply")
        return CopilotResult(reply=command.reply, command=command)

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_result)
    for message in ("First old question", "Second old question", "Current question"):
        response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": message})
        assert response.status_code == 200

    latest = captured_contexts[-1]
    assert len(latest["recent_chat"]) == 2
    assert latest["recent_chat"][-1]["content"] == "Current question"
    assert "First old question" in latest["rolling_chat_summary"]


def test_context_helpers_bound_recent_messages_and_summary(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "chat_context_recent_messages", 2)
    monkeypatch.setattr(settings, "chat_summary_max_chars", 30)
    messages = [
        ChatMessage(id=index, project_id=1, role="user", content=f"message {index}")
        for index in range(1, 6)
    ]

    older, recent = trim_chat_context(messages)
    summary = build_extractive_summary(older)

    assert [message.id for message in recent] == [4, 5]
    assert [message.id for message in older] == [1, 2, 3]
    assert len(summary) <= 30


def test_security_headers_and_chat_input_limit(client):
    settings = get_settings()
    health = client.get("/health")
    oversized = client.post("/api/v1/projects/1/chat", json={"message": "x" * (settings.max_chat_message_chars + 1)})

    assert health.headers["x-content-type-options"] == "nosniff"
    assert health.headers["x-frame-options"] == "DENY"
    assert health.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert "frame-ancestors 'none'" in health.headers["content-security-policy"]
    assert oversized.status_code == 422
