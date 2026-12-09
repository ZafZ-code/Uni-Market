from pydantic import BaseModel, Field
class MessageInput(BaseModel):
    content: str = Field(min_length=1, max_length=5000)
class ReportInput(BaseModel):
    reason: str = Field(min_length=5, max_length=3000)
class ReportStatusInput(BaseModel):
    status: str = Field(pattern="^(resolved|ignored)$")
