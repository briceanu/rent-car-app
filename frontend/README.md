# RentCar — Frontend

A fully-featured car rental React application built with Vite + TypeScript. Handles car search, booking, Stripe payments, user account management, and an admin dashboard for fleet management.

---

## Tech Stack

| Category | Technology |
|---|---|
| Framework | React 18 |
| Language | TypeScript 5 |
| Build Tool | Vite 5 |
| Routing | React Router v6 |
| Server State | TanStack Query v5 |
| Payments | @stripe/stripe-js + @stripe/react-stripe-js |
| Notifications | react-toastify |
| Icons | react-icons |

---

## Project Structure

```
frontend/
├── public/
│   └── car-icon.svg
├── src/
│   ├── assets/               # Car category images (economy, compact, suv, luxury, standard)
│   ├── components/
│   │   ├── Header.tsx/css    # Navigation bar, auth state, logout
│   │   ├── Footer.tsx/css    # Footer with links and contact info
│   │   ├── Layout.tsx/css    # Page wrapper (Header + Outlet)
│   │   └── DateTimePicker.tsx/css  # Custom calendar + time picker
│   ├── config/
│   │   └── env.ts            # Typed env vars with validation
│   ├── hooks/
│   │   └── useTokenRefresh.ts  # Auto-refresh access token every 28 min
│   ├── pages/
│   │   ├── Home.tsx/css          # Landing page with car categories
│   │   ├── Cars.tsx/css          # Car search, filters, reviews
│   │   ├── CarRental.tsx/css     # Static info page
│   │   ├── Contact.tsx           # Contact placeholder
│   │   ├── Login.tsx/css         # User login
│   │   ├── Register.tsx/css      # User registration
│   │   ├── Account.tsx/css       # Account hub
│   │   ├── Update.tsx/css        # Update username / password / email
│   │   ├── ActiveReservations.tsx/css  # User bookings + cancel
│   │   ├── Booking.tsx/css       # Book a car + Stripe payment
│   │   ├── Admin.tsx/css         # Admin login + dashboard
│   │   ├── AdminReservations.tsx # All reservations (admin)
│   │   └── ManageFleet.tsx/css   # Add / update / delete cars (admin)
│   ├── services/
│   │   ├── api.ts            # Generic HTTP client
│   │   ├── authService.ts    # Auth API calls
│   │   ├── carService.ts     # Car API calls
│   │   └── index.ts          # Re-exports
│   ├── types/
│   │   └── index.ts          # Shared TypeScript interfaces
│   ├── App.tsx               # Router + useTokenRefresh
│   ├── main.tsx              # Entry point, token refresh before render
│   └── index.css             # Global CSS variables and reset
├── .env
├── .env.example
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- The backend running at `http://localhost:8000` (see backend README)

### Installation

```bash
cd frontend
npm install
```

### Environment Variables

Copy `.env.example` to `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_APP_NAME=RentCar
VITE_APP_VERSION=0.0.1
VITE_ENABLE_DEBUG=true
VITE_STRIPE_PUBLIC_KEY=pk_test_...
```

> Get your Stripe publishable key from https://dashboard.stripe.com/apikeys (use the test key for development).

### Run

```bash
npm run dev       # Dev server at http://localhost:3000
npm run build     # Production build → dist/
npm run preview   # Preview production build locally
npm run lint      # ESLint check
```

---

## Authentication

Tokens are stored in `localStorage`:

| Key | Value | TTL |
|---|---|---|
| `access_token` | JWT Bearer token | 30 minutes |
| `refresh_token` | JWT refresh token | 8 hours |

**Auto-refresh:** `main.tsx` calls the refresh endpoint before React renders on every page load. `useTokenRefresh` in `App.tsx` then repeats this every 28 minutes to keep the session alive.

**Login flow:**
```
POST /api/v1/user/sign-in  →  store access_token + refresh_token
     ↓ (every 28 min or on page load)
POST /api/v1/user/new-access-token  →  update access_token
     ↓ (logout)
POST /api/v1/user/logout  →  clear tokens
```

---

## Routes

| Path | Component | Auth | Description |
|---|---|---|---|
| `/` | Home | No | Landing page with car categories and offers |
| `/cars` | Cars | No (search), Yes (reviews) | Search cars with filters, view/submit reviews |
| `/car-rental` | CarRental | No | Static info about rental services |
| `/contact` | Contact | No | Contact page |
| `/login` | Login | No | User login |
| `/register` | Register | No | User registration |
| `/account` | Account | No | Hub linking to settings and reservations |
| `/update` | Update | Yes (user) | Update username, password, email |
| `/active-reservations` | ActiveReservations | Yes (user) | View and cancel reservations |
| `/booking` | Booking | Yes (user) | Book a car + complete Stripe payment |
| `/admin` | Admin | Yes (admin) | Admin login and dashboard |
| `/admin-reservations` | AdminReservations | Yes (admin) | View all reservations |
| `/manage-fleet` | ManageFleet | Yes (admin) | Add, update prices, remove cars |

---

## Pages

### Home `/`
Landing page with car category cards (economy, compact, SUV, luxury, standard), promo offers, and fleet showcase. Clicking a category navigates to `/cars` with the class pre-filled.

