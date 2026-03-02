from fastapi.security import SecurityScopes
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from dotenv import load_dotenv
from fastapi import (
    Depends,
    HTTPException,
    status,
    Security,
)
from app.logger import logger
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from sqlalchemy import (
    select,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.app_models import User
from app.schemas import user_schemas
from pydantic import ValidationError
from app.db.db_connection import get_db_connection
from app.redis_client import redis_client
from pwdlib import PasswordHash
from app.aws_secretes import get_secret

from dotenv import load_dotenv
load_dotenv()
environment = os.getenv('ENVIRONMENT')

# loading secrets from aws in production
if environment == 'production':

    secrets = get_secret()

    ALGORITHM = secrets["ALGORITHM"]
    REFRESH_SECRET = secrets["REFRESH_SECRET"]
    ACCESS_SECRET = secrets['ACCESS_SECRET']


# loading environment variables for development
if environment == 'development':
    ALGORITHM = os.getenv("ALGORITHM")
    REFRESH_SECRET = os.getenv("REFRESH_SECRET")
    ACCESS_SECRET = os.getenv('ACCESS_SECRET')


pwd_context = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/v1/user/sign-in",
    scopes={
        "user": "Basic user access",
        "admin": "Admin access",
    },
)


async def authenticate_user(
    username: str, password: str, async_session: AsyncSession
) -> User | None:
    """
    Authenticate a user by validating their username, password.

    This function checks whether a user with the provided username exists in the
    database, verifies the password using the configured password context, and
    ensures the user's scopes match the required scopes.

    Args:
        `username (str)`: The username provided by the client.
        `password (str)`: The plain-text password provided by the client.
        `async_session (AsyncSession)`: The SQLAlchemy async session used to query the database.

    Returns:
        User | None: The authenticated `User` object if authentication is successful,
        or `None` if any validation fails.
    """
    user = (
        await async_session.execute(select(User).where(User.name == username))
    ).scalar_one_or_none()

    if not user:
        return False
    if not pwd_context.verify(password, user.password):
        return False
    return user


def create_access_token(expires_delta: timedelta, data: dict) -> str:
    """
    Generates a JWT access token containing the provided user data.

    The token is encoded using a secret key and a specified algorithm,
    and includes an expiration time based on the given time delta.

    Args:
        expires_delta (timedelta): The duration after which the token should expire.
        data (dict): The payload data to include in the token (e.g., user identity).

    Returns:
        str: The encoded JWT access token.
    """
    to_encode = data.copy()
    expires = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expires})
    access_token = jwt.encode(
        to_encode, ACCESS_SECRET, algorithm=ALGORITHM
    )
    return access_token


def create_refresh_token(expires_delta: timedelta, data: dict) -> str:
    """
    Returns an refresh token after encoding the username, the secret,
    and the algorithm.
    The expiration time for the refresh token is longer than the access
    token
    """
    to_encode = data.copy()
    expires = datetime.now(timezone.utc) + expires_delta
    jti = str(uuid.uuid4())
    to_encode.update({"exp": expires, "jti": jti})
    refresh_token = jwt.encode(
        to_encode, REFRESH_SECRET, algorithm=ALGORITHM
    )
    return refresh_token


async def get_current_user(
    security_scopes: SecurityScopes,
    token: Annotated[str, Depends(oauth2_scheme)],
    async_session: AsyncSession = Depends(get_db_connection),
) -> User:
    """
    Retrieve and validate the currently authenticated user using the provided JWT token.

    This function performs the following steps:
    - Extracts and decodes the JWT token.
    - Validates the token signature and expiration.
    - Extracts the user's username and scopes from the token payload.
    - Fetches the user from the database using the username.
    - Ensures the token has all required scopes as specified by the route dependencies.

    Args:
        security_scopes (SecurityScopes): Required scopes for accessing the route.
        token (str): JWT access token provided via the Authorization header.
        async_session (AsyncSession): Dependency-injected SQLAlchemy asynchronous session.

    Returns:
        User: The authenticated user from the database.

    Raises:
        HTTPException 401:
            - If the token is missing, invalid, or expired.
            - If the username is not present in the token.
            - If the user does not exist in the database.
            - If the token lacks the required scopes for the requested resource.
    """

    if security_scopes.scopes:
        authenticate_value = f'Bearer scope="{security_scopes.scope_str}"'
    else:
        authenticate_value = "Bearer"
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": authenticate_value},
    )
    try:
        payload = jwt.decode(
            token, ACCESS_SECRET, algorithms=[ALGORITHM]
        )
        username = payload.get("sub")
        if not username:
            raise credentials_exception
        token_scopes = payload.get("scopes", [])
        token_data = user_schemas.TokenData(
            scopes=token_scopes, username=username)
    except (InvalidTokenError, ValidationError):
        raise credentials_exception
    user_in_db = (
        await async_session.execute(
            select(User).where(User.name == token_data.username)
        )
    ).scalar_one_or_none()
    if not user_in_db:
        raise credentials_exception
    # we validate for both scopes that are in the token and in the user_db
    # if a client forges a token and passes scopes that are not in the db
    # only the tokens from db will be taken into consideration
    user_scopes_set = set(user_in_db.scopes).intersection(
        set(token_data.scopes))
    security_scopes_set = set(security_scopes.scopes)

    if not (user_scopes_set.intersection(security_scopes_set)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions",
            headers={"WWW-Authenticate": authenticate_value},
        )
    return user_in_db


