from decimal import Decimal
import json
import math
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.schemas import car_schemas, reservations_schmeas
from sqlalchemy import select, and_, insert, update, func
from sqlalchemy.orm import load_only, joinedload
from app.models.app_models import Car, Reservation, User, CarReview
from fastapi import HTTPException, status
from app.aws_logic import AwsService
from dotenv import load_dotenv
from app.aws_secretes import get_secret
from app.redis_client import redis_client
import stripe
import os
from app.logger import logger


class _DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return str(obj)
        return super().default(obj)


load_dotenv()

# Import stripe_config so stripe.api_key is configured at module load time
from app.routes.payment import stripe_config  # noqa: F401  (side-effect import)

aws_client = AwsService()


environment = os.getenv("ENVIRONMENT")

# loading secrets from aws
if environment == "production":
    secrets = get_secret()
    BUCKET = secrets["BUCKET"]

# loading environment variables for development
if environment == "development":
    BUCKET = os.getenv("BUCKET")


class CarService:
    @classmethod
    def calculate_total_price(cls, end_datetime, start_datetime, price_per_day):
        duration = end_datetime - start_datetime
        days = math.ceil(duration.total_seconds() / 86400)

        total_price = (Decimal(days) * price_per_day).quantize(Decimal("0.01"))
        return total_price

    @staticmethod
    async def filter_cars_by_criteria(
        session: AsyncSession, filter_queries: car_schemas.QueryCarsSchemaIn
    ):

        stmt = (
            select(Car)
            .outerjoin(
                Reservation,
                and_(
                    Car.car_id == Reservation.car_id,
                    Reservation.start_datetime < filter_queries.end_date,
                    Reservation.end_datetime > filter_queries.start_date,
                ),
            )
            .options(joinedload(Car.images))
            # Car has no conflicting reservations
            .where(Reservation.car_id.is_(None))
            .offset(filter_queries.offset)
            .limit(filter_queries.limit + 1)
        )
        # Apply filters
        conditions = []

        if filter_queries.seats:
            conditions.append(Car.passenger_capacity >= filter_queries.seats)

        if filter_queries.transmission_type:
            conditions.append(Car.transmission_type ==
                              filter_queries.transmission_type)

        if filter_queries.car_class:
            conditions.append(Car.car_class == filter_queries.car_class)

        if filter_queries.location:
            conditions.append(Car.location == filter_queries.location)

        if filter_queries.max_price:
            conditions.append(Car.price_per_day <= filter_queries.max_price)
        if filter_queries.min_price:
            conditions.append(Car.price_per_day >= filter_queries.min_price)

        if conditions:
            stmt = stmt.where(and_(*conditions))

        # Apply sorting

        if filter_queries.sort_by == "higher_price":
            stmt = stmt.order_by(Car.price_per_day.desc())
        else:
            stmt = stmt.order_by(Car.price_per_day.asc())

        result = await session.execute(stmt)

        # to the client also return total price of the rent car
        return [
            car_schemas.AllCarSchemaOut(
                car_id=car.car_id,
                registration_number=car.registration_number,
                brand=car.brand,
                model=car.model,
                transmission_type=car.transmission_type,
                doors=car.doors,
                passenger_capacity=car.passenger_capacity,
                fuel_type=car.fuel_type,
                car_class=car.car_class,
                trunk_size=car.trunk_size,
                price_per_day=car.price_per_day,
                has_ac=car.has_ac,
                location=car.location,
                car_status=car.car_status,
                total_price=CarService.calculate_total_price(
                    filter_queries.end_date,
                    filter_queries.start_date,
                    car.price_per_day,
                ),
                images=[
                    aws_client.get_s3_presigned_url(key=img.url, bucket=BUCKET)
                    for img in car.images
                ]
                if car.images
                else [],
            )
            for car in result.scalars().unique().all()
        ]

    @staticmethod
    async def book_car(
        user: User,
        book_car_data: car_schemas.BookCarSchemaIn,
        session: AsyncSession,
    ) -> reservations_schmeas.BookingPaymentSchemaOut:
        """
        Creates a pending reservation and a Stripe PaymentIntent.

        Flow:
          1. Validate dates and locate the car.
          2. Insert a Reservation row with status='pending_payment'.
          3. Create a Stripe PaymentIntent for the total amount (in cents).
          4. Persist the PaymentIntent ID on the reservation row.
          5. Return the PaymentIntent client_secret to the frontend.

        The reservation is only confirmed once the Stripe webhook fires
        `payment_intent.succeeded` (handled in payment_routes.py).
        The confirmation email is also sent from the webhook handler.
        """
        if book_car_data.end_datetime <= book_car_data.start_datetime:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="end_datetime must be after start_datetime",
            )
        # Find car in db
        car_stmt = (
            select(Car)
            .options(load_only(Car.car_id, Car.price_per_day, Car.brand, Car.model))
            .where(Car.car_id == book_car_data.car_id)
        )
        car_from_db = (await session.execute(car_stmt)).scalar_one_or_none()
        if not car_from_db:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No car with the id {book_car_data.car_id} found.",
            )

        total_price = CarService.calculate_total_price(
            book_car_data.end_datetime,
            book_car_data.start_datetime,
            car_from_db.price_per_day,
        )

        # Insert reservation with pending_payment status
        reservation_stmt = (
            insert(Reservation)
            .values(
                car_id=book_car_data.car_id,
                user_id=user.user_id,
                start_datetime=book_car_data.start_datetime,
                end_datetime=book_car_data.end_datetime,
                pickup_location=book_car_data.pickup_location,
                dropoff_location=book_car_data.dropoff_location,
                price_per_day=car_from_db.price_per_day,
                total_price=total_price,
                status="pending_payment",
                payment_status="pending",
            )
            .returning(Reservation.reservation_id)
        )
        reservation_id = (await session.execute(reservation_stmt)).scalar_one_or_none()
        if not reservation_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not create reservation.",
            )

        # Convert total_price to cents (Stripe expects integer cents)
        amount_cents = int(total_price * 100)

        try:
            payment_intent = stripe.PaymentIntent.create(
                amount=amount_cents,
                currency="eur",
                metadata={
                    "reservation_id": str(reservation_id),
                    "user_id": str(user.user_id),
                    "car_id": str(book_car_data.car_id),
                },
                description=(
                    f"Car rental reservation {reservation_id} "
                    f"for {car_from_db.brand} {car_from_db.model}"
                ),
            )
        except stripe.StripeError as exc:
            # Roll back the reservation so the car is not blocked
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Stripe error: {exc.user_message}",
            )

        # Persist the PaymentIntent ID on the reservation row
        update_stmt = (
            update(Reservation)
            .where(Reservation.reservation_id == reservation_id)
            .values(stripe_payment_intent_id=payment_intent.id)
        )
        await session.execute(update_stmt)
        await session.commit()

        return reservations_schmeas.BookingPaymentSchemaOut(
            reservation_id=reservation_id,
            client_secret=payment_intent.client_secret,
            total_price=float(total_price),
            currency="usd",
        )

    @staticmethod
    async def create_a_car_review(
        user: User,
        session: AsyncSession,
        review_car_data: car_schemas.CarReviewSchemaIn,
    ):
        car_stmt = select(Car.car_id).where(
            Car.car_id == review_car_data.car_id)
        car_id_from_db = (await session.execute(car_stmt)).scalar_one_or_none()
        # raise error if car not in db
        if not car_id_from_db:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No car with the id {review_car_data.car_id} found.",
            )
        stmt = (
            insert(CarReview)
            .values(
                car_id=review_car_data.car_id,
                user_id=user.user_id,
                rating=review_car_data.rating,
                description=review_car_data.description,
            )
            .returning(CarReview.review_id)
        )

        review_id = (await session.execute(stmt)).scalar_one_or_none()
        if not review_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Could not post review."
            )
        await session.commit()
        redis_client.delete(f"reviews:{review_car_data.car_id}")
        return car_schemas.CarReviewSchemaOut(detail="Car review saved.")

    @staticmethod
    async def get_all_car_reviews(session: AsyncSession, car_id: uuid.UUID):
        cache_key = f"reviews:{car_id}"
        cached = redis_client.get(cache_key)
        if cached:
            return [car_schemas.AllCarsReviewSchemaOut.model_validate(r) for r in json.loads(cached)]

        stmt = select(CarReview).where(CarReview.car_id == car_id)
        car_reviews = (await session.execute(stmt)).scalars().all()
        reviews = [
            car_schemas.AllCarsReviewSchemaOut(
                review_id=car.review_id,
                user_id=car.user_id,
                car_id=car.car_id,
                rating=car.rating,
                description=car.description,
            )
            for car in car_reviews
        ]
        redis_client.set(cache_key, json.dumps(
            [r.model_dump(mode="json") for r in reviews]), ex=3600)
        return reviews

    @staticmethod
    async def get_number_of_cars_by_car_class(session: AsyncSession):
        cache_key = "car_class_stats"
        cached = redis_client.get(cache_key)
        if cached:
            return json.loads(cached)

        stmt = select(func.count(Car.car_id), func.min(
            Car.price_per_day), Car.car_class).group_by(Car.car_class)
        result = (await session.execute(stmt)).all()
        data = [{'total number of cars': total, 'lowset price': price,
                 'car_category': category} for total, price, category in result]
        redis_client.set(cache_key, json.dumps(
            data, cls=_DecimalEncoder), ex=3600)
        return data

    # Refund a specific payment
    @staticmethod
    async def cancel_user_reservation(user: User, reservation_id: uuid.UUID, session: AsyncSession) -> str:
        # Update reservation and get PaymentIntent ID
        stmt = (
            update(Reservation)
            .where(Reservation.reservation_id == reservation_id, Reservation.user_id == user.user_id)
            .values(status='canceled', payment_status='refunded')
            .returning(Reservation.stripe_payment_intent_id)
        )
        row = (await session.execute(stmt)).scalar_one_or_none()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail='Could not update reservation'
            )

        stripe_payment_intent_id = row

        # Commit DB changes
        await session.commit()

        # Refund via Stripe (async safe)
        import asyncio
        try:
            refund = await asyncio.to_thread(
                stripe.Refund.create,
                payment_intent=stripe_payment_intent_id
            )
            logger.info(f'Refund status: {refund.status}')
        except stripe.error.StripeError as e:
            logger.error(f"Stripe refund failed: {e}")
            # optionally mark refund_failed in DB
            raise HTTPException(
                status_code=500, detail="Refund failed, please contact support")

        return 'Your car reservation has been canceled and refunded'
