"""Request models (camelCase JSON in and out)."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Language = Literal["java", "cpp", "python"]


class RunIn(BaseModel):
    problemId: str
    language: Language
    code: str = Field(max_length=65536)
    stdin: str = Field(default="", max_length=1_000_000)


class SubmitIn(BaseModel):
    problemId: str
    language: Language
    code: str = Field(max_length=65536)


class HintIn(BaseModel):
    submissionId: str
    level: Literal[1, 2, 3]


class HistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=20000)


class AskIn(BaseModel):
    problemId: str
    language: Language
    code: str = Field(max_length=65536)
    question: str = Field(min_length=1, max_length=2000)
    history: list[HistoryItem] = Field(default_factory=list, max_length=20)
