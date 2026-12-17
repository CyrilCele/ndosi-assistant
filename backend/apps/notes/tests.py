from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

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
