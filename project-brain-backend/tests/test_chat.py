from app.services.llm_service import NOT_CONFIGURED_RESPONSE


def add_note(client, project_id: int, title: str, content: str) -> dict:
    response = client.post(
        f"/api/v1/projects/{project_id}/notes",
        json={"title": title, "content": content},
    )
    assert response.status_code == 201
    return response.json()


def test_chat_returns_safe_configuration_message_without_api_key(client, create_project):
    project = create_project()

    response = client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "What are the main project risks?"},
    )

    assert response.status_code == 200
    assert response.json()["answer"] == NOT_CONFIGURED_RESPONSE
    assert response.json()["sources"] == []


def test_chat_retrieves_relevant_notes(client, create_project):
    project = create_project()
    relevant = add_note(
        client, project["id"], "Project risks", "Weather disruption is a supply risk."
    )
    add_note(client, project["id"], "Brand colors", "The logo uses green and white.")

    response = client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "What is the weather supply risk?"},
    )

    assert response.status_code == 200
    assert response.json()["answer"] == NOT_CONFIGURED_RESPONSE
    assert response.json()["sources"] == [
        {"note_id": relevant["id"], "title": "Project risks"}
    ]


def test_notes_from_another_project_are_not_used(client, create_project):
    target_project = create_project("Target")
    other_project = create_project("Other")
    add_note(
        client,
        other_project["id"],
        "Secret risks",
        "Weather disruption is the largest supply risk.",
    )

    response = client.post(
        f"/api/v1/projects/{target_project['id']}/chat",
        json={"message": "What is the weather supply risk?"},
    )

    assert response.status_code == 200
    assert response.json()["sources"] == []
    assert response.json()["answer"] == NOT_CONFIGURED_RESPONSE


def test_chat_history_is_stored(client, create_project):
    project = create_project()

    client.post(
        f"/api/v1/projects/{project['id']}/chat",
        json={"message": "What are the risks?"},
    )
    response = client.get(f"/api/v1/projects/{project['id']}/chats")

    assert response.status_code == 200
    assert [message["role"] for message in response.json()] == ["user", "assistant"]
