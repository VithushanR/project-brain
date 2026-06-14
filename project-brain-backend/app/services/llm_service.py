import asyncio
import json
import logging

import httpx
from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from app.core.config import get_settings
from app.schemas.workspace import WorkspaceCommand

logger = logging.getLogger(__name__)

NOT_CONFIGURED_RESPONSE = "AI provider is not configured."
AI_ERROR_RESPONSE = "The AI provider is temporarily unavailable. Please try again later."
QUOTA_RESPONSE = "Gemini quota limit reached. Please wait and try again later, or update your API quota/billing."
AUTH_RESPONSE = "The Gemini API credentials were rejected. Please check the server configuration."
TIMEOUT_RESPONSE = "The AI provider timed out. Please wait and try again."
MISSING_INFORMATION_RESPONSE = "I do not have enough project knowledge to answer that."

COMMAND_PROMPT = """You are Project Brain, a project planning Copilot.
Use the supplied Project IQ context and recent discussion. Infer the user's intent.
The user is working inside an active project workspace. When the user says "this idea",
"this project", "it", or "improve this", refer to the active project context provided.
Use the active project baseline first and Project IQ sources as grounded
supporting context. If retrieved sources are limited, still provide helpful planning
suggestions based on the project title and description. Do not ask the user what the
project is when active project context already provides its name and description.
Use project-specific context first. You may brainstorm from general reasoning when
the user asks for improvement, risk analysis, planning, or ideation. Do not invent
specific project facts that are absent from Project IQ context. Only say there is
not enough project knowledge when the user asks for a specific missing factual detail.

Return JSON only:
{"intent":"one supported intent","reply":"Markdown response","sources":[],"actions":[]}

The reply field must contain only the user-facing Markdown response. Do not wrap
the JSON in Markdown code fences, do not add explanations outside the JSON, and do
not stringify nested JSON. The sources and actions fields must always be arrays.

Supported intents: answer_project_question, brainstorm, explain_capabilities,
create_document, create_note, create_tasks, create_milestones, create_timeline,
summarize_documents, identify_risks, general_project_planning.

Allowed action shapes:
- {"type":"create_document","document":{"title":"...","type":"proposal","content":"Markdown"}}
- {"type":"create_note","note":{"title":"...","content":"..."}}
- {"type":"create_tasks","items":[{"title":"...","description":"...","status":"backlog","priority":"medium","due_date":null}]}
- {"type":"create_milestones","items":[{"title":"...","description":"...","status":"not_started","due_date":null}]}
- {"type":"create_timeline_items","items":[{"title":"...","description":"...","workstream":"...","start_week":1,"end_week":1}]}

Never claim something was created unless a valid action is included. If asked for
online research, say it is not connected yet, but you can still brainstorm using
current Project IQ context and general reasoning."""


class CopilotResult(BaseModel):
    reply: str
    command: WorkspaceCommand | None = None
    error_kind: str | None = None


def _decode_json_payload(raw: str) -> object:
    candidate = raw.strip()
    if candidate.startswith("```") and candidate.endswith("```"):
        lines = candidate.splitlines()
        if len(lines) >= 3:
            candidate = "\n".join(lines[1:-1]).strip()
    data: object = json.loads(candidate)
    for _ in range(2):
        if not isinstance(data, str):
            break
        data = json.loads(data.strip())
    return data


def _normalize_command_data(data: dict) -> dict:
    intent_aliases = {"answer_question": "answer_project_question", "update_workspace": "general_project_planning"}
    data["intent"] = intent_aliases.get(data.get("intent"), data.get("intent", "general_project_planning"))
    actions = data.get("actions")
    if not isinstance(actions, list):
        actions = []
        for key, action_type in (
            ("document", "create_document"),
            ("note", "create_note"),
            ("tasks", "create_tasks"),
            ("milestones", "create_milestones"),
            ("timeline_items", "create_timeline_items"),
        ):
            if data.get(key):
                actions.append({"type": action_type, "document" if key == "document" else "note" if key == "note" else "items": data[key]})
    data["actions"] = actions
    data.setdefault("sources", [])
    for action in actions:
        if action.get("type") == "create_document" and isinstance(action.get("document"), dict):
            document = action["document"]
            aliases = {"brief": "proposal", "project_brief": "proposal", "requirements": "srs", "risks": "risk_analysis"}
            document["type"] = aliases.get(document.get("type"), document.get("type", "general"))
            if document["type"] not in {"proposal", "srs", "scope", "user_stories", "risk_analysis", "test_plan", "general"}:
                document["type"] = "general"
        if action.get("type") == "create_tasks":
            for task in action.get("items") or []:
                if task.get("status") not in {"backlog", "todo", "in_progress", "review", "done"}:
                    task["status"] = "backlog"
                if task.get("priority") not in {"low", "medium", "high"}:
                    task["priority"] = "medium"
        if action.get("type") == "create_milestones":
            for milestone in action.get("items") or []:
                if milestone.get("status") not in {"not_started", "in_progress", "completed"}:
                    milestone["status"] = "not_started"
    return data


