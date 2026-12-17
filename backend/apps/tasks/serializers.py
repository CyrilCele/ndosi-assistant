from rest_framework import serializers

from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = [
            "id",
            "note",
            "title",
            "description",
            "owner",
            "due_date",
            "priority",
            "status",
            "source_excerpt",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_note(self, note):
        if note is not None and note.user_id != self.context["request"].user.id:
            raise serializers.ValidationError(
                "You cannot attach a task to another user's note."
            )
        return note
