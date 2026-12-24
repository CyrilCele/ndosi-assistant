from rest_framework import serializers

from apps.tasks.models import Task
from .models import Note


class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        fields = [
            "id",
            "title",
            "original_content",
            "source_type",
            "source_filename",
            "summary",
            "decisions",
            "suggested_tasks",
            "processing_status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "source_type",
            "source_filename",
            "summary",
            "decisions",
            "suggested_tasks",
            "processing_status",
            "created_at",
            "updated_at",
        ]

class SuggestedTaskApprovalSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    description = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
    )
    owner = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        default=None,
    )
    due_date = serializers.DateField(
        required=False,
        allow_null=True,
        default=None,
    )
    priority = serializers.ChoiceField(
        choices=Task.Priority.choices,
        default=Task.Priority.MEDIUM,
    )
    source_excerpt = serializers.CharField(min_length=1)


class ApproveNoteSerializer(serializers.Serializer):
    suggested_tasks = SuggestedTaskApprovalSerializer(
        many=True,
        required=False,
    )

    def validate_suggested_tasks(self, tasks):
        note = self.context["note"]

        for task in tasks:
            if task["source_excerpt"] not in note.original_content:
                raise serializers.ValidationError(
                    "Every task must have a verifiable source excerpt."
                )

        return tasks
