from app.core.config import get_settings
from app.services import foundry_iq_service


def existing_index_schema():
    return {
        "name": "project-brain-index",
        "fields": [
            {"name": "id", "type": "Edm.String", "key": True},
            {"name": "project_id", "type": "Edm.String", "filterable": True},
            {"name": "source_type", "type": "Edm.String", "filterable": True, "facetable": False},
            {"name": "source_id", "type": "Edm.String", "filterable": True},
            {"name": "title", "type": "Edm.String", "searchable": True},
            {"name": "content", "type": "Edm.String", "searchable": True},
            {"name": "summary", "type": "Edm.String", "searchable": True},
            {"name": "url", "type": "Edm.String"},
            {"name": "updated_at", "type": "Edm.String", "filterable": True},
            {"name": "metadata_json", "type": "Edm.String"},
        ],
    }


def configure_foundry(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "iq_provider", "foundry")
    monkeypatch.setattr(settings, "azure_search_endpoint", "https://example.search.windows.net")
    monkeypatch.setattr(settings, "azure_search_api_key", "test-key")
    monkeypatch.setattr(settings, "azure_search_index_name", "project-brain-index")


def test_foundry_sync_indexes_all_project_artifact_types(client, create_project, monkeypatch):
    configure_foundry(monkeypatch)
    project = create_project(description="A supply chain project")
    client.post(f"/api/v1/projects/{project['id']}/notes", json={"title": "Risk", "content": "Weather risk"})
    client.post(f"/api/v1/projects/{project['id']}/documents", json={"title": "Proposal", "content": "Project plan"})
    client.post(f"/api/v1/projects/{project['id']}/tasks", json={"title": "Interview users"})
    client.post(f"/api/v1/projects/{project['id']}/milestones", json={"title": "Pilot ready"})
    client.post(f"/api/v1/projects/{project['id']}/timeline-items", json={"title": "Discovery"})
    calls = []

    def fake_request(method, path, *, payload=None):
        calls.append((method, path, payload))
        if method == "GET":
            return existing_index_schema()
        return {}

    monkeypatch.setattr(foundry_iq_service, "_request", fake_request)
    response = client.post(f"/api/v1/projects/{project['id']}/iq/sync")

    assert response.status_code == 200
    assert response.json()["configured"] is True
    assert response.json()["index_name"] == "project-brain-index"
    assert response.json()["items_indexed"] == 6
    assert response.json()["sources"] == {
        "project": 1, "notes": 1, "documents": 1, "tasks": 1, "milestones": 1, "timeline": 1
    }
    upload = calls[-1][2]["value"]
    assert calls[0][:2] == ("GET", "/indexes/project-brain-index")
    assert calls[-1][:2] == ("POST", "/indexes('project-brain-index')/docs/search.index")
    assert all(item["project_id"] == str(project["id"]) for item in upload)
    assert all(set(item) == {"@search.action", *foundry_iq_service.SEARCH_DOCUMENT_FIELDS} for item in upload)
    assert all(all(isinstance(value, str) for value in item.values()) for item in upload)
    root = next(item for item in upload if item["source_type"] == "project")
    assert root["id"] == f"project-{project['id']}-root"
    assert root["url"] == f"projectbrain://projects/{project['id']}"
    assert root["summary"] == f"Project overview for {project['name']}"


def test_existing_index_schema_does_not_require_facets_or_vectors():
    foundry_iq_service.validate_index_schema(existing_index_schema())


def test_clean_search_doc_removes_extra_nested_and_null_values():
    cleaned = foundry_iq_service.clean_search_doc({
        "id": 8,
        "project_id": 2,
        "source_type": "note",
        "source_id": 4,
        "title": None,
        "content": None,
        "summary": "Summary",
        "url": None,
        "updated_at": None,
        "metadata": {"nested": True},
        "extra": ["not", "allowed"],
    })

    assert set(cleaned) == {"@search.action", *foundry_iq_service.SEARCH_DOCUMENT_FIELDS}
    assert cleaned["id"] == "8"
    assert cleaned["title"] == "Untitled"
    assert cleaned["metadata_json"] == '{"nested": true}'
    assert all(isinstance(value, str) for value in cleaned.values())


def test_foundry_retrieval_filters_by_project(monkeypatch):
    configure_foundry(monkeypatch)
    captured = {}

    def fake_request(_method, _path, *, payload=None):
        captured.update(payload)
        return {"value": [{
            "source_type": "document",
            "source_id": "12",
            "title": "CocoChain Proposal",
            "summary": "A grounded proposal",
            "url": "projectbrain://projects/6/documents/12",
        }]}

    monkeypatch.setattr(foundry_iq_service, "_request", fake_request)
    result = foundry_iq_service.retrieve_project_context(6, "highest value V1 features")

    assert captured["filter"] == "project_id eq '6'"
    assert captured["select"] == ",".join(foundry_iq_service.SEARCH_DOCUMENT_FIELDS)
    assert result.sources[0].provider == "foundry"
    assert "CocoChain Proposal" in result.context_text


def test_foundry_retrieval_falls_back_to_prioritized_project_records(monkeypatch):
    configure_foundry(monkeypatch)
    calls = []

    def fake_request(_method, _path, *, payload=None):
        calls.append(payload)
        if payload["search"] != "*":
            return {"value": []}
        return {"value": [
            {"source_type": "task", "source_id": "3", "title": "Task", "summary": "Task context", "url": "task"},
            {"source_type": "project", "source_id": "6", "title": "CocoChain", "summary": "Project overview", "url": "project"},
            {"source_type": "document", "source_id": "4", "title": "Proposal", "summary": "Proposal context", "url": "document"},
        ]}

    monkeypatch.setattr(foundry_iq_service, "_request", fake_request)
    result = foundry_iq_service.retrieve_project_context(6, "Improve this idea", top_k=2)

    assert calls[0]["search"] == "Improve this idea"
    assert calls[1]["search"] == "*"
    assert calls[1]["filter"] == "project_id eq '6'"
    assert [source.source_type for source in result.sources] == ["project", "document"]


def test_whitespace_only_foundry_configuration_is_missing(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "azure_search_endpoint", " ")
    monkeypatch.setattr(settings, "azure_search_api_key", " ")
    monkeypatch.setattr(settings, "azure_search_index_name", " ")

    assert foundry_iq_service.is_configured() is False


def test_foundry_sync_reports_partial_index_failures(client, create_project, monkeypatch):
    configure_foundry(monkeypatch)
    project = create_project(description="A project")

    def fake_request(_method, path, *, payload=None):
        if path.endswith("/docs/search.index"):
            return {"value": [{"key": "project-1-project-1", "status": False}]}
        return existing_index_schema()

    monkeypatch.setattr(foundry_iq_service, "_request", fake_request)
    response = client.post(f"/api/v1/projects/{project['id']}/iq/sync")

    assert response.status_code == 502
    assert response.json() == {
        "provider": "foundry",
        "configured": True,
        "synced": False,
        "message": "Azure Search rejected the upload request. Check backend logs for the sanitized Azure error body.",
    }
