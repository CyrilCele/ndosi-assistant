from django.conf import settings
from django.db import models


class NoteCategory(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="note_categories",
    )
    name = models.CharField(max_length=80)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "note category"
        verbose_name_plural = "note categories"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"],
                name="unique_note_category_per_user",
            ),
        ]

    def __str__(self):
        return self.name


class NoteProject(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="note_projects",
    )
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"],
                name="unique_note_project_per_user",
            ),
        ]

    def __str__(self):
        return self.name


class Note(models.Model):
    class ProcessingStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        COMPLETED = "completed", "Completed"
        APPROVED = "approved", "Approved"
        FAILED = "failed", "Failed"

    class SourceType(models.TextChoices):
        TEXT = "text", "Typed text"
        DOCUMENT = "document", "Uploaded document"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notes",
    )
    title = models.CharField(max_length=255)
    original_content = models.TextField()

    source_type = models.CharField(
        max_length=20,
        choices=SourceType.choices,
        default=SourceType.TEXT,
    )
    source_filename = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    category = models.ForeignKey(
        NoteCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notes",
    )
    project = models.ForeignKey(
        NoteProject,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notes",
    )
    related_notes = models.ManyToManyField(
        "self",
        blank=True,
        symmetrical=True,
    )

    summary = models.TextField(blank=True)
    decisions = models.JSONField(default=list, blank=True)
    suggested_tasks = models.JSONField(default=list, blank=True)

    processing_status = models.CharField(
        max_length=20,
        choices=ProcessingStatus.choices,
        default=ProcessingStatus.PENDING,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
