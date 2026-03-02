from typing import List
import uuid

from fastapi import Depends, HTTPException, UploadFile, status
from sqlalchemy import delete, insert, update, select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload
from app.auth_logic import get_current_active_user
from app.models.app_models import Car, CarImage, Reservation
from app.schemas import car_schemas, reservations_schmeas

from app.celery_tasks import delete_image_s3_task, upload_image_to_s3_task
from app.redis_client import redis_client
from dotenv import load_dotenv
import os
from app.models.app_models import User
from app.aws_secretes import get_secret
from app.logger import logger

load_dotenv()
environment = os.getenv("ENVIRONMENT")


if environment == "production":
    # Load secrets from AWS
    secrets = get_secret()

    BUCKET = secrets["BUCKET"]

if environment == "development":
    BUCKET = os.getenv("BUCKET")


class AdminService:
    @staticmethod
    def require_admin(current_active_user=Depends(get_current_active_user)):
        if "admin" not in current_active_user.scopes:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin privileges required",
            )
        return current_active_user

    @staticmethod
    async def save_car(
        car_data: car_schemas.CarSchemaIn,
        session: AsyncSession,
    ):
        stmt = (
            insert(Car)
            .values(
                registration_number=car_data.registration_number,
                transmission_type=car_data.transmission_type.value,
                doors=car_data.doors,
                passenger_capacity=car_data.passenger_capacity,
                fuel_type=car_data.fuel_type.value,
                car_class=car_data.car_class.value,
                trunk_size=car_data.trunk_size,
                price_per_day=car_data.price_per_day,
                has_ac=car_data.has_ac,
                location=car_data.location,
                car_status=car_data.car_status,
                brand=car_data.brand,
                model=car_data.model,
            )
            .returning(Car.car_id)
        )

        result = await session.execute(stmt)
        car_id = result.scalar_one_or_none()

        if not car_id:
            logger.error("car not saved")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to save car"
            )

        image_records = []
        for image in car_data.images:
            # get extension of the file
            ext = image.filename.split(".")[-1]
            content_type = f"image/{ext}"
            car_key = f"{car_id}-{uuid.uuid4()}.{ext}"
            body = await image.read()

            # schedule S3 upload with Celery
            upload_image_to_s3_task.delay(
                body=body,
                content_type=content_type,
                key=car_key,
                bucket=BUCKET,
            )

            # prepare record for bulk insert
            image_records.append(
                {
                    "car_id": car_id,
                    "url": car_key,  # store the S3 key as the URL
                }
            )

        # Bulk insert images
        if image_records:
            await session.execute(insert(CarImage), image_records)

        #  Commit all at once
        await session.commit()
        redis_client.delete("car_class_stats")
        logger.info("care saved")

        return car_schemas.CarSchemaOut(detail="Car saved successfully")

    @staticmethod
    async def update_price_car(
        new_price: str, registration_number: str, session: AsyncSession
    ) -> car_schemas.UpdatePriceSchemaOut:
        """
        Updates car price in database.
        """

        stmt = select(Car.car_id).where(
            Car.registration_number == registration_number)
        car_id = (await session.execute(stmt)).scalar_one_or_none()
        if not car_id:
            logger.error("No car found")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No car with the registration {registration_number} found.",
            )
        stmt = (
            update(Car)
            .where(Car.registration_number == registration_number)
            .values(price_per_day=new_price)
            .returning(Car.car_id)
        )

        result = await session.execute(stmt)
        updated_car_id = result.scalar_one_or_none()

        if not updated_car_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to update car price",
            )
        await session.commit()
        return car_schemas.UpdatePriceSchemaOut(detail="Price car updated.")

    @staticmethod
    async def remove_car(
        registration_number: str, session: AsyncSession
    ) -> car_schemas.RemoveCarSchemaOut:
        """
        Remove car from database and images from s3.
        """

        stmt = (
            select(Car)
            .options(joinedload(Car.images))
            .where(Car.registration_number == registration_number)
        )
        car = (await session.execute(stmt)).unique().scalar_one_or_none()
        if not car:
            logger.error("No car found")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No car with the registration {registration_number} found.",
            )
        car_image_urls = [url.url for url in car.images]
        # removing images from s3
        for image_url in car_image_urls:
            delete_image_s3_task.delay(bucket=BUCKET, key=image_url)

        remove_car = (
            delete(Car)
            .where(Car.registration_number == registration_number)
            .returning(Car.car_id)
        )

        result = await session.execute(remove_car)
        removed_car_id = result.scalar_one_or_none()

        if not removed_car_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to update car price",
            )

        await session.commit()
        redis_client.delete("car_class_stats")
        return car_schemas.RemoveCarSchemaOut(detail="Car removed from fleet.")

    @staticmethod
    async def get_all_reservations(session: AsyncSession):
        stmt = select(Reservation)
        car_reservations = (await session.execute(stmt)).scalars().all()
        return [
            reservations_schmeas.ReservationSchmeaOut(reservation_id=car.reservation_id,
                                                      car_id=car.car_id,
                                                      user_id=car.user_id,
                                                      start_datetime=car.start_datetime,
                                                      end_datetime=car.start_datetime,
                                                      pickup_location=car.pickup_location,
                                                      dropoff_location=car.dropoff_location,
                                                      price_per_day=car.price_per_day,
                                                      total_price=car.total_price,
                                                      status=car.status,
                                                      payment_status=car.payment_status,
                                                      created_at=car.created_at)
            for car in car_reservations
        ]
