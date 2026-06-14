"""Seed screenshot-friendly Project Brain demo data.

Run from the backend directory:
    python scripts/seed_demo_data.py
    python scripts/seed_demo_data.py --reset
"""

from __future__ import annotations

import argparse
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

BACKEND_ROOT = Path(__file__).resolve().parents[1]
os.chdir(BACKEND_ROOT)
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import app.models  # noqa: E402, F401
from app.db.database import Base, SessionLocal, engine  # noqa: E402
from app.models.chat import ChatMessage  # noqa: E402
from app.models.note import Note  # noqa: E402
from app.models.project import Project  # noqa: E402
from app.models.workspace import Document, Milestone, Task, TimelineItem  # noqa: E402


SHOWCASE_PROJECTS: list[dict[str, Any]] = [
    {
        "name": "Project Brain",
        "description": "An AI workspace that turns early software ideas into clear plans, durable project knowledge, and execution-ready assets.",
        "audience": "founders, product teams, and hackathon builders",
        "outcome": "move from a rough idea to an aligned, actionable project workspace",
        "features": [
            "Project-aware AI Copilot grounded in saved workspace context",
            "Rich notes and durable planning documents",
            "Tasks, milestones, and week-based timeline planning",
            "Transparent source notes beneath Copilot answers",
        ],
        "constraints": [
            "Copilot must remain grounded in the selected project's context",
            "Generated actions must create real, editable workspace records",
            "The V1 experience must stay fast and understandable without onboarding",
        ],
        "decisions": [
            "Use Next.js for the workspace UI and FastAPI for project-scoped APIs",
            "Store notes, documents, tasks, milestones, and timeline items in SQLite",
            "Use Gemini behind a provider-neutral AI service boundary",
        ],
        "tasks": [
            ("Validate Copilot grounding with mixed project context", "in_progress", "high"),
            ("Polish project overview empty states", "review", "medium"),
            ("Add export-ready project brief template", "todo", "medium"),
            ("Test mobile workspace navigation", "backlog", "low"),
            ("Complete end-to-end workspace smoke test", "done", "high"),
        ],
        "milestones": [
            ("V1 workspace foundation complete", "completed"),
            ("Copilot action workflows validated", "in_progress"),
            ("Demo-ready product experience", "not_started"),
        ],
        "timeline": [
            ("Product discovery and scope", "Product Strategy", 1, 1),
            ("Knowledge workspace foundation", "Platform", 1, 2),
            ("Copilot actions and grounding", "AI Experience", 2, 3),
            ("Demo polish and validation", "Launch Readiness", 4, 4),
        ],
    },
    {
        "name": "CocoChain",
        "description": "A trusted coconut supply-chain platform connecting farmers, processors, logistics partners, and buyers from harvest to market.",
        "audience": "coconut farmers, processors, exporters, logistics partners, and buyers",
        "outcome": "make every coconut shipment traceable, efficient, and commercially trustworthy",
        "features": [
            "Farmer and supplier onboarding with verified profiles",
            "Batch-level traceability from collection to final buyer",
            "Quality certification and transparent pricing records",
            "Logistics coordination, inventory visibility, and delivery alerts",
        ],
        "constraints": [
            "Rural connectivity may be intermittent during field collection",
            "Smallholder farmers need a simple mobile-first onboarding flow",
            "Quality data must be auditable across multiple supply-chain partners",
            "Adoption depends on clear commercial value for every participant",
        ],
        "decisions": [
            "Use QR-coded batch identities as the primary traceability mechanism",
            "Support offline-first collection workflows with later synchronization",
            "Keep certification records append-only and visible to authorized partners",
        ],
        "tasks": [
            ("Map farmer onboarding and verification workflow", "done", "high"),
            ("Define coconut batch traceability data model", "in_progress", "high"),
            ("Prototype buyer quality certificate view", "review", "medium"),
            ("Interview logistics partners on delivery handoffs", "todo", "medium"),
            ("Evaluate offline sync options for collection agents", "backlog", "high"),
        ],
        "milestones": [
            ("Supply-chain discovery complete", "completed"),
            ("Traceability prototype validated", "in_progress"),
            ("Pilot shipment ready", "not_started"),
        ],
        "timeline": [
            ("Farmer and buyer discovery", "Research", 1, 1),
            ("Traceability model and certification rules", "Product & Data", 1, 2),
            ("Collection and logistics prototype", "Platform Delivery", 2, 4),
            ("Pilot partner onboarding", "Commercial Operations", 4, 5),
        ],
    },
    {
        "name": "Tempora",
        "description": "A calm personal productivity and time-tracking app that helps people plan focused work and understand where their time goes.",
        "audience": "students, independent professionals, and knowledge workers",
        "outcome": "build sustainable focus habits with a clear picture of planned and actual time",
        "features": [
            "Flexible daily planning with focus blocks",
            "One-tap time tracking and interruption capture",
            "Weekly reflections with useful patterns instead of guilt",
            "Private, lightweight mobile-first experience",
        ],
        "constraints": [
            "Tracking must feel effortless enough for daily use",
            "Notifications should support focus without becoming distracting",
            "Personal productivity data must remain private by default",
        ],
        "decisions": [
            "Design around a mobile-first daily timeline",
            "Use local-first capture with optional encrypted synchronization",
            "Favor reflective summaries over competitive productivity scores",
        ],
        "tasks": [
            ("Finalize daily focus-block interaction", "in_progress", "high"),
            ("Test one-tap timer controls", "review", "medium"),
            ("Draft weekly reflection prompts", "todo", "medium"),
            ("Explore calendar import boundaries", "backlog", "low"),
            ("Complete initial user journey map", "done", "high"),
        ],
        "milestones": [
            ("Core experience defined", "completed"),
            ("Interactive mobile prototype", "in_progress"),
            ("Private beta ready", "not_started"),
        ],
        "timeline": [
            ("Routine and pain-point research", "User Research", 1, 1),
            ("Daily planning experience", "Product Design", 1, 2),
            ("Timer and reflection prototype", "Mobile Build", 2, 4),
            ("Private beta validation", "Beta Operations", 5, 6),
        ],
    },
    {
        "name": "SkillBridge AI",
        "description": "An AI-powered learning path generator that helps students connect career goals with practical skills, projects, and trusted resources.",
        "audience": "students, career switchers, educators, and training providers",
        "outcome": "turn a career goal into a credible, adaptive, project-based learning journey",
        "features": [
            "Goal and current-skill assessment",
            "Adaptive learning paths with measurable checkpoints",
            "Portfolio project recommendations tied to target roles",
            "Progress reflection and mentor-ready summaries",
        ],
        "constraints": [
            "Recommendations must be transparent and avoid overstating career outcomes",
            "Learning resources vary widely in quality and accessibility",
            "Student motivation and available study time change week to week",
        ],
        "decisions": [
            "Ground paths in explicit target-role competency maps",
            "Use project evidence as the primary measure of applied progress",
            "Let learners adjust weekly time availability without restarting a path",
        ],
        "tasks": [
            ("Define junior data analyst competency map", "done", "high"),
            ("Design learner goal assessment", "in_progress", "high"),
            ("Review first resource quality rubric", "review", "medium"),
            ("Prototype adaptive weekly path updates", "todo", "high"),
            ("Explore educator cohort dashboard", "backlog", "low"),
        ],
        "milestones": [
            ("Competency framework complete", "completed"),
            ("Learning path prototype validated", "in_progress"),
            ("Student pilot launched", "not_started"),
        ],
        "timeline": [
            ("Learner and educator interviews", "Discovery", 1, 1),
            ("Competency and resource framework", "Learning Design", 1, 3),
            ("Adaptive path prototype", "AI Product", 3, 5),
            ("Student pilot and feedback", "Pilot Operations", 6, 7),
        ],
    },
    {
        "name": "HealthDesk",
        "description": "A patient support and appointment management platform that helps clinics coordinate care with less administrative friction.",
        "audience": "clinic staff, healthcare providers, patients, and caregivers",
        "outcome": "make appointment coordination and patient support clear, timely, and dependable",
        "features": [
            "Patient-friendly appointment booking and reminders",
            "Clinic queue and schedule coordination",
            "Structured support requests with clear ownership",
            "Operational dashboards for common service bottlenecks",
        ],
        "constraints": [
            "Patient information requires strict privacy and access controls",
            "Urgent clinical concerns must never be handled as ordinary support tickets",
            "Clinic workflows differ across specialties and locations",
            "The interface must remain accessible for a broad patient population",
        ],
        "decisions": [
            "Keep clinical decisions outside the platform's automated workflows",
            "Use role-based access and auditable activity logs",
            "Design escalation rules with clinic staff before automation",
        ],
        "tasks": [
            ("Document appointment rescheduling workflow", "done", "medium"),
            ("Define urgent-support escalation boundaries", "in_progress", "high"),
            ("Review patient reminder content", "review", "medium"),
            ("Prototype clinic queue overview", "todo", "high"),
            ("Assess accessibility requirements", "backlog", "high"),
        ],
        "milestones": [
            ("Clinic workflow discovery complete", "completed"),
            ("Patient support prototype reviewed", "in_progress"),
            ("Controlled clinic pilot ready", "not_started"),
        ],
        "timeline": [
            ("Clinic workflow discovery", "Service Design", 1, 2),
            ("Privacy and escalation requirements", "Safety & Compliance", 1, 3),
            ("Scheduling and support prototype", "Platform Delivery", 3, 5),
            ("Controlled clinic pilot", "Pilot Operations", 6, 7),
        ],
    },
]

