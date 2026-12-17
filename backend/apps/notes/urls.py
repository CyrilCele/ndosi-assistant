from django.urls import path

from .views import NoteDetailView, NoteListCreateView

urlpatterns = [
    path("", NoteListCreateView.as_view(), name="notes-list"),
    path("<int:pk>/", NoteDetailView.as_view(), name="notes-detail"),
]
