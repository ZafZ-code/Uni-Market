from typing import Annotated
from pydantic import BaseModel, Field, StringConstraints
class MessageInput(BaseModel):
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
class ReportInput(BaseModel):
    reason: Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=3000)]
class ReportStatusInput(BaseModel):
    status: str = Field(pattern="^(resolved|ignored)$")
