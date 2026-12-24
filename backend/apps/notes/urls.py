from django.urls import path

from apps.ai_processing.views import (
    ProcessNoteView,
    RetryNoteProcessingView,
    UploadDocumentView,
)

from .views import (
    ApproveNoteView,
    NoteCategoryDetailView,
    NoteCategoryListCreateView,
    NoteDetailView,
    NoteListCreateView,
    NoteProjectDetailView,
    NoteProjectListCreateView,
)

urlpatterns = [
    path("", NoteListCreateView.as_view(), name="notes-list"),

    path(
        "categories/",
        NoteCategoryListCreateView.as_view(),
        name="note-categories",
    ),
    path(
        "categories/<int:pk>/",
        NoteCategoryDetailView.as_view(),
        name="note-category-detail",
    ),
    path(
        "projects/",
        NoteProjectListCreateView.as_view(),
        name="note-projects",
    ),
    path(
        "projects/<int:pk>/",
        NoteProjectDetailView.as_view(),
        name="note-project-detail",
    ),

    path("process/", ProcessNoteView.as_view(), name="notes-process"),
    path("upload/", UploadDocumentView.as_view(), name="notes-upload"),
    path(
        "<int:pk>/retry/",
        RetryNoteProcessingView.as_view(),
        name="notes-retry",
    ),
    path(
        "<int:pk>/approve/",
        ApproveNoteView.as_view(),
        name="notes-approve",
    ),
    path("<int:pk>/", NoteDetailView.as_view(), name="notes-detail"),
]
