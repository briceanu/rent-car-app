import redis
import os
from dotenv import load_dotenv
from app.aws_secretes import get_secret
load_dotenv()

environment = os.getenv('ENVIRONMENT')

# loading secrets from aws in production
if environment == 'production':
    secrets = get_secret()

    REDIS_HOST = secrets["REDIS_HOST"]
    REDIS_PORT = secrets['REDIS_PORT']
    

# loading environment variables for development
if environment == 'development':
    REDIS_HOST = os.getenv('REDIS_HOST')
    REDIS_PORT = os.getenv('REDIS_PORT')
  



redis_client = redis.Redis(
    host=REDIS_HOST, port=REDIS_PORT, db=1, decode_responses=True)
