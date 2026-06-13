from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.projects import get_project_or_404
from app.db.database import get_db
from app.models.note import Note
from app.schemas.note import NoteCreate, NoteRead, NoteUpdate

router = APIRouter(prefix="/projects/{project_id}/notes", tags=["notes"])


def get_note_or_404(project_id: int, note_id: int, db: Session) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.project_id == project_id))
    if note is None:
        raise HTTPException(status_code=404, detail="Note not found in this project")
    return note


@router.post("", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def create_note(
    project_id: int, payload: NoteCreate, db: Session = Depends(get_db)
) -> Note:
    get_project_or_404(project_id, db)
    note = Note(project_id=project_id, **payload.model_dump())
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get("", response_model=list[NoteRead])
def list_notes(project_id: int, db: Session = Depends(get_db)) -> list[Note]:
    get_project_or_404(project_id, db)
    return list(
        db.scalars(
            select(Note)
            .where(Note.project_id == project_id)
            .order_by(Note.created_at.desc(), Note.id.desc())
        )
    )


@router.get("/{note_id}", response_model=NoteRead)
def get_note(project_id: int, note_id: int, db: Session = Depends(get_db)) -> Note:
    get_project_or_404(project_id, db)
    return get_note_or_404(project_id, note_id, db)


@router.put("/{note_id}", response_model=NoteRead)
def update_note(
    project_id: int, note_id: int, payload: NoteUpdate, db: Session = Depends(get_db)
) -> Note:
    get_project_or_404(project_id, db)
    note = get_note_or_404(project_id, note_id, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(note, field, value)
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(project_id: int, note_id: int, db: Session = Depends(get_db)) -> Response:
    get_project_or_404(project_id, db)
    note = get_note_or_404(project_id, note_id, db)
    db.delete(note)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
