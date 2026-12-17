from django.db.models import Count, Q
from django.utils import timezone

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.notes.models import Note
from apps.tasks.models import Task


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.localdate()

        notes = Note.objects.filter(user=user)
        tasks = Task.objects.filter(user=user)

        task_counts = tasks.aggregate(
            total=Count("id"),
            todo=Count("id", filter=Q(status=Task.Status.TODO)),
            in_progress=Count(
                "id",
                filter=Q(status=Task.Status.IN_PROGRESS),
            ),
            done=Count("id", filter=Q(status=Task.Status.DONE)),
        )

        upcoming_tasks = tasks.filter(
            due_date__gte=today,
        ).exclude(
            status=Task.Status.DONE,
        ).order_by("due_date", "-created_at")[:5]

        recent_notes = notes.order_by("-created_at")[:5]

        recent_tasks = tasks.order_by("-updated_at")[:5]

        def serialize_task(task):
            return {
                "id": task.id,
                "title": task.title,
                "description": task.description,
                "owner": task.owner,
                "due_date": task.due_date,
                "priority": task.priority,
                "status": task.status,
                "updated_at": task.updated_at,
            }

        return Response({
            "statistics": {
                "total_notes": notes.count(),
                "total_tasks": task_counts["total"],
                "tasks_todo": task_counts["todo"],
                "tasks_in_progress": task_counts["in_progress"],
                "tasks_done": task_counts["done"],
            },
            "upcoming_tasks": [
                serialize_task(task) for task in upcoming_tasks
            ],
            "recent_notes": [
                {
                    "id": note.id,
                    "title": note.title,
                    "summary": note.summary,
                    "processing_status": note.processing_status,
                    "created_at": note.created_at,
                }
                for note in recent_notes
            ],
            "recent_tasks": [
                serialize_task(task) for task in recent_tasks
            ],
        })
