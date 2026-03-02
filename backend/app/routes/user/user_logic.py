from dotenv import load_dotenv
from app.auth_logic import pwd_context
from app.aws_secretes import get_secret
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import BackgroundTasks, Depends, File, HTTPException, UploadFile, status
from fastapi.security import OAuth2PasswordBearer
# from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

from sqlalchemy import insert, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas import user_schemas
from app.models.app_models import Reservation, User
from app.schemas import reservations_schmeas
password_hash = PasswordHash.recommended()


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/user/sign-in")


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


class UserService:

    @staticmethod
    async def create_user_account_logic(
        user_data: user_schemas.UserCreateAccountSchemaIn,
        session: AsyncSession,
    ) -> user_schemas.UserCreateAccountSchemaOut:
        """
        The logic for creating a user. It recives the username, password,
        and email from the request and saves them in the db.
        It also sets the is_active field to True.
        """

        stmt = insert(User).values(
            name=user_data.name,
            email=user_data.email,
            password=password_hash.hash(user_data.password),
            # When creating the account set is_active to True
            is_active=True,
        )

        await session.execute(stmt)
        await session.commit()

        return user_schemas.UserCreateAccountSchemaOut(
            details=f"Your account has been created {user_data.name}."
        )

    @staticmethod
    async def update_email(
        new_email: str, user: User, session: AsyncSession
    ) -> user_schemas.UpdateEmailResponseSchema:
        """
        Updates the authenticated user's email address in the database.
        """
        stmt = (
            update(User)
            .where(User.user_id == user.user_id)
            .values(email=new_email)
            .returning(User.user_id)
        )

        result = await session.execute(stmt)
        updated_user_id = result.scalar_one_or_none()

        if not updated_user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to update email address"
            )
        await session.commit()
        return user_schemas.UpdateEmailResponseSchema(
            detail='Your email has been updated.'
        )

    @staticmethod
    async def update_password(
        new_password: str, user: User, session: AsyncSession
    ) -> user_schemas.UpdatePasswordResponseSchema:
        """
        Updates the authenticated user's password directly using the provided User object.
        Returns:
            dict: A success message indicating the password was updated.
        Raises:
            HTTPException: If the user is not found in the database.
        """

        stmt = (
            update(User)
            .where(User.user_id == user.user_id)
            .values(password=pwd_context.hash(new_password))
            .returning(User.user_id)
        )

        result = await session.execute(stmt)
        updated_user_id = result.scalar_one_or_none()

        if not updated_user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to update email address"
            )
        await session.commit()
        return user_schemas.UpdatePasswordResponseSchema(detail="Password updated")

    @staticmethod
    async def update_username(
        new_username: str, user: User, session: AsyncSession
    ) -> user_schemas.UpdateUsernameResponseSchema:
        """
        Updates the authenticated user's username in the database.
        """
        stmt = (
            update(User)
            .where(User.user_id == user.user_id)
            .values(name=new_username)
            .returning(User.user_id)
        )

        result = await session.execute(stmt)
        updated_user_id = result.scalar_one_or_none()

        if not updated_user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to update email address"
            )
        await session.commit()
        return user_schemas.UpdateUsernameResponseSchema(detail="Username updated.")

    @staticmethod
    async def get_all_user_reservations(user: User, session: AsyncSession):
        stmt = select(Reservation).where(Reservation.user_id == user.user_id)
        car_reservations = (await session.execute(stmt)).scalars().all()
        return [
            reservations_schmeas.ReservationSchmeaOut(reservation_id=car.reservation_id,
                                                      car_id=car.car_id,
                                                      user_id=car.user_id,
                                                      start_datetime=car.start_datetime,
                                                      end_datetime=car.end_datetime,
                                                      pickup_location=car.pickup_location,
                                                      dropoff_location=car.dropoff_location,
                                                      price_per_day=car.price_per_day,
                                                      total_price=car.total_price,
                                                      status=car.status,
                                                      payment_status=car.payment_status,
                                                      stripe_payment_intent_id=car.stripe_payment_intent_id,
                                                      created_at=car.created_at)
            for car in car_reservations
        ]
