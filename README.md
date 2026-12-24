# Ndosi Assistant

**Your personal AI-powered operations assistant.**

*Turn messy notes into meaningful action.*

Ndosi Assistant is a full-stack AI productivity application that transforms unstructured notes and meeting transcripts into organised summaries, key decisions, and actionable tasks.

Instead of manually reviewing lengthy notes and extracting action items, users can submit their notes, receive AI-generated suggestions, review and edit the results, and approve the tasks they want to track.

## Live Application

**Production application:** https://ndosi-assistant.vercel.app/login

**Backend API:** https://ndosi-assistant-api.onrender.com

**GitHub repository:** https://github.com/CyrilCele/ndosi-assistant

### Demo Account

Use the following credentials to explore Ndosi Assistant:

| Field | Demo Credentials |
|---|---|
| Email | john.doe@example.com |
| Password | SecurePassword123! |

You can also register your own account.

**Sample documents:** Three sample files are available in `docs/sample-notes/`. Use them to test AI note processing, summaries, decisions, action suggestions, human approval, and task creation.

## Features

- **AI-powered note processing:** Convert unstructured notes into structured information.
- **Automatic summaries:** Generate concise summaries of submitted notes.
- **Decision extraction:** Identify important decisions discussed in notes.
- **Action item suggestions:** Extract potential tasks, owners, deadlines, priorities, and supporting excerpts.
- **Human approval workflow:** Review, edit, and approve AI-generated suggestions before they become tasks.
- **Task management:** Create, update, filter, and delete tasks.
- **Notes workspace:** Search, filter, categorise, organise by project, and link related notes.
- **Context-aware AI assistant:** Ask questions across saved notes and tasks, find decisions, identify recurring issues, and generate progress reports with source references.
- **Personal dashboard:** Monitor notes, tasks, progress, and upcoming deadlines.
- **Secure authentication:** Email-based registration, JWT authentication, token refresh, and logout.
- **Data isolation:** Users can only access their own notes and tasks.

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend
- Python 3.12
- Django
- Django REST Framework
- Simple JWT

### Database
- PostgreSQL
- Neon

### Artificial Intelligence
- Google Gemini API
- Official Google Gen AI Python SDK
- Pydantic structured response validation

### Development and Deployment
- Git and GitHub
- uv for Python dependency management
- npm
- Vercel (frontend hosting)
- Render (backend hosting)
- Neon (PostgreSQL database)

## Architecture

Ndosi Assistant uses a frontend/backend architecture.

The Next.js frontend communicates with the Django REST API over HTTP. Django handles authentication, business logic, database operations, and AI processing.

Google Gemini processes submitted notes and returns structured suggestions. The backend validates these suggestions before returning them to the frontend.

Users review the AI output and explicitly approve suggested tasks. Only approved tasks are persisted as actionable tasks.

The database remains the source of truth. Gemini does not have direct database access.


### Key engineering decisions and why

- **Backend validation:** The backend validates Gemini's structured response instead of trusting model output. This keeps business rules and persistence under application control.
- **Human approval:** Suggested tasks remain suggestions until the user reviews and approves them. This prevents an incorrect extraction from silently becoming a commitment.
- **Evidence-backed extraction:** Supporting excerpts are checked against the original note. This helps users verify why an action was suggested.
- **No invented details:** Owners and deadlines are only included when the source supports them. Ambiguous dates should not be converted into guessed calendar dates.
- **PostgreSQL persistence:** Neon PostgreSQL provides persistent storage, while Django enforces authenticated, user-scoped access.

## Application Workflow

1. A user registers or logs in.
2. The user submits unstructured notes or a meeting transcript.
3. The backend sends the content to Google Gemini.
4. Gemini generates a summary, decisions, and suggested action items.
5. The backend validates the structured response.
6. The user reviews and edits the suggestions.
7. The user approves the suggestions they want to keep.
8. Approved tasks become available in the task management workspace and dashboard.

## AI Reliability and Human Oversight

AI-generated information is treated as a suggestion rather than an unquestionable fact.

The application is designed to reduce hallucinations and unsupported assumptions:

