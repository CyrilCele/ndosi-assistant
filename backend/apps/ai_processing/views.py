import logging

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

            # Reject AI-generated excerpts that cannot be traced
            # to the original source.
            for task in result.suggested_tasks:
                if task.source_excerpt not in content:
                    raise ValueError(
                        "AI returned a task with an unverifiable source excerpt."
                    )

            # Never retain an owner that cannot be found in the source.
            for task in result.suggested_tasks:
                if task.owner and task.owner.casefold() not in content.casefold():
                    task.owner = None

            note.summary = result.summary
            note.decisions = result.decisions
            note.suggested_tasks = [
                task.model_dump(mode="json")
                for task in result.suggested_tasks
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
