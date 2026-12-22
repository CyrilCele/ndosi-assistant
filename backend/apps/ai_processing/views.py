import logging
import re

from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from django.conf import settings

from apps.ai_processing.models import AIProcessingLog
from apps.ai_processing.serializers import ProcessNoteSerializer
from apps.ai_processing.services import extract_note_content
from apps.notes.models import Note
from apps.notes.serializers import NoteSerializer


logger = logging.getLogger(__name__)


def find_source_excerpt(source: str, excerpt: str) -> str | None:
    """Find an excerpt while allowing whitespace differences."""
    words = excerpt.split()

    if not words:
        return None

    pattern = r"\s+".join(re.escape(word) for word in words)
    match = re.search(pattern, source)

    return match.group(0) if match else None


class ProcessNoteView(APIView):
    def post(self, request):
        request_serializer = ProcessNoteSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        title = request_serializer.validated_data["title"]
        content = request_serializer.validated_data["original_content"]

        note = Note.objects.create(
            user=request.user,
            title=title,
            original_content=content,
            processing_status=Note.ProcessingStatus.PROCESSING,
        )

        try:
            result = extract_note_content(content)

            # Keep only suggestions with verifiable source excerpts.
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

                if task.owner and task.owner.casefold() not in content.casefold():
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
                user=request.user,
                note=note,
                model_name=settings.GEMINI_MODEL,
                processing_status=AIProcessingLog.ProcessingStatus.SUCCESS,
            )

            return Response(
                {
                    "note": NoteSerializer(note).data,
                    "suggested_tasks": note.suggested_tasks,
                    "approval_required": True,
                },
                status=status.HTTP_201_CREATED,
            )

        except Exception as exc:
            logger.exception(
                "Note processing failed for note_id=%s",
                note.id,
            )

            note.processing_status = Note.ProcessingStatus.FAILED
            note.save(update_fields=["processing_status", "updated_at"])

            AIProcessingLog.objects.create(
                user=request.user,
                note=note,
                model_name=settings.GEMINI_MODEL,
                processing_status=AIProcessingLog.ProcessingStatus.FAILED,
                error_message=str(exc)[:5000],
            )

            return Response(
                {
                    "error": "Note processing failed. Please try again.",
                    "note_id": note.id,
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )
