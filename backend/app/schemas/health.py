"""Schemas for the health-check endpoint."""

from datetime import datetime

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Payload returned by ``GET /api/health``."""

    status: str = Field(description="Service status, e.g. 'ok'")
    service: str = Field(description="Human readable service name")
    version: str = Field(description="Application version")
    environment: str = Field(description="Deployment environment")
    timestamp: datetime = Field(description="Server time of the response")
