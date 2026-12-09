from pydantic import BaseModel, ConfigDict, EmailStr, Field
class RegisterInput(BaseModel):
    full_name: str = Field(min_length=3, max_length=120)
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
