
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai_processing.models import AIProcessingLog
from apps.ai_processing.schemas import AIExtractionResult, SuggestedTask
from apps.notes.models import Note
from apps.tasks.models import Task


User = get_user_model()


class ProcessNoteAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="developer@example.com",
            password="StrongPassword123!",
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("notes-process")

        self.content = (
            "Team meeting: Thabo will prepare the project proposal "
            "by Friday. We agreed to review the proposal next week."
        )

    def make_result(self):
        return AIExtractionResult(
            summary="The team discussed the project proposal.",
            decisions=["The proposal will be reviewed next week."],
            suggested_tasks=[
                SuggestedTask(
                    title="Prepare the project proposal",
                    description="Prepare the proposal for team review.",
                    owner="Thabo",
                    due_date=None,
                    priority="medium",
                    source_excerpt="Thabo will prepare the project proposal",
                ),
                SuggestedTask(
                    title="Review the proposal",
                    description="Review the completed project proposal.",
                    owner="Unknown Person",
                    due_date=None,
                    priority="medium",
                    source_excerpt="review the proposal next week",
                ),
            ],
        )

    @patch("apps.ai_processing.views.extract_note_content")
    def test_successful_processing_requires_approval(self, mock_extract):
        mock_extract.return_value = self.make_result()

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": self.content,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["approval_required"])
        self.assertEqual(response.data["note"]["summary"],
                         "The team discussed the project proposal.")
        self.assertEqual(len(response.data["suggested_tasks"]), 2)

        # The owner must appear in the original source.
        suggestions = response.data["suggested_tasks"]
        self.assertEqual(suggestions[0]["owner"], "Thabo")
        self.assertIsNone(suggestions[1]["owner"])

        # Suggestions must not become saved tasks automatically.
        self.assertEqual(Task.objects.count(), 0)

        note = Note.objects.get(user=self.user)
        self.assertEqual(note.processing_status, Note.ProcessingStatus.COMPLETED)
        self.assertEqual(note.decisions, [
            "The proposal will be reviewed next week."
        ])

        self.assertTrue(
            AIProcessingLog.objects.filter(
                user=self.user,
                note=note,
                processing_status=AIProcessingLog.ProcessingStatus.SUCCESS,
            ).exists()
        )

    @patch("apps.ai_processing.views.extract_note_content")
    def test_partial_owner_name_match_is_rejected(self, mock_extract):
        source = "Annabelle will prepare the project proposal."

        mock_extract.return_value = AIExtractionResult(
            summary="A proposal was assigned.",
            decisions=[],
            suggested_tasks=[
                SuggestedTask(
                    title="Prepare the project proposal",
                    owner="Ann",
                    source_excerpt=source,
                ),
            ],
        )

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": source,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["suggested_tasks"]), 1)
        self.assertIsNone(response.data["suggested_tasks"][0]["owner"])
        self.assertEqual(Task.objects.count(), 0)

    @patch("apps.ai_processing.views.extract_note_content")
    def test_unverifiable_task_is_discarded_without_failing_note(self, mock_extract):
        result = self.make_result()
        result.suggested_tasks[0].source_excerpt = "This text is not in the note."
        mock_extract.return_value = result

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": self.content,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["suggested_tasks"]), 1)
        self.assertEqual(
            response.data["suggested_tasks"][0]["source_excerpt"],
            "review the proposal next week",
        )

        note = Note.objects.get(user=self.user)
        self.assertEqual(note.processing_status, Note.ProcessingStatus.COMPLETED)

        self.assertTrue(
            AIProcessingLog.objects.filter(
                note=note,
                processing_status=AIProcessingLog.ProcessingStatus.SUCCESS,
            ).exists()
        )

    @patch("apps.ai_processing.views.extract_note_content")
    def test_whitespace_differences_in_source_excerpt_are_accepted(self, mock_extract):
        result = self.make_result()
        result.suggested_tasks[0].source_excerpt = (
            "Thabo will prepare the project\nproposal"
        )
        mock_extract.return_value = result

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": self.content,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertEqual(
            response.data["suggested_tasks"][0]["source_excerpt"],
            "Thabo will prepare the project proposal",
        )

    @patch("apps.ai_processing.views.extract_note_content")
    def test_all_four_explicit_assignments_are_preserved(self, mock_extract):
        assignments = [
            ("Zwelakhe", "Investigate technical feasibility"),
            ("Nkululeko Cyril Cele", "Investigate existing solutions"),
            ("Regina", "Investigate healthcare workflows"),
            ("Maliba", "Prepare stakeholder findings"),
        ]

        source = "\\n".join(
            f"{owner} will {action} by January 4."
            for owner, action in assignments
        )

        mock_extract.return_value = AIExtractionResult(
            summary="Four individual research assignments were agreed.",
            decisions=[],
            suggested_tasks=[
                SuggestedTask(
                    title=action,
                    owner=owner,
                    source_excerpt=f"{owner} will {action}",
                )
                for owner, action in assignments
            ],
        )

        response = self.client.post(
            self.url,
            {"title": "Strata AI research assignments",
             "original_content": source},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["suggested_tasks"]), 4)
        self.assertEqual(
            [task["owner"] for task in response.data["suggested_tasks"]],
            [owner for owner, _ in assignments],
        )
        self.assertEqual(Task.objects.count(), 0)


    @patch("apps.ai_processing.views.extract_note_content")
    def test_owner_must_be_supported_by_the_task_excerpt(self, mock_extract):
        mock_extract.return_value = AIExtractionResult(
            summary="The team discussed project work.",
            decisions=[],
            suggested_tasks=[
                SuggestedTask(
                    title="Prepare the project proposal",
                    owner="Ann",
                    source_excerpt="prepare the project proposal",
                ),
            ],
        )

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": (
                    "Ann attended the meeting. "
                    "The team will prepare the project proposal during planning."
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["suggested_tasks"]), 1)
        self.assertIsNone(response.data["suggested_tasks"][0]["owner"])

    @patch("apps.ai_processing.views.extract_note_content")
    def test_gemini_error_is_handled(self, mock_extract):
        mock_extract.side_effect = RuntimeError("Gemini unavailable")

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": self.content,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertEqual(Note.objects.count(), 1)
        self.assertEqual(AIProcessingLog.objects.count(), 1)

    def test_processing_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.post(
            self.url,
            {
                "title": "Team meeting",
                "original_content": self.content,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(Note.objects.count(), 0)

    def test_invalid_note_content_is_rejected(self):
        response = self.client.post(
            self.url,
            {
                "title": "Short note",
                "original_content": "Too short",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Note.objects.count(), 0)
        self.assertEqual(AIProcessingLog.objects.count(), 0)



from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile

from django.test import SimpleTestCase

from apps.ai_processing.document_extraction import validate_docx_archive
from rest_framework.exceptions import ValidationError


class DocumentArchiveValidationTests(SimpleTestCase):
    def make_docx_archive(self, include_required=True, entries=()):
        uploaded_file = BytesIO()

        with ZipFile(uploaded_file, "w", ZIP_DEFLATED) as archive:
            if include_required:
                archive.writestr(
                    "[Content_Types].xml",
                    "<Types></Types>",
                )
                archive.writestr(
                    "word/document.xml",
                    "<document></document>",
                )

            for name, value in entries:
                archive.writestr(name, value)

        uploaded_file.seek(0)
        return uploaded_file

    def test_valid_docx_archive_is_accepted(self):
        uploaded_file = self.make_docx_archive()

        validate_docx_archive(uploaded_file)

        self.assertEqual(uploaded_file.tell(), 0)

    def test_corrupted_archive_is_rejected(self):
        uploaded_file = BytesIO(b"not a ZIP archive")

        with self.assertRaises(ValidationError):
            validate_docx_archive(uploaded_file)

    def test_archive_missing_required_document_is_rejected(self):
        uploaded_file = self.make_docx_archive(
            include_required=False,
        )

        with self.assertRaises(ValidationError):
            validate_docx_archive(uploaded_file)

    def test_archive_with_too_many_entries_is_rejected(self):
        entries = [
            (f"extra/{index}.xml", "x")
            for index in range(2001)
        ]
        uploaded_file = self.make_docx_archive(entries=entries)

        with self.assertRaises(ValidationError):
            validate_docx_archive(uploaded_file)

    def test_suspicious_compression_ratio_is_rejected(self):
        entries = [
            ("word/large.xml", "A" * (1024 * 1024 + 1))
        ]
        uploaded_file = self.make_docx_archive(entries=entries)

        with self.assertRaises(ValidationError):
            validate_docx_archive(uploaded_file)
