
from typing import Annotated
from fastapi import (
    APIRouter,
    Depends,
    Header,
    HTTPException,
    Security,
    status,
)
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from jwt import InvalidTokenError


from app.models.app_models import User
from app.db.db_connection import get_db_connection
from app.routes.user.user_logic import UserService
from app.schemas import user_schemas
from app import auth_logic
from datetime import timedelta

from app.schemas import reservations_schmeas

router = APIRouter(prefix="/api/v1/user", tags=["users routes"])


@router.post(
    "/sign-up",
    status_code=status.HTTP_201_CREATED,
    response_model=user_schemas.UserCreateAccountSchemaOut,
)
async def create_user_account(
    user_data: user_schemas.UserCreateAccountSchemaIn,
    session: Annotated[AsyncSession, Depends(get_db_connection)],
) -> user_schemas.UserCreateAccountSchemaOut:
    """
    Creates a new user account with the provided username, email, and password.

    This endpoint receives user registration data, hashes the password, stores
    the user in the database, and activates the account by default.

    Request body:
        - username (str)
        - password (str)
        - email (str)

    Returns:
        A success message indicating that the user account was created.

    Raises:
        HTTPException: If the username or email already exists or a server error occurs.
    """
    try:
        create_account = await UserService.create_user_account_logic(user_data, session)
        return create_account

    except IntegrityError as e:
        if "uq_user_name" in str(e.orig):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Username '{user_data.name}' is already taken."
            )
        if "uq_user_email" in str(e.orig):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Email '{user_data.email}' is already registered."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=f"{str(e.orig)}"
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occured: {str(e)}",
        )


@router.post(
    "/sign-in", status_code=status.HTTP_200_OK, response_model=user_schemas.TokenSchemaOut
)
async def sign_in(
    form_data: Annotated[str, Depends(OAuth2PasswordRequestForm)],
    session: AsyncSession = Depends(get_db_connection),
) -> user_schemas.TokenSchemaOut:
    """
    Authenticates a user and returns access and refresh tokens.

    This endpoint validates the user's credentials against the database.
    If valid, it returns a JWT access token and refresh token for
    authenticated access.

    Form data (x-www-form-urlencoded):
        - username (str)
        - password (str)

    Returns:
        A dictionary containing:
        - token_type (str): always "bearer"
        - access_token (str)
        - refresh_token (str)

    Raises:
        HTTPException: If the credentials are invalid.
    """
    unauthoriezed_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid username or password",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user = await auth_logic.authenticate_user(
        form_data.username, form_data.password, session
    )
    if not user:
        raise unauthoriezed_exception
    access_token = auth_logic.create_access_token(
        timedelta(minutes=30), data={"sub": form_data.username, "scopes": user.scopes}
    )
    refresh_token = auth_logic.create_refresh_token(
        timedelta(hours=8), data={"sub": form_data.username, "scopes": user.scopes}
    )
    return user_schemas.TokenSchemaOut(
        token_type="bearer",
        access_token=access_token,
        refresh_token=refresh_token,

    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    response_model=user_schemas.LogoutResponseSchema,
)
async def logout_user(token: Annotated[str, Header()]) -> dict:
    """
    Logs out a user by blacklisting the provided JWT token.

    The token is expected to be passed in the request header.
    If the token is valid, it is added to the blacklist so it
    cannot be used again. This effectively logs the user out
    by preventing further authenticated access with that token.

    Raises:
        HTTPException: If the token is invalid or blacklisting fails.
    """
    try:
        response = auth_logic.logout(token)
        return response
    except HTTPException:
        raise
    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token"

        )


@router.post(
    "/new-access-token",
    status_code=status.HTTP_200_OK,
    response_model=user_schemas.NewAccessTokenResponseSchema,
)
async def get_new_access_token_from_refresh(
    token: Annotated[str, Header()], session: AsyncSession = Depends(get_db_connection)
) -> dict:
    """
    Generates a new access token using a valid refresh token.

    This endpoint is used when the client's access token has expired.
    The client must provide a valid refresh token in the request header.
    If the refresh token is valid and not blacklisted, a new access token
    is issued and returned.

    Args:
        token (str): The refresh token sent in the request header.
        session (Session): The database session for validating the user if needed.

    Returns:
        dict: A dictionary containing the newly generated access token.

    Raises:
        HTTPException: If the refresh token is missing, invalid, expired, or blacklisted.
    """
    try:
        new_acess_token = await auth_logic.create_access_token_from_refresh(
            token, session
        )
        return new_acess_token
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.patch(
    "/update-email",
    status_code=status.HTTP_200_OK,
    response_model=user_schemas.UpdateEmailResponseSchema,
)
async def update_user_email(
    user: Annotated[User, Security(auth_logic.get_current_active_user, scopes=['user'])],
    data: user_schemas.UserEmailUpdate,
    session: AsyncSession = Depends(get_db_connection),
) -> user_schemas.UpdateEmailResponseSchema:
    """
    Update the authenticated user's email address.
    Args:
        data (UserEmailUpdate): New email data for the user.
        user (User): Currently authenticated active user.
        session (Session): Database session.
    Returns:
        dict: Confirmation message or updated user info.
    """

    try:
        update_user_email_result = await UserService.update_email(
            data.new_email, user, session
        )
        return update_user_email_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.patch(
    "/update-password",
    status_code=status.HTTP_200_OK,
    response_model=user_schemas.UpdatePasswordResponseSchema,
)
async def update_user_password(
    data: user_schemas.UpdatePassword,
    user: Annotated[User, Security(auth_logic.get_current_active_user, scopes=['user'])],
    session: AsyncSession = Depends(get_db_connection),
) -> dict:
    """
    Updates the password for the currently authenticated active user.
    Args:
        data (UpdatePassword): The new password data validated by the schema.
        user (User): The current active user retrieved from the JWT token.
        session (Session): Database session for performing update operations.

    Returns:
        dict: A confirmation message indicating success or failure.

    Raises:
        HTTPException: If validation fails or update cannot be completed.
    """
    try:
        update_password_result = await UserService.update_password(
            data.new_password, user, session
        )
        return update_password_result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.patch(
    "/update-username",
    status_code=status.HTTP_200_OK,
    response_model=user_schemas.UpdateUsernameResponseSchema,
)
async def update_username(
    data: user_schemas.UsernameUpdate,
    user: Annotated[User, Security(auth_logic.get_current_active_user, scopes=['user'])],
    session: AsyncSession = Depends(get_db_connection),
) -> user_schemas.UpdateUsernameResponseSchema:
    """
    Updates the username for the currently authenticated active user.
    Args:
        data (UsernameUpdate): The new username data validated by the schema.
        user (User): The current active user retrieved from the JWT token.
        session (Session): Database session for performing update operations.

    Returns:
        dict: A confirmation message indicating success or failure.

    Raises:
        HTTPException: If validation fails or the update cannot be completed.
    """
    try:
        update_username_result = await UserService.update_username(
            data.new_username, user, session
        )
        return update_username_result
    except IntegrityError as e:
        if "uq_user_name" in str(e.orig):
            # Extract the username from the error detail
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Username '{data.new_username}' is already taken."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=f"{str(e.orig)}"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.get(
    "/reservations",
    status_code=status.HTTP_200_OK,

    response_model=list[reservations_schmeas.ReservationSchmeaOut]
)
async def get_all_reservations_of_one_user(
    user: Annotated[User, Security(auth_logic.get_current_active_user, scopes=['user'])],
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await UserService.get_all_user_reservations(
            user=user, session=session
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")