- Owners are not invented when they are missing from the original notes.
- Deadlines are not fabricated.
- Ambiguous dates are handled cautiously.
- Suggested tasks include source excerpts for traceability.
- The backend verifies each excerpt against the original note and preserves the exact matching source text, allowing whitespace differences.
- Suggestions with unverifiable source excerpts are discarded individually rather than causing the entire note-processing request to fail.
- Users must approve suggestions before they become persistent tasks.
- Backend validation checks suggested task information before approval.

Human approval is an important part of the workflow. AI-generated suggestions do not automatically become permanent tasks.

## AI-Assisted Development

AI tools were used as development assistants throughout the project.

I worked with ChatGPT to:
- Plan the application architecture and implementation milestones.
- Investigate backend and frontend integration issues.
- Review and improve code and configuration.
- Develop and troubleshoot automated tests.
- Improve documentation and deployment readiness.
- Evaluate implementation decisions and identify potential edge cases.

AI assistance was treated as a development aid rather than a substitute for verification. I reviewed changes, ran automated tests and frontend quality checks, and checked important behaviour against the application's actual implementation. When an AI-generated suggestion was incorrect or incomplete, I investigated the cause and used the result to improve the code or tests.

## An example of where the AI got it wrong

During development testing, a progress-report note explicitly assigned work to four different people. The first AI extraction returned tasks for only two of the four people, omitting two explicitly stated assignments.

**Why it mattered:** An organiser that misses assigned work gives the user an incomplete picture of what needs to happen. A plausible summary is not enough if actionable commitments are missing.

**What I changed:**

- Strengthened the extraction instructions to request every distinct action rather than impose an arbitrary small task limit.
- Clarified that separate actions assigned to different named people must all be extracted.
- Tightened backend owner validation so an owner must be supported by the relevant source excerpt; partial name matches are not sufficient.
- Added regression tests covering multiple explicitly named owners, unsupported owner attribution, partial-name matches, and the rule that suggestions must not become tasks before approval.

This improved the expected behaviour and added repeatable tests for the failure. It does not guarantee perfect extraction for every possible note, which is why review and approval remain part of the workflow.

## Project Structure

```text
ndosi-assistant/
├── backend/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── ai_processing/
│   │   ├── dashboard/
│   │   ├── notes/
│   │   └── tasks/
│   ├── config/
│   ├── manage.py
│   ├── pyproject.toml
│   └── uv.lock
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── notes/
│   │   │   └── tasks/
│   │   ├── components/
│   │   └── lib/
│   └── package.json
│
├── docs/
│   └── sample-notes/
│       ├── 01-project-planning.md
│       ├── 02-incomplete-ownership.md
│       └── 03-ambiguous-deadlines.md
│
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12
- Node.js and npm
- PostgreSQL database
- Google Gemini API key
- uv

### 1. Clone the repository

```bash
git clone https://github.com/CyrilCele/ndosi-assistant.git
cd ndosi-assistant
```

### 2. Configure the backend

```bash
cd backend
uv sync
```

Create a `.env` file inside the `backend/` directory:

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
SECRET_KEY=your_django_secret_key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:4000
CSRF_TRUSTED_ORIGINS=
```

Use your own PostgreSQL database connection string and Gemini API key.

Never commit your `.env` file or expose API credentials.

### 3. Apply database migrations

```bash
uv run python manage.py migrate
```

### 4. Start the backend

```bash
uv run python manage.py runserver 9000
```

The backend API will be available at:

`http://127.0.0.1:9000/api/`

### 5. Configure the frontend

Open another terminal from the repository root:

```bash
cd frontend
npm install
```

Create `.env.local` inside the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:9000/api
```

### 6. Start the frontend

```bash
npm run dev -- --port 4000
```

Open:

`http://localhost:4000`

## Production Deployment

The production application is deployed using Vercel, Render, and Neon.

### Frontend — Vercel

- Connect the GitHub repository.
- Set the project root directory to `frontend`.
- Use the Next.js framework preset.
- Configure the environment variable:

```env
NEXT_PUBLIC_API_URL=https://ndosi-assistant-api.onrender.com/api
```

### Backend — Render

- Connect the GitHub repository.
- Set the root directory to `backend`.
- Use Python 3.12.
- Configure the build command:

```bash
uv sync --frozen && uv run python manage.py collectstatic --noinput
```

- Configure the start command:

```bash
uv run python manage.py migrate --noinput && uv run gunicorn config.wsgi:application --bind 0.0.0.0:$PORT
```

Configure the following environment variables in Render:

