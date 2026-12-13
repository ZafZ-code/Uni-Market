from decimal import Decimal
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
class ProductInput(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=180)]
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=20, max_length=10000)]
    price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    category_id: int = Field(gt=0)
class ProductStatusInput(BaseModel):
    status: str = Field(pattern="^(available|reserved|sold|hidden)$")
class ProductOutput(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    description: str
    price: Decimal
    status: str
    category_id: int
    user_id: int
    image_path: str | None