def _reply_from_raw(raw: str) -> str:
    try:
        data = _decode_json_payload(raw)
    except (json.JSONDecodeError, TypeError):
        return raw.strip()
    if isinstance(data, dict):
        for key in ("reply", "answer", "content"):
            value = data.get(key)
            if isinstance(value, str) and value.strip():
                return _reply_from_raw(value) if value.strip() != raw.strip() else value.strip()
        message = data.get("message")
        if isinstance(message, dict):
            content = message.get("content")
            if isinstance(content, str) and content.strip():
                return _reply_from_raw(content)
        return AI_ERROR_RESPONSE
    return str(data).strip() if not isinstance(data, (dict, list)) else AI_ERROR_RESPONSE


def clean_visible_reply(value: str) -> str:
    """Return user-facing text and never a structured Copilot envelope."""
    return _reply_from_raw(value).strip() or AI_ERROR_RESPONSE


def _mock_command(question: str) -> WorkspaceCommand:
    lowered = question.lower()
    if "timeline" in lowered:
        return WorkspaceCommand(intent="create_timeline", reply="I created a 4-week timeline.", actions=[{
            "type": "create_timeline_items",
            "items": [
                {"title": "Discovery and scope", "description": "Clarify the problem, users, scope, and success criteria.", "workstream": "Discovery", "start_week": 1, "end_week": 1},
                {"title": "Requirements and design", "description": "Document requirements and shape the solution.", "workstream": "Planning", "start_week": 2, "end_week": 2},
                {"title": "Execution preparation", "description": "Prepare prioritized work and delivery dependencies.", "workstream": "Delivery", "start_week": 3, "end_week": 3},
                {"title": "Review and launch readiness", "description": "Review the plan, risks, and launch criteria.", "workstream": "Launch", "start_week": 4, "end_week": 4},
            ],
        }])
    if "milestone" in lowered:
        return WorkspaceCommand(intent="create_milestones", reply="I created 3 project milestones.", actions=[{
            "type": "create_milestones",
            "items": [
                {"title": "Discovery complete", "description": "Problem, users, scope, and success criteria are validated.", "status": "completed"},
                {"title": "Solution plan approved", "description": "Requirements, risks, and delivery approach are aligned.", "status": "in_progress"},
                {"title": "Execution ready", "description": "Owners, tasks, dependencies, and timeline are ready for delivery.", "status": "not_started"},
            ],
        }])
    if "task" in lowered or "ticket" in lowered:
        return WorkspaceCommand(intent="create_tasks", reply="I created 5 tasks from the project idea.", actions=[{
            "type": "create_tasks",
            "items": [
                {"title": "Clarify project scope", "description": "Define the problem, audience, and desired outcome.", "status": "backlog", "priority": "high"},
                {"title": "Document core requirements", "description": "Capture the essential functional and non-functional requirements.", "status": "backlog", "priority": "high"},
                {"title": "Identify delivery risks", "description": "List major risks and practical mitigations.", "status": "backlog", "priority": "medium"},
                {"title": "Create milestone plan", "description": "Define measurable checkpoints for the project.", "status": "backlog", "priority": "medium"},
                {"title": "Review execution readiness", "description": "Confirm scope, owners, dependencies, and next actions.", "status": "backlog", "priority": "medium"},
            ],
        }])
    if "proposal" in lowered or "document" in lowered:
        return WorkspaceCommand(intent="create_document", reply="I created a project proposal document.", actions=[{
            "type": "create_document",
            "document": {"title": "Project Proposal", "type": "proposal", "content": "# Project Proposal\n\n## Overview\nA concise proposal generated in local mock mode.\n\n## Next Steps\n- Validate the problem\n- Confirm requirements\n- Prepare execution plan"},
        }])
    if "risk" in lowered:
        return WorkspaceCommand(intent="identify_risks", reply="## Key risks\n\n- **Scope ambiguity:** unclear boundaries can slow planning.\n- **User adoption:** assumptions should be validated early.\n- **Delivery dependencies:** identify external blockers before execution.")
    if "improve" in lowered:
        return WorkspaceCommand(intent="brainstorm", reply="## Ways to improve the idea\n\n1. Clarify the primary user and their most urgent problem.\n2. Define one measurable success outcome.\n3. Reduce the first release to the smallest valuable workflow.\n4. Validate assumptions before detailed execution planning.")
    if "what can you do" in lowered or "capabilit" in lowered:
        return WorkspaceCommand(intent="explain_capabilities", reply="## I can help you\n\n- Brainstorm and improve project ideas\n- Answer using grounded Project IQ context\n- Create documents, tasks, milestones, and timelines\n- Identify risks and planning gaps\n- Summarize project context and recommend next steps")
    return WorkspaceCommand(intent="general_project_planning", reply="Demo AI mode is active. I can help brainstorm, answer project questions, and create workspace assets.")


