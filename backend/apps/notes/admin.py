from django.contrib import admin

from .models import Note, NoteCategory, NoteProject


@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "user",
        "source_type",
        "category",
        "project",
        "processing_status",
        "created_at",
    )
    list_filter = (
        "source_type",
        "processing_status",
        "category",
        "project",
    )
    search_fields = ("title", "original_content", "user__email")
    readonly_fields = ("created_at", "updated_at")


@admin.register(NoteCategory)
class NoteCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "created_at")
    search_fields = ("name", "user__email")


@admin.register(NoteProject)
class NoteProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "created_at")
    search_fields = ("name", "description", "user__email")
