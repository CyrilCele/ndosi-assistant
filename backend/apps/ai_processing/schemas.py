from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class SuggestedTask(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = ""
    owner: str | None = None
    due_date: date | None = None
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    source_excerpt: str = Field(min_length=1)


class AIExtractionResult(BaseModel):
    summary: str
    decisions: list[str] = Field(default_factory=list)
    suggested_tasks: list[SuggestedTask] = Field(default_factory=list)
