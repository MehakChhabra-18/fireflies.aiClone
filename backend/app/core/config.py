"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime settings for the Meetly backend."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "FireFlies AI Clone API"
    app_version: str = "1.0.0"
    environment: str = "development"

    # CORS
    allowed_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://firefliescloneapp.vercel.app",
    ]

    # Database (the filename is kept from earlier phases so existing data survives;
    # it is an internal detail and never shown in the UI).
    database_url: str = f"sqlite:///{BACKEND_ROOT / 'meetly.db'}"

    # Audio uploads. Files live on disk; the database stores only metadata and
    # the generated filename. `audio_storage_dir` may be an absolute path in deployment.
    audio_storage_dir: Path = BACKEND_ROOT / "storage" / "audio"
    max_audio_upload_mb: int = 50

    # Speech-to-text + background processing pipeline.
    # Any OpenAI-compatible `/audio/transcriptions` endpoint can be used by
    # setting TRANSCRIPTION_PROVIDER / TRANSCRIPTION_BASE_URL / TRANSCRIPTION_API_KEY
    # / TRANSCRIPTION_MODEL. The default reuses the configured Groq key.
    auto_transcribe_uploads: bool = True
    transcription_provider: str = "groq"
    transcription_api_key: str = ""
    transcription_model: str = "whisper-large-v3-turbo"
    transcription_base_url: str = ""
    transcription_timeout_seconds: int = 180
    # Files above this size are converted/chunked with ffmpeg before upload.
    transcription_max_upload_mb: int = 24
    transcription_chunk_seconds: int = 600
    transcription_max_minutes: int = 180
    transcription_language: str = ""
    transcription_prompt: str = ""
    processing_poll_seconds: float = 1.0

    @field_validator("audio_storage_dir", mode="before")
    @classmethod
    def _audio_dir(cls, value: object) -> object:
        if value is None or (isinstance(value, str) and not value.strip()):
            return BACKEND_ROOT / "storage" / "audio"
        return value

    # SQLite needs this flag when used across FastAPI worker threads.
    sqlite_check_same_thread: bool = False

    # Phase 1/2 assume a single signed-in user that owns every meeting.
    # Real authentication lands in a later phase.
    default_user_email: str = "mehak@firefliesclone.app"
    default_user_name: str = "Mehak"

    # Gemini (Google Gen AI SDK). The key is read server-side only and is
    # never serialised to the frontend.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: int = 25

    # Groq fallback (OpenAI-compatible chat completions). Leave the key empty to
    # disable the fallback; Gemini remains the primary provider.
    groq_api_key: str = ""
    groq_model: str = "qwen/qwen3.8-27b"
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_timeout_seconds: int = 25

    # VectorMind fallback (OpenAI-compatible chat completions, invite-only).
    # Accept VM_API_KEY too because that is the name used in their guide.
    vectormind_api_key: str = Field(
        default="",
        validation_alias=AliasChoices(
            "VECTORMIND_API_KEY",
            "VECTOR_MIND_API_KEY",
            "VM_API_KEY",
        ),
    )
    vectormind_model: str = "gpt-6-luna"
    vectormind_base_url: str = "https://api.vectormind-ai.tech/v1"
    vectormind_timeout_seconds: int = 45

    # Google Drive / Meet recordings (optional). Leave the client id and secret
    # empty to disable the integration; the API then returns setup guidance.
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://127.0.0.1:8000/api/google/oauth/callback"
    google_drive_scopes: str = "https://www.googleapis.com/auth/drive.readonly"
    frontend_url: str = "http://localhost:3000"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
