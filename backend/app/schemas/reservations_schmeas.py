import uuid
from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class ReservationSchmeaOut(BaseModel):
    reservation_id: uuid.UUID
    car_id: uuid.UUID
    user_id: uuid.UUID
    start_datetime: datetime
    end_datetime: datetime
    pickup_location: str
    dropoff_location: str
    price_per_day: float
    total_price: float
    status: str
    payment_status: str
    stripe_payment_intent_id: Optional[str] = None
    created_at: datetime

    model_config = {'from_attributes': True}


class BookingPaymentSchemaOut(BaseModel):
    """
    Returned after a car booking is created.
    The frontend uses client_secret to complete payment via Stripe.js.
    The reservation starts in 'pending_payment' status and is confirmed
    only after the Stripe webhook fires payment_intent.succeeded.
    """
    reservation_id: uuid.UUID
    client_secret: str
    total_price: float
    currency: str = "eur"
