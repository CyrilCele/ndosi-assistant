from rest_framework import serializers

from .models import Note


class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        fields = [
            "id",
            "title",
            "original_content",
            "summary",
            "decisions",
            "processing_status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "summary",
            "decisions",
            "processing_status",
            "created_at",
            "updated_at",
        ]
