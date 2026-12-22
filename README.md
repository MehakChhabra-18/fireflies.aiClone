 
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
| 🎙️ **Automatic Transcription** | Upload an MP3/WAV recording and get a real speech-to-text transcript, timestamps and an AI summary automatically. |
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
    C --> I[Background Transcription Worker]
    I --> J[Groq Whisper ASR / Compatible STT]
    I --> D
    I --> E

    E --> G[Google Gemini]
    E --> H[Groq / VectorMind]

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
4. Uploaded recordings enter a persistent background transcription → AI summary pipeline.
5. AI services process supported meeting intelligence requests.
6. Structured responses are returned to the frontend.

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

# Automatic audio transcription (defaults shown; Groq key is reused)
AUTO_TRANSCRIBE_UPLOADS=true
TRANSCRIPTION_PROVIDER=groq
TRANSCRIPTION_MODEL=whisper-large-v3-turbo
# Optional overrides for another OpenAI-compatible /audio/transcriptions endpoint:
# TRANSCRIPTION_API_KEY=
# TRANSCRIPTION_BASE_URL=
TRANSCRIPTION_TIMEOUT_SECONDS=180
TRANSCRIPTION_MAX_UPLOAD_MB=24
TRANSCRIPTION_CHUNK_SECONDS=600
TRANSCRIPTION_MAX_MINUTES=180
# TRANSCRIPTION_LANGUAGE=
# TRANSCRIPTION_PROMPT=
```

**Security Note:**

- Never commit API keys or secret environment files to GitHub.
- Keep AI provider and transcription credentials on the backend only.
- Add `.env` and `.env.local` to `.gitignore`.
- Never expose private API keys through frontend environment variables.

---

## 🎙️ Automatic Audio Transcription Pipeline

Meetly now turns an uploaded recording into a transcript and AI summary without a
separate transcript upload:

```text
Audio Upload (MP3/WAV)
   -> Persistent pipeline queue (SQLite fields on the meeting)
   -> Audio preparation (ffmpeg conversion/chunking when needed)
   -> Speech-to-Text (Groq Whisper by default)
   -> TranscriptSegment rows (real timestamps, measured timing)
   -> AI summary + key points + decisions + action items + chapters
   -> Completed meeting detail page
