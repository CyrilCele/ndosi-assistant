from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Task

User = get_user_model()


class TasksAPITests(APITestCase):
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
        self.list_url = reverse("tasks-list")

        self.task = Task.objects.create(
            user=self.user,
            title="Complete project documentation",
            description="Write the project README.",
        )

    def test_authenticated_user_can_create_task(self):
        response = self.client.post(
            self.list_url,
            {
                "title": "Prepare presentation",
                "description": "Prepare project slides.",
                "priority": "high",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created_task = Task.objects.get(title="Prepare presentation")
        self.assertEqual(created_task.user, self.user)

    def test_user_can_list_only_their_own_tasks(self):
        Task.objects.create(
            user=self.other_user,
            title="Another user's task",
        )

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["title"],
            "Complete project documentation",
        )

    def test_user_can_retrieve_their_own_task(self):
        response = self.client.get(
            reverse("tasks-detail", kwargs={"pk": self.task.id})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_user_cannot_retrieve_another_users_task(self):
        other_task = Task.objects.create(
            user=self.other_user,
            title="Private task",
        )

        response = self.client.get(
            reverse("tasks-detail", kwargs={"pk": other_task.id})
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_user_can_update_their_own_task(self):
        response = self.client.patch(
            reverse("tasks-detail", kwargs={"pk": self.task.id}),
            {"status": "in_progress", "priority": "high"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, "in_progress")
        self.assertEqual(self.task.priority, "high")

    def test_user_cannot_update_another_users_task(self):
        other_task = Task.objects.create(
            user=self.other_user,
            title="Private task",
        )

        response = self.client.patch(
            reverse("tasks-detail", kwargs={"pk": other_task.id}),
            {"title": "Hijacked task"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        other_task.refresh_from_db()
        self.assertEqual(other_task.title, "Private task")

    def test_user_can_delete_their_own_task(self):
        response = self.client.delete(
            reverse("tasks-detail", kwargs={"pk": self.task.id})
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(pk=self.task.id).exists())

    def test_user_cannot_delete_another_users_task(self):
        other_task = Task.objects.create(
            user=self.other_user,
            title="Private task",
        )

        response = self.client.delete(
            reverse("tasks-detail", kwargs={"pk": other_task.id})
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Task.objects.filter(pk=other_task.id).exists())

    def test_unauthenticated_user_cannot_list_tasks(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
