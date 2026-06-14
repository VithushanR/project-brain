# Project Brain

**Turn rough software ideas into grounded, execution-ready project workspaces.**

Project Brain is an AI-powered pre-execution workspace for founders, product
teams, students, and hackathon builders. Its Copilot reasons over the selected
project's saved knowledge, helps clarify the idea, and creates real editable
documents, notes, tasks, milestones, and timelines.

The core product story is simple:

**Project context -> AI reasoning -> real workspace assets**

## Why It Fits Creative Apps

Traditional project management tools begin after the work is understood. Project
Brain focuses on the earlier, messier phase: shaping an idea, finding risks,
capturing decisions, defining scope, and preparing a credible execution plan.

## Key Features

- Project dashboard populated from real saved workspace data
- Project-aware Copilot with readable Markdown responses and source notes
- Microsoft-backed Azure AI Search retrieval with IQ sync and source visibility
- Rich document and note viewing/editing
- Real task, milestone, and timeline creation through manual or AI workflows
- One-call Gemini flow with strict structured action validation
- Deterministic `AI_MOCK_MODE` for quota-safe live demos
- Idempotent demo seed script with five showcase projects

## Microsoft IQ Integration

Project Brain includes a **Project IQ Layer** implemented in
`project-brain-backend/app/services/iq_service.py`. It supports a local provider
and a real Microsoft-backed provider using Azure AI Search.

The Azure Search provider creates a project artifact index, syncs workspace data,
filters retrieval by project ID, and supplies cited sources before Copilot reasons.
The UI shows provider status, a Sync Project IQ action, and provider-labeled sources.

Configure it only in the backend:

```dotenv
IQ_PROVIDER=foundry
AZURE_SEARCH_ENDPOINT=https://projectbrain.search.windows.net
AZURE_SEARCH_API_KEY=<your-admin-key>
AZURE_SEARCH_INDEX_NAME=project-brain-index
AZURE_SEARCH_API_VERSION=2024-07-01
```

The reliable SQLite-backed `IQ_PROVIDER=local` provider remains available for
development. This prototype uses Azure AI Search as the Microsoft-backed retrieval
layer and aligns with Foundry IQ grounding principles. Full Foundry IQ knowledge-base
and Foundry Agent Service integration is a next step. Azure keys remain backend-only
in the ignored backend `.env` file and are never exposed to the frontend.

## Architecture

### Frontend

- Next.js App Router
- TypeScript
- Tailwind CSS
- TipTap rich-text editing
- React Markdown with GFM

### Backend

- FastAPI
- SQLite and SQLAlchemy
- Pydantic validation
- Project-scoped CRUD APIs

### AI And IQ

- Gemini for prototype generation
- `AI_MOCK_MODE` for deterministic quota-safe demos
- Project IQ Layer for grounded workspace context
- Azure AI Search / Foundry IQ-ready retrieval provider

### Reliability And Safety

- At most one Gemini call per chat request
- No second provider call on malformed output or failure
- Quota, authentication, timeout, network, and provider error handling
- Strictly validated AI workspace actions
- Project-scoped retrieval and source notes
- Rate limiting and bounded chat context
- Safe generic frontend errors
- No fake frontend project data

## Quick Start

### Backend

```powershell
cd project-brain-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python scripts/seed_demo_data.py
uvicorn app.main:app --reload --port 8000
```

For a reliable demo without Gemini quota usage, set `AI_MOCK_MODE=true` in
`project-brain-backend/.env`.

### Frontend

```powershell
cd project-brain-frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Demo Data

Run `python scripts/seed_demo_data.py` from the backend directory to populate real
records for Project Brain, CocoChain, Tempora, SkillBridge AI, and HealthDesk.
Repeated runs are idempotent. Use `--reset` only when you explicitly want to
replace those five named demo projects.

## Judging Rubric Alignment

### Accuracy & Relevance

Project Brain directly addresses the Creative Apps challenge with a useful
AI-assisted application for planning software projects.

### Reasoning & Multi-step Thinking

The Copilot turns rough project context into multi-step planning assets:
documents, tasks, milestones, and timelines.

### Creativity & Originality

Unlike traditional project management tools focused on execution, Project Brain
focuses on the pre-execution phase where ideas are clarified and structured.

### User Experience & Presentation

The app includes a polished dashboard, focused project workspace, readable
Copilot chat, rich document editor, task board, milestones, and timeline.

### Reliability & Safety

The backend includes mock mode, a one-call AI flow, quota handling, safe errors,
strict action validation, bounded context, and real database-backed demo data.

### Microsoft IQ Alignment

Project Brain implements Microsoft-backed project retrieval through Azure AI Search,
with an honest local provider for reliable development.

## Verification

```powershell
cd project-brain-backend
python -m pytest

cd ..\project-brain-frontend
npm run lint
npm run build
```

## Limitations And Next Steps

- The current demo uses local SQLite.
- Authentication and project ownership are not included.
- Full Foundry IQ knowledge-base and Foundry Agent Service integration is a next step.
- Gemini free-tier quota may be exhausted; mock mode exists for stable demos.
- Online research and web search are not connected.
- File upload, deployment, authentication, and permission-aware retrieval are
  future steps.

Project Brain is a polished hackathon prototype, not a production-complete
multi-tenant system.
