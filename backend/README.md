# Rent Car App — Backend

A fully async FastAPI backend for a car rental platform. Handles user authentication, car inventory, reservations, Stripe payments, image storage (S3), email notifications (SES), and background tasks (Celery + Redis).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | FastAPI 0.129+ |
| ORM | SQLAlchemy 2.0 (async) |
| Database | PostgreSQL (via asyncpg) |
| Migrations | Alembic |
| Cache / Broker | Redis |
| Task Queue | Celery |
| Payments | Stripe |
| Storage | AWS S3 |
| Email | AWS SES |
| Auth | JWT (PyJWT) + Argon2 passwords |
| Validation | Pydantic v2 |
| Server | Uvicorn |
| Package Manager | uv |
| Python | 3.13+ |

---

## Project Structure

```
backend/
├── app/
│   ├── main.py                  # App factory, CORS middleware, router registration
│   ├── auth_logic.py            # JWT creation, validation, blacklisting, OAuth2 deps
│   ├── celery_tasks.py          # Celery app + async tasks (email, S3 upload/delete)
│   ├── redis_client.py          # Redis connection (db1=blacklist, db2=broker, db3=backend)
│   ├── aws_logic.py             # S3 upload/delete, SES email sending
│   ├── aws_secretes.py          # AWS Secrets Manager loader for production
│   ├── logger.py                # Color-coded logger
│   ├── db/
│   │   └── db_connection.py     # Async engine + session factory + get_db_connection dep
│   ├── models/
│   │   └── app_models.py        # SQLAlchemy ORM models
│   ├── schemas/
│   │   ├── user_schemas.py
│   │   ├── car_schemas.py
│   │   └── reservations_schmeas.py
│   └── routes/
│       ├── user/
│       │   ├── user_routes.py
│       │   └── user_logic.py
│       ├── car/
│       │   ├── car_routes.py
│       │   └── car_logic.py
│       ├── admin/
│       │   ├── admin_routes.py
│       │   └── admin_logic.py
│       └── payment/
│           ├── payment_routes.py
│           └── stripe_config.py
├── alembic/                     # Migration scripts
├── Dockerfile
├── docker-compose.yml
├── pyproject.toml
└── .env
```

---

## Running the App

### With Docker Compose (recommended)

```bash
cd backend
docker-compose up -d
```

This starts four services:

| Container | Image | Port | Role |
|---|---|---|---|
| `postgres-rent-car` | postgres:latest | 5433:5432 | Database |
| `redis_rent` | redis:latest | 6379:6379 | Cache + Broker |
| `fastapi_rent_app` | Dockerfile | 8000:8000 | API server |
| `celery_rent_app` | Dockerfile | — | Background worker |

```bash
# Rebuild after code changes
docker-compose down && docker-compose up -d --build

# View API logs
docker-compose logs -f fastapi_rent_app
```

### Local Development

```bash
# Install dependencies
uv sync

# Apply database migrations
uv run alembic upgrade head

# Start API server
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Start Celery worker (separate terminal)
uv run celery -A app.celery_tasks worker --loglevel=info
```

### Alembic Migrations

```bash
uv run alembic revision --autogenerate -m "description"
uv run alembic upgrade head
uv run alembic downgrade -1
uv run alembic current
```

---

## Environment Variables

Create a `.env` file in the `backend/` directory:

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
BUCKET=your-s3-bucket-name
```

> **Production**: Set `ENVIRONMENT=production`. All secrets are then loaded from AWS Secrets Manager instead of `.env`.

---

## Authentication

- **Access token** — JWT, expires in **30 minutes**, sent as `Authorization: Bearer <token>`
- **Refresh token** — JWT, expires in **8 hours**, sent as `token: <token>` header
- **Blacklisting** — logout stores the token `jti` in Redis with a TTL matching token expiry
- **Scopes**: `user` (regular users), `admin` (admins)

### Token Flow

```
POST /api/v1/user/sign-in  →  { access_token, refresh_token }
     ↓ (access token expires)
