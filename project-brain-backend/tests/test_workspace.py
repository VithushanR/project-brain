from app.api.routes import chat as chat_route
from app.schemas.workspace import (
    WorkspaceAction, WorkspaceCommand,
)
from app.services.llm_service import CopilotResult
import pytest


def copilot_result(command: WorkspaceCommand) -> CopilotResult:
    return CopilotResult(reply=command.reply, command=command)


def test_document_crud(client, create_project):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}/documents"
    created = client.post(base, json={"title": "Brief", "content": "Project brief", "type": "proposal"})
    assert created.status_code == 201
    item = created.json()
    assert client.get(base).json()[0]["title"] == "Brief"
    assert client.get(f"{base}/{item['id']}").status_code == 200
    assert client.put(f"{base}/{item['id']}", json={"title": "Updated Brief"}).json()["title"] == "Updated Brief"
    assert client.delete(f"{base}/{item['id']}").status_code == 204
    assert client.get(base).json() == []


def test_task_crud(client, create_project):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}/tasks"
    item = client.post(base, json={"title": "Define scope", "priority": "high"}).json()
    assert client.get(base).json()[0]["status"] == "backlog"
    updated = client.put(f"{base}/{item['id']}", json={"status": "in_progress"}).json()
    assert updated["status"] == "in_progress"
    assert client.delete(f"{base}/{item['id']}").status_code == 204


def test_milestone_crud(client, create_project):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}/milestones"
    item = client.post(base, json={"title": "Discovery complete"}).json()
    assert client.get(base).json()[0]["title"] == "Discovery complete"
    assert client.put(f"{base}/{item['id']}", json={"status": "completed"}).json()["status"] == "completed"
    assert client.delete(f"{base}/{item['id']}").status_code == 204


def test_timeline_crud(client, create_project):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}/timeline-items"
    item = client.post(base, json={"title": "Research", "workstream": "Discovery", "start_week": 1, "end_week": 2}).json()
    assert client.get(base).json()[0]["workstream"] == "Discovery"
    assert client.put(f"{base}/{item['id']}", json={"end_week": 3}).json()["end_week"] == 3
    assert client.delete(f"{base}/{item['id']}").status_code == 204


@pytest.mark.parametrize(
    ("collection", "create_payload"),
    [
        ("documents", {"title": "Brief", "content": "Content"}),
        ("tasks", {"title": "Task"}),
        ("milestones", {"title": "Milestone"}),
        ("timeline-items", {"title": "Timeline item"}),
    ],
)
def test_workspace_updates_reject_blank_titles(client, create_project, collection, create_payload):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}/{collection}"
    item = client.post(base, json=create_payload).json()

    response = client.put(f"{base}/{item['id']}", json={"title": "   "})

    assert response.status_code == 422


def test_ai_command_creates_real_workspace_records(client, create_project, monkeypatch):
    project = create_project(description="A farmer supply platform")

    async def fake_command(_context, _question):
        command = WorkspaceCommand(
            intent="general_project_planning",
            reply="I created a document, task, milestone, and timeline item.",
            actions=[
                WorkspaceAction(type="create_document", document={"title": "Project Brief", "content": "Brief content", "type": "proposal"}),
                WorkspaceAction(type="create_tasks", items=[{"title": "Define onboarding", "priority": "high"}]),
                WorkspaceAction(type="create_milestones", items=[{"title": "Pilot ready"}]),
                WorkspaceAction(type="create_timeline_items", items=[{"title": "Discovery", "workstream": "Product", "start_week": 1, "end_week": 2}]),
            ],
        )
        return copilot_result(command)

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_command)
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Build the workspace"})

    assert response.status_code == 200
    assert "created" in response.json()["answer"]
    assert len(client.get(f"/api/v1/projects/{project['id']}/documents").json()) == 1
    assert len(client.get(f"/api/v1/projects/{project['id']}/tasks").json()) == 1
    assert len(client.get(f"/api/v1/projects/{project['id']}/milestones").json()) == 1
    assert len(client.get(f"/api/v1/projects/{project['id']}/timeline-items").json()) == 1


def test_improve_idea_uses_project_description(client, create_project, monkeypatch):
    project = create_project(description="A marketplace connecting farmers to buyers.")

    async def fake_command(context, question):
        assert "marketplace connecting farmers" in context
        assert question == "Improve this idea"
        return copilot_result(WorkspaceCommand(intent="brainstorm", reply="## Improvements\n\n- Add trust signals"))

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_command)
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Improve this idea"})
    assert response.json()["answer"].startswith("## Improvements")
    assert "not enough" not in response.json()["answer"].lower()


def test_capabilities_are_explained_without_workspace_data(client, create_project):
    project = create_project()
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "What can you do?"})
    assert "create real documents" in response.json()["answer"].lower()


def test_ai_actions_return_created_records(client, create_project, monkeypatch):
    project = create_project(description="A useful project")

    async def fake_command(_context, question):
        if "timeline" in question:
            return copilot_result(WorkspaceCommand(intent="create_timeline", reply="Created timeline.", actions=[
                WorkspaceAction(type="create_timeline_items", items=[{"title": "Discovery", "workstream": "Product", "start_week": 1, "end_week": 1}])
            ]))
        if "tasks" in question:
            return copilot_result(WorkspaceCommand(intent="create_tasks", reply="Created tasks.", actions=[
                WorkspaceAction(type="create_tasks", items=[{"title": "Define scope"}, {"title": "Interview users"}])
            ]))
        return copilot_result(WorkspaceCommand(intent="create_document", reply="Created proposal.", actions=[
            WorkspaceAction(type="create_document", document={"title": "Project Proposal", "content": "# Proposal", "type": "proposal"})
        ]))

    monkeypatch.setattr(chat_route, "generate_copilot_result", fake_command)
    timeline = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Make a 4-week timeline"}).json()
    tasks = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Create tasks"}).json()
    document = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Generate project proposal"}).json()
    assert len(timeline["created_timeline_items"]) == 1
    assert len(tasks["created_tasks"]) == 2
    assert document["created_documents"][0]["title"] == "Project Proposal"


def test_summarize_documents_is_honest_when_none_exist(client, create_project):
    project = create_project(description="A useful project")
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Summarize documents"})
    assert "no project documents" in response.json()["answer"].lower()


def test_invalid_structured_command_returns_markdown_without_second_call(client, create_project, monkeypatch):
    project = create_project(description="A marketplace for local farmers")

    calls = 0

    async def markdown_reply(context, question):
        nonlocal calls
        calls += 1
        assert "marketplace for local farmers" in context
        assert question == "Identify risks"
        return CopilotResult(reply="## Key risks\n\n- Adoption risk\n- Supply consistency", error_kind="invalid_json")

    monkeypatch.setattr(chat_route, "generate_copilot_result", markdown_reply)
    response = client.post(f"/api/v1/projects/{project['id']}/chat", json={"message": "Identify risks"})
    assert response.json()["answer"].startswith("## Key risks")
    assert response.json()["created_tasks"] == []
    assert calls == 1
