from typing import Any, Type

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.projects import get_project_or_404
from app.db.database import get_db
from app.models.workspace import Document, Milestone, Task, TimelineItem
from app.schemas.workspace import (
    DocumentCreate, DocumentRead, DocumentUpdate, MilestoneCreate, MilestoneRead,
    MilestoneUpdate, TaskCreate, TaskRead, TaskUpdate, TimelineItemCreate,
    TimelineItemRead, TimelineItemUpdate,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["workspace"])


def scoped_or_404(db: Session, model: Type[Any], project_id: int, item_id: int, label: str):
    item = db.scalar(select(model).where(model.id == item_id, model.project_id == project_id))
    if item is None:
        raise HTTPException(status_code=404, detail=f"{label} not found in this project")
    return item


def create_item(db: Session, model: Type[Any], project_id: int, payload: BaseModel):
    get_project_or_404(project_id, db)
    item = model(project_id=project_id, **payload.model_dump())
    db.add(item); db.commit(); db.refresh(item)
    return item


def list_items(db: Session, model: Type[Any], project_id: int):
    get_project_or_404(project_id, db)
    return list(db.scalars(select(model).where(model.project_id == project_id).order_by(model.created_at.desc(), model.id.desc())))


def update_item(db: Session, model: Type[Any], project_id: int, item_id: int, payload: BaseModel, label: str):
    get_project_or_404(project_id, db)
    item = scoped_or_404(db, model, project_id, item_id, label)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit(); db.refresh(item)
    return item


def delete_item(db: Session, model: Type[Any], project_id: int, item_id: int, label: str):
    get_project_or_404(project_id, db)
    item = scoped_or_404(db, model, project_id, item_id, label)
    db.delete(item); db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/documents", response_model=DocumentRead, status_code=201)
def create_document(project_id: int, payload: DocumentCreate, db: Session = Depends(get_db)): return create_item(db, Document, project_id, payload)
@router.get("/documents", response_model=list[DocumentRead])
def list_documents(project_id: int, db: Session = Depends(get_db)): return list_items(db, Document, project_id)
@router.get("/documents/{item_id}", response_model=DocumentRead)
def get_document(project_id: int, item_id: int, db: Session = Depends(get_db)): return scoped_or_404(db, Document, project_id, item_id, "Document")
@router.put("/documents/{item_id}", response_model=DocumentRead)
def update_document(project_id: int, item_id: int, payload: DocumentUpdate, db: Session = Depends(get_db)): return update_item(db, Document, project_id, item_id, payload, "Document")
@router.delete("/documents/{item_id}", status_code=204)
def delete_document(project_id: int, item_id: int, db: Session = Depends(get_db)): return delete_item(db, Document, project_id, item_id, "Document")

@router.post("/tasks", response_model=TaskRead, status_code=201)
def create_task(project_id: int, payload: TaskCreate, db: Session = Depends(get_db)): return create_item(db, Task, project_id, payload)
@router.get("/tasks", response_model=list[TaskRead])
def list_tasks(project_id: int, db: Session = Depends(get_db)): return list_items(db, Task, project_id)
@router.put("/tasks/{item_id}", response_model=TaskRead)
def update_task(project_id: int, item_id: int, payload: TaskUpdate, db: Session = Depends(get_db)): return update_item(db, Task, project_id, item_id, payload, "Task")
@router.delete("/tasks/{item_id}", status_code=204)
def delete_task(project_id: int, item_id: int, db: Session = Depends(get_db)): return delete_item(db, Task, project_id, item_id, "Task")

@router.post("/milestones", response_model=MilestoneRead, status_code=201)
def create_milestone(project_id: int, payload: MilestoneCreate, db: Session = Depends(get_db)): return create_item(db, Milestone, project_id, payload)
@router.get("/milestones", response_model=list[MilestoneRead])
def list_milestones(project_id: int, db: Session = Depends(get_db)): return list_items(db, Milestone, project_id)
@router.put("/milestones/{item_id}", response_model=MilestoneRead)
def update_milestone(project_id: int, item_id: int, payload: MilestoneUpdate, db: Session = Depends(get_db)): return update_item(db, Milestone, project_id, item_id, payload, "Milestone")
@router.delete("/milestones/{item_id}", status_code=204)
def delete_milestone(project_id: int, item_id: int, db: Session = Depends(get_db)): return delete_item(db, Milestone, project_id, item_id, "Milestone")

@router.post("/timeline-items", response_model=TimelineItemRead, status_code=201)
def create_timeline(project_id: int, payload: TimelineItemCreate, db: Session = Depends(get_db)): return create_item(db, TimelineItem, project_id, payload)
@router.get("/timeline-items", response_model=list[TimelineItemRead])
def list_timeline(project_id: int, db: Session = Depends(get_db)): return list_items(db, TimelineItem, project_id)
@router.put("/timeline-items/{item_id}", response_model=TimelineItemRead)
def update_timeline(project_id: int, item_id: int, payload: TimelineItemUpdate, db: Session = Depends(get_db)): return update_item(db, TimelineItem, project_id, item_id, payload, "Timeline item")
@router.delete("/timeline-items/{item_id}", status_code=204)
def delete_timeline(project_id: int, item_id: int, db: Session = Depends(get_db)): return delete_item(db, TimelineItem, project_id, item_id, "Timeline item")
