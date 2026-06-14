def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["iq_effective_provider"] == "local"
    assert response.json()["ai_mode"] in {"gemini", "mock"}


def test_create_project(client):
    response = client.post(
        "/api/v1/projects",
        json={"name": "CocoChain", "description": "Coconut supply chain platform"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "CocoChain"
    assert body["description"] == "Coconut supply chain platform"
    assert body["id"] > 0


def test_list_projects(client, create_project):
    create_project("First")
    create_project("Second")

    response = client.get("/api/v1/projects")

    assert response.status_code == 200
    assert {project["name"] for project in response.json()} == {"First", "Second"}


def test_get_project(client, create_project):
    project = create_project()

    response = client.get(f"/api/v1/projects/{project['id']}")

    assert response.status_code == 200
    assert response.json()["id"] == project["id"]


def test_update_project(client, create_project):
    project = create_project()

    response = client.put(
        f"/api/v1/projects/{project['id']}",
        json={"name": "Updated Project", "description": "Updated description"},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Project"
    assert response.json()["description"] == "Updated description"


def test_delete_project_and_related_data(client, create_project):
    project = create_project()
    base = f"/api/v1/projects/{project['id']}"
    client.post(
        f"{base}/notes",
        json={"title": "Risk", "content": "Weather is a risk."},
    )
    client.post(
        f"{base}/documents",
        json={"title": "Brief", "content": "Project brief"},
    )
    client.post(
        f"{base}/tasks",
        json={"title": "Validate pilot"},
    )
    client.post(
        f"{base}/milestones",
        json={"title": "Pilot ready"},
    )
    client.post(
        f"{base}/timeline-items",
        json={"title": "Discovery"},
    )
    client.post(
        f"{base}/chat",
        json={"message": "What is the weather risk?"},
    )

    response = client.delete(base)

    assert response.status_code == 204
    assert client.get(base).status_code == 404
    for resource in ("notes", "documents", "tasks", "milestones", "timeline-items", "chats"):
        assert client.get(f"{base}/{resource}").status_code == 404


def test_empty_project_name_is_rejected(client):
    response = client.post("/api/v1/projects", json={"name": "   "})

    assert response.status_code == 422