```

### Selected provider and model

- **Default:** Groq **`whisper-large-v3-turbo`** through the OpenAI-compatible
  `POST /audio/transcriptions` endpoint.
- It reuses the existing `GROQ_API_KEY` (and `GROQ_BASE_URL`), so no extra key is
  required when Groq is already configured.
- The adapter is configurable rather than hard-coded: set `TRANSCRIPTION_PROVIDER`,
  `TRANSCRIPTION_MODEL`, `TRANSCRIPTION_API_KEY` and `TRANSCRIPTION_BASE_URL` to use
  another compatible endpoint. Keys stay server-side and are never returned by an API.
- `GET /api/ai/status` lists the active transcription provider/model and reports
  whether it is configured and whether the provider supports diarization.

### How to upload and transcribe

1. Start the backend (`uvicorn app.main:app --reload`) and frontend (`npm run dev`).
2. Go to **Meetings → Import recording** and choose an MP3/WAV **without** a transcript.
   Alternatively, open an existing meeting and use **Attach recording** / **Replace recording**.
3. The upload returns immediately; the player is usable right away.
4. The meeting page shows the live pipeline state across refreshes:
   **Recording uploaded → Transcription in progress → Transcript ready → Generating AI summary → Recording processed**.
   If something fails it shows **Transcription failed / Summary generation failed** with a **Retry** button.
5. Refresh or reopen the meeting at any time: the state is read from the database and
   polling resumes until completion. Transcript search, playback sync, annotations, VTT/PDF
   export and AskFred work on the generated segments.

A transcript supplied alongside audio (TXT/VTT/JSON) is **not** overwritten by ASR;
those existing import flows continue to work unchanged. To skip automatic transcription
for an API upload, pass `auto_transcribe=false` (`?auto_transcribe=false` on
`POST /api/meetings/{id}/audio`).

### Background processing and reliability

- No Redis/Celery/broker is required. A single daemon worker thread starts in the FastAPI
  lifespan and polls SQLite. New uploads wake it immediately.
- Pipeline fields on `meetings` persist `transcriptionStatus`, `transcriptionProvider`,
  `transcriptionLanguage`, `transcriptionError`, `summaryStatus`, `summaryError`,
  `processingErrorStage`, `processingAttempts`, timestamps and measured audio duration.
  The API exposes a computed `processingStage`.
- Jobs are claimed with an atomic conditional UPDATE, so two requests cannot process the
  same job. If the recording is replaced/removed while a job runs, its result is discarded
  (audio-filename snapshot guard) rather than overwriting newer data.
- Transcription results are written in one transaction: old segments are replaced, not
  appended. Replacing a recording/transcript also clears the stale summary/action
  items/chapters before regenerating them. Failures leave existing data unchanged.
- Interrupted `processing` jobs are recovered to `pending` on server startup.
- If summary generation fails, the transcript is kept; **Retry** only re-runs the summary.
- `POST /api/meetings/{id}/transcription/retry` re-queues failed work and returns `409`
  while a job is already in progress or after successful completion.
- Provider calls retry `429`/`5xx` once with a short backoff, map `401/403`, `400`, `413`,
  timeout and network failures to user-safe messages, and log metadata without API keys
  or transcript/audio contents.
- **Single-worker note:** the SQLite queue + in-process worker is designed for one backend
  process (the current Render setup). Running multiple app workers would require an
  external queue/lock for strict single execution.

### Large files, validation and ffmpeg

- Browser audio uploads accept **MP3/WAV up to 50 MB** (`MAX_AUDIO_UPLOAD_MB`) and are
  validated by extension and magic bytes before being stored.
- `imageio-ffmpeg` is installed with the backend to provide a bundled `ffmpeg` binary.
  Files above `TRANSCRIPTION_MAX_UPLOAD_MB` (default 24 MB, below Groq's 25 MB upload
  limit) or non-direct formats are converted to mono 16 kHz FLAC. Files still too large
  are chunked (`TRANSCRIPTION_CHUNK_SECONDS`, default 600s) and transcribed sequentially
  with timestamp offsets.
- Recordings shorter than 0.1s or longer than `TRANSCRIPTION_MAX_MINUTES` (default 180)
  are rejected with a clear error.
- No-speech/empty transcripts fail explicitly and do **not** trigger summary generation.

### Speaker identification, diarization and overlapping speech

- **Groq Whisper does not provide speaker diarization.** With the default provider every
  segment is labelled **`Unknown speaker`**; Meetly never randomly assigns speakers and
  never claims a participant identity from a voice.
- The transcript storage/API supports speaker labels. If a configured compatible provider
  returns `speaker`/`speaker_label` fields, they are normalized to `Speaker 1`,
  `Speaker 2`, ... by first appearance and stored on the segments (without creating or
  claiming participant identities). Overlapping speech is not separated into concurrent
  speakers by Whisper; it may appear merged into one segment or as adjacent segments.
- Accurate voice-to-participant mapping and true diarization require a provider that
  explicitly supports diarization and is not included with the default Groq setup.

### Known limitations and future improvements

- Current transcription is **batch after upload**, not real-time streaming.
- Default Whisper transcription is not diarized; see above.
- Whisper can produce text for silence/noise; review transcripts before relying on them.
- Very long recordings are chunked without overlap, so a word at a chunk boundary may be
  split.
- Future: streaming transcription, provider-native diarization with participant mapping,
  chunk overlap reconciliation, and an external job queue for multi-instance deployments.

### Local pipeline tests

```bash
# offline: parsing, retries, ffmpeg conversion/chunking, queue states, retry/idempotency
python scripts/transcription_unit_check.py

# live (requires backend + configured provider): real human AMI recording
python scripts/transcription_pipeline_check.py
```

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
- Audio upload and automatic speech-to-text transcription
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

- Real-time streaming transcription (current ASR runs in the background after upload).
- Speaker diarization and reliable voice-to-participant mapping.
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
