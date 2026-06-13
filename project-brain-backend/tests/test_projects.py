def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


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
    client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Risk", "content": "Weather is a risk."},
    )
    client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "What is the weather risk?"},
    )

    response = client.delete(f"/api/v1/projects/{project['id']}")

    assert response.status_code == 204
    assert client.get(f"/api/v1/projects/{project['id']}").status_code == 404
    assert client.get(f"/api/v1/projects/{project['id']}/notes").status_code == 404
    assert client.get(f"/api/v1/projects/{project['id']}/chats").status_code == 404


def test_empty_project_name_is_rejected(client):
    response = client.post("/api/v1/projects", json={"name": "   "})

    assert response.status_code == 422
