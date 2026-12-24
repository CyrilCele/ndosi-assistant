from rest_framework import serializers

from apps.tasks.models import Task
from .models import Note, NoteCategory, NoteProject


class NoteCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = NoteCategory
        fields = ["id", "name", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        user = self.context["request"].user
        queryset = NoteCategory.objects.filter(
            user=user,
            name__iexact=value.strip(),
        )
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "You already have a category with this name."
            )
        return value.strip()


class NoteProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = NoteProject
        fields = ["id", "name", "description", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        user = self.context["request"].user
        queryset = NoteProject.objects.filter(
            user=user,
            name__iexact=value.strip(),
        )
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "You already have a project with this name."
            )
        return value.strip()


class NoteSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=NoteCategory.objects.none(),
        required=False,
        allow_null=True,
    )
    project = serializers.PrimaryKeyRelatedField(
        queryset=NoteProject.objects.none(),
        required=False,
        allow_null=True,
    )
    related_notes = serializers.PrimaryKeyRelatedField(
        queryset=Note.objects.all(),
        many=True,
        required=False,
    )
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
        default=None,
    )
    project_name = serializers.CharField(
        source="project.name",
        read_only=True,
        default=None,
    )

    class Meta:
        model = Note
        fields = [
            "id",
            "title",
            "original_content",
            "source_type",
            "source_filename",
            "category",
            "category_name",
            "project",
            "project_name",
            "related_notes",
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

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")
        if request is not None:
            user = request.user
            self.fields["category"].queryset = NoteCategory.objects.filter(
                user=user
            )
            self.fields["project"].queryset = NoteProject.objects.filter(
                user=user
            )
    def validate_related_notes(self, notes):
        request = self.context.get("request")
        owner_id = (
            self.instance.user_id
            if isinstance(self.instance, Note)
            else request.user.pk if request is not None else None
        )

        if any(note.user_id != owner_id for note in notes):
            raise serializers.ValidationError(
                "You can only link notes that belong to your account."
            )

        if isinstance(self.instance, Note) and any(
            note.pk == self.instance.pk for note in notes
        ):
            raise serializers.ValidationError(
                "A note cannot be linked to itself."
            )

        return notes

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")

        if request is not None and request.user.is_authenticated:
            data["related_notes"] = list(
                instance.related_notes.filter(
                    user=request.user
                ).values_list("pk", flat=True)
            )

        return data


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
