# Deployment Guide — FireFlies AI Clone

This repository is a two-service application:

| Layer | Technology | Folder |
| --- | --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS | `frontend/` |
| Backend | FastAPI, SQLAlchemy, Pydantic | `backend/` |
| Database | SQLite (`DATABASE_URL`) | `backend/meetly.db` locally |
| Audio | Local disk (`AUDIO_STORAGE_DIR`) | `backend/storage/audio` locally |
| AI | Gemini primary, Groq fallback, local extractive last | `backend/app/services/gemini.py` |

The public repository is <https://github.com/MehakChhabra-18/fireflies.aiClone>.

> **Submission status:** the code is deployment-ready, but a hosted demo URL still needs to be
> created with the steps below. No hosted URL is claimed in this repository.

## Required environment variables

### Backend

```env
DATABASE_URL=sqlite:////var/data/meetly.db
AUDIO_STORAGE_DIR=/var/data/audio
ALLOWED_ORIGINS=["https://firefliescloneapp.vercel.app","http://localhost:3000"]
GEMINI_API_KEY=<secret>
GROQ_API_KEY=<secret>
GROQ_MODEL=qwen/qwen3.8-27b
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_TIMEOUT_SECONDS=25
```

### Frontend

```env
NEXT_PUBLIC_API_URL=https://<backend-url>
```

`NEXT_PUBLIC_API_URL` is baked into the Next.js build. Change it **before** `npm run build`, then
redeploy.

The backend also accepts `https://*.vercel.app` and `https://*.onrender.com` origins through
`allow_origin_regex`, so Vercel preview URLs work. Set `ALLOWED_ORIGINS` to the exact production
origin for stricter CORS.

## Option A — Render blueprint (backend + frontend)

1. Push the repository to GitHub (already public).
2. In Render: **New → Blueprint**, select the repository, and apply `render.yaml`.
3. When prompted, enter `GEMINI_API_KEY` and `GROQ_API_KEY` as secret values.
4. Wait for both services to become live.
5. Set the backend's `ALLOWED_ORIGINS` to `["https://<frontend-url>"]`.
6. Set the frontend's `NEXT_PUBLIC_API_URL` to `https://<backend-url>` and redeploy the frontend.
7. Open the frontend URL and verify the checklist below.

### Persistent data

`render.yaml` mounts a 1 GB disk at `/var/data` and points SQLite and audio there. Render's free
instance type may not support disks; on a free instance the app reseeds the demo library on each
boot and uploaded audio/notes are temporary. For durable data, use a paid instance with the disk or
move to Postgres plus object storage.

## Option B — Render backend + Vercel frontend

### Backend on Render

- **New → Web Service**, select the repository, root directory `backend`.
- Runtime: **Python**.
- Build command: `pip install -r requirements.txt`.
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- Add the backend environment variables above.
- Add a persistent disk at `/var/data` if you need durable SQLite/audio.

### Frontend on Vercel

- Import the repository, root directory `frontend`.
- Framework preset: **Next.js**.
- Environment variable: `NEXT_PUBLIC_API_URL=https://<backend-url>`.
- Deploy. Vercel runs `npm run build` automatically.

## Post-deploy verification

1. `GET https://<backend-url>/api/health` → **200**.
2. Open the frontend → `/home`; seeded meetings load.
3. Open a meeting → summary, transcript, action items and topics render.
4. Upload a small MP3/WAV → audio plays; seeking and range requests work.
5. Import a VTT/TXT transcript → a meeting is created.
6. Click **Regenerate Summary** → an AI summary is generated.
7. Ask a question in `/askfred` → a grounded answer with citations.
8. Open `/chat` → New Chat is separate from AskFred.
9. Resize to phone/tablet → no horizontal overflow.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Browser CORS error | `ALLOWED_ORIGINS` must exactly match the frontend origin, including `https://`. |
| Frontend calls `127.0.0.1` in production | Set `NEXT_PUBLIC_API_URL` and **redeploy** the frontend (it is a build-time value). |
| Groq `404 model_not_found` | Use an available model, e.g. `qwen/qwen3.8-27b`; list models with `GET https://api.groq.com/openai/v1/models`. |
| Groq `429` output-token limit | Groq free tier caps output tokens/minute. A single summary works; wait before repeated regenerations or upgrade the Groq plan. |
| Gemini `429 RESOURCE_EXHAUSTED` | Free-tier daily quota. Groq is the automatic fallback; wait or use a billed Gemini key. |
| SQLite data resets after deploy | The instance has no persistent disk. Mount a disk at `/var/data` or switch `DATABASE_URL` to Postgres. |
| Audio disappears after deploy | `AUDIO_STORAGE_DIR` must point to persistent storage (e.g. `/var/data/audio`). |
