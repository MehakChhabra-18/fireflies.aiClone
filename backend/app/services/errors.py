"""Exceptions shared by the AI features. Each carries the HTTP status to return."""


class AIGenerationError(Exception):
    """A Gemini-backed operation failed; `message` is safe to show to the client."""

    def __init__(self, message: str, status_code: int) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
