// Core type definitions for the car rental application

export interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  category: CarCategory;
  pricePerDay: number;
  imageUrl: string;
  seats: number;
  transmission: 'automatic' | 'manual';
  fuelType: 'petrol' | 'diesel' | 'electric' | 'hybrid';
  available: boolean;
  location: string;
}

export type CarCategory = 'economy' | 'compact' | 'suv' | 'luxury' | 'van';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface Booking {
  id: string;
  carId: string;
  userId: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  dropoffLocation: string;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
}

export interface Reservation {
  reservation_id: string;
  car_id: string;
  user_id: string;
  start_datetime: string;
  end_datetime: string;
  pickup_location: string;
  dropoff_location: string;
  price_per_day: number;
  total_price: number;
  status: string;
  created_at: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: RegisterData) => Promise<void>;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}
