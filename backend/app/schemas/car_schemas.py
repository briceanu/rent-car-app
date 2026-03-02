
from datetime import datetime
from decimal import Decimal
import re
from typing import Annotated, List, Literal, Optional
import uuid
from fastapi import HTTPException, UploadFile, status
from pydantic import BaseModel, Field, ConfigDict, condecimal, field_validator, model_validator
from enum import Enum, IntEnum


class TransmissionType(str, Enum):
    manual = 'manual'
    automatic = 'automatic'


class CarStatus(str, Enum):
    active = "active"
    maintenance = "maintenance"
    inactive = "inactive"


class FuelType(str, Enum):
    petrol = "petrol"
    diesel = "diesel"
    electric = "electric"
    hybrid = "hybrid"


class Brand(str, Enum):
    ford = "Ford"
    bmw = "BMW"
    audi = "Audi"
    skoda = "Skoda"
    dacia = "Dacia"
    renault = 'Renault'


class Location(str, Enum):
    bucuresti = "Bucuresti"
    galati = "Galati"
    constanta = "Constanta"
    iasi = "Iasi"
    suceava = "Suceava"
    cluj_napoca = "Cluj-Napoca"
    timisoara = "Timisoara"
    brasov = "Brasov"
    oradea = "Oradea"
    sibiu = "Sibiu"
    craiova = "Craiova"


class CarClass(str, Enum):
    economy = "economy"
    compact = "compact"
    suv = "suv"
    luxury = "luxury"
    standard = 'standard'


Price = Annotated[Decimal, Field(ge=0, max_digits=6, decimal_places=2)]


class CarSchemaImage(BaseModel):
    car_id: uuid.UUID
    url: Annotated[str, Field(max_length=200)]
    image_body: UploadFile


class Doors(IntEnum):
    two = 2
    three = 3
    four = 4
    five = 5


class Capacity(IntEnum):
    two = 2
    seven = 7
    five = 5


class LimitEnum(IntEnum):
    ten = 10
    twenty = 20
    thirty = 30


class CarSchemaIn(BaseModel):
    registration_number: str = Field(
        ..., description="1–2 letters, 2–3 digits, then 3 letters (e.g. B12ABC, AB123XYZ)")
    brand: Brand
    model: str = Field(..., max_length=60)
    transmission_type: TransmissionType
    doors: Doors
    passenger_capacity: Capacity
    fuel_type: FuelType
    car_class: CarClass
    trunk_size: int = Field(ge=50, le=500)
    price_per_day: Price
    has_ac: bool = Field(default=True)
    location: Location
    car_status: CarStatus
    images: List[UploadFile]

    model_config = ConfigDict(extra="forbid")

    @field_validator("registration_number", mode="before")
    @classmethod
    def validate_registration_number(cls, value: str) -> str:
        value = value.upper()
        REG_NUMBER_REGEX = re.compile(r"^[A-Z]{1,2}\d{2,3}[A-Z]{3}$")
        if not REG_NUMBER_REGEX.match(value):
            raise ValueError(
                "Invalid registration number format. "
                "Use 1–2 letters, followed by 2–3 digits, and ending with 3 letters "
                "(example: B12ABC or AB123XYZ)."
            )

        return value

    @field_validator("images")
    @classmethod
    def validate_image(cls, value: list[UploadFile]):
        if len(value) > 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only a maximum of 5 pictures are allowed.",
            )

        allowed_ext = ["jpeg", "jpg", "png"]
        for image in value:
            filename = image.filename.lower()
            parts = filename.split(".")
            if len(parts) > 2:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid file name: Double extensions are not allowed. No more than one dot allowed.",
                )

            ext = parts[-1]
            if ext not in allowed_ext:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Only jpeg, jpg, and png files are allowed for images.",
                )
        return value


class CarSchemaOut(BaseModel):
    detail: str


class UpdatePriceSchemaOut(CarSchemaOut):
    pass


def validate_registration_number(value: str) -> str:
    import re

    value = value.upper()
    REG_NUMBER_REGEX = re.compile(r"^[A-Z]{1,2}\d{2,3}[A-Z]{3}$")
    if not REG_NUMBER_REGEX.match(value):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Invalid registration number format. "
                "It must be 1–2 letters, followed by 2–3 digits, "
                "and ending with 3 letters (example: B12ABC or AB123XYZ)."
            )
        )
    return value


class RemoveCarSchemaOut(BaseModel):
    detail: str


class SortByEnum(str, Enum):
    higher_price = 'higher_price'
    lower_price = 'lower_price'


class QueryCarsSchemaIn(BaseModel):
    # Date range (required for availability check)
    start_date: datetime
    end_date: datetime

    # Optional filters
    seats: Optional[Capacity] = None
    transmission_type: Optional[TransmissionType] = None
    car_class: Optional[CarClass] = None
    location: Location

    # Sorting and pagination
    sort_by: Optional[SortByEnum] = None
    # limit: Optional[LimitEnum] =
    limit: int = 2
    offset: Optional[int] = Field(0, ge=0)

    # Price range
    min_price: Optional[float] = Field(None, ge=0, le=9000)
    max_price: Optional[float] = Field(None, ge=0, le=9000)

    @model_validator(mode='before')
    @classmethod
    def validate_dates(cls, values):
        start = values.get('start_date')
        end = values.get('end_date')
        if end <= start:
            raise ValueError('end_date must be after start_date')
        return values


class BookCarSchemaIn(BaseModel):
    car_id: uuid.UUID
    start_datetime: datetime
    end_datetime: datetime
    pickup_location: Location
    dropoff_location: Location


class BookCarSchemaOut(BaseModel):
    detail: str


class AllCarSchemaOut(BaseModel):
    car_id: uuid.UUID
    registration_number: str
    brand: str
    model: str
    transmission_type: str
    doors: int
    passenger_capacity: int
    fuel_type: str
    car_class: str
    trunk_size: int
    price_per_day: float
    has_ac: bool
    location: str
    car_status: str
    total_price: float
    images: list[str] = []  # URLs only

    class Config:
        from_attributes = True


class CarReviewSchemaIn(BaseModel):
    car_id: uuid.UUID
    rating: int
    description: str | None

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, v):
        if not 1 <= v <= 5:
            raise ValueError("Rating must be between 1 and 5")
        return v


class AllCarsReviewSchemaOut(BaseModel):
    review_id: uuid.UUID
    user_id: uuid.UUID
    car_id: uuid.UUID
    rating: int
    description: str


class CarReviewSchemaOut(BaseModel):
    detail: str
