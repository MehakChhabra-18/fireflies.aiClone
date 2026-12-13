 
<div align="center">

# ✨ Fireflies.ai Clone

### Turn Conversations into Clarity.

**An AI-Powered Meeting Intelligence Platform**

Manage meetings, explore transcripts, generate AI-powered summaries, and keep track of every important action item — all in one workspace.

<br/>

**A full-stack meeting intelligence application inspired by Fireflies.ai.**

<br/>

[![Live Demo](https://img.shields.io/badge/Live-Demo-635BFF?style=for-the-badge&logo=vercel&logoColor=white)](https://firefliescloneapp.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/MehakChhabra-18/fireflies.aiClone)

</div>

---

## 💡 About The Project

Fireflies.ai is a full-stack meeting intelligence platform designed to make meetings more productive and information easier to access.

It brings meeting records, audio, transcripts, AI-generated summaries, action items, and annotations together in one centralized workspace.

Instead of manually reviewing lengthy meeting discussions, users can quickly navigate transcripts, understand key decisions, extract actionable tasks, and revisit important information.

> **One workspace. Every conversation. Nothing important gets lost.**

---

## 🛠️ Tech Stack

<div align="center">

### Frontend

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind" alt="Next.js, React, TypeScript and Tailwind CSS" />

### Backend

<img src="https://skillicons.dev/icons?i=python,fastapi" alt="Python and FastAPI" />

### Database

<img src="https://skillicons.dev/icons?i=sqlite" alt="SQLite" />

### AI Integration

<img src="https://img.shields.io/badge/Google_Gemini-AI_Integration-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini" />
<img src="https://img.shields.io/badge/Groq-AI_Inference-F55036?style=for-the-badge" alt="Groq" />

### Deployment & Tools

<img src="https://skillicons.dev/icons?i=vercel,git,github" alt="Vercel, Git and GitHub" />

<img src="https://img.shields.io/badge/Render-Backend_Hosting-46E3B7?style=for-the-badge&logo=render&logoColor=black" alt="Render" />

</div>

---

## 🚀 Key Features

| Feature | Description |
|---|---|
| 📊 **Meetings Dashboard** | Centralized meeting library with search, filters, and sorting. |
| 📝 **Interactive Transcripts** | Timestamped transcripts with speaker identification and navigation. |
| 🎧 **Audio Playback** | Meeting audio playback with seeking functionality. |
| 🤖 **AI Summaries** | Generate concise meeting summaries and key insights. |
| 💬 **AskFred** | Ask questions about meeting content using AI. |
| ✅ **Action Items** | Create, edit, manage, and track meeting tasks. |
| 📌 **Chapters & Topics** | Organize discussions into meaningful sections. |
| 💬 **Annotations** | Add comments and annotations to transcript segments. |
| 📄 **PDF Export** | Export meeting information into structured PDF reports. |
| 📂 **Audio Upload** | Upload supported audio files and associate them with meetings. |

---

## 🏗️ System Architecture

Fireflies.ai follows a client-server architecture with a separately deployed frontend and backend.

```mermaid
flowchart TD
    A[User] --> B[Next.js Frontend]

    B -->|REST API Requests| C[FastAPI Backend]

    C --> D[(SQLite Database)]
    C --> E[AI Provider Layer]
    C --> F[Audio Storage]

    E --> G[Google Gemini]
    E --> H[Groq]

    C -->|JSON Responses| B
    B --> A

    classDef frontend fill:#635BFF,color:#fff,stroke:#635BFF
    classDef backend fill:#009688,color:#fff,stroke:#009688
    classDef storage fill:#374151,color:#fff,stroke:#374151
    classDef ai fill:#8E75B2,color:#fff,stroke:#8E75B2

    class B frontend
    class C backend
    class D,F storage
    class E,G,H ai
```

### Application Flow

1. Users interact with the Next.js frontend.
2. The frontend communicates with FastAPI through REST API requests.
3. The backend handles business logic and database operations.
4. AI services process supported meeting intelligence requests.
5. Structured responses are returned to the frontend.

---

## 📁 Project Structure

```text
fireflies.aiClone/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── app/
│   │   └── main.py
│   ├── requirements.txt
│   └── ...
│
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run Fireflies.ai Clone locally.

### Prerequisites

Make sure you have the following installed:

- Node.js and npm
- Python 3.10+
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MehakChhabra-18/fireflies.aiClone.git

cd fireflies.aiClone
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

**macOS / Linux:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend environment variables (see the Environment Variables section).

Start the backend server:

```bash
uvicorn app.main:app --reload
```

Backend will run at:

`http://127.0.0.1:8000`

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend development server:

```bash
npm run dev
```

Frontend will run at:

`http://localhost:3000`

---

## 🔐 Environment Variables

Configure the following environment variables before running the application.

### Frontend — `frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

### Backend — `backend/.env`

```env
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

**Security Note:**

- Never commit API keys or secret environment files to GitHub.
- Keep AI provider credentials on the backend only.
- Add `.env` and `.env.local` to `.gitignore`.
- Never expose private API keys through frontend environment variables.

---

## 📡 API Documentation

Meetly uses FastAPI to expose RESTful APIs for its application functionality.

Once the backend is running, access the interactive Swagger documentation:

<div align="center">

[![Swagger UI](https://img.shields.io/badge/Explore-API_Documentation-009688?style=for-the-badge&logo=swagger&logoColor=white)](https://fireflies-aiclone.onrender.com/docs)

</div>

### API Modules

- Meeting management
- Transcript retrieval
- AI summaries and question answering
- Action item management
- Audio upload
- Transcript annotations
- PDF export

---

## ☁️ Deployment

Meetly uses separate hosting platforms for the frontend and backend.

| Component | Technology / Platform |
|---|---|
| Frontend | Next.js |
| Frontend Hosting | Vercel |
| Backend | FastAPI |
| Backend Hosting | Render |
| Database | SQLite |
| AI Integration | Google Gemini and Groq |

### Live Application

<div align="center">

[![Open Fireflies.ai Clone](https://img.shields.io/badge/🚀_Explore_Fireflies.ai-Live_Application-635BFF?style=for-the-badge)](https://firefliescloneapp.vercel.app/)

[Backend API Documentation](https://fireflies-aiclone.onrender.com/docs)

</div>

---

## 🔮 Future Enhancements

Some improvements that can extend Fireflies.ai Clone capabilities:

- Real-time meeting transcription.
- Live meeting bot integration.
- Zoom and Google Meet integration.
- Secure authentication and multi-user workspaces.
- Cloud-based audio storage.
- Advanced meeting analytics.
- Collaborative meeting notes and shared annotations.

---

## 👩‍💻 Author

<div align="center">

### Mehak

**Computer Science & Engineering**

[![GitHub](https://img.shields.io/badge/GitHub-MehakChhabra--18-181717?style=for-the-badge&logo=github)](https://github.com/MehakChhabra-18)

</div>

---

<div align="center">

### ⭐ If you find this project interesting, consider giving it a star!

**Fireflies.ai Clone — Make Every Meeting Count.**

</div>
