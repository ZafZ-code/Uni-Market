from typing import Annotated
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints
class RegisterInput(BaseModel):
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=120)]
    email: EmailStr
    password: str = Field(min_length=8, max_length=200)
class LoginInput(BaseModel):
    email: EmailStr
    password: str
class UserOutput(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: str
    email: EmailStr
    role: str
class TokenOutput(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOutput
