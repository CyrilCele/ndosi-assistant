from django.urls import path

from apps.ai_processing.views import ProcessNoteView

from .views import (
    ApproveNoteView,
    NoteDetailView,
    NoteListCreateView,
)

urlpatterns = [
    path("", NoteListCreateView.as_view(), name="notes-list"),
    path("process/", ProcessNoteView.as_view(), name="notes-process"),
    path("<int:pk>/approve/", ApproveNoteView.as_view(), name="notes-approve"),
    path("<int:pk>/", NoteDetailView.as_view(), name="notes-detail"),
]
