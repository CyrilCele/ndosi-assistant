
from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.notes.models import Note
from apps.tasks.models import Task


User = get_user_model()


class DashboardAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="dashboard@example.com",
            password="StrongPassword123!",
        )
        self.other_user = User.objects.create_user(
            email="other@example.com",
            password="StrongPassword123!",
        )

        self.client.force_authenticate(user=self.user)
        self.url = reverse("dashboard")

    def create_note(self, user, title):
        return Note.objects.create(
            user=user,
            title=title,
            original_content="Original meeting notes.",
            summary="Meeting summary.",
            processing_status=Note.ProcessingStatus.COMPLETED,
        )

    def create_task(self, user, title, status_value, due_date=None):
        return Task.objects.create(
            user=user,
            title=title,
            status=status_value,
            due_date=due_date,
        )

    def test_dashboard_returns_user_statistics(self):
        self.create_note(self.user, "My first note")
        self.create_note(self.user, "My second note")

        self.create_task(
            self.user, "Task one", Task.Status.TODO
        )
        self.create_task(
            self.user, "Task two", Task.Status.IN_PROGRESS
        )
        self.create_task(
            self.user, "Task three", Task.Status.DONE
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        statistics = response.data["statistics"]

        self.assertEqual(statistics["total_notes"], 2)
        self.assertEqual(statistics["total_tasks"], 3)
        self.assertEqual(statistics["tasks_todo"], 1)
        self.assertEqual(statistics["tasks_in_progress"], 1)
        self.assertEqual(statistics["tasks_done"], 1)

    def test_dashboard_excludes_other_users_data(self):
        self.create_note(self.user, "My private note")
        self.create_note(self.other_user, "Other user's private note")

        self.create_task(
            self.user, "My private task", Task.Status.TODO
        )
        self.create_task(
            self.other_user, "Other user's private task", Task.Status.TODO
        )

        response = self.client.get(self.url)

        self.assertEqual(response.data["statistics"]["total_notes"], 1)
        self.assertEqual(response.data["statistics"]["total_tasks"], 1)

        note_titles = [
            note["title"] for note in response.data["recent_notes"]
        ]
        task_titles = [
            task["title"] for task in response.data["recent_tasks"]
        ]

        self.assertIn("My private note", note_titles)
        self.assertNotIn("Other user's private note", note_titles)

        self.assertIn("My private task", task_titles)
        self.assertNotIn("Other user's private task", task_titles)

    def test_upcoming_tasks_excludes_completed_and_past_tasks(self):
        today = timezone.localdate()

        self.create_task(
            self.user,
            "Upcoming task",
            Task.Status.TODO,
            today + timedelta(days=2),
        )

        self.create_task(
            self.user,
            "Completed task",
            Task.Status.DONE,
            today + timedelta(days=1),
        )

        self.create_task(
            self.user,
            "Past task",
            Task.Status.TODO,
            today - timedelta(days=1),
        )

        response = self.client.get(self.url)

        titles = [
            task["title"] for task in response.data["upcoming_tasks"]
        ]

        self.assertIn("Upcoming task", titles)
        self.assertNotIn("Completed task", titles)
        self.assertNotIn("Past task", titles)

    def test_upcoming_tasks_includes_tasks_due_today(self):
        today = timezone.localdate()

        self.create_task(
            self.user,
            "Due today",
            Task.Status.TODO,
            today,
        )

        response = self.client.get(self.url)

        titles = [
            task["title"] for task in response.data["upcoming_tasks"]
        ]

        self.assertIn("Due today", titles)

    def test_dashboard_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
