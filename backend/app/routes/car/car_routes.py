from typing import Annotated
import uuid
from fastapi import Body, Depends, HTTPException, APIRouter, Security, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.db_connection import get_db_connection
from app.schemas import car_schemas, reservations_schmeas
from app.routes.car.car_logic import CarService
from app import auth_logic
from app.models.app_models import User
from app.schemas.car_schemas import CarClass


router = APIRouter(prefix="/api/v1", tags=["car routes"])


@router.get(
    "/cars",
    status_code=status.HTTP_200_OK,
)
async def filter_cars(
    filter_queries: Annotated[car_schemas.QueryCarsSchemaIn, Query()],
    session: AsyncSession = Depends(get_db_connection),

):
    try:
        update_username_result = await CarService.filter_cars_by_criteria(
            session=session, filter_queries=filter_queries
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.post(
    "/book-car",
    status_code=status.HTTP_201_CREATED,
    response_model=reservations_schmeas.BookingPaymentSchemaOut,
    summary="Book a car and initiate Stripe payment",
    description=(
        "Creates a reservation in 'pending_payment' status and returns a Stripe "
        "PaymentIntent client_secret. The frontend must use Stripe.js to confirm "
        "the payment. Once payment succeeds, the Stripe webhook automatically "
        "transitions the reservation to 'confirmed' and sends a confirmation email."
    ),
)
async def book_car_by_client(
    user: Annotated[User, Security(auth_logic.get_current_active_user, scopes=["user"])],
    book_car_data: Annotated[car_schemas.BookCarSchemaIn, Body()],
    session: AsyncSession = Depends(get_db_connection),
) -> reservations_schmeas.BookingPaymentSchemaOut:
    try:
        result = await CarService.book_car(
            user=user, session=session, book_car_data=book_car_data
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.post(
    "/create-review",
    status_code=status.HTTP_201_CREATED,
)
async def book_car_by_client(
    user: Annotated[User,  Security(auth_logic.get_current_active_user, scopes=["user"])],
    review_car_data: Annotated[car_schemas.CarReviewSchemaIn, Body()],
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await CarService.create_a_car_review(
            user=user, session=session, review_car_data=review_car_data
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.get(
    "/reviews",
    status_code=status.HTTP_200_OK,
)
async def get_all_reviews(
    car_id: uuid.UUID,
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await CarService.get_all_car_reviews(
            session=session, car_id=car_id
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.get(
    "/total-number-of-cars",
    status_code=status.HTTP_200_OK,
)
async def get_all_reviews(
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await CarService.get_number_of_cars_by_car_class(
            session=session
        )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")


@router.post(
    "/cancel-reservation",
    status_code=status.HTTP_200_OK,
)
async def get_all_reviews(
    reservation_id: uuid.UUID,
    user: Annotated[User,  Security(auth_logic.get_current_active_user, scopes=["user"])],
    session: AsyncSession = Depends(get_db_connection),
):
    try:
        update_username_result = await CarService.cancel_user_reservation(user, reservation_id, session=session
                                                                          )
        return update_username_result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"An error occurred: {str(e)}")