DEMO_PROJECT_NAMES = {project["name"] for project in SHOWCASE_PROJECTS}


def proposal_content(spec: dict[str, Any]) -> str:
    features = "\n".join(f"- **{feature}**" for feature in spec["features"])
    return f"""# {spec["name"]} Project Proposal

## Product vision

{spec["description"]}

## Primary users

{spec["audience"].capitalize()}.

## Desired outcome

The product should help users **{spec["outcome"]}**.

## Core capabilities

{features}

## Success criteria

1. Users can complete the core workflow without specialist training.
2. The team can measure adoption and workflow completion using real product data.
3. Early pilot users describe the product as clear, useful, and trustworthy.
"""


def scope_content(spec: dict[str, Any]) -> str:
    features = "\n".join(f"- {feature}" for feature in spec["features"])
    constraints = "\n".join(f"- {constraint}" for constraint in spec["constraints"])
    return f"""# {spec["name"]} Scope Document

## In scope

{features}

## Product constraints

{constraints}

## Delivery approach

1. Validate the highest-risk workflow with representative users.
2. Build a focused prototype around the validated workflow.
3. Measure pilot results before expanding the product surface.

## Out of scope for the first release

- Broad enterprise customization
- Complex marketplace or payment functionality
- Features without a validated user need
"""


