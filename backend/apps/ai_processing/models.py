from django.conf import settings
from django.db import models


class AIProcessingLog(models.Model):
    class ProcessingStatus(models.TextChoices):
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ai_processing_logs",
    )
    note = models.ForeignKey(
        "notes.Note",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="processing_logs",
    )
    model_name = models.CharField(max_length=100)
    processing_status = models.CharField(
        max_length=20,
        choices=ProcessingStatus.choices,
    )
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.model_name} - {self.processing_status}"
