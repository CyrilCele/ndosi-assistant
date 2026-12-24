from types import SimpleNamespace
from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings

from rest_framework.test import APIRequestFactory, force_authenticate
from rest_framework.throttling import ScopedRateThrottle

from apps.assistant.views import AssistantAskView


class AssistantThrottleTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.factory = APIRequestFactory()
        self.user = SimpleNamespace(
            pk=987654,
            is_authenticated=True,
        )

    def tearDown(self):
        cache.clear()

    @patch(
        "apps.assistant.views.ask_assistant",
        return_value={
            "answer": "Test answer",
            "sources": [],
        },
    )
    def test_assistant_requests_are_throttled_per_user(self, mock_assistant):
        view = AssistantAskView.as_view()

        with patch.object(
            ScopedRateThrottle,
            "get_rate",
            return_value="2/minute",
        ):
            for _ in range(2):
                request = self.factory.post(
                    "/api/assistant/ask/",
                    {"question": "What happened in the project?"},
                    format="json",
                )
                force_authenticate(request, user=self.user)
                response = view(request)
                self.assertEqual(response.status_code, 200)

            request = self.factory.post(
                "/api/assistant/ask/",
                {"question": "What happened in the project?"},
                format="json",
            )
            force_authenticate(request, user=self.user)
            response = view(request)

        self.assertEqual(response.status_code, 429)
        self.assertEqual(mock_assistant.call_count, 2)


class AssistantPromptLimitTests(SimpleTestCase):
    def test_oversized_context_is_rejected_before_ai_request(self):
        from apps.assistant.services import (
            AssistantServiceError,
            _build_prompt,
        )

        context = {
            "notes": [],
            "tasks": [],
            "oversized_test_data": "x" * 81_000,
        }

        with self.assertRaises(AssistantServiceError):
            _build_prompt("Give me a project overview.", context)


class AssistantSourceExcerptTests(SimpleTestCase):
    def test_source_excerpt_normalizes_whitespace(self):
        from apps.assistant.services import _source_excerpt

        result = _source_excerpt(
            "Meeting\nnotes   about delivery",
            ["delivery"],
        )

        self.assertEqual(result, "Meeting notes about delivery")


class AssistantSuggestedTaskContextTests(SimpleTestCase):
    def test_all_unapproved_suggestions_are_included_with_evidence(self):
        from apps.assistant.services import _suggested_task_records

        note = SimpleNamespace(
            suggested_tasks=[
                {
                    "title": "Prepare the technical report",
                    "owner": "Zwelakhe",
                    "due_date": "2026-12-28",
                    "priority": "high",
                    "source_excerpt": "Zwelakhe will prepare the technical report.",
                },
                {
                    "title": "Complete the budget review",
                    "owner": "Cyril",
                    "due_date": "2026-12-29",
                    "priority": "medium",
                    "source_excerpt": "Cyril will complete the budget review.",
                },
                {
                    "title": "Contact the supplier",
                    "owner": "Regina",
                    "due_date": None,
                    "priority": "medium",
                    "source_excerpt": "Regina must contact the supplier.",
                },
                {
                    "title": "Submit the research findings",
                    "owner": "Maliba",
                    "due_date": "2026-12-30",
                    "priority": "urgent",
                    "source_excerpt": "Maliba will submit the research findings.",
                },
            ],
        )

        records = _suggested_task_records(note)

        self.assertEqual(len(records), 4)
        self.assertEqual(
            [item["owner"] for item in records],
            ["Zwelakhe", "Cyril", "Regina", "Maliba"],
        )
        self.assertTrue(all(
            item["approval_state"] == "unapproved_suggestion"
            for item in records
        ))
        self.assertTrue(all(
            "source_excerpt" in item and item["source_excerpt"]
            for item in records
        ))
        self.assertTrue(all(
            "status" not in item
            for item in records
        ))

    def test_invalid_suggestion_entries_are_ignored(self):
        from apps.assistant.services import _suggested_task_records

        note = SimpleNamespace(
            suggested_tasks=[
                None,
                "invalid entry",
                {"title": "Valid assignment", "owner": None},
            ],
        )

        records = _suggested_task_records(note)

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["title"], "Valid assignment")

    def test_progress_prompt_distinguishes_suggestions_from_task_status(self):
        from apps.assistant.services import _build_prompt

        prompt = _build_prompt(
            "Give me a progress report.",
            {
                "notes": [],
                "tasks": [],
            },
        )

        self.assertIn("unapproved suggestions", prompt)
        self.assertIn("execution status is unknown", prompt)
        self.assertIn("Saved workspace tasks are the only authoritative source", prompt)
