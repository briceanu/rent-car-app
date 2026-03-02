"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.user.user_routes import router as user_router
from app.routes.admin.admin_routes import router as admin_router
from app.routes.car.car_routes import router as car_router
from app.routes.payment.payment_routes import router as payment_router

app = FastAPI(
    title="Rent Car App API",
    description="API for car rental management system",
    version="0.1.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update with specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user_router)
app.include_router(admin_router)
app.include_router(car_router)
app.include_router(payment_router)
