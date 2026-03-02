"""
Stripe configuration — loads STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET
from the environment using the same pattern as the rest of the app:
  - development: .env file via python-dotenv
  - production:  AWS Secrets Manager via app/aws_secretes.get_secret()
"""

import os
import stripe
from dotenv import load_dotenv
from app.aws_secretes import get_secret

load_dotenv()

environment = os.getenv("ENVIRONMENT")

if environment == "production":
    secrets = get_secret()
    STRIPE_SECRET_KEY: str = secrets["STRIPE_SECRET_KEY"]
    STRIPE_WEBHOOK_SECRET: str = secrets["STRIPE_WEBHOOK_SECRET"]

if environment == "development":
    STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
    STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

# Configure the stripe SDK globally
stripe.api_key = STRIPE_SECRET_KEY