POST /api/v1/user/new-access-token  →  { access_token }
     ↓ (logout)
POST /api/v1/user/logout  →  refresh token blacklisted
```

---

## API Reference

Base URL: `http://localhost:8000`

Interactive docs: `http://localhost:8000/docs`

---

### User Routes — `/api/v1/user`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/sign-up` | None | Register a new account. Body: `name`, `email`, `password`, `confirm_password` |
| `POST` | `/sign-in` | None | Login with `username` + `password` (form data). Returns `access_token` + `refresh_token` |
| `POST` | `/logout` | `token` header (refresh token) | Blacklist refresh token and end session |
| `POST` | `/new-access-token` | `token` header (refresh token) | Issue a new access token. Returns `{ access_token }` |
| `PATCH` | `/update-email` | Bearer (user) | Update email. Body: `new_email`, `email_confirmation` |
| `PATCH` | `/update-password` | Bearer (user) | Update password. Body: `new_password`, `confirm_new_password` |
| `PATCH` | `/update-username` | Bearer (user) | Update username. Body: `new_username` |
| `GET` | `/reservations` | Bearer (user) | Get all reservations for the authenticated user |

---

### Car Routes — `/api/v1`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/cars` | None | Search available cars. Query params: `start_date`, `end_date`, `location`, `seats?`, `transmission_type?`, `car_class?`, `sort_by?`, `limit` (default 2), `offset` (default 0), `min_price?`, `max_price?` |
| `POST` | `/book-car` | Bearer (user) | Book a car. Body: `car_id`, `start_datetime`, `end_datetime`, `pickup_location`, `dropoff_location`. Returns `reservation_id`, `client_secret`, `total_price`, `currency` |
| `POST` | `/create-review` | Bearer (user) | Submit a review. Body: `car_id`, `rating` (1–5), `description?` |
| `GET` | `/reviews` | None | Get all reviews for a car. Query: `car_id` |
| `GET` | `/total-number-of-cars` | None | Get car count grouped by class |
| `GET` | `/cancel-reservation` | Bearer (user) | Cancel a reservation. Query: `reservation_id` |

---

### Admin Routes — `/api/v1/admin`

> All admin routes require `Authorization: Bearer <token>` with the `admin` scope, except where noted.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/user-all` | None | List all reservations (returns `car_id` + `created_at`) |
| `GET` | `/check` | Bearer (admin) | Verify admin access and return assigned scopes |
| `POST` | `/save-car` | Bearer (admin) | Add a new car to the fleet. Form data: `registration_number`, `brand`, `model`, `transmission_type`, `doors`, `passenger_capacity`, `fuel_type`, `car_class`, `trunk_size`, `price_per_day`, `has_ac`, `location`, `car_status`, up to 5 images (jpg/jpeg/png) |
| `PATCH` | `/update-car-price/{registration_number}` | Bearer (admin) | Update the daily rental price. Body: `new_price` |
| `DELETE` | `/remove-car/{registration_number}` | Bearer (admin) | Remove a car and cascade-delete all related data |
| `GET` | `/reservations` | Bearer (admin) | Get all reservations across all users |

#### Admin Allowed Values

**Brand**: Ford, BMW, Audi, Skoda, Dacia, Renault

**Transmission**: `manual`, `automatic`

**Doors**: `2`, `3`, `4`, `5`

**Passengers**: `2`, `5`, `7`

**Fuel**: `petrol`, `diesel`, `electric`, `hybrid`

**Class**: `economy`, `compact`, `suv`, `luxury`, `standard`

**Trunk** (liters): `50`–`500`

**Status**: `active`, `maintenance`, `inactive`

**Location**: Bucuresti, Galati, Constanta, Iasi, Suceava, Cluj-Napoca, Timisoara, Brasov, Oradea, Sibiu, Craiova

---

### Payment Routes — `/api/v1/payments`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/webhook` | Stripe-Signature header | Receives Stripe events. **Must not use JWT auth.** Handles `payment_intent.succeeded` (confirms reservation + sends email) and `payment_intent.payment_failed` (cancels reservation). Returns `{"received": true}` |

