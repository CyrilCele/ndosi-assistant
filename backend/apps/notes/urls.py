from django.urls import path

from apps.ai_processing.views import (
    ProcessNoteView,
    RetryNoteProcessingView,
    UploadDocumentView,
)

from .views import (
    ApproveNoteView,
    NoteDetailView,
    NoteListCreateView,
)

urlpatterns = [
    path("", NoteListCreateView.as_view(), name="notes-list"),
    path("process/", ProcessNoteView.as_view(), name="notes-process"),
    path("upload/", UploadDocumentView.as_view(), name="notes-upload"),
    path("<int:pk>/retry/", RetryNoteProcessingView.as_view(), name="notes-retry"),
    path("<int:pk>/approve/", ApproveNoteView.as_view(), name="notes-approve"),
    path("<int:pk>/", NoteDetailView.as_view(), name="notes-detail"),
]
