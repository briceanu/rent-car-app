from decimal import Decimal
from app.schemas import car_schemas
import uuid
from typing import Annotated, List

from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, Path, Query, Security, status
from pydantic import Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from app.routes.admin.admin_logic import AdminService

from typing import Annotated
from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    Header,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.security import OAuth2PasswordRequestForm
# from jwt.exceptions import InvalidTokenError
from pydantic import EmailStr
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.app_models import User, Car, CarImage, Reservation, CarReview
from app.db.db_connection import get_db_connection
from fastapi import APIRouter
from sqlalchemy import select
from app import auth_logic
from app.schemas.car_schemas import validate_registration_number
from app.schemas import reservations_schmeas
from app.routes.admin import admin_logic
router = APIRouter(prefix="/api/v1/admin", tags=["admin routes"])


@router.get(
    "/user-all",
    status_code=status.HTTP_200_OK,
    # response_model=list[post_schema.PostSchemaReturn],
)
async def get_all_users(
    # current_user:Annotated[User,Security(get_current_active_user,scopes=['admin'])],
        async_session: AsyncSession = Depends(get_db_connection)):
    stmt = select(Reservation.car_id, Reservation.created_at)
    users = (await async_session.execute(stmt)).all()
    return [{'id': car_id, 'created': created}for car_id, created in users]
    # return users


@router.get("/check")
async def admin_me(current_active_user: Annotated[User, Security(AdminService.require_admin, scopes=['admin'])]):
    return {
        "scopes": current_active_user.scopes,
    }


@router.post('/save-car',
             dependencies=[
                 Security(auth_logic.get_current_active_user, scopes=["admin"])],
             response_model=car_schemas.CarSchemaOut)
async def upload_car(car_data: Annotated[car_schemas.CarSchemaIn, File()],
                     session: AsyncSession = Depends(get_db_connection)):
    try:
        create_account = await AdminService.save_car(car_data, session)
        return create_account

    except IntegrityError as e:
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


@router.patch(
    "/update-car-price/{registration_number}",
    status_code=status.HTTP_200_OK,
    dependencies=[
        Security(auth_logic.get_current_active_user, scopes=["admin"])],
    response_model=car_schemas.UpdatePriceSchemaOut)
async def update_car_price_by_registration_number(
    new_price: Annotated[Decimal, Body(ge=0, max_digits=6, decimal_places=2)],
    registration_number: str = Path(...,
                                    description="Car registration number"),
    session: AsyncSession = Depends(get_db_connection),
) -> car_schemas.UpdatePriceSchemaOut:

    registration_number = validate_registration_number(registration_number)

    try:
        update_car_price = await AdminService.update_price_car(
            new_price=new_price, session=session, registration_number=registration_number
        )
        return update_car_price
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.delete(
    "/remove-car/{registration_number}",
    status_code=status.HTTP_200_OK,
    dependencies=[
        Security(auth_logic.get_current_active_user, scopes=["admin"])],
    response_model=car_schemas.RemoveCarSchemaOut
)
async def delete_car_by_registration_number(
    registration_number: str = Path(...,
                                    description="Car registration number"),
    session: AsyncSession = Depends(get_db_connection),
) -> car_schemas.RemoveCarSchemaOut:
    try:
        delete_car = await AdminService.remove_car(
            session=session, registration_number=registration_number
        )
        return delete_car
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.get(
    "/reservations",
    status_code=status.HTTP_200_OK,
    dependencies=[
        Security(auth_logic.get_current_active_user, scopes=["admin"])],
    response_model=list[reservations_schmeas.ReservationSchmeaOut]
)
async def get_all_reservations(
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await AdminService.get_all_reservations(
            session=session
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")
