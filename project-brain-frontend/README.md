# Project Brain Frontend

Next.js frontend for Project Brain, an AI-powered pre-execution project workspace.
It helps users shape early ideas through AI planning, project memory, documents,
task and milestone previews, timelines, chat history, and source-note visibility.

## V2 Workspace

- Premium project dashboard and focused workspace navigation
- Intent-aware AI Copilot that creates real workspace records
- Project IQ local-grounding status and Azure AI Search / Foundry IQ-ready integration
- Markdown Copilot responses, thinking state, and retryable provider error cards
- Live project notes and source-grounded chat
- Provider-labeled Local Project IQ or Azure AI Search sources
- Foundry IQ status and Project IQ sync flow
- Real document, task, milestone, and timeline CRUD
- Honest empty states with no fake readiness scores

## Requirements

- Node.js 20.9 or newer
- Project Brain backend running at `http://127.0.0.1:8000`

## Setup

```powershell
cd project-brain-frontend
npm install
Copy-Item .env.local.example .env.local
```

The frontend reads the backend URL from `.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the backend before using the frontend:

```powershell
cd ..\project-brain-backend
uvicorn app.main:app --reload
```

Then run the frontend:

```powershell
cd ..\project-brain-frontend
npm run dev
```

Open `http://localhost:3000`.

## Verification

```powershell
npm run lint
npm run build
```
