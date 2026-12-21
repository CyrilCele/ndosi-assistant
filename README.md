# Ndosi Assistant

**Your personal AI-powered operations assistant.**

Turn messy notes into meaningful action.

Ndosi Assistant is a full-stack AI productivity application that transforms unstructured notes and meeting transcripts into organised summaries, key decisions, and actionable tasks.

Instead of manually reviewing lengthy notes and extracting action items, users can submit their notes, receive AI-generated suggestions, review and edit the results, and approve the tasks they want to track.

## Demo Account

Use the following credentials to explore Ndosi Assistant:

| Field | Demo Credentials |
|---|---|
| Email | john.doe@example.com |
| Password | SecurePassword123! |

You can also register your own account.

**Sample documents:** Use the three files in `docs/sample-notes/` to test AI note processing, summaries, decisions, action suggestions, human approval, and task creation.

## Features

- **AI-powered note processing:** Convert unstructured notes into structured information.
- **Automatic summaries:** Generate concise summaries of submitted notes.
- **Decision extraction:** Identify important decisions discussed in notes.
- **Action item suggestions:** Extract potential tasks, owners, deadlines, priorities, and supporting excerpts.
- **Human approval workflow:** Review, edit, and approve AI-generated suggestions before they become tasks.
- **Task management:** Create, update, filter, and delete tasks.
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
- Vercel (frontend)
- Render (backend)
- Neon (database)

## Architecture

Ndosi Assistant uses a frontend/backend architecture.

The Next.js frontend communicates with the Django REST API over HTTP. Django handles authentication, business logic, database operations, and AI processing.

Google Gemini processes submitted notes and returns structured suggestions. The backend validates these suggestions before returning them to the frontend.

Users review the AI output and explicitly approve suggested tasks. Only approved tasks are persisted as actionable tasks.

The database remains the source of truth. Gemini does not have direct database access.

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
- Users must approve suggestions before they become persistent tasks.
- Backend validation checks suggested task information before approval.

### Example AI Failure and Mitigation

**Potential failure:** Gemini may incorrectly assign a task to someone or infer a deadline that was never explicitly discussed.

**Mitigation:** The application instructs the AI to avoid inventing missing information. The backend validates the structured response, and the user can review and edit suggestions before approving them. Source excerpts provide additional context for verifying each suggestion.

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
│   └── pyproject.toml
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

Create a `.env` file inside the backend directory:

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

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

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:9000/api
```

### 6. Start the frontend

```bash
npm run dev -- --port 4000
```

Open:

`http://localhost:4000`

## API Overview

| Method | Endpoint                   | Description             |
| ------ | -------------------------- | ----------------------- |
| POST   | `/api/auth/register/`      | Register an account     |
| POST   | `/api/auth/login/`         | Authenticate a user     |
| POST   | `/api/auth/refresh/`       | Refresh an access token |
| POST   | `/api/auth/logout/`        | Log out and blacklist a refresh token |
| GET    | `/api/dashboard/`          | Retrieve dashboard data |
| GET    | `/api/notes/`              | List personal notes     |
| POST   | `/api/notes/process/`      | Process submitted notes |
| GET    | `/api/notes/{id}/`         | Retrieve a note         |
| POST   | `/api/notes/{id}/approve/` | Approve suggested tasks |
| DELETE | `/api/notes/{id}/`         | Delete a note           |
| GET    | `/api/tasks/`              | List personal tasks     |
| POST   | `/api/tasks/`              | Create a task           |
| PATCH  | `/api/tasks/{id}/`         | Update a task           |
| DELETE | `/api/tasks/{id}/`         | Delete a task           |

## Sample Note Sets

Three sample inputs are included in `docs/sample-notes/` to demonstrate
different note-processing scenarios:

1. **Project planning:** Explicit owners, deadlines, decisions, and an
   action with missing ownership.
2. **Incomplete ownership:** Clear decisions and actions without
   assigned individuals or deadlines.
3. **Ambiguous deadlines:** Vague time references that should not be
   converted into fabricated calendar dates.

These examples can be submitted through the notes workspace to explore
AI extraction, human review, source traceability, and approval.

Expected behaviour is that missing owners and deadlines remain
unassigned, ambiguous dates are not guessed, and suggested tasks
require human approval before becoming persistent tasks.

## Testing

Backend tests can be executed using:

```bash
cd backend
uv run python manage.py test --settings=config.test_settings
```

Frontend quality checks:

```bash
cd frontend
npm run lint
npm run build
```

## Future Improvements

Potential improvements include:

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

## Author

**Nkululeko Cyril Cele**

Developed as a full-stack software engineering project demonstrating frontend development, backend API engineering, database integration, AI-assisted workflows, authentication, and human-in-the-loop AI design.
