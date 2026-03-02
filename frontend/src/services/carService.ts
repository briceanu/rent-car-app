/**
 * Car Service
 *
 * API service for car-related operations
 */

import { api } from './api';
import type { Car } from '@/types';

/**
 * Car filters for search/browse
 */
export interface CarFilters {
  type?: string;
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  available?: boolean;
  page?: number;
  limit?: number;
}

/**
 * Paginated response for car listings
 */
export interface PaginatedCars {
  items: Car[];
  total: number;
  page: number;
  pages: number;
}

/**
 * Car Service API
 */
export const carService = {
  /**
   * Get all cars with optional filters
   */
  async getCars(filters?: CarFilters): Promise<PaginatedCars> {
    return api.get<PaginatedCars>('/cars', { params: filters as Record<string, string | number | boolean> });
  },

  /**
   * Get a single car by ID
   */
  async getCarById(id: string): Promise<Car> {
    return api.get<Car>(`/cars/${id}`);
  },

  /**
   * Search cars by query
   */
  async searchCars(query: string, filters?: CarFilters): Promise<PaginatedCars> {
    return api.get<PaginatedCars>('/cars/search', {
      params: { q: query, ...filters } as Record<string, string | number | boolean>,
    });
  },

  /**
   * Check car availability for specific dates
   */
  async checkAvailability(
    carId: string,
    startDate: string,
    endDate: string
  ): Promise<{ available: boolean; message?: string }> {
    return api.post(`/cars/${carId}/availability`, {
      start_date: startDate,
      end_date: endDate,
    });
  },
};

export default carService;
