# Configuration

This directory contains application configuration files, including environment variable management.

## Environment Variables

### Setup

1. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```

2. Update the values in `.env` with your actual configuration.

3. Never commit `.env` to version control (it's already in `.gitignore`).

### Usage

Import the `env` object from `@/config/env` to access environment variables:

```typescript
import { env } from '@/config/env';

// Access API base URL
console.log(env.apiBaseUrl); // http://localhost:8000/api

// Check environment
if (env.isDevelopment) {
  console.log('Running in development mode');
}

// Use feature flags
if (env.enableDebug) {
  console.log('Debug mode enabled');
}
```

### Available Variables

| Variable | Type | Required | Description |
|----------|------|----------|-------------|
| `VITE_API_BASE_URL` | string | Yes | Backend API base URL |
| `VITE_APP_NAME` | string | Yes | Application name |
| `VITE_APP_VERSION` | string | Yes | Application version |
| `VITE_ENABLE_DEBUG` | boolean | No | Enable debug logging |
| `VITE_GOOGLE_MAPS_API_KEY` | string | No | Google Maps API key for location features |
| `VITE_STRIPE_PUBLIC_KEY` | string | No | Stripe public key for payments |

### Adding New Variables

1. Add the variable to `.env` and `.env.example` with the `VITE_` prefix
2. Add the type to the `ImportMetaEnv` interface in `env.ts`
3. Add the variable to the `EnvConfig` interface
4. Add the variable to the `createEnvConfig()` function
5. Update this README

### Important Notes

- All environment variables exposed to the client must be prefixed with `VITE_`
- Variables are embedded at build time, not runtime
- Changing `.env` requires restarting the dev server
- Never store sensitive information (private keys, secrets) in client-side environment variables