async def get_current_active_user(
    current_user: Annotated[User, Security(get_current_user)],
) -> User:
    """
    Ensures the currently authenticated user is active.

    This function is typically used as a FastAPI dependency to enforce that
    only active users can access certain routes.

    Args:
        current_user (User): The authenticated user, provided by `get_current_user`.

    Returns:
        User: The current active user.

    Raises:
        HTTPException 400: If the user is not active.
    """

    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user


def black_list_token(jti: str, ttl: int) -> None:
    """
    blacklists the token using the token's id and setting
    and setting a time to live.
    """
    redis_client.setex(f"blacklist:{jti}", ttl, "true")


def is_token_blacklisted(jti: str) -> bool:
    """checks to see if the token is already blacklisted"""
    return redis_client.exists(f"blacklist:{jti}") == 1


def logout(token: str) -> dict:
    """
    Logs out the user by blacklisting the provided JWT token.

    This function extracts the unique token identifier (JTI) from the given
    JWT, calculates its remaining time-to-live (TTL), and stores it in a
    Redis blacklist. This ensures that the token can no longer be used for
    authentication, effectively logging the user out.

    Args:
        token (str): The JWT access or refresh token to be invalidated.

    Returns:
        dict: A confirmation message indicating successful logout.

    Raises:
        HTTPException: If the token is invalid or malformed.
    """

    invalid_token = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token"
    )

    try:
        payload = jwt.decode(
            token, REFRESH_SECRET, algorithms=ALGORITHM
        )
        jti = payload.get("jti")
        exp = payload.get("exp")
        if not jti or not exp:
            raise invalid_token
        if redis_client.exists(f"blacklist:{jti}") == 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Token already blacklisted",
            )
        ttl = exp - int(datetime.now(timezone.utc).timestamp())
        black_list_token(jti, ttl)
        return user_schemas.LogoutResponseSchema(detail="Logged out successfully")

    except InvalidTokenError:
        raise invalid_token


async def create_access_token_from_refresh(
    token: str, session: AsyncSession
) -> user_schemas.NewAccessTokenResponseSchema:
    """
    Generates a new JWT access token using a valid refresh token.

    The function decodes the provided refresh token, validates its integrity,
    and issues a new access token based on the user data embedded in the refresh token.
    The new access token includes a fresh expiration time.

    Args:
        token (str): The refresh token provided by the client.
        session (Session): The database session used to validate the user (if necessary).

    Returns:
        str: A newly generated JWT access token.

    Raises:
        HTTPException: If the refresh token is invalid, expired, or blacklisted.
    """

    try:
        payload = jwt.decode(
            token, REFRESH_SECRET, algorithms=ALGORITHM
        )
        jti = payload.get("jti")
        username = payload.get("sub")
        result = await session.execute(
            select(User.name, User.scopes).where(User.name == username)
        )
        user_in_db = result.one_or_none()

        if not jti or not user_in_db:
            raise HTTPException(
                status_code=400, detail="Invalid refresh token")

        username_db, scopes_db = user_in_db
        if is_token_blacklisted(jti) == 1:
            raise HTTPException(
                status_code=401, detail="Token has been revoked")
        access_token = create_access_token(
            timedelta(minutes=30),
            data={"sub": username_db, "scopes": scopes_db}
        )
        return user_schemas.NewAccessTokenResponseSchema(access_token=access_token)

    except InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
