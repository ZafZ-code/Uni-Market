from typing import Annotated
from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints
class UserOutput(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: str
    email: EmailStr
    role: str
class UserUpdate(BaseModel):
    full_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=120)] | None = None
    email: EmailStr | None = None
    password: Annotated[str, StringConstraints(min_length=8, max_length=200)] | None = None
