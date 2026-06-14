import json

from app.api.routes import chat as chat_route
from app.core.config import get_settings
from app.schemas.workspace import WorkspaceCommand
from app.services import iq_service
from app.services.foundry_iq_service import FoundryRetrieval, FoundrySource
from app.services.llm_service import CopilotResult


def test_chat_uses_project_iq_context(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "local")
    project = create_project(description="A grounded planning workspace")
    captured = {}

    async def fake_result(context, _question):
        captured.update(json.loads(context))
        command = WorkspaceCommand(intent="brainstorm", reply="Grounded reply")
        return CopilotResult(reply=command.reply, command=command)

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_result)
    response = client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "Improve this idea"},
    )

    assert response.status_code == 200
    assert response.json()["provider"] == "local"
    assert captured["project_iq"]["effective_provider"] == "local"
    assert captured["active_project"]["id"] == project["id"]
    assert captured["active_project"]["workspace_counts"] == {
        "notes": 0, "documents": 0, "tasks": 0, "milestones": 0, "timeline": 0,
    }
    assert captured["project"]["description"] == "A grounded planning workspace"
    assert "documents" in captured
    assert "tasks" in captured
    assert "timeline_items" in captured


def test_foundry_setting_without_config_returns_safe_error(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "foundry")
    monkeypatch.setattr(settings, "azure_search_endpoint", None)
    monkeypatch.setattr(settings, "azure_search_api_key", None)
    project = create_project(description="Foundry context")
    response = client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "Improve this project"},
    )

    assert response.status_code == 503
    assert "Azure AI Search is not configured" in response.json()["detail"]
    status = client.get(f"/api/v1/projects/{project['id']}/iq/status").json()
    assert status["configured"] is False
    assert status["effective_provider"] == "unavailable"
    assert status["index_name"] is None
    assert status["message"] == "Foundry IQ provider is selected, but Azure AI Search is not configured."


def test_health_reports_iq_and_ai_modes(client, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "local")
    monkeypatch.setattr(settings, "ai_mock_mode", True)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["iq_effective_provider"] == "local"
    assert response.json()["ai_mode"] == "mock"


def test_local_iq_sync_reports_no_external_sync(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "local")
    project = create_project()

    response = client.post(f"/api/v1/projects/{project['id']}/iq/sync")

    assert response.status_code == 200
    assert response.json()["provider"] == "local"
    assert response.json()["synced"] is False

    status = client.get(f"/api/v1/projects/{project['id']}/iq/status").json()
    assert status == {
        "provider": "local",
        "configured": True,
        "effective_provider": "local",
        "index_name": None,
        "message": "Local Project IQ uses saved workspace data and does not require external sync.",
    }


def test_foundry_chat_uses_retrieved_context_and_sources(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "foundry")
    monkeypatch.setattr(settings, "azure_search_endpoint", "https://example.search.windows.net")
    monkeypatch.setattr(settings, "azure_search_api_key", "test-key")
    project = create_project("CocoChain", description="A coconut supply-chain platform for farmers and buyers")
    captured = {}

    def fake_retrieve(project_id, query):
        assert project_id == project["id"]
        assert query.startswith("Improve this idea CocoChain")
        assert "coconut" in query
        assert "farmers" in query
        return FoundryRetrieval(
            provider="foundry",
            query=query,
            sources=[FoundrySource("document", "12", "CocoChain Proposal", "Retrieved proposal", "projectbrain://projects/1/document/12")],
            context_text="Source: CocoChain Proposal (document)\nRetrieved proposal",
        )

    async def fake_result(context, _question):
        captured.update(json.loads(context))
        return CopilotResult(reply="Grounded answer", command=WorkspaceCommand(intent="brainstorm", reply="Grounded answer"))

    monkeypatch.setattr(iq_service, "retrieve_project_context", fake_retrieve)
    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_result)
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve this idea"})

    assert response.status_code == 200
    assert response.json()["provider"] == "foundry"
    assert captured["project_iq"]["effective_provider"] == "foundry"
    assert captured["active_project"]["name"] == "CocoChain"
    assert captured["active_project"]["description"] == "A coconut supply-chain platform for farmers and buyers"
    assert "Retrieved proposal" in captured["retrieved_sources"]
    assert response.json()["sources"][0]["provider"] == "active_project"
    assert response.json()["sources"][1]["provider"] == "foundry"
    history = client.get(f"/api/v1/projects/{project['id']}/chats").json()
    assert history[-1]["sources"][0]["title"] == "CocoChain"
    assert history[-1]["sources"][1]["title"] == "CocoChain Proposal"


def test_foundry_chat_keeps_active_project_context_without_search_matches(client, create_project, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "foundry")
    monkeypatch.setattr(settings, "azure_search_endpoint", "https://example.search.windows.net")
    monkeypatch.setattr(settings, "azure_search_api_key", "test-key")
    project = create_project("CocoChain", description="A trusted coconut supply-chain platform")
    captured = {}

    def fake_retrieve(_project_id, query):
        return FoundryRetrieval(provider="foundry", query=query, sources=[], context_text="")

    async def fake_result(context, _question):
        captured.update(json.loads(context))
        return CopilotResult(reply="CocoChain-specific improvements", command=WorkspaceCommand(intent="brainstorm", reply="CocoChain-specific improvements"))

    monkeypatch.setattr(iq_service, "retrieve_project_context", fake_retrieve)
    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_result)

    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve this idea"})

    assert response.status_code == 200
    assert captured["active_project"]["name"] == "CocoChain"
    assert captured["project_iq"]["azure_search_matches_found"] is False
    assert response.json()["answer"] == "CocoChain-specific improvements"
    assert response.json()["iq_message"] == "Project IQ used active project context. No Azure Search matches were found for this prompt."
    assert response.json()["sources"] == [{
        "source_type": "active project context",
        "source_id": str(project["id"]),
        "title": "CocoChain",
        "provider": "active_project",
        "url": f"projectbrain://projects/{project['id']}",
    }]
