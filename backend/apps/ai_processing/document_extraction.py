from pathlib import Path
from zipfile import BadZipFile, ZipFile

from docx import Document
from pypdf import PdfReader
from rest_framework import serializers


MAX_FILE_SIZES = {
    ".pdf": 20 * 1024 * 1024,
    ".docx": 20 * 1024 * 1024,
    ".txt": 5 * 1024 * 1024,
}

MAX_EXTRACTED_CHARACTERS = 300_000
MIN_EXTRACTED_CHARACTERS = 20

MAX_DOCX_ARCHIVE_ENTRIES = 2000
MAX_DOCX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024
MAX_DOCX_ENTRY_BYTES = 25 * 1024 * 1024
MAX_DOCX_COMPRESSION_RATIO = 200


def validate_docx_archive(uploaded_file):
    """Reject malformed or suspiciously large DOCX ZIP archives."""
    try:
        uploaded_file.seek(0)

        with ZipFile(uploaded_file) as archive:
            entries = archive.infolist()

            if len(entries) > MAX_DOCX_ARCHIVE_ENTRIES:
                raise serializers.ValidationError({
                    "file": "This DOCX contains too many archive entries."
                })

            total_uncompressed = 0

            for entry in entries:
                if entry.is_dir():
                    continue

                if entry.file_size > MAX_DOCX_ENTRY_BYTES:
                    raise serializers.ValidationError({
                        "file": "A DOCX archive component exceeds the allowed size."
                    })

                total_uncompressed += entry.file_size

                if total_uncompressed > MAX_DOCX_UNCOMPRESSED_BYTES:
                    raise serializers.ValidationError({
                        "file": "The DOCX expands beyond the allowed size."
                    })

                if (
                    entry.file_size > 1024 * 1024
                    and entry.file_size / max(entry.compress_size, 1)
                    > MAX_DOCX_COMPRESSION_RATIO
                ):
                    raise serializers.ValidationError({
                        "file": "The DOCX has a suspicious compression ratio."
                    })

            required = {
                "[Content_Types].xml",
                "word/document.xml",
            }
            if not required.issubset(set(archive.namelist())):
                raise serializers.ValidationError({
                    "file": "This is not a valid DOCX document."
                })

    except serializers.ValidationError:
        raise
    except (BadZipFile, OSError, ValueError):
        raise serializers.ValidationError({
            "file": "The DOCX archive is invalid or corrupted."
        })
    finally:
        uploaded_file.seek(0)


def extract_document(uploaded_file: object) -> tuple[str, str]:
    """
    Extract text from a supported document.

    Returns:
        (safe_filename, extracted_text)

    Original uploaded files are not saved to permanent storage.
    """
    filename = str(uploaded_file.name).replace("\\", "/").rsplit("/", 1)[-1]
    extension = Path(filename).suffix.lower()

    if extension not in MAX_FILE_SIZES:
        raise serializers.ValidationError({
            "file": "Unsupported file type. Upload a PDF, DOCX or TXT file."
        })

    if len(filename) > 255:
        raise serializers.ValidationError({
            "file": "The filename must not exceed 255 characters."
        })

    if uploaded_file.size > MAX_FILE_SIZES[extension]:
        limit_mb = MAX_FILE_SIZES[extension] // (1024 * 1024)

        raise serializers.ValidationError({
            "file": f"This file exceeds the {limit_mb} MB upload limit."
        })

    try:
        uploaded_file.seek(0)

        if extension == ".pdf":
            reader = PdfReader(uploaded_file)

            if reader.is_encrypted:
                raise serializers.ValidationError({
                    "file": "Password-protected PDFs are not supported."
                })

            pages = []

            for page_number, page in enumerate(reader.pages, start=1):
                page_text = page.extract_text() or ""

                if page_text.strip():
                    pages.append(
                        f"[Page {page_number}]\n{page_text.strip()}"
                    )

            extracted_text = "\n\n".join(pages)

        elif extension == ".docx":
            validate_docx_archive(uploaded_file)
            document = Document(uploaded_file)

            content_blocks = []

            for paragraph in document.paragraphs:
                text = paragraph.text.strip()

                if text:
                    content_blocks.append(text)

            for table in document.tables:
                for row in table.rows:
                    cells = [
                        cell.text.strip()
                        for cell in row.cells
                    ]

                    if any(cells):
                        content_blocks.append(" | ".join(cells))

            extracted_text = "\n\n".join(content_blocks)

        else:
            raw_content = uploaded_file.read()
            extracted_text = raw_content.decode("utf-8-sig")

    except serializers.ValidationError:
        raise

    except UnicodeDecodeError:
        raise serializers.ValidationError({
            "file": "The TXT file must use UTF-8 text encoding."
        })

    except Exception:
        raise serializers.ValidationError({
            "file": "The document could not be read. Check that it is a valid, uncorrupted file."
        })

    extracted_text = extracted_text.strip()

    if len(extracted_text) < MIN_EXTRACTED_CHARACTERS:
        raise serializers.ValidationError({
            "file": (
                "The document contains insufficient extractable text. "
                "Scanned PDFs without selectable text are not supported yet."
            )
        })

    if len(extracted_text) > MAX_EXTRACTED_CHARACTERS:
        raise serializers.ValidationError({
            "file": (
                "The extracted document exceeds the 300,000-character "
                "processing limit. Please split it into smaller documents."
            )
        })

    return filename, extracted_text
