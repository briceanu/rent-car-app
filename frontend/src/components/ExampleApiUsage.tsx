/**
 * Example API Usage Component
 *
 * This component demonstrates how to use the API services and environment variables.
 * You can use this as a reference when building your own components.
 */

import { useState, useEffect } from 'react';
import { carService } from '@/services';
import { env } from '@/config/env';
import type { Car } from '@/types';

const ExampleApiUsage = () => {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Example: Fetch cars when component mounts
    const fetchCars = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await carService.getCars({
          available: true,
          page: 1,
          limit: 10,
        });

        setCars(response.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch cars');
        console.error('Error fetching cars:', err);
      } finally {
        setLoading(false);
      }
    };

    // Uncomment to enable API call
    // fetchCars();

    // Prevent unused variable warning
    void fetchCars;
  }, []);

  // Show debug info if enabled
  if (env.enableDebug) {
    console.log('API Base URL:', env.apiBaseUrl);
    console.log('Environment:', env.mode);
  }

  return (
    <div>
      <h2>API Usage Example</h2>

      <div style={{ marginBottom: '20px' }}>
        <h3>Environment Info</h3>
        <ul>
          <li>App Name: {env.appName}</li>
          <li>Version: {env.appVersion}</li>
          <li>API URL: {env.apiBaseUrl}</li>
          <li>Environment: {env.mode}</li>
          <li>Debug Enabled: {env.enableDebug ? 'Yes' : 'No'}</li>
        </ul>
      </div>

      <div>
        <h3>Car Listings</h3>

        {loading && <p>Loading cars...</p>}

        {error && (
          <div style={{ color: 'red', padding: '10px', background: '#fee' }}>
            Error: {error}
          </div>
        )}

        {!loading && !error && cars.length === 0 && (
          <p>
            No cars loaded yet. Uncomment the fetchCars() call in the useEffect
            to test the API integration.
          </p>
        )}

        {cars.length > 0 && (
          <ul>
            {cars.map((car) => (
              <li key={car.id}>
                {car.make} {car.model} - ${car.pricePerDay}/day
              </li>
            ))}
          </ul>
        )}
      </div>

      <div style={{ marginTop: '20px', padding: '10px', background: '#f0f0f0' }}>
        <h4>Code Examples:</h4>
        <pre style={{ fontSize: '12px', overflow: 'auto' }}>
          {`// Import services
import { carService, authService } from '@/services';
import { env } from '@/config/env';

// Fetch cars
const cars = await carService.getCars({ available: true });

// Get specific car
const car = await carService.getCarById('123');

// Check availability
const result = await carService.checkAvailability(
  '123',
  '2024-01-01',
  '2024-01-07'
);

// Login
const { user, token } = await authService.login({
  email: 'user@example.com',
  password: 'password'
});

// Get current user
const currentUser = await authService.getCurrentUser();`}
        </pre>
      </div>
    </div>
  );
};

export default ExampleApiUsage;
