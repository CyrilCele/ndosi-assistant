
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.tasks.models import Task

from .models import Note
from .serializers import (
    ApproveNoteSerializer,
    NoteSerializer,
)


class NoteListCreateView(generics.ListCreateAPIView):
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Note.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NoteDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Note.objects.filter(user=self.request.user)


class ApproveNoteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            note = get_object_or_404(
                Note.objects.select_for_update(),
                pk=pk,
                user=request.user,
            )

            if note.processing_status != Note.ProcessingStatus.COMPLETED:
                return Response(
                    {
                        "error": "This note cannot be approved. "
                        "It may already be approved or not yet processed."
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            serializer = ApproveNoteSerializer(
                data=request.data,
                context={"note": note},
            )
            serializer.is_valid(raise_exception=True)

            suggested_tasks = serializer.validated_data.get(
                "suggested_tasks",
                note.suggested_tasks,
            )

            created_tasks = []

            for suggestion in suggested_tasks:
                task = Task.objects.create(
                    user=request.user,
                    note=note,
                    title=suggestion["title"],
                    description=suggestion.get("description", ""),
                    owner=suggestion.get("owner") or "",
                    due_date=suggestion.get("due_date"),
                    priority=suggestion.get(
                        "priority",
                        Task.Priority.MEDIUM,
                    ),
                    source_excerpt=suggestion["source_excerpt"],
                )
                created_tasks.append(task)

            # Keep dates JSON-safe when persisting suggestions.
            note.suggested_tasks = [
                {
                    **suggestion,
                    "due_date": (
                        suggestion["due_date"].isoformat()
                        if hasattr(suggestion.get("due_date"), "isoformat")
                        else suggestion.get("due_date")
                    ),
                }
                for suggestion in suggested_tasks
            ]
            note.processing_status = Note.ProcessingStatus.APPROVED
            note.save(
                update_fields=[
                    "suggested_tasks",
                    "processing_status",
                    "updated_at",
                ]
            )

        return Response(
            {
                "message": "Note approved successfully.",
                "note_id": note.id,
                "created_task_count": len(created_tasks),
                "created_task_ids": [
                    task.id for task in created_tasks
                ],
                "processing_status": note.processing_status,
            },
            status=status.HTTP_201_CREATED,
        )
