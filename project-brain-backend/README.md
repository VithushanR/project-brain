# Project Brain Backend

Project Brain is an AI-powered pre-execution project workspace. Its Copilot uses
the selected project's description, notes, documents, tasks, milestones, timeline,
rolling chat summary, and recent discussion to answer questions and create real
workspace records.

## Backend Features

- Project CRUD with cascading deletion of notes and chats
- Project-scoped notes CRUD
- Project-scoped documents, tasks, milestones, and timeline CRUD
- Project IQ provider abstraction for grounded workspace context
- Intent-aware Gemini Copilot with strictly validated workspace actions
- At most one Gemini request per user chat message
- Deterministic local mock mode that does not consume Gemini quota
- Rolling extractive chat summaries plus a bounded recent-message window
- Per-IP in-memory chat rate limiting for the unauthenticated local version
- Input limits, restricted CORS, safe error responses, and basic security headers

## Tech Stack

- Python 3.12+
- FastAPI and Uvicorn
- SQLite and SQLAlchemy 2.0
- Pydantic v2
- python-dotenv
- Google GenAI SDK
- httpx
- pytest

## Setup

Python 3.12 or newer is recommended.

```powershell
cd project-brain-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env  # Windows PowerShell
# cp .env.example .env       # macOS/Linux
```

## Configure Gemini

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
Then set it as `AI_API_KEY` in your local `.env`. The `.env` file is ignored by
Git and must not be committed.

The AI configuration uses provider-neutral variable names so another provider can
be added later without changing the chat API.

Example `.env`:

```dotenv
DATABASE_URL=sqlite:///./project_brain.db
AI_PROVIDER=gemini
AI_API_KEY=
AI_MODEL=gemini-2.5-flash
AI_MOCK_MODE=false
IQ_PROVIDER=local
FRONTEND_ORIGIN=http://localhost:3000
CHAT_RATE_LIMIT_REQUESTS=10
CHAT_RATE_LIMIT_WINDOW_SECONDS=60
CHAT_CONTEXT_RECENT_MESSAGES=12
CHAT_SUMMARY_TRIGGER_MESSAGES=30
CHAT_SUMMARY_MAX_CHARS=3000
```

Gemini free-tier quotas can be exhausted. Each chat request makes at most one
Gemini call; quota, authentication, network, timeout, provider, and malformed
response failures never trigger a second fallback call.

For local demos without quota usage, set:

```dotenv
AI_MOCK_MODE=true
```

Mock mode returns deterministic replies and uses the same validated action
execution path as Gemini. Keep API keys only in `.env`, never in source code,
logs, screenshots, or commits.

## Microsoft IQ Integration

Project Brain supports two Project IQ providers through `app/services/iq_service.py`:

- `local`: assembles project-specific SQLite workspace data for reliable development.
- `foundry`: uses Microsoft Azure AI Search as a real Microsoft-backed retrieval
  layer aligned with Foundry IQ grounding principles.

The Foundry-ready provider can create the Azure Search index, sync project
descriptions, notes, documents, tasks, milestones, and timeline items, then retrieve
project-filtered sources before Copilot answers.

This prototype uses Azure AI Search as the Microsoft-backed retrieval layer and is
designed to align with Foundry IQ grounding principles. Full Foundry IQ knowledge-base
and Foundry Agent Service integration is a next step.

Local provider:

```dotenv
IQ_PROVIDER=local
```

Foundry-ready Azure AI Search provider:

```dotenv
IQ_PROVIDER=foundry
AZURE_SEARCH_ENDPOINT=https://projectbrain.search.windows.net
AZURE_SEARCH_API_KEY=<your-admin-key>
AZURE_SEARCH_INDEX_NAME=project-brain-index
AZURE_SEARCH_API_VERSION=2024-07-01
```

