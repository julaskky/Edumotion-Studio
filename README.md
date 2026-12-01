# EduMotion Studio

### AI-Powered Educational Video Production Platform

**EduMotion Studio** is an AI-powered platform designed to simplify the creation of educational video content. It brings together artificial intelligence, academic research, scriptwriting, storyboarding, and visual production in one integrated workspace.

The platform helps educators, researchers, instructional designers, and content creators transform educational ideas into structured video production projects.

Rather than relying on disconnected tools for research, writing, planning, and visual development, EduMotion Studio provides a unified environment for managing the educational video production process.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Production Workflow](#production-workflow)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Database and Migrations](#database-and-migrations)
- [AI Integration](#ai-integration)
- [API Documentation](#api-documentation)
- [Security Considerations](#security-considerations)
- [Development Roadmap](#development-roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Project Overview

Creating high-quality educational videos involves several activities, including understanding a topic, researching relevant information, developing instructional scripts, planning scenes, and preparing visual materials.

These activities can be time-consuming, particularly when creators must move between multiple applications and manually coordinate each production stage.

EduMotion Studio addresses this challenge through an AI-assisted production workflow.

The platform is designed around the following objectives:

1. Simplify educational video development.
2. Support evidence-informed educational content creation.
3. Automate repetitive writing and planning activities.
4. Convert approved scripts into structured storyboards.
5. Support automatic generation of visual assets.
6. Provide a centralized workspace for managing video projects.
7. Establish a foundation for automated narration and video rendering.

The long-term goal is to make educational video production more accessible, efficient, and scalable.

## Key Features

### 1. User Authentication and Project Management

- User registration and authentication.
- Secure password handling.
- User-specific project management.
- Project creation and organization.
- Persistent project information.

### 2. AI Topic Understanding

The platform uses an AI-assisted workflow to interpret educational topics and establish a foundation for video development.

Capabilities include:

- Understanding the proposed educational topic.
- Identifying important concepts.
- Establishing learning objectives.
- Structuring the initial project direction.

### 3. AI-Assisted Research

The research workspace supports the development of an evidence-informed foundation for educational videos.

Designed capabilities include:

- Discovering relevant academic sources.
- Organizing research findings.
- Synthesizing relevant evidence.
- Connecting research findings to the educational topic.

### 4. AI Scriptwriting

EduMotion Studio supports the transformation of educational research into structured video scripts.

The scriptwriting workflow is designed to produce:

- Educational introductions.
- Explanations of important concepts.
- Structured instructional content.
- Narration-ready scripts.
- Clearly organized sections.

Users can review, edit, save, and approve generated scripts.

### 5. AI Storyboarding

The storyboard workspace transforms an approved script into individual scenes and shots.

Each storyboard shot can contain:

- Scene identification.
- Visual descriptions.
- Shot descriptions.
- Narration.
- Production instructions.

This provides a structured foundation for visual development.

### 6. Visual Production

The visual production workspace supports the creation and management of visual assets associated with storyboard shots.

Capabilities include:

- Visual asset generation through supported image providers.
- Locally generated SVG graphics.
- Visual asset previews.
- Asset selection and management.
- Visual production approval.

The architecture supports local graphic generation without requiring an external image-generation API for every visual.

### 7. Narration and Audio — Planned

The next development phase is intended to introduce:

- Text-to-speech narration.
- Voice selection.
- Audio asset management.
- Subtitle generation.
- Narration synchronization.

### 8. Final Video Production — Planned

The planned video production module will combine approved production materials into finished educational videos.

Expected capabilities include:

- Scene composition.
- Animation and transitions.
- Audio synchronization.
- Subtitle integration.
- Video rendering.
- MP4 export.

---

## Production Workflow

EduMotion Studio follows a structured production workflow.

| Stage | Description | Development status |
|---|---|---|
| 1. Topic Understanding | Analyze the educational topic and learning objectives | Implemented |
| 2. Research | Discover and synthesize relevant research | Implemented |
| 3. Scriptwriting | Generate and approve educational scripts | Implemented |
| 4. Storyboarding | Convert scripts into structured scenes and shots | Implemented |
| 5. Visual Production | Generate and manage visual assets | Implemented |
| 6. Animation and Motion Graphics | Animate scenes and visual assets | Planned |
| 7. Narration and Audio | Generate and synchronize narration | Planned |
| 8. Final Video Production | Render and export completed videos | Planned |

**Note:** Development status refers to the current application implementation. Some workflow stages may continue to receive improvements.

---

## Technology Stack

EduMotion Studio uses a modular architecture with a React frontend, Python backend, relational database, and local AI integration.

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend language | TypeScript |
| Frontend tooling | Vite |
| Styling | CSS |
| Backend | Python |
| Backend framework | FastAPI |
| Data validation | Pydantic |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Database migrations | Alembic |
| Caching and supporting services | Redis |
| Local AI inference | Ollama |
| Language model | Llama 3.1 8B |
| Containerization | Docker and Docker Compose |
| API architecture | REST |

### Why this technology stack?

- **React and TypeScript:** Provide a modular, maintainable user interface.
- **FastAPI:** Supports asynchronous API development and integration with AI services.
- **PostgreSQL:** Provides persistent storage for users, projects, and production data.
- **SQLAlchemy:** Supports structured database operations.
- **Alembic:** Manages database schema evolution.
- **Redis:** Provides infrastructure for future background processing and caching.
- **Ollama:** Enables local language-model inference without requiring a hosted LLM API.

---

## System Architecture

The application follows a frontend-backend architecture.

```mermaid
flowchart TD
    A[User] --> B[React + TypeScript Frontend]
    B --> C[FastAPI REST API]
    C --> D[Authentication]
    C --> E[Project Management]
    C --> F[AI Services]
    C --> G[Research Services]
    C --> H[Production Services]

    F --> I[Ollama / Llama 3.1 8B]
    G --> J[Research Sources]
    H --> K[Storyboard and Visual Assets]

    C --> L[PostgreSQL]
    C --> M[Redis]
```

### Architectural principles

- Separation of frontend and backend responsibilities.
- Modular feature organization.
- Reusable backend services.
- Centralized API routing.
- Persistent database storage.
- Local AI inference support.
- Extensible production workflow.

---

## Project Structure

The repository is organized into backend, frontend, and infrastructure modules.

```text
edumotion-studio/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── ai.py
│   │   │   │   ├── auth.py
│   │   │   │   ├── health.py
│   │   │   │   ├── projects.py
│   │   │   │   ├── research.py
│   │   │   │   ├── scripts.py
│   │   │   │   ├── storyboards.py
│   │   │   │   └── visuals.py
│   │   │   └── router.py
│   │   │
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── workers/
│   │   └── main.py
│   │
│   ├── migrations/
│   │   └── versions/
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── features/
│   │   │   ├── ai/
│   │   │   ├── research/
│   │   │   ├── scripts/
│   │   │   ├── storyboards/
│   │   │   └── visuals/
│   │   │
│   │   ├── pages/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── styles/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── infrastructure/
│   └── docker-compose.yml
│
├── alembic.ini
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Before installing EduMotion Studio, ensure that the following software is available:

- Windows, Linux, or macOS.
- Python compatible with the backend dependencies.
- Node.js and npm.
- PostgreSQL 17 or a compatible PostgreSQL installation.
- Docker Desktop with Docker Compose.
- Ollama.
- Git.

The project was developed and tested in a Windows environment.

### 1. Clone the Repository

```bash
git clone https://github.com/julaskky/Edumotion-Studio.git

cd Edumotion-Studio
```

### 2. Set Up the Python Environment

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```cmd
.venv\Scripts\activate
```

On Linux or macOS:

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r backend/requirements.txt
```

### 3. Install Frontend Dependencies

Open a terminal in the frontend directory:

```bash
cd frontend
npm install
```

Return to the project root when finished:

```bash
cd ..
```

### 4. Start Infrastructure Services

The project includes a Docker Compose configuration for PostgreSQL and Redis.

From the project root:

```bash
docker compose -f infrastructure/docker-compose.yml up -d
```

Check running containers:

```bash
docker ps
```

The default development configuration uses:

| Service | Host port |
|---|---|
| PostgreSQL | 5433 |
| Redis | 6380 |

**Security:** Change the example PostgreSQL password before using the configuration outside a local development environment.

### 5. Configure Ollama

Install Ollama from:

https://ollama.com/

Download the language model:

```bash
ollama pull llama3.1:8b
```

Start Ollama:

```bash
ollama serve
```

If Ollama is already running as a background service, there is no need to start another instance.

The default local Ollama endpoint is:

```text
http://127.0.0.1:11434
```

---

## Environment Configuration

Create a local `.env` file in the project root or in the location expected by the backend settings.

Use the configuration definitions in:

```text
backend/app/core/config.py
```

Configure the database connection, Redis connection, authentication settings, and Ollama endpoint according to the settings supported by the current backend implementation.

**Important:**

- Never commit `.env` files.
- Do not publish database passwords.
- Do not commit API keys or authentication secrets.
- Use a separate production configuration for deployment.
- Keep `.env.example` limited to placeholder values.

---

## Running the Application

### Start the Backend

From the project root, activate the Python environment and run:

```cmd
python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

The backend API will be available at:

```text
http://127.0.0.1:8000
```

### Start the Frontend

Open another terminal:

```cmd
cd frontend
npm run dev
```

The Vite development server will normally be available at:

```text
http://127.0.0.1:5173
```

Open the frontend URL in your browser.

---

## Database and Migrations

EduMotion Studio uses PostgreSQL for persistent application data and Alembic for database migrations.

The migration configuration is located at:

```text
alembic.ini
```

The migration scripts are located at:

```text
backend/migrations/versions/
```

To inspect the current migration version:

```bash
alembic current
```

To apply pending migrations:

```bash
alembic upgrade head
```

To inspect migration history:

```bash
alembic history
```

Always back up important database data before applying migrations in a production environment.

---

## AI Integration

EduMotion Studio integrates with locally hosted language models through Ollama.

The current development configuration uses:

**Llama 3.1 8B**

Ollama enables local inference for supported AI-assisted activities, including:

- Topic understanding.
- Research synthesis.
- Educational script generation.
- Storyboard development.

This approach reduces dependence on paid external language-model APIs and gives developers control over their local inference environment.

Image generation is a separate capability. External image-generation providers may require their own API credentials. The visual production module also supports locally generated SVG graphics.

---

## API Documentation

The backend exposes REST API endpoints through FastAPI.

When the backend is running, interactive API documentation is available at:

**Swagger UI**

http://127.0.0.1:8000/docs

**ReDoc**

http://127.0.0.1:8000/redoc

The API uses the `/api/v1` prefix for versioned application routes.

The main API modules cover:

- Authentication.
- Project management.
- AI topic understanding.
- Research.
- Scriptwriting.
- Storyboarding.
- Visual production.
- Application health checks.

Refer to the route implementations under `backend/app/api/routes/` for the available operations and request schemas.

---

## Security Considerations

Security is an important consideration in the development of EduMotion Studio.

The project incorporates or is designed to support:

- User authentication.
- Password hashing.
- Protected API routes.
- User-specific project access.
- Environment-based configuration.
- Separation of application code and infrastructure.
- Exclusion of secrets and local environments from version control.

Before production deployment, additional security work should include:

- HTTPS configuration.
- Production-grade secret management.
- Database access restrictions.
- Rate limiting.
- Upload validation and file-size restrictions.
- Background-job isolation.
- Logging and monitoring.
- Backup and recovery procedures.

Never expose development credentials or private configuration files in a public repository.

---

## Development Roadmap

EduMotion Studio is under active development.

The following roadmap outlines the intended direction of the project.

### Current development

- [x] React and TypeScript frontend foundation.
- [x] FastAPI backend foundation.
- [x] User authentication.
- [x] Project management.
- [x] PostgreSQL integration.
- [x] AI topic understanding.
- [x] Research workspace.
- [x] Scriptwriting workspace.
- [x] Storyboard generation.
- [x] Visual production workspace.
- [x] Local SVG graphic generation.
- [x] Visual asset selection and approval.

### Upcoming development

- [ ] Animation and motion graphics.
- [ ] Automated text-to-speech narration.
- [ ] Subtitle generation and synchronization.
- [ ] Audio asset management.
- [ ] Automated scene composition.
- [ ] Video rendering engine.
- [ ] MP4 export.
- [ ] Video preview and playback.
- [ ] Background production jobs.
- [ ] Production deployment and monitoring.

### Long-term vision

The long-term vision is to develop EduMotion Studio into an integrated AI-assisted educational media production platform capable of managing the complete journey from an educational idea to a finished instructional video.

---

## Contributing

Contributions, suggestions, bug reports, and feature requests are welcome.

To contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test the changes.
5. Submit a pull request with a clear description.

Example:

```bash
git checkout -b feature/your-feature-name
```

Commit your changes:

```bash
git add .
git commit -m "Add: describe your contribution"
```

Push your branch:

```bash
git push origin feature/your-feature-name
```

Then open a pull request on GitHub.

---

## License

No open-source license has currently been specified for this repository.

Unless a license is added, the project remains under the default copyright protection. Please contact the repository owner before redistributing or using the source code beyond applicable legal permissions.

---

## Project Repository

**GitHub:** https://github.com/julaskky/Edumotion-Studio

**Project:** EduMotion Studio

**Category:** Artificial Intelligence, Educational Technology, Automated Content Production

---

*EduMotion Studio — Simplifying the creation of educational video content through artificial intelligence.*