### Cars `/cars`
Advanced car search with filters:
- **Location** — city dropdown
- **Start / end date** — custom DateTimePicker
- **Transmission** — manual / automatic
- **Car class** — economy, compact, SUV, luxury, standard
- **Seats** — 2, 5, 7
- **Price range** — min/max per day
- **Sort** — price asc/desc, newest
- **Pagination** — limit 10/20/30 with offset

Each car card shows images (gallery modal), specs, price, and a **Book Now** button. Reviews (with star ratings) are loadable per car. Logged-in users can submit reviews.

### Booking `/booking`
Two-step flow:
1. **Booking form** — confirm car, dates, pickup/dropoff locations → calls `POST /api/v1/book-car` → receives `client_secret`
2. **Payment step** — Stripe `PaymentElement` loaded with `client_secret` → calls `stripe.confirmPayment()` → redirects to `/active-reservations` on success

### Active Reservations `/active-reservations`
Lists all user reservations with status badges (confirmed, pending, cancelled), dates, locations, and total price. A **Cancel** button opens a confirmation modal before calling the cancel endpoint. Card status updates in-place without a page reload.

### Update `/update`
Three independent sections, each with its own submit:
- **Username** — `PATCH /api/v1/user/update-username`
- **Password** — `PATCH /api/v1/user/update-password`
- **Email** — `PATCH /api/v1/user/update-email`

### Admin `/admin`
Admin-only login that verifies the `admin` scope on the token after sign-in. Dashboard with links to fleet management and reservations.

### Manage Fleet `/manage-fleet`
Admin form to add a car (multipart form with up to 5 images). Also contains:
- **Update price** — by registration number
- **Remove car** — by registration number (cascade deletes all related data)

### Admin Reservations `/admin-reservations`
Table of all reservations across all users. Status badge shows "Active" or "Expired" based on `end_datetime` vs now.

---

## Components

### Header
- Responsive nav with hamburger menu for mobile
- Shows **My Reservations** link only when `refresh_token` is present in localStorage
- Shows **Login** icon when logged out, **Logout** button when logged in
- Re-checks auth state on every route change

### DateTimePicker
Custom calendar + time slot picker used on Cars and Booking pages.
- Props: `label`, `value` (ISO string), `onChange`, `minDate`
- 30-minute time slots, disables past dates, closes on outside click

### Layout
Wraps all pages with `<Header />` above and `<Outlet />` below.

---

## Hooks

### `useTokenRefresh`
Located at `src/hooks/useTokenRefresh.ts`. Mounted in `App.tsx`.

- Runs `setInterval` every **28 minutes**
- Sends `POST /api/v1/user/new-access-token` with `token: <refresh_token>` header
- On success: updates `localStorage.access_token`
- On failure (4xx): clears both tokens (forces re-login)
- Cleans up interval on unmount

---

## Services

> Note: `api.ts`, `authService.ts`, and `carService.ts` are scaffolded utility services. The actual API calls in pages use `fetch()` directly with `env.apiBaseUrl`.

### `api.ts`
Generic HTTP client. Auto-injects `Authorization: Bearer <authToken>` from localStorage. Provides `get`, `post`, `put`, `patch`, `delete` methods.

### `authService.ts`
Wraps auth endpoints. Stores/clears tokens in localStorage on login/logout.

### `carService.ts`
Wraps car search and availability endpoints.

---

## Environment Variables Reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes | `http://localhost:8000/api` | Backend base URL |
| `VITE_APP_NAME` | Yes | `RentCar` | App display name |
| `VITE_APP_VERSION` | Yes | `0.0.1` | Version string |
| `VITE_ENABLE_DEBUG` | No | `true` in dev | Enable debug logging |
| `VITE_STRIPE_PUBLIC_KEY` | Yes (payments) | — | Stripe publishable key (`pk_test_...`) |
| `VITE_GOOGLE_MAPS_API_KEY` | No | — | Reserved for future map integration |

---

## API Endpoints Used

| Page | Method | Endpoint |
|---|---|---|
| Login | `POST` | `/v1/user/sign-in` |
| Register | `POST` | `/v1/user/sign-up` |
| Header / Admin | `POST` | `/v1/user/logout` |
| Token refresh | `POST` | `/v1/user/new-access-token` |
| Update | `PATCH` | `/v1/user/update-username` |
| Update | `PATCH` | `/v1/user/update-password` |
| Update | `PATCH` | `/v1/user/update-email` |
| Active Reservations | `GET` | `/v1/user/reservations` |
| Active Reservations | `GET` | `/v1/cancel-reservation?reservation_id=` |
| Home | `GET` | `/v1/total-number-of-cars` |
| Cars | `GET` | `/v1/cars?...filters` |
| Cars | `GET` | `/v1/reviews?car_id=` |
| Cars | `POST` | `/v1/create-review` |
| Booking | `POST` | `/v1/book-car` |
| Admin | `GET` | `/v1/admin/check` |
| Admin Reservations | `GET` | `/v1/admin/reservations` |
| Manage Fleet | `POST` | `/v1/admin/save-car` |
| Manage Fleet | `PATCH` | `/v1/admin/update-car-price/{registration_number}` |
| Manage Fleet | `DELETE` | `/v1/admin/remove-car/{registration_number}` |
