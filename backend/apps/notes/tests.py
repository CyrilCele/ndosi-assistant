from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.notes.models import Note
from apps.tasks.models import Task

from .models import Note

User = get_user_model()


class NotesAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="owner@example.com",
            password="SecurePass123!",
        )
        self.other_user = User.objects.create_user(
            email="other@example.com",
            password="SecurePass123!",
        )

        self.client.force_authenticate(user=self.user)

        self.list_url = reverse("notes-list")

        self.note = Note.objects.create(
            user=self.user,
            title="Project planning",
            original_content="Discuss the project timeline.",
        )

    def test_authenticated_user_can_create_note(self):
        response = self.client.post(
            self.list_url,
            {
                "title": "Meeting notes",
                "original_content": "Discussed the product launch.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Note.objects.count(), 2)
        self.assertEqual(response.data["title"], "Meeting notes")
        self.assertEqual(
            Note.objects.get(title="Meeting notes").user,
            self.user,
        )

    def test_user_cannot_assign_note_to_another_user(self):
        response = self.client.post(
            self.list_url,
            {
                "title": "Private note",
                "original_content": "Private content.",
                "user": self.other_user.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        created_note = Note.objects.get(title="Private note")
        self.assertEqual(created_note.user, self.user)

    def test_user_can_list_only_their_own_notes(self):
        Note.objects.create(
            user=self.other_user,
            title="Other user's note",
            original_content="This must remain private.",
        )

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["title"], "Project planning")

    def test_user_can_retrieve_their_own_note(self):
        response = self.client.get(
            reverse("notes-detail", kwargs={"pk": self.note.id})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["title"], "Project planning")

    def test_user_cannot_retrieve_another_users_note(self):
        other_note = Note.objects.create(
            user=self.other_user,
            title="Private note",
            original_content="Confidential content.",
        )

        response = self.client.get(
            reverse("notes-detail", kwargs={"pk": other_note.id})
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_related_notes_response_includes_owned_notes_only(self):
        own_related = Note.objects.create(
            user=self.user,
            title="My related note",
            original_content="Related content.",
        )
        other_related = Note.objects.create(
            user=self.other_user,
            title="Another user's note",
            original_content="Private related content.",
        )

        # Simulate a legacy relationship that should never be exposed.
        self.note.related_notes.add(own_related, other_related)

        response = self.client.get(
            reverse("notes-detail", kwargs={"pk": self.note.id})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["related_notes"],
            [own_related.id],
        )
        self.assertNotIn(other_related.id, response.data["related_notes"])

    def test_user_can_link_their_own_notes(self):
        related = Note.objects.create(
            user=self.user,
            title="Related project note",
            original_content="More project details.",
        )

        response = self.client.patch(
            reverse("notes-detail", kwargs={"pk": self.note.id}),
            {"related_notes": [related.id]},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["related_notes"], [related.id])
        self.assertTrue(self.note.related_notes.filter(pk=related.id).exists())

    def test_user_cannot_link_another_users_note(self):
        other_related = Note.objects.create(
            user=self.other_user,
            title="Private related note",
            original_content="Private content.",
        )

        response = self.client.patch(
            reverse("notes-detail", kwargs={"pk": self.note.id}),
            {"related_notes": [other_related.id]},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            self.note.related_notes.filter(pk=other_related.id).exists()
        )

    def test_user_can_delete_their_own_note(self):
        response = self.client.delete(
            reverse("notes-detail", kwargs={"pk": self.note.id})
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Note.objects.filter(pk=self.note.id).exists())

    def test_user_cannot_delete_another_users_note(self):
        other_note = Note.objects.create(
            user=self.other_user,
            title="Private note",
            original_content="Confidential content.",
        )

        response = self.client.delete(
            reverse("notes-detail", kwargs={"pk": other_note.id})
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Note.objects.filter(pk=other_note.id).exists())

    def test_unauthenticated_user_cannot_list_notes(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class NoteApprovalTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(
            email="approval@example.com",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)

        self.note = Note.objects.create(
            user=self.user,
            title="Project meeting",
            original_content=(
                "Sarah will prepare the project proposal by Friday."
            ),
            summary="Project proposal needs preparation.",
            processing_status=Note.ProcessingStatus.COMPLETED,
            suggested_tasks=[
                {
                    "title": "Prepare project proposal",
                    "description": "Draft the proposal.",
                    "owner": "Sarah",
                    "due_date": None,
                    "priority": "high",
                    "source_excerpt": (
                        "Sarah will prepare the project proposal by Friday."
                    ),
                }
            ],
        )

        self.url = f"/api/notes/{self.note.id}/approve/"

    def test_approve_note_creates_tasks(self):
        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_task_count"], 1)
        self.assertEqual(Task.objects.filter(note=self.note).count(), 1)

        self.note.refresh_from_db()
        self.assertEqual(
            self.note.processing_status,
            Note.ProcessingStatus.APPROVED,
        )

    def test_approval_persists_due_date_as_json_safe_string(self):
        due_date = "2026-12-28"
        payload = {
            "suggested_tasks": [
                {
                    "title": "Prepare product proposal",
                    "description": "Prepare the revised proposal.",
                    "owner": "Sarah",
                    "due_date": due_date,
                    "priority": "high",
                    "source_excerpt": (
                        "Sarah will prepare the project proposal by Friday."
                    ),
                }
            ]
        }

        response = self.client.post(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.note.refresh_from_db()
        self.assertEqual(
            self.note.suggested_tasks[0]["due_date"],
            due_date,
        )

        task = Task.objects.get(note=self.note)
        self.assertEqual(task.due_date.isoformat(), due_date)

    def test_approval_uses_edited_suggestions(self):
        payload = {
            "suggested_tasks": [
                {
                    "title": "Review final proposal",
                    "description": "Review and approve the draft.",
                    "owner": "David",
                    "priority": "urgent",
                    "source_excerpt": (
                        "Sarah will prepare the project proposal by Friday."
                    ),
                }
            ]
        }

        response = self.client.post(
            self.url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        task = Task.objects.get(note=self.note)
        self.assertEqual(task.title, "Review final proposal")
        self.assertEqual(task.owner, "David")
        self.assertEqual(task.priority, Task.Priority.URGENT)

    def test_empty_suggestions_approve_without_creating_tasks(self):
        response = self.client.post(
            self.url,
            {"suggested_tasks": []},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_task_count"], 0)
        self.assertEqual(Task.objects.filter(note=self.note).count(), 0)

    def test_invalid_source_excerpt_rejected(self):
        response = self.client.post(
            self.url,
            {
                "suggested_tasks": [
                    {
                        "title": "Invented task",
                        "source_excerpt": "This text is not in the note.",
                    }
                ]
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(Task.objects.filter(note=self.note).count(), 0)

        self.note.refresh_from_db()
        self.assertEqual(
            self.note.processing_status,
            Note.ProcessingStatus.COMPLETED,
        )

    def test_duplicate_approval_is_rejected(self):
        first_response = self.client.post(self.url, {}, format="json")
        second_response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED,
        )
        self.assertEqual(
            second_response.status_code,
            status.HTTP_409_CONFLICT,
        )
        self.assertEqual(Task.objects.filter(note=self.note).count(), 1)

    def test_cannot_approve_another_users_note(self):
        User = get_user_model()
        other_user = User.objects.create_user(
            email="other@example.com",
            password="StrongPassword123!",
        )

        other_note = Note.objects.create(
            user=other_user,
            title="Private note",
            original_content="Private content.",
            processing_status=Note.ProcessingStatus.COMPLETED,
        )

        response = self.client.post(
            f"/api/notes/{other_note.id}/approve/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    @patch("apps.notes.views.Task.objects.create")
    def test_task_creation_failure_does_not_approve_note(self, mock_create):
        mock_create.side_effect = RuntimeError("Database failure")

        with self.assertRaises(RuntimeError):
            self.client.post(self.url, {}, format="json")

        self.note.refresh_from_db()
        self.assertEqual(
            self.note.processing_status,
            Note.ProcessingStatus.COMPLETED,
        )