def _generate_raw_with_gemini(api_key: str, model: str, context: str, question: str) -> str:
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=model,
        contents=f"Project IQ context:\n{context}\n\nUser request:\n{question}",
        config=types.GenerateContentConfig(system_instruction=COMMAND_PROMPT, temperature=0.2, response_mime_type="application/json"),
    )
    if not response.text:
        raise ValueError("Gemini returned an empty response")
    return response.text.strip()


def _client_error_kind(exc: errors.ClientError) -> tuple[str, str]:
    code = getattr(exc, "status_code", getattr(exc, "code", None))
    message = str(exc).upper()
    if code == 429 or "RESOURCE_EXHAUSTED" in message:
        return "quota", QUOTA_RESPONSE
    if code in {401, 403} or "UNAUTHENTICATED" in message or "PERMISSION_DENIED" in message:
        return "authentication", AUTH_RESPONSE
    return "provider", AI_ERROR_RESPONSE


async def generate_copilot_result(context: str, question: str) -> CopilotResult:
    settings = get_settings()
    if settings.ai_mock_mode:
        command = _mock_command(question)
        return CopilotResult(reply=command.reply, command=command)
    if not settings.ai_api_key:
        logger.warning("AI request skipped: API key is not configured")
        return CopilotResult(reply=NOT_CONFIGURED_RESPONSE, error_kind="missing_api_key")
    if settings.ai_provider.strip().lower() != "gemini":
        logger.error("AI request skipped: unsupported provider configured")
        return CopilotResult(reply=AI_ERROR_RESPONSE, error_kind="provider")
    try:
        raw = await asyncio.to_thread(_generate_raw_with_gemini, settings.ai_api_key, settings.ai_model, context, question)
    except errors.ClientError as exc:
        kind, reply = _client_error_kind(exc)
        logger.warning("Gemini %s error; request was not retried", kind)
        return CopilotResult(reply=reply, error_kind=kind)
    except (httpx.TimeoutException, TimeoutError):
        logger.warning("Gemini request timed out; request was not retried")
        return CopilotResult(reply=TIMEOUT_RESPONSE, error_kind="timeout")
    except (httpx.NetworkError, errors.ServerError):
        logger.warning("Gemini provider/network failure; request was not retried")
        return CopilotResult(reply=AI_ERROR_RESPONSE, error_kind="network")
    except Exception:
        logger.exception("Unexpected Gemini failure; request was not retried")
        return CopilotResult(reply=AI_ERROR_RESPONSE, error_kind="unexpected")

    try:
        data = _decode_json_payload(raw)
        if not isinstance(data, dict):
            raise ValueError("Structured Copilot output must be an object")
        command = WorkspaceCommand.model_validate(_normalize_command_data(data))
        return CopilotResult(reply=command.reply, command=command)
    except (json.JSONDecodeError, TypeError, ValueError):
        logger.warning("Gemini returned invalid structured JSON; using response text without retry")
        return CopilotResult(reply=clean_visible_reply(raw), error_kind="invalid_json")
