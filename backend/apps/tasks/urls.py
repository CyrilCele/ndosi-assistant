from django.urls import path

from .views import TaskDetailView, TaskListCreateView

urlpatterns = [
    path("", TaskListCreateView.as_view(), name="tasks-list"),
    path("<int:pk>/", TaskDetailView.as_view(), name="tasks-detail"),
]
