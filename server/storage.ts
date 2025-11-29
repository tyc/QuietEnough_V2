import {
  type Location,
  type InsertLocation,
  type Rating,
  type InsertRating,
  type LocationWithRatings,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Locations
  getAllLocations(filters?: {
    search?: string;
    type?: string;
    minRating?: number;
  }): Promise<LocationWithRatings[]>;
  getLocation(id: string): Promise<LocationWithRatings | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  deleteLocation(id: string): Promise<boolean>;
  
  // Ratings
  createRating(rating: InsertRating): Promise<Rating>;
  getRatingsByLocation(locationId: string): Promise<Rating[]>;
}

export class MemStorage implements IStorage {
  private locations: Map<string, Location>;
  private ratings: Map<string, Rating>;

  constructor() {
    this.locations = new Map();
    this.ratings = new Map();
  }

  async getAllLocations(filters?: {
    search?: string;
    type?: string;
    minRating?: number;
  }): Promise<LocationWithRatings[]> {
    let locationsArray = Array.from(this.locations.values());
    
    // Get all locations with ratings first
    const locationsWithRatings = await Promise.all(
      locationsArray.map((location) => this.addRatingsToLocation(location))
    );
    
    // Apply filters
    return locationsWithRatings.filter((location) => {
      // Search filter
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          location.name.toLowerCase().includes(searchLower) ||
          location.address.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }
      
      // Type filter
      if (filters?.type && location.type !== filters.type) {
        return false;
      }
      
      // Min rating filter
      if (filters?.minRating !== undefined && location.overallScore < filters.minRating) {
        return false;
      }
      
      return true;
    });
  }

  async getLocation(id: string): Promise<LocationWithRatings | undefined> {
    const location = this.locations.get(id);
    if (!location) return undefined;
    return this.addRatingsToLocation(location);
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const id = randomUUID();
    const location: Location = { ...insertLocation, id };
    this.locations.set(id, location);
    return location;
  }

  async deleteLocation(id: string): Promise<boolean> {
    const exists = this.locations.has(id);
    if (exists) {
      this.locations.delete(id);
      // Also delete associated ratings
      const ratingsToDelete = Array.from(this.ratings.entries())
        .filter(([_, rating]) => rating.locationId === id)
        .map(([key]) => key);
      ratingsToDelete.forEach(key => this.ratings.delete(key));
    }
    return exists;
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const id = randomUUID();
    const rating: Rating = { ...insertRating, id };
    this.ratings.set(id, rating);
    return rating;
  }

  async getRatingsByLocation(locationId: string): Promise<Rating[]> {
    return Array.from(this.ratings.values()).filter(
      (rating) => rating.locationId === locationId
    );
  }

  private async addRatingsToLocation(location: Location): Promise<LocationWithRatings> {
    const locationRatings = await this.getRatingsByLocation(location.id);
    
    if (locationRatings.length === 0) {
      return {
        ...location,
        avgNoiseLevel: 0,
        avgWifiQuality: 0,
        avgPrivacy: 0,
        avgCoffeeQuality: 0,
        overallScore: 0,
        ratingCount: 0,
      };
    }

    const avgNoiseLevel =
      locationRatings.reduce((sum, r) => sum + r.noiseLevel, 0) / locationRatings.length;
    const avgWifiQuality =
      locationRatings.reduce((sum, r) => sum + r.wifiQuality, 0) / locationRatings.length;
    const avgPrivacy =
      locationRatings.reduce((sum, r) => sum + r.privacy, 0) / locationRatings.length;
    const avgCoffeeQuality =
      locationRatings.reduce((sum, r) => sum + r.coffeeQuality, 0) / locationRatings.length;
    
    const overallScore = (avgNoiseLevel + avgWifiQuality + avgPrivacy + avgCoffeeQuality) / 4;

    return {
      ...location,
      avgNoiseLevel,
      avgWifiQuality,
      avgPrivacy,
      avgCoffeeQuality,
      overallScore,
      ratingCount: locationRatings.length,
    };
  }
}

export const storage = new MemStorage();