def note_rows(spec: dict[str, Any]) -> list[dict[str, str]]:
    feature_list = "\n".join(f"- {feature}" for feature in spec["features"])
    risk_list = "\n".join(f"- {constraint}" for constraint in spec["constraints"])
    decision_list = "\n".join(f"- **Decision:** {decision}" for decision in spec["decisions"])
    return [
        {
            "title": "Project brief",
            "content": f"""## Why this project matters

{spec["description"]}

### Audience
{spec["audience"].capitalize()}.

### Core experience
{feature_list}
""",
        },
        {
            "title": "Risks and constraints",
            "content": f"""## Key constraints

{risk_list}

### Working principle
Validate the riskiest assumptions with real users before expanding scope.
""",
        },
        {
            "title": "Technical decisions",
            "content": f"""## Current decisions

{decision_list}

These decisions are intended to keep the first release focused and testable.
""",
        },
    ]


def document_rows(spec: dict[str, Any]) -> list[dict[str, str]]:
    return [
        {"title": "Project Proposal", "type": "proposal", "content": proposal_content(spec)},
        {"title": "Scope and Delivery Plan", "type": "scope", "content": scope_content(spec)},
    ]


def task_rows(spec: dict[str, Any], project_index: int) -> list[dict[str, Any]]:
    base_date = date.today() + timedelta(days=project_index * 2)
    return [
        {
            "title": title,
            "description": f"Move the {spec['name']} project forward by completing this focused piece of work.",
            "status": status,
            "priority": priority,
            "due_date": base_date + timedelta(days=7 + index * 3),
        }
        for index, (title, status, priority) in enumerate(spec["tasks"])
    ]


def milestone_rows(spec: dict[str, Any], project_index: int) -> list[dict[str, Any]]:
    base_date = date.today() + timedelta(days=project_index * 3)
    return [
        {
            "title": title,
            "description": f"A meaningful delivery checkpoint for {spec['name']}.",
            "status": status,
            "due_date": base_date + timedelta(days=14 + index * 14),
        }
        for index, (title, status) in enumerate(spec["milestones"])
    ]


def timeline_rows(spec: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        {
            "title": title,
            "description": f"{title} for the {spec['name']} delivery plan.",
            "workstream": workstream,
            "start_week": start_week,
            "end_week": end_week,
        }
        for title, workstream, start_week, end_week in spec["timeline"]
    ]


def ensure_project(db: Session, spec: dict[str, Any], project_index: int) -> tuple[Project, bool]:
    project = db.scalar(select(Project).where(Project.name == spec["name"]))
    created = project is None
    if project is None:
        timestamp = datetime.now() - timedelta(days=project_index * 3 + 1)
        project = Project(
            name=spec["name"],
            description=spec["description"],
            created_at=timestamp,
            updated_at=timestamp + timedelta(days=project_index + 1),
        )
        db.add(project)
        db.flush()
    else:
        project.description = spec["description"]
    return project, created


