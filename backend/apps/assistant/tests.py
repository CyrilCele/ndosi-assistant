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
