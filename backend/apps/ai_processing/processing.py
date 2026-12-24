import logging
import re
from collections.abc import Callable

from django.conf import settings

from apps.ai_processing.models import AIProcessingLog
from apps.notes.models import Note
from apps.ai_processing.schemas import AIExtractionResult


logger = logging.getLogger(__name__)


def find_source_excerpt(source: str, excerpt: str) -> str | None:
    """Find an excerpt while allowing whitespace differences."""
    words = excerpt.split()

    if not words:
        return None

    pattern = r"\s+".join(re.escape(word) for word in words)
    match = re.search(pattern, source)

    return match.group(0) if match else None


def process_note(
    note: Note,
    user,
    content: str,
    extractor: Callable[[str], AIExtractionResult],
) -> Note:
    """
    Process an existing Note using the shared AI extraction pipeline.

    The caller creates the Note first. This function handles extraction,
    validation, persistence and processing logs.
    """
    try:
        result = extractor(content)

        verified_tasks = []

        for task in result.suggested_tasks:
            matched_excerpt = find_source_excerpt(
                content,
                task.source_excerpt,
            )

            if matched_excerpt is None:
                logger.warning(
                    "Discarding task with unverifiable source excerpt "
                    "for note_id=%s",
                    note.id,
                )
                continue

            task.source_excerpt = matched_excerpt

            if task.owner and not re.search(
                rf"(?<!\w){re.escape(task.owner)}(?!\w)",
                matched_excerpt,
                flags=re.IGNORECASE,
            ):
                task.owner = None

            verified_tasks.append(task)

        note.summary = result.summary
        note.decisions = result.decisions
        note.suggested_tasks = [
            task.model_dump(mode="json")
            for task in verified_tasks
        ]
        note.processing_status = Note.ProcessingStatus.COMPLETED

        note.save(
            update_fields=[
                "summary",
                "decisions",
                "suggested_tasks",
                "processing_status",
                "updated_at",
            ]
        )

        AIProcessingLog.objects.create(
            user=user,
            note=note,
            model_name=settings.GEMINI_MODEL,
            processing_status=AIProcessingLog.ProcessingStatus.SUCCESS,
        )

        return note

    except Exception as exc:
        logger.error(
            "Note processing failed for note_id=%s error_type=%s",
            note.id,
            type(exc).__name__,
        )

        note.processing_status = Note.ProcessingStatus.FAILED
        note.save(update_fields=["processing_status", "updated_at"])

        AIProcessingLog.objects.create(
            user=user,
            note=note,
            model_name=settings.GEMINI_MODEL,
            processing_status=AIProcessingLog.ProcessingStatus.FAILED,
            error_message="Processing failed. Please retry.",
        )

        raise
