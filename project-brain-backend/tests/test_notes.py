def test_create_note_under_project(client, create_project):
    project = create_project()

    response = client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Requirements", "content": "Farmers can list coconut supply."},
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project["id"]
    assert response.json()["title"] == "Requirements"


def test_list_notes(client, create_project):
    project = create_project()
    client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Risks", "content": "Weather can disrupt supply."},
    )

    response = client.get(f"/api/v1/projects/{project['id']}/notes")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Risks"


def test_get_note_by_id(client, create_project):
    project = create_project()
    created = client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Requirements", "content": "Farmers can list supply."},
    ).json()

    response = client.get(
        f"/api/v1/projects/{project['id']}/notes/{created['id']}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_update_note(client, create_project):
    project = create_project()
    created = client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Draft", "content": "Initial content."},
    ).json()

    response = client.put(
        f"/api/v1/projects/{project['id']}/notes/{created['id']}",
        json={"title": "Final", "content": "Updated content."},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Final"
    assert response.json()["content"] == "Updated content."


def test_delete_note(client, create_project):
    project = create_project()
    created = client.post(
        f"/api/v1/projects/{project['id']}/notes",
        json={"title": "Temporary", "content": "Delete this note."},
    ).json()

    response = client.delete(
        f"/api/v1/projects/{project['id']}/notes/{created['id']}"
    )

    assert response.status_code == 204
    assert (
        client.get(f"/api/v1/projects/{project['id']}/notes/{created['id']}").status_code
        == 404
    )


def test_create_note_for_nonexistent_project_returns_404(client):
    response = client.post(
        "/api/v1/projects/999/notes",
        json={"title": "Orphan", "content": "This project does not exist."},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found"
