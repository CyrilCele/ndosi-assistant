from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/assistant/", include("apps.assistant.urls")),
    path("api/notes/", include("apps.notes.urls")),
    path("api/tasks/", include("apps.tasks.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
]
