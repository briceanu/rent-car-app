# Environment Variables Setup

This document explains how environment variables are configured and used in the RentCar frontend application.

## Quick Start

1. **Copy the example environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Update the `.env` file** with your actual values (see below for details)

3. **Start the development server:**
   ```bash
   npm run dev
   ```

## Environment Files

- `.env` - Your local environment variables (not committed to git)
- `.env.example` - Template file with all available variables (committed to git)

## Configuration Architecture

### 1. Environment Variables (`.env`)

All client-side environment variables must be prefixed with `VITE_` to be exposed to the application. This is a Vite requirement for security.

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_APP_NAME=RentCar
VITE_ENABLE_DEBUG=true
```

### 2. Type-Safe Config (`src/config/env.ts`)

The `env.ts` file provides:
- Type-safe access to environment variables
- Validation of required variables
- Default values
- Boolean parsing
- Environment detection

**Usage:**
```typescript
import { env } from '@/config/env';

// Access typed environment variables
const apiUrl = env.apiBaseUrl;
const isDebug = env.enableDebug;

// Check environment
if (env.isDevelopment) {
  console.log('Development mode');
}
```

### 3. API Client (`src/services/api.ts`)

Centralized API client that:
- Uses environment variables for base URL
- Handles authentication tokens
- Provides type-safe methods (get, post, put, patch, delete)
- Includes debug logging
- Error handling

**Usage:**
```typescript
import { api } from '@/services/api';

// Make API calls
const cars = await api.get('/cars');
const booking = await api.post('/bookings', bookingData);
```

### 4. Domain Services (`src/services/`)

Pre-built service modules:
- `authService.ts` - Authentication and user management
- `carService.ts` - Car listing and availability
- Add more as needed (bookingService, paymentService, etc.)

**Usage:**
```typescript
import { carService, authService } from '@/services';

// Use domain-specific services
const cars = await carService.getCars({ available: true });
const user = await authService.login({ email, password });
```

## Available Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API endpoint | `http://localhost:8000/api` |
| `VITE_APP_NAME` | Application display name | `RentCar` |
| `VITE_APP_VERSION` | Application version | `0.0.1` |

### Optional Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_ENABLE_DEBUG` | Enable debug logging | `true` |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps API key | `your_api_key_here` |
| `VITE_STRIPE_PUBLIC_KEY` | Stripe public key | `pk_test_...` |

## Development vs Production

### Development
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_ENABLE_DEBUG=true
```

### Production
```env
VITE_API_BASE_URL=https://api.yourcompany.com/api
VITE_ENABLE_DEBUG=false
```

## Vite Proxy Configuration

The `vite.config.ts` is configured to proxy `/api` requests to the backend during development:

```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8000', // from VITE_API_BASE_URL
      changeOrigin: true,
    },
  },
}
```

This allows you to make requests to `/api/cars` which will be proxied to `http://localhost:8000/api/cars`.

## Adding New Environment Variables

1. **Add to `.env` and `.env.example`:**
   ```env
   VITE_NEW_VARIABLE=value
   ```

2. **Update TypeScript types in `src/config/env.ts`:**
   ```typescript
   // Add to ImportMetaEnv interface
   interface ImportMetaEnv {
     VITE_NEW_VARIABLE: string;
   }

   // Add to EnvConfig interface
   interface EnvConfig {
     newVariable: string;
   }

   // Add to createEnvConfig function
   function createEnvConfig(): EnvConfig {
     return {
       newVariable: import.meta.env.VITE_NEW_VARIABLE || 'default',
       // ...
     };
   }
   ```

3. **Use in your application:**
   ```typescript
   import { env } from '@/config/env';
   console.log(env.newVariable);
   ```

## Security Best Practices

1. **Never commit `.env` files** - Already in `.gitignore`
2. **Don't store secrets** - Client-side variables are public
3. **Use environment-specific values** - Different for dev/staging/prod
4. **Validate required variables** - Done automatically by `env.ts`
5. **Use the `VITE_` prefix** - Required for client-side access

## API Service Examples

### Making API Calls

```typescript
import { api } from '@/services/api';

// GET request
const cars = await api.get('/cars');

// GET with query parameters
const filteredCars = await api.get('/cars', {
  params: { available: true, location: 'NYC' }
});

// POST request
const booking = await api.post('/bookings', {
  carId: '123',
  startDate: '2024-01-01',
  endDate: '2024-01-07'
});

// Error handling
try {
  const car = await api.get('/cars/123');
} catch (error) {
  if (error instanceof ApiError) {
    console.error(`API Error ${error.status}: ${error.message}`);
  }
}
```

### Using Domain Services

```typescript
import { carService, authService } from '@/services';

// Car operations
const cars = await carService.getCars({ type: 'SUV', minPrice: 50 });
const car = await carService.getCarById('123');
const available = await carService.checkAvailability('123', '2024-01-01', '2024-01-07');

// Auth operations
const { user, token } = await authService.login({ email, password });
const currentUser = await authService.getCurrentUser();
await authService.logout();
```

## Troubleshooting

### Variables not loading
- Restart the dev server after changing `.env`
- Check that variables have the `VITE_` prefix
- Verify `.env` file is in the project root

### TypeScript errors
- Ensure types are updated in `src/config/env.ts`
- Check that `ImportMetaEnv` interface includes your variable

### API calls failing
- Verify `VITE_API_BASE_URL` is correct
- Check backend is running
- Look for CORS issues
- Enable debug mode: `VITE_ENABLE_DEBUG=true`

## Resources

- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [TypeScript Configuration](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html)