- `DATABASE_URL`
- `GEMINI_API_KEY`
- `SECRET_KEY`
- `DEBUG=False`
- `ALLOWED_HOSTS=ndosi-assistant-api.onrender.com`
- `CORS_ALLOWED_ORIGINS=https://ndosi-assistant.vercel.app`
- `CSRF_TRUSTED_ORIGINS=https://ndosi-assistant.vercel.app`

Keep all production secrets in the hosting provider's environment settings. Never commit them to the repository.

### Database — Neon

Neon provides the production PostgreSQL database. Django connects using the `DATABASE_URL` environment variable.

Database migrations are applied when the Render service starts.

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Register an account |
| POST | `/api/auth/login/` | Authenticate a user |
| POST | `/api/auth/refresh/` | Refresh an access token |
| POST | `/api/auth/logout/` | Log out and blacklist a refresh token |
| GET | `/api/dashboard/` | Retrieve dashboard data |
| GET | `/api/notes/` | List personal notes |
| POST | `/api/notes/process/` | Process submitted notes |
| POST | `/api/notes/upload/` | Upload and process a document |
| GET | `/api/notes/categories/` | List note categories |
| POST | `/api/notes/categories/` | Create a note category |
| GET | `/api/notes/projects/` | List projects |
| POST | `/api/notes/projects/` | Create a project |
| POST | `/api/assistant/ask/` | Ask questions across saved notes and tasks |
| POST | `/api/notes/{id}/retry/` | Retry failed processing |
| GET | `/api/notes/{id}/` | Retrieve a note |
| POST | `/api/notes/{id}/approve/` | Approve suggested tasks |
| DELETE | `/api/notes/{id}/` | Delete a note |
| GET | `/api/tasks/` | List personal tasks |
| POST | `/api/tasks/` | Create a task |
| PATCH | `/api/tasks/{id}/` | Update a task |
| DELETE | `/api/tasks/{id}/` | Delete a task |

## Sample Note Sets

Three sample inputs are included in `docs/sample-notes/` to demonstrate different note-processing scenarios:

1. **Project planning:** Explicit owners, deadlines, decisions, and an action with missing ownership.
2. **Incomplete ownership:** Clear decisions and actions without assigned individuals or deadlines.
3. **Ambiguous deadlines:** Vague time references that should not be converted into fabricated calendar dates.

These examples can be submitted through the notes workspace to explore AI extraction, human review, source traceability, and approval.

Expected behaviour is that missing owners and deadlines remain unassigned, ambiguous dates are not guessed, and suggested tasks require human approval before becoming persistent tasks.

## Testing

### Backend tests

Run the backend tests using:

```bash
cd backend
uv run python manage.py test apps.assistant.tests --verbosity 2
uv run python manage.py test apps.ai_processing.tests --verbosity 2
```

Run database-dependent tests only against a dedicated Neon test database or isolated test branch. Never run destructive tests against production Neon. Do not use SQLite test settings.

### Frontend quality checks

```bash
cd frontend
npm run lint
npm run build
```

## Production Readiness

Current safeguards include authenticated API access, user-scoped data, AI request throttling, document validation, bounded AI context, and human approval of suggested tasks.

Operational considerations:

- Keep production secrets in hosting environment variables.
- Maintain Neon backups and verify recovery procedures.
- Monitor Render application logs and deployment health.
- Review AI request limits and provider usage.
- Run automated checks before releases.
- Django local-memory throttling is process-local, not a global quota across multiple application instances.

The application uses Neon PostgreSQL as its database. Use an isolated Neon test database or branch for database-dependent tests.

Potential future improvements include:

- More advanced AI extraction and validation.
- Improved task scheduling and prioritisation.
- Exporting summaries and action items.
- Enhanced analytics and productivity insights.
- Additional AI model evaluation and reliability testing.
- Expanded automated frontend testing.

## Security Considerations

- API credentials are stored in environment variables.
- JWT authentication protects private endpoints.
- User ownership is enforced by the backend.
- AI-generated suggestions are validated before approval.
- The database is the source of truth for application data.
- Production settings disable Django debug mode and enable secure cookie and HTTPS protections.

## Author

**Nkululeko Cyril Cele**

Developed as a full-stack software engineering project demonstrating frontend development, backend API engineering, database integration, AI-assisted workflows, authentication, and human-in-the-loop AI design.