def ensure_titled_rows(
    db: Session,
    model: type[Note] | type[Document] | type[Task] | type[Milestone] | type[TimelineItem],
    project_id: int,
    rows: list[dict[str, Any]],
) -> int:
    existing_titles = set(
        db.scalars(select(model.title).where(model.project_id == project_id))
    )
    created = 0
    for row in rows:
        if row["title"] in existing_titles:
            continue
        db.add(model(project_id=project_id, **row))
        existing_titles.add(row["title"])
        created += 1
    return created


def ensure_chat_history(db: Session, project: Project, source_note_id: int | None) -> int:
    messages = [
        (
            "user",
            "Summarize this project and recommend the most useful next step.",
            None,
        ),
        (
            "assistant",
            f"""## {project.name} summary

{project.description}

### Recommended next step

Validate the highest-risk workflow with representative users, then turn the findings into a focused pilot plan.

- Keep the first release narrow
- Measure a real user outcome
- Capture decisions in the workspace as they change
""",
            [source_note_id] if source_note_id else None,
        ),
        (
            "user",
            "What should the team focus on this week?",
            None,
        ),
        (
            "assistant",
            """### This week's focus

1. Complete the active high-priority task.
2. Resolve any open assumptions that could change product scope.
3. Review the next milestone and confirm the owner and evidence of completion.
""",
            [source_note_id] if source_note_id else None,
        ),
    ]
    existing = set(
        db.execute(
            select(ChatMessage.role, ChatMessage.content).where(
                ChatMessage.project_id == project.id
            )
        ).all()
    )
    created = 0
    for role, content, sources in messages:
        if (role, content) in existing:
            continue
        db.add(
            ChatMessage(
                project_id=project.id,
                role=role,
                content=content,
                sources=sources,
            )
        )
        created += 1
    return created


def polish_cocochain_legacy_rows(db: Session, project: Project) -> None:
    placeholder_task = db.scalar(
        select(Task).where(Task.project_id == project.id, Task.title == "test")
    )
    if placeholder_task:
        placeholder_task.title = "Validate supplier onboarding workflow"
        placeholder_task.description = "Confirm the onboarding flow is clear for farmers and collection agents."
        placeholder_task.priority = "high"
        placeholder_task.status = "todo"

    timeline_updates = {
        "funding": ("Funding and partner readiness", "Commercial Operations"),
        "discovery and scope": ("Discovery and scope", "Product Strategy"),
    }
    for old_title, (new_title, workstream) in timeline_updates.items():
        item = db.scalar(
            select(TimelineItem).where(
                TimelineItem.project_id == project.id,
                TimelineItem.title == old_title,
            )
        )
        if item:
            item.title = new_title
            item.workstream = workstream


def seed_demo_data(db: Session) -> dict[str, int]:
    totals = {
        "projects": 0,
        "notes": 0,
        "documents": 0,
        "tasks": 0,
        "milestones": 0,
        "timeline_items": 0,
        "chat_messages": 0,
    }
    for project_index, spec in enumerate(SHOWCASE_PROJECTS):
        project, created = ensure_project(db, spec, project_index)
        totals["projects"] += int(created)
        if project.name == "CocoChain":
            polish_cocochain_legacy_rows(db, project)

        totals["notes"] += ensure_titled_rows(db, Note, project.id, note_rows(spec))
        totals["documents"] += ensure_titled_rows(db, Document, project.id, document_rows(spec))
        totals["tasks"] += ensure_titled_rows(db, Task, project.id, task_rows(spec, project_index))
        totals["milestones"] += ensure_titled_rows(db, Milestone, project.id, milestone_rows(spec, project_index))
        totals["timeline_items"] += ensure_titled_rows(db, TimelineItem, project.id, timeline_rows(spec))
        db.flush()

        source_note = db.scalar(
            select(Note).where(Note.project_id == project.id, Note.title == "Project brief")
        )
        totals["chat_messages"] += ensure_chat_history(
            db, project, source_note.id if source_note else None
        )

    db.commit()
    return totals


def reset_demo_data(db: Session) -> int:
    projects = list(
        db.scalars(select(Project).where(Project.name.in_(DEMO_PROJECT_NAMES)))
    )
    for project in projects:
        db.delete(project)
    db.commit()
    return len(projects)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Seed realistic Project Brain demo data.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete only the five named demo projects before reseeding them.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        removed = reset_demo_data(db) if args.reset else 0
        totals = seed_demo_data(db)

    created = ", ".join(f"{label.replace('_', ' ')}: {count}" for label, count in totals.items())
    reset_message = f" Reset {removed} demo project(s)." if args.reset else ""
    print(f"Demo seed complete.{reset_message} Added {created}.")


if __name__ == "__main__":
    main()
