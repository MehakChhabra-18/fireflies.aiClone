"""Small server-side formatters shared by exports and prompts."""

from datetime import datetime, timedelta


def format_clock(total_seconds: int) -> str:
    safe = max(0, int(total_seconds))
    hours, remainder = divmod(safe, 3600)
    minutes, seconds = divmod(remainder, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{seconds:02d}"
    return f"{minutes}:{seconds:02d}"


def format_long_date(value: datetime) -> str:
    return value.strftime("%A, %B %d, %Y at %H:%M")


def end_of_day(value: datetime) -> datetime:
    return value.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
