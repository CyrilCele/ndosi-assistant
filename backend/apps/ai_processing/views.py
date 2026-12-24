import logging

from django.db import transaction

from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai_processing.document_extraction import extract_document
from apps.ai_processing.processing import process_note
from apps.ai_processing.serializers import (
    ProcessNoteSerializer,
    UploadDocumentSerializer,
)
from apps.ai_processing.services import extract_note_content
from apps.notes.models import Note
from apps.notes.serializers import NoteSerializer


logger = logging.getLogger(__name__)


def processing_failure_response(exc, note, source_label):
    """Return a useful response without exposing internal exception details."""
    if getattr(exc, "code", None) == 503:
        return Response(
            {
                "error": (
                    "Ndosi received your content, but the AI service is "
                    "temporarily busy. Your note has been saved. "
                    "Please try analysing it again shortly."
                ),
                "code": "AI_TEMPORARILY_UNAVAILABLE",
                "note_id": note.id,
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    return Response(
        {
            "error": (
                f"{source_label} processing failed. "
                "Your content has been saved. You can try again."
            ),
            "code": "PROCESSING_FAILED",
            "note_id": note.id,
        },
        status=status.HTTP_502_BAD_GATEWAY,
    )


class ProcessNoteView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "ai_processing"
    def post(self, request):
        request_serializer = ProcessNoteSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        title = request_serializer.validated_data["title"]
        content = request_serializer.validated_data["original_content"]

        note = Note.objects.create(
            user=request.user,
            title=title,
            original_content=content,
            source_type=Note.SourceType.TEXT,
            source_filename="",
            processing_status=Note.ProcessingStatus.PROCESSING,
        )

        try:
            process_note(
                note=note,
                user=request.user,
                content=content,
                extractor=extract_note_content,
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
            logger.error(
                "Typed note processing failed for note_id=%s error_type=%s",
                note.id,
                type(exc).__name__,
            )

            return processing_failure_response(
                exc,
                note,
                "Note",
            )


class UploadDocumentView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "ai_processing"
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        request_serializer = UploadDocumentSerializer(data=request.data)
        request_serializer.is_valid(raise_exception=True)

        title = request_serializer.validated_data["title"]
        uploaded_file = request_serializer.validated_data["file"]

        # Validate and extract before creating a Note.
        filename, content = extract_document(uploaded_file)

        note = Note.objects.create(
            user=request.user,
            title=title,
            original_content=content,
            source_type=Note.SourceType.DOCUMENT,
            source_filename=filename,
            processing_status=Note.ProcessingStatus.PROCESSING,
        )

        try:
            process_note(
                note=note,
                user=request.user,
                content=content,
                extractor=extract_note_content,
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
            logger.error(
                "Document processing failed for note_id=%s error_type=%s",
                note.id,
                type(exc).__name__,
            )

            return processing_failure_response(
                exc,
                note,
                "Document",
            )



class RetryNoteProcessingView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "ai_processing"
    """
    Retry analysis using the extracted text already stored on a failed Note.
    The original uploaded binary file is not needed.
    """

    def post(self, request, pk):
        with transaction.atomic():
            note = (
                Note.objects.select_for_update()
                .filter(pk=pk, user=request.user)
                .first()
            )

            if note is None:
                return Response(
                    {"error": "Note not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if note.processing_status != Note.ProcessingStatus.FAILED:
                return Response(
                    {
                        "error": (
                            "Only notes with failed processing "
                            "can be retried."
                        )
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            note.processing_status = Note.ProcessingStatus.PROCESSING
            note.save(
                update_fields=["processing_status", "updated_at"]
            )

        try:
            process_note(
                note=note,
                user=request.user,
                content=note.original_content,
                extractor=extract_note_content,
            )

            return Response(
                {
                    "note": NoteSerializer(note).data,
                    "suggested_tasks": note.suggested_tasks,
                    "approval_required": True,
                },
                status=status.HTTP_200_OK,
            )

        except Exception as exc:
            logger.error(
                "Note retry failed for note_id=%s error_type=%s",
                note.id,
                type(exc).__name__,
            )

            return processing_failure_response(
                exc,
                note,
                "Note",
            )
