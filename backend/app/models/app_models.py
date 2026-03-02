from decimal import Decimal
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy.ext.asyncio import AsyncAttrs
from sqlalchemy import CheckConstraint, String, JSON, MetaData, DateTime, Boolean, ForeignKey, Integer, DECIMAL, Text, func
import uuid
from datetime import datetime


class Base(DeclarativeBase, AsyncAttrs):
    """Base class for all models"""

    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_`%(constraint_name)s`",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {
        datetime: DateTime(timezone=True),
    }


class User(Base):
    __tablename__ = 'user'

    user_id: Mapped[uuid.UUID] = mapped_column(
        default=lambda: uuid.uuid4(), primary_key=True, unique=True)

    name: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(), unique=True, nullable=False)
    password: Mapped[str] = mapped_column(String(), nullable=False)
    scopes: Mapped[list[str]] = mapped_column(
        JSON, default=lambda: ["user"], nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    phone_number: Mapped[str] = mapped_column(
        String(20), nullable=True, unique=True)
    car_reviews: Mapped[list["CarReview"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan"
    )
    reservations: Mapped['Reservation'] = relationship(back_populates='user')


class Car(Base):
    __tablename__ = "car"

    car_id: Mapped[uuid.UUID] = mapped_column(
        default=lambda: uuid.uuid4(), primary_key=True, unique=True)
    registration_number: Mapped[str] = mapped_column(
        String(20), unique=True, nullable=False)
    model: Mapped[str] = mapped_column(String(30), nullable=False)
    brand: Mapped[str] = mapped_column(String(50), nullable=False)
    transmission_type: Mapped[str] = mapped_column(String(30), nullable=False)
    doors: Mapped[int] = mapped_column(Integer, nullable=False)
    passenger_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    fuel_type: Mapped[str] = mapped_column(String(30), nullable=False)
    car_class: Mapped[str] = mapped_column(String(30), nullable=False)
    trunk_size: Mapped[int] = mapped_column(Integer)  # liters
    price_per_day:  Mapped[float] = mapped_column(
        DECIMAL(6, 2), nullable=False)
    has_ac: Mapped[bool] = mapped_column(Boolean, default=True)
    location: Mapped[str] = mapped_column(String(30), nullable=False)
    car_status: Mapped[str] = mapped_column(
        String(30), nullable=False)  # Active / Maintenance / Inactive
    images: Mapped[list["CarImage"]] = relationship(
        back_populates="car",
        cascade="all, delete-orphan"
    )

    reviews: Mapped[list["CarReview"]] = relationship(
        back_populates="car",
        cascade="all, delete-orphan"
    )
    reservations: Mapped['Reservation'] = relationship(back_populates='car')


class CarReview(Base):
    __tablename__ = "car_reviews"

    review_id: Mapped[uuid.UUID] = mapped_column(
        default=lambda: uuid.uuid4(), primary_key=True, unique=True)

    car_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("car.car_id", ondelete="CASCADE"),
        nullable=False
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.user_id", ondelete="CASCADE"),
        nullable=False
    )

    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)

    car: Mapped["Car"] = relationship(back_populates="reviews")
    user: Mapped["User"] = relationship(back_populates="car_reviews")

    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="rating_range"),
    )


class CarImage(Base):
    __tablename__ = "car_images"

    image_id: Mapped[uuid.UUID] = mapped_column(
        default=lambda: uuid.uuid4(), primary_key=True, unique=True)
    car_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(
        "car.car_id", ondelete="CASCADE"), nullable=False)
    url: Mapped[str] = mapped_column(String(200), nullable=False)
    car: Mapped["Car"] = relationship(back_populates="images")


class Reservation(Base):
    __tablename__ = 'reservation'
    reservation_id: Mapped[uuid.UUID] = mapped_column(
        default=lambda: uuid.uuid4(), primary_key=True, unique=True)
    car_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("car.car_id", ondelete="CASCADE"),
        nullable=False,
        index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("user.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    start_datetime: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True
    )

    end_datetime: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True
    )
    pickup_location: Mapped[str] = mapped_column(String(50), nullable=False)
    dropoff_location: Mapped[str] = mapped_column(String(50), nullable=False)
    price_per_day: Mapped[Decimal] = mapped_column(
        DECIMAL(6, 2),
        nullable=False
    )

    total_price: Mapped[Decimal] = mapped_column(
        DECIMAL(8, 2),
        nullable=False
    )

    # Booking status: pending_payment | confirmed | cancelled | completed
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending_payment"
    )

    # Payment status: pending | paid | failed | refunded
    payment_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending"
    )

    # Stripe PaymentIntent ID — populated after PaymentIntent creation
    stripe_payment_intent_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        unique=True,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # ORM relationships
    car: Mapped["Car"] = relationship(back_populates="reservations")
    user: Mapped["User"] = relationship(back_populates="reservations")
