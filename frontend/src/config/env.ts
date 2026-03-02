/**
 * Environment Configuration
 *
 * This module provides typed access to environment variables.
 * All environment variables in Vite must be prefixed with VITE_ to be exposed to the client.
 *
 * @see https://vitejs.dev/guide/env-and-mode.html
 */

interface EnvConfig {
  // API Configuration
  apiBaseUrl: string;

  // App Configuration
  appName: string;
  appVersion: string;

  // Feature Flags
  enableDebug: boolean;

  // Optional Configurations
  googleMapsApiKey?: string;
  stripePublicKey?: string;

  // Environment
  isDevelopment: boolean;
  isProduction: boolean;
  mode: string;
}

/**
 * Validates that required environment variables are present
 */
function validateEnv(): void {
  const required = [
    'VITE_API_BASE_URL',
    'VITE_APP_NAME',
    'VITE_APP_VERSION',
  ];

  const missing = required.filter(key => !import.meta.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }
}

/**
 * Parses a string value to boolean
 */
function parseBoolean(value: string | undefined, defaultValue: boolean = false): boolean {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Creates and validates the environment configuration
 */
function createEnvConfig(): EnvConfig {
  // Validate required variables in development
  if (import.meta.env.DEV) {
    validateEnv();
  }

  return {
    // API Configuration
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',

    // App Configuration
    appName: import.meta.env.VITE_APP_NAME || 'RentCar',
    appVersion: import.meta.env.VITE_APP_VERSION || '0.0.1',

    // Feature Flags
    enableDebug: parseBoolean(import.meta.env.VITE_ENABLE_DEBUG, import.meta.env.DEV),

    // Optional Configurations
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    stripePublicKey: import.meta.env.VITE_STRIPE_PUBLIC_KEY,

    // Environment
    isDevelopment: import.meta.env.DEV,
    isProduction: import.meta.env.PROD,
    mode: import.meta.env.MODE,
  };
}

/**
 * Exported environment configuration
 * Use this throughout your application to access environment variables
 *
 * @example
 * import { env } from '@/config/env';
 *
 * fetch(`${env.apiBaseUrl}/cars`)
 */
export const env = createEnvConfig();

/**
 * Type-safe access to import.meta.env
 * Extend this interface when adding new environment variables
 */
declare global {
  interface ImportMetaEnv {
    // API Configuration
    VITE_API_BASE_URL: string;

    // App Configuration
    VITE_APP_NAME: string;
    VITE_APP_VERSION: string;

    // Feature Flags
    VITE_ENABLE_DEBUG: string;

    // Optional Configurations
    VITE_GOOGLE_MAPS_API_KEY?: string;
    VITE_STRIPE_PUBLIC_KEY?: string;
  }
}

export default env;
