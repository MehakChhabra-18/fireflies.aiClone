"""Shared model helpers."""

from datetime import datetime, timezone


def utcnow() -> datetime:
    """Naive UTC timestamp.

    SQLite has no native timezone support, so every timestamp in this
    application is stored as naive UTC and serialised without an offset.
    """

    return datetime.now(timezone.utc).replace(tzinfo=None)
