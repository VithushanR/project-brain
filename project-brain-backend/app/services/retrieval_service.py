from app.models.note import Note
from app.utils.text import normalize_words


def retrieve_relevant_notes(question: str, notes: list[Note], limit: int = 3) -> list[Note]:
    question_words = normalize_words(question)
    if not question_words:
        return []

    scored_notes: list[tuple[int, Note]] = []
    for note in notes:
        note_words = normalize_words(f"{note.title or ''} {note.content}")
        score = len(question_words & note_words)
        if score > 0:
            scored_notes.append((score, note))

    scored_notes.sort(key=lambda item: (-item[0], item[1].id))
    return [note for _, note in scored_notes[:limit]]