#### Payment Flow

```
1. Client calls POST /api/v1/book-car
   └─ Creates Reservation (status=pending_payment)
   └─ Creates Stripe PaymentIntent
   └─ Returns client_secret to frontend

2. Frontend calls stripe.confirmPayment(client_secret)
   └─ Stripe processes the payment

3. Stripe calls POST /api/v1/payments/webhook
   ├─ payment_intent.succeeded
   │   └─ Reservation status → confirmed, payment_status → paid
   │   └─ Celery sends confirmation email via AWS SES
   └─ payment_intent.payment_failed
       └─ Reservation status → cancelled, payment_status → failed
```

---

## Database Models

### User
| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID | PK |
| `name` | String(50) | Unique, username |
| `email` | String | Unique |
| `password` | String | Argon2 hash |
| `scopes` | JSON | Default `["user"]` |
| `is_active` | Boolean | Default `false` |
| `phone_number` | String(20) | Unique, nullable |

### Car
| Column | Type | Notes |
|---|---|---|
| `car_id` | UUID | PK |
| `registration_number` | String(20) | Unique |
| `brand` | String(50) | |
| `model` | String(30) | |
| `transmission_type` | String(30) | |
| `doors` | Integer | |
| `passenger_capacity` | Integer | |
| `fuel_type` | String(30) | |
| `car_class` | String(30) | |
| `trunk_size` | Integer | liters |
| `price_per_day` | DECIMAL(6,2) | |
| `has_ac` | Boolean | Default `true` |
| `location` | String(30) | |
| `car_status` | String(30) | active / maintenance / inactive |

### Reservation
| Column | Type | Notes |
|---|---|---|
| `reservation_id` | UUID | PK |
| `car_id` | UUID | FK → Car |
| `user_id` | UUID | FK → User |
| `start_datetime` | DateTime (tz) | Indexed |
| `end_datetime` | DateTime (tz) | Indexed |
| `pickup_location` | String(50) | |
| `dropoff_location` | String(50) | |
| `price_per_day` | DECIMAL(6,2) | |
| `total_price` | DECIMAL(8,2) | |
| `status` | String(20) | pending_payment / confirmed / cancelled / completed |
| `payment_status` | String(20) | pending / paid / failed / refunded |
| `stripe_payment_intent_id` | String(100) | Unique, nullable |
| `created_at` | DateTime | Server default now() |

### CarReview
| Column | Type | Notes |
|---|---|---|
| `review_id` | UUID | PK |
| `car_id` | UUID | FK → Car (cascade delete) |
| `user_id` | UUID | FK → User (cascade delete) |
| `rating` | Integer | 1–5, check constraint |
| `description` | Text | Nullable |

### CarImage
| Column | Type | Notes |
|---|---|---|
| `image_id` | UUID | PK |
| `car_id` | UUID | FK → Car (cascade delete) |
| `url` | String(200) | S3 URL |

---

## Background Tasks (Celery)

| Task | Trigger | Action |
|---|---|---|
| `celery_send_email_task` | Stripe `payment_intent.succeeded` webhook | Sends booking confirmation email via AWS SES. Max 4 retries, 5s backoff |
| `upload_image_to_s3_task` | Admin adds a car with images | Uploads image bytes to AWS S3. Max 5 retries, 5s backoff |
| `delete_image_s3_task` | Admin removes a car | Deletes image from AWS S3. Max 4 retries, 5s backoff |

---

## Stripe Webhook Setup (Development)

```bash
# Install Stripe CLI
apt install stripe

# Authenticate
stripe login

# Forward events to local backend
stripe listen --forward-to localhost:8000/api/v1/payments/webhook
```

Copy the `whsec_...` secret printed by the CLI and set it as `STRIPE_WEBHOOK_SECRET` in `.env`.



 