Create an Azure AI Search resource in the Azure portal, copy its endpoint and an
admin API key into the backend `.env`, restart the API, then sync a project:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/projects/1/iq/sync
curl http://127.0.0.1:8000/api/v1/projects/1/iq/status
```

Azure credentials remain backend-only. If Foundry mode is selected without complete
Azure configuration, the API returns a clear safe error and does not pretend local
grounding is Foundry retrieval. The real `.env` file is ignored by Git and must
never be committed. Copilot responses show the retrieved Project IQ sources and
their provider.

## Run the API

```powershell
uvicorn app.main:app --reload
```

The API is available at `http://localhost:8000`. Open interactive documentation at
`http://localhost:8000/docs`.

## Run Tests

```powershell
python -m pytest
```

## Seed Demo Data

Populate the real local database with five screenshot-friendly showcase projects:
Project Brain, CocoChain, Tempora, SkillBridge AI, and HealthDesk. Each project
receives realistic notes, Markdown documents, tasks, milestones, timeline items,
and Copilot history. Existing named projects are enriched in place and repeated
runs do not create duplicate titled records.

Run from the backend directory:

```powershell
python scripts/seed_demo_data.py
```

To delete only those five named demo projects and recreate them from scratch:

```powershell
python scripts/seed_demo_data.py --reset
```

The reset flag does not delete projects with other names.

## Context, Rate Limits, and Input Limits

- `CHAT_CONTEXT_RECENT_MESSAGES` controls the latest messages sent to Gemini.
- Older messages are condensed into a bounded, non-LLM rolling summary so
  summarization never adds a second provider call.
- `CHAT_RATE_LIMIT_REQUESTS` and `CHAT_RATE_LIMIT_WINDOW_SECONDS` configure the
  per-IP chat limit.
- `MAX_CHAT_MESSAGE_CHARS`, `MAX_NOTE_CHARS`, `MAX_DOCUMENT_CHARS`, and the
  description limits configure request validation.

The in-memory limiter is suitable for a local demo only. A production deployment
should use Redis or API-gateway rate limiting.

## Security Scope

This version uses SQLAlchemy ORM queries, strict Pydantic validation for incoming
requests and AI actions, restricted frontend origins, safe generic 500 responses,
and basic security headers. The frontend safely renders Markdown and sanitized
rich text.

This local/hackathon version has no authentication or user-level authorization.
Anyone who can reach the API can access its projects. Add authentication and
project ownership checks before a shared deployment. File upload is not
implemented. Do not expose this development API directly to the public internet.

## Example Requests

Create a project:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"CocoChain","description":"Coconut supply chain platform"}'
```

Add project knowledge:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/projects/1/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"Risks","content":"Severe weather can disrupt coconut supply."}'
```

Ask Project Brain:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/projects/1/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"What can disrupt supply?"}'
```

Get chat history:

```bash
curl http://127.0.0.1:8000/api/v1/projects/1/chats
```

An answer with sources has this shape:

```json
{
  "answer": "Based on the project notes, severe weather can disrupt supply.",
  "sources": [
    {
      "note_id": 1,
      "title": "Risks"
    }
  ]
}
```

## API Summary

- `GET /health`
- `POST|GET /api/v1/projects`
- `GET|PUT|DELETE /api/v1/projects/{project_id}`
- `POST|GET /api/v1/projects/{project_id}/notes`
- `GET|PUT|DELETE /api/v1/projects/{project_id}/notes/{note_id}`
- `POST /api/v1/projects/{project_id}/chat`
- `GET /api/v1/projects/{project_id}/chats`
- `GET /api/v1/projects/{project_id}/iq/status`
- `POST /api/v1/projects/{project_id}/iq/sync`
- `POST|GET /api/v1/projects/{project_id}/documents`
- `GET|PUT|DELETE /api/v1/projects/{project_id}/documents/{document_id}`
- `POST|GET /api/v1/projects/{project_id}/tasks`
- `PUT|DELETE /api/v1/projects/{project_id}/tasks/{task_id}`
- `POST|GET /api/v1/projects/{project_id}/milestones`
- `PUT|DELETE /api/v1/projects/{project_id}/milestones/{milestone_id}`
- `POST|GET /api/v1/projects/{project_id}/timeline-items`
- `PUT|DELETE /api/v1/projects/{project_id}/timeline-items/{timeline_item_id}`
