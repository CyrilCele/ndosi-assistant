from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.tasks.models import Task

from .models import Note, NoteCategory, NoteProject
from .serializers import (
    ApproveNoteSerializer,
    NoteCategorySerializer,
    NoteProjectSerializer,
    NoteSerializer,
)


class NoteCategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = NoteCategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return NoteCategory.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NoteCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = NoteCategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return NoteCategory.objects.filter(user=self.request.user)


class NoteProjectListCreateView(generics.ListCreateAPIView):
    serializer_class = NoteProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return NoteProject.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NoteProjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = NoteProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return NoteProject.objects.filter(user=self.request.user)


class NoteListCreateView(generics.ListCreateAPIView):
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Note.objects.filter(
            user=self.request.user
        ).select_related(
            "category",
            "project",
        ).prefetch_related(
            "related_notes",
        )

        params = self.request.query_params

        search = params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(original_content__icontains=search)
                | Q(summary__icontains=search)
            )

        category = params.get("category")
        if category:
            if not category.isdigit():
                return queryset.none()
            queryset = queryset.filter(category_id=int(category))

        project = params.get("project")
        if project:
            if not project.isdigit():
                return queryset.none()
            queryset = queryset.filter(project_id=int(project))

        source_type = params.get("source_type")
        if source_type:
            queryset = queryset.filter(source_type=source_type)

        processing_status = params.get("status")
        if processing_status:
            queryset = queryset.filter(
                processing_status=processing_status
            )

        ordering = params.get("ordering", "-created_at")
        allowed_ordering = {
            "created_at",
            "-created_at",
            "updated_at",
            "-updated_at",
            "title",
            "-title",
        }

        if ordering not in allowed_ordering:
            ordering = "-created_at"

        return queryset.order_by(ordering)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NoteDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Note.objects.filter(
            user=self.request.user
        ).select_related(
            "category",
            "project",
        ).prefetch_related(
            "related_notes",
        )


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

            note.suggested_tasks = [
                {
                    **suggestion,
                    "due_date": (
                        suggestion["due_date"].isoformat()
                        if hasattr(
                            suggestion.get("due_date"),
                            "isoformat",
                        )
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
