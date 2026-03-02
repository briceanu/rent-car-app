"""
Stripe webhook handler.

This router exposes a single unauthenticated endpoint that Stripe calls
after payment events. It must NOT have any FastAPI auth dependencies
because the request originates from Stripe's servers, not from users.

Security is provided instead by verifying the `Stripe-Signature` header
using the webhook signing secret (STRIPE_WEBHOOK_SECRET).
"""

from typing import Annotated

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.celery_tasks import celery_send_email_task
from app.db.db_connection import get_db_connection
from app.logger import logger
from app.models.app_models import Reservation, User
from app.routes.payment.stripe_config import STRIPE_WEBHOOK_SECRET

router = APIRouter(prefix="/api/v1/payments", tags=["payment routes"])


@router.post(
    "/webhook",
    status_code=status.HTTP_200_OK,
    summary="Stripe webhook receiver",
    description=(
        "Receives and verifies events from Stripe. "
        "Handles payment_intent.succeeded and payment_intent.payment_failed. "
        "This endpoint must NOT be protected by JWT auth — Stripe calls it directly."
    ),
)
async def stripe_webhook(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_connection)],
):
    """
    Verify the incoming Stripe webhook signature, then dispatch the event.

    payment_intent.succeeded  -> reservation status = 'confirmed',
                                 payment_status = 'paid',
                                 send booking confirmation email via Celery.

    payment_intent.payment_failed -> reservation status = 'cancelled',
                                     payment_status = 'failed'.
    """
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    if not sig_header:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Stripe-Signature header",
        )

    try:
        event = stripe.Webhook.construct_event(
            payload=payload,
            sig_header=sig_header,
            secret=STRIPE_WEBHOOK_SECRET,
        )
    except stripe.SignatureVerificationError:
        logger.error("Stripe webhook signature verification failed")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Stripe signature",
        )
    except Exception as exc:
        logger.error(f"Stripe webhook construction error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed webhook payload",
        )

    event_type = event["type"]
    payment_intent = event["data"]["object"]
    payment_intent_id: str = payment_intent["id"]

    logger.info(
        f"Stripe webhook received: {event_type} | pi={payment_intent_id}")

    if event_type == "payment_intent.succeeded":
        await _handle_payment_succeeded(payment_intent, payment_intent_id, session)

    elif event_type == "payment_intent.payment_failed":
        await _handle_payment_failed(payment_intent_id, session)

    else:
        # Acknowledge events we do not handle so Stripe does not retry them
        logger.info(f"Unhandled Stripe event type: {event_type}")

    # Stripe requires a 200 response to acknowledge receipt
    return {"received": True}


# ---------------------------------------------------------------------------
# Private helpers
# ---------------------------------------------------------------------------

async def _handle_payment_succeeded(
    payment_intent: dict,
    payment_intent_id: str,
    session: AsyncSession,
) -> None:
    """
    Confirm the reservation and dispatch a booking confirmation email.
    """
    # Locate the reservation by PaymentIntent ID
    reservation_stmt = (
        select(Reservation)
        .where(Reservation.stripe_payment_intent_id == payment_intent_id)
    )
    reservation = (await session.execute(reservation_stmt)).scalar_one_or_none()

    if not reservation:
        logger.error(
            f"payment_intent.succeeded: no reservation found for pi={payment_intent_id}"
        )
        # Return without raising — we still ack to Stripe so it does not retry forever
        return

    # Update reservation to confirmed + paid
    await session.execute(
        update(Reservation)
        .where(Reservation.stripe_payment_intent_id == payment_intent_id)
        .values(status="confirmed", payment_status="paid")
    )

    # Fetch user details for the confirmation email
    user_stmt = select(User).where(User.user_id == reservation.user_id)
    user = (await session.execute(user_stmt)).scalar_one_or_none()

    await session.commit()
    logger.info(
        f"Reservation {reservation.reservation_id} confirmed after successful payment"
    )

    # Send booking confirmation email via Celery (non-blocking)
    if user:
        logger.info('Email sent to the client')
        celery_send_email_task.delay(
            user.email,
            str(reservation.start_datetime),
            str(reservation.end_datetime),
            reservation.pickup_location,
            reservation.dropoff_location,
            # Car brand/model are not on the Reservation row; use placeholders
            # so the email still goes out. The admin can see full details.
            payment_intent.get("description", "Your reserved car"),
            "",
            float(reservation.total_price),
        )


async def _handle_payment_failed(
    payment_intent_id: str,
    session: AsyncSession,
) -> None:
    """
    Mark the reservation as cancelled when payment fails.
    """
    result = await session.execute(
        update(Reservation)
        .where(Reservation.stripe_payment_intent_id == payment_intent_id)
        .values(status="cancelled", payment_status="failed")
        .returning(Reservation.reservation_id)
    )
    cancelled_id = result.scalar_one_or_none()

    if not cancelled_id:
        logger.error(
            f"payment_intent.payment_failed: no reservation found for pi={payment_intent_id}"
        )
        return

    await session.commit()
    logger.info(
        f"Reservation {cancelled_id} cancelled after payment failure (pi={payment_intent_id})"
    )
