# RentCar App

A full-stack car rental platform. Users can search cars, make bookings, and pay via Stripe. Admins can manage the fleet, view all reservations, and upload car images to S3. Booking confirmation emails are sent automatically through AWS SES after a successful payment.

---

## Architecture Overview

```
rent_car_app/
├── backend/    FastAPI + PostgreSQL + Redis + Celery + Stripe + AWS
└── frontend/   React + TypeScript + Vite + Stripe.js
```

```
Browser (React)
     │
     │  REST API (JSON)
     ▼
FastAPI  ──►  PostgreSQL   (reservations, users, cars)
     │
     ├──►  Redis           (JWT blacklist, Celery broker/backend)
     │
     ├──►  Celery Worker   (email via SES, image upload/delete via S3)
     │
     └──►  Stripe          (PaymentIntent, webhooks)
```

---

## Quick Start

### 1. Clone and configure

```bash
git clone <repo-url>
cd rent_car_app
```

Create `backend/.env`:

```env
ENVIRONMENT=development

# PostgreSQL
PG_USER=admin
PG_PASSWORD=root
PG_HOST=postgres
PG_PORT=5432
PG_DB=test-db

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
redis_broker=2
redis_backend=3

# JWT
ACCESS_SECRET=<long_random_string>
REFRESH_SECRET=<long_random_string>
ALGORITHM=HS256

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# AWS
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
SENDER_EMAIL=verified@yourdomain.com
region_name=us-east-1
BUCKET=your-s3-bucket
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_APP_NAME=RentCar
VITE_APP_VERSION=0.0.1
VITE_ENABLE_DEBUG=true
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

### 2. Start the backend (Docker Compose)

```bash
cd backend
docker-compose up -d
```

This starts PostgreSQL, Redis, the FastAPI server, and the Celery worker.

### 3. Run database migrations

```bash
docker exec -it fastapi_rent_app uv run alembic upgrade head
```

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**

### 5. Set up Stripe webhook (development)

```bash
stripe login
stripe listen --forward-to localhost:8000/api/v1/payments/webhook
```

Copy the `whsec_...` secret into `STRIPE_WEBHOOK_SECRET` in `backend/.env` and restart the backend.

---

## Services

| Service | Container | Port | Description |
|---|---|---|---|
| FastAPI | `fastapi_rent_app` | 8000 | REST API server |
| PostgreSQL | `postgres-rent-car` | 5433 | Relational database |
| Redis | `redis_rent` | 6379 | Token blacklist + Celery broker |
| Celery | `celery_rent_app` | — | Background worker (email, S3) |
| React (dev) | — | 3000 | Frontend dev server |

---

## Key Flows

### User books a car

```
1. User searches cars  →  GET /api/v1/cars
2. User selects car    →  Booking page
3. User submits form   →  POST /api/v1/book-car
                            Creates Reservation (status=pending_payment)
                            Creates Stripe PaymentIntent
                            Returns client_secret
4. User pays           →  Stripe PaymentElement (frontend)
5. Stripe fires event  →  POST /api/v1/payments/webhook
                            payment_intent.succeeded:
                              Reservation → confirmed
                              Celery sends confirmation email (AWS SES)
                            payment_intent.payment_failed:
                              Reservation → cancelled
```

### Token lifecycle

```
Login  →  access_token (30 min) + refresh_token (8 hr)
       →  stored in localStorage

Every 28 min (or on page load):
       POST /api/v1/user/new-access-token  →  new access_token

Logout →  refresh_token blacklisted in Redis
       →  tokens cleared from localStorage
```

### Admin adds a car

```
POST /api/v1/admin/save-car  (multipart form + up to 5 images)
  └─ Celery uploads each image to AWS S3
  └─ Image URLs saved to CarImage table
```

---

## API Summary

| Group | Base Path | Auth |
|---|---|---|
| Users | `/api/v1/user` | None / Bearer (user) |
| Cars | `/api/v1` | None / Bearer (user) |
| Admin | `/api/v1/admin` | Bearer (admin) |
| Payments | `/api/v1/payments` | Stripe-Signature |

Interactive API docs: **http://localhost:8000/docs**

See `backend/README.md` for the full endpoint reference.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router v6 |
| Payments (client) | @stripe/stripe-js, @stripe/react-stripe-js |
| Backend | FastAPI, Python 3.13, Uvicorn |
| ORM | SQLAlchemy 2.0 (async) + asyncpg |
| Database | PostgreSQL |
| Migrations | Alembic |
| Cache / Broker | Redis |
| Task Queue | Celery |
| Payments (server) | Stripe SDK |
| Storage | AWS S3 |
| Email | AWS SES |
| Auth | JWT (PyJWT), Argon2 passwords |
| Validation | Pydantic v2 |
| Package manager | uv (backend), npm (frontend) |
| Containers | Docker + Docker Compose |

---

## Project Documentation

- [`backend/README.md`](./backend/README.md) — Full backend reference (all endpoints, models, auth, Celery tasks, env vars)
- [`frontend/README.md`](./frontend/README.md) — Full frontend reference (all pages, components, hooks, routing, env vars)
