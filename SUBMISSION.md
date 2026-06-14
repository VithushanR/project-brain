# Project Brain

## Tagline

Turn rough software ideas into grounded, execution-ready project workspaces.

## Short Description

Project Brain is an AI-powered pre-execution workspace that uses grounded project
context to clarify ideas and create real documents, notes, tasks, milestones, and
timelines.

## Long Description

Most project tools assume a team already understands what to build. Project Brain
helps before that point. Users create a project from a rough idea, build durable
project knowledge, and work with an AI Copilot that reasons over the selected
workspace. The Copilot can brainstorm improvements, identify risks, answer
project questions, and create editable planning assets that appear immediately in
the workspace.

The result is a clear product narrative:

**Project context -> AI reasoning -> real workspace assets**

## Key Features

- Grounded project planning Copilot
- Source-note visibility beneath relevant AI answers
- Rich documents and project memory
- Real AI-created tasks, milestones, and timeline items
- Polished project dashboard and focused workspace
- Deterministic mock mode and realistic seeded demo data

## Tech Stack

- Frontend: Next.js, TypeScript, Tailwind CSS, TipTap
- Backend: FastAPI, SQLite, SQLAlchemy, Pydantic
- AI: Gemini with one-call structured action flow
- Grounding: Project IQ provider abstraction

## Microsoft IQ Usage

- **IQ layer chosen:** Foundry IQ-style project grounding.
- **Implementation:** Microsoft-backed retrieval using Azure AI Search through a
  Foundry IQ-ready Project IQ provider.
- **Synced knowledge:** project descriptions, notes, documents, tasks, milestones,
  and timeline items.
- **Copilot grounding:** Azure Search retrieves project-filtered relevant sources
  before the one-call Copilot reasoning flow.
- **Visible proof:** the Copilot shows IQ provider status, a Sync Project IQ button,
  and provider-labeled Project IQ sources beneath responses.
- **Local fallback:** `IQ_PROVIDER=local` remains available for reliable development
  and demo mode.

This prototype uses Azure AI Search as its Microsoft-backed retrieval layer and
aligns with Foundry IQ grounding principles. Full Foundry IQ knowledge-base and
Foundry Agent Service integration is a next step.

## Setup

```powershell
cd project-brain-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python scripts/seed_demo_data.py
uvicorn app.main:app --reload --port 8000

cd ..\project-brain-frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

## Known Limitations

- Local SQLite storage
- No authentication or project ownership
- Full Foundry IQ knowledge-base and Foundry Agent Service integration is not included
- Gemini free-tier quota can be exhausted
- Mock mode is recommended for a stable judged demo

## Screenshots Checklist

- Populated project dashboard
- CocoChain project overview
- Copilot response showing Project IQ status
- Copilot-created proposal visible in Documents
- Populated task board
- Milestone cards
- Timeline with meaningful item labels

## Repository Checklist

- [x] Root README explains product, architecture, setup, and judging alignment
- [x] Honest Microsoft IQ alignment and limitations
- [x] `SUBMISSION.md` ready for platform copy
- [x] Demo seed script with five populated showcase projects
- [x] Backend tests
- [x] Frontend lint and production build
- [x] No real API keys committed
