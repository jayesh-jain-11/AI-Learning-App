# AI Learning Assistant

> An AI-powered study workspace that transforms PDF documents into summaries, flashcards, quizzes, explanations, and document-based conversations.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)](https://ai.google.dev)

<p align="center">
  <img src="./docs/screenshots/dashboard.png" alt="AI Learning Assistant dashboard" width="900">
</p>

**Live demo:** Add your deployed Oracle Cloud URL here  
**Source repository:** https://github.com/jayesh-jain-11/AI-Learning-App

---

## Table of Contents

- [About the Project](#about-the-project)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Screenshots](#screenshots)
- [Deployment](#deployment)
- [Security](#security)
- [Roadmap](#roadmap)
- [Author](#author)

---

## About the Project

**AI Learning Assistant** is a full-stack MERN application designed to make document-based learning more active and efficient.

Users can upload PDF study material, generate summaries and practice questions, create flashcards, chat with the document's extracted content, and track their learning progress. Authentication and document data are stored securely, with AI features powered by Google Gemini.

The project demonstrates practical use of:

- REST API development
- JWT authentication
- MongoDB data modeling
- PDF parsing and text chunking
- Generative AI integration
- Protected React routes
- Full-stack application deployment

---

## Key Features

### Authentication

- User registration and login
- Password hashing with bcrypt
- Protected API routes using JWT
- Profile and password management

### Document Learning

- PDF-only document uploads
- Document metadata and text storage
- Document listing and deletion
- PDF text extraction and chunking

### AI Assistance

- Document summarization
- Flashcard generation
- Quiz generation
- Concept explanations
- Document-based chat
- Persistent chat history

### Learning Tools

- Interactive flashcard review
- Flashcard starred status
- Multiple-choice quiz attempts
- Quiz results and scores
- User progress dashboard

---

## Architecture

```mermaid
flowchart LR
    U[Student] --> F[React Frontend]
    F -->|HTTPS / JSON| N[Nginx Reverse Proxy]
    N -->|API requests| E[Express REST API]
    E -->|JWT verification| A[Auth Middleware]
    A --> C[Application Controllers]
    C --> M[(MongoDB Atlas)]
    C --> G[Google Gemini API]
    C --> P[PDF Parser and Text Chunker]
    P --> UP[Uploaded PDF Files]
```

### Document and AI Workflow

```mermaid
sequenceDiagram
    participant User
    participant React
    participant Express
    participant MongoDB
    participant Gemini

    User->>React: Upload PDF
    React->>Express: POST /api/documents/upload
    Express->>Express: Validate and parse PDF
    Express->>MongoDB: Store document metadata

    User->>React: Request summary
    React->>Express: POST /api/ai/generate-summary
    Express->>Express: Retrieve and chunk document text
    Express->>Gemini: Send study context and prompt
    Gemini-->>Express: Generated summary
    Express-->>React: JSON response
    React-->>User: Render summary
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant React
    participant Express
    participant MongoDB

    User->>React: Enter credentials
    React->>Express: POST /api/auth/login
    Express->>MongoDB: Find user
    MongoDB-->>Express: User record
    Express->>Express: Verify password
    Express-->>React: Return signed JWT
    React->>React: Store token locally
    React->>Express: Send Authorization: Bearer token
    Express-->>React: Return protected resource
```

---

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React 19, Vite 7 |
| Routing | React Router DOM |
| HTTP Client | Axios |
| Styling | Tailwind CSS |
| UI Utilities | Lucide React, React Hot Toast |
| Markdown | React Markdown, Remark GFM |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| AI | Google Gemini API |
| PDF Processing | pdf-parse, Multer |
| Deployment | Oracle Cloud Compute, Nginx, Docker |

---

## Project Structure

```text
AI-powered-Learning-Assitant-App/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── multer.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/documents/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   └── ai-learning-assistant/
│       ├── public/
│       ├── src/
│       │   ├── components/
│       │   ├── context/
│       │   ├── pages/
│       │   ├── services/
│       │   └── utils/
│       ├── package.json
│       └── vite.config.js
├── docs/
│   └── screenshots/
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- MongoDB Atlas account
- Google Gemini API key
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/jayesh-jain-11/AI-Learning-App.git
cd AI-Learning-App
```

### 2. Configure the Backend

```bash
cd backend
cp .env.example .env
npm install
```

Create or update `backend/.env`:

```dotenv
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRE=7d
GEMINI_API_KEY=replace-with-your-gemini-api-key
PORT=8080
NODE_ENV=development
MAX_FILE_SIZE=10485760
FRONTEND_URL=http://localhost:5173
```

Generate a JWT secret:

```bash
openssl rand -hex 64
```

Start the backend:

```bash
npm run dev
```

The API is available at:

```text
http://localhost:8080
```

### 3. Configure the Frontend

Open a second terminal:

```bash
cd frontend/ai-learning-assistant
npm install
npm run dev
```

The frontend is available at:

```text
http://localhost:5173
```

> Update the frontend API configuration before production deployment. Do not rely on a hardcoded `localhost` URL in the production build.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWT tokens |
| `JWT_EXPIRE` | No | Token lifetime, for example `7d` |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `PORT` | No | Backend port; defaults to `8080` |
| `NODE_ENV` | Yes | Use `development` or `production` |
| `MAX_FILE_SIZE` | No | Maximum uploaded PDF size in bytes |
| `FRONTEND_URL` | Production | Allowed frontend origin |

Keep real credentials in `.env`. Never commit this file or add secrets to `.env.example`.

---

## API Overview

| Area | Endpoint | Method | Purpose |
|---|---|---|---|
| Authentication | `/api/auth/register` | `POST` | Register a user |
| Authentication | `/api/auth/login` | `POST` | Authenticate a user |
| Authentication | `/api/auth/profile` | `GET` | Fetch user profile |
| Authentication | `/api/auth/profile` | `PUT` | Update profile |
| Authentication | `/api/auth/change-password` | `POST` | Change password |
| Documents | `/api/documents/upload` | `POST` | Upload a PDF |
| Documents | `/api/documents` | `GET` | List documents |
| Documents | `/api/documents/:id` | `GET` | Get document details |
| AI | `/api/ai/generate-summary` | `POST` | Generate a summary |
| AI | `/api/ai/generate-flashcards` | `POST` | Generate flashcards |
| AI | `/api/ai/generate-quiz` | `POST` | Generate a quiz |
| AI | `/api/ai/chat` | `POST` | Chat with document context |
| Flashcards | `/api/flashcards` | `GET` | List flashcard sets |
| Quizzes | `/api/quizzes/:documentId` | `GET` | List document quizzes |
| Progress | `/api/progress/dashboard` | `GET` | Fetch progress data |

Protected endpoints require a bearer token:

```http
Authorization: Bearer <JWT_TOKEN>
```

---

## Screenshots

Add real application screenshots under `docs/screenshots/`:

```text
docs/screenshots/dashboard.png
docs/screenshots/document-upload.png
docs/screenshots/document-summary.png
docs/screenshots/flashcards.png
docs/screenshots/quiz.png
docs/screenshots/quiz-result.png
```

Then update the image links in this README to showcase the application visually.

---

## Deployment

The recommended production setup is:

- Oracle Cloud Always Free Compute instance
- Docker and Docker Compose
- Nginx reverse proxy
- Let's Encrypt HTTPS certificate
- MongoDB Atlas database
- Persistent storage or object storage for uploaded PDFs
- SSH key authentication for GitHub
- GitHub Actions for optional automated deployment

### Production URL Structure

```text
https://your-domain.example/       # React application
https://your-domain.example/api/   # Express API routes
```

Keep the backend unavailable directly on public port `8080`. Route HTTP and HTTPS traffic through Nginx and expose only ports `80`, `443`, and restricted SSH access.

---

## Security

- MongoDB and Gemini credentials must remain outside Git
- JWT secrets should be unique for production
- `.env` files are excluded through `.gitignore`
- `node_modules`, build output, logs, uploads, and editor directories are excluded
- MongoDB network access should be restricted to authorized IP addresses
- Production secrets should be stored directly on the server
- Uploaded PDFs should not contain private or confidential information
- HTTPS and secure CORS configuration should be enabled before public release

---

## Roadmap

- Add automated unit and integration tests
- Add object storage for uploaded PDFs
- Add Docker Compose configuration
- Add GitHub Actions CI/CD
- Add Redis caching
- Add background processing for AI requests
- Add monitoring and uptime alerts
- Add database backups
- Add usage limits and rate limiting
- Add document sharing
- Improve accessibility and mobile experience

---

## Author

**Jayesh Jain**

- GitHub: https://github.com/jayesh-jain-11
- LinkedIn: https://linkedin.com/in/jayeshjain11
- Email: jayeshkumar.r.careers@gmai.com

