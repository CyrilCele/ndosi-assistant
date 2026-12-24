from django.conf import settings
from django.db import models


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
