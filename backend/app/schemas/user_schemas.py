from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator, model_validator
from typing import Annotated, List, Optional
import uuid
import re

PHONE_REGEX = r"^\+[1-9]\d{7,14}$"


def password_constrains(value: str) -> str:
    """
    The validate_password function is used to check some
    constrains in the password submited by the user like
    password's length, to include one letter and to contain
    at least one number
    """
    if len(value) < 6:
        raise ValueError("Password must be at least 6 characters long.")
    if not re.search(r"[A-Za-z]", value):
        raise ValueError("Password must include at least one letter.")
    if not re.search(r"\d", value):
        raise ValueError("Password must contain at least one number.")
    return value


class UserCreateAccountSchemaIn(BaseModel):
    name: Annotated[
        str,
        Field(
            min_length=2,
            max_length=50,
            description="Full name of the user. Must be between 2 and 50 characters."
        )
    ]

    email: Annotated[
        EmailStr,
        Field(
            description="User email address. Must be a valid email format."
        )
    ]

    password: Annotated[
        str,
        Field(
            min_length=6,
            description="User password. Must be at least 6 characters long."
        )
    ]

    confirm_password: Annotated[
        str, Field(max_length=50, description="User password.")
    ]

    # phone_number: Annotated[
    #     Optional[str],
    #     Field(
    #         default=None,
    #         pattern=PHONE_REGEX,
    #         example="+40744123456",
    #         description="Optional phone number in international format."
    #     )
    # ]
    # model_config = ConfigDict(extra='forbid')

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):
        return password_constrains(value)

    @model_validator(mode="before")
    @classmethod
    def validate(cls, value):
        if value["password"] != value["confirm_password"]:
            raise ValueError("Passwords do not match.")
        return value


class UserCreateAccountSchemaOut(BaseModel):
    details: str


class TokenSchemaOut(BaseModel):
    token_type: str
    access_token: str
    refresh_token: str


class TokenData(BaseModel):
    username: str | None = None
    scopes: list[str] = []


class LogoutResponseSchema(BaseModel):
    detail: str


class NewAccessTokenResponseSchema(BaseModel):
    access_token:str



class UserEmailUpdate(BaseModel):
    new_email: EmailStr
    email_confirmation: EmailStr

    model_config = ConfigDict(extra="forbid")

    @model_validator(mode="before")
    @classmethod
    def validate_emails_match(cls, values):
        if values["new_email"] != values["email_confirmation"]:
            raise ValueError("Emails do not match.")
        return values
    

class UpdateEmailResponseSchema(BaseModel):
    detail:str


class UpdatePasswordResponseSchema(BaseModel):
    detail:str



class UpdatePassword(BaseModel):
    """
    Schema for validating and updating a user's password.
    Ensures password constraints and matching confirmation.
    """

    new_password: str
    confirm_new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value):
        return password_constrains(value)

    @model_validator(mode="before")
    @classmethod
    def validate(cls, values):
        if values["new_password"] != values["confirm_new_password"]:
            raise ValueError("Passwords do not match!")
        return values
    

class UsernameUpdate(BaseModel):
    new_username: str = Field(
        max_length=100, description="usename must not exceed 100 characters."
    )

    model_config = ConfigDict(extra="forbid")

class UpdateUsernameResponseSchema(BaseModel):
    detail:str