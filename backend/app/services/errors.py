"""Exceptions shared by the AI features. Each carries the HTTP status to return."""


class AIGenerationError(Exception):
    """A Gemini-backed operation failed; `message` is safe to show to the client.

    `fallback` is true only when the model is unavailable (missing key, quota,
    timeout or upstream failure), so services may use their honest local
    extractive fallback. Malformed/validation failures keep it false.
    """

    def __init__(self, message: str, status_code: int, *, fallback: bool = False) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.fallback = fallback
