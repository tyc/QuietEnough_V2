import {
  type Location,
  type InsertLocation,
  type Rating,
  type InsertRating,
  type LocationWithRatings,
  type User,
  type UpsertUser,
  locations,
  ratings,
  users,
} from "@shared/schema";
import { db } from "./db";
import { eq, ilike, and, gte, sql, or } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Locations
  getAllLocations(filters?: {
    search?: string;
    type?: string;
    minRating?: number;
  }): Promise<LocationWithRatings[]>;
  getLocation(id: string): Promise<LocationWithRatings | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location | undefined>;
  deleteLocation(id: string): Promise<boolean>;
  
  // Ratings
  createRating(rating: InsertRating): Promise<Rating>;
  getRatingsByLocation(locationId: string): Promise<Rating[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllLocations(filters?: {
    search?: string;
    type?: string;
    minRating?: number;
  }): Promise<LocationWithRatings[]> {
    // Get all locations
    let allLocations = await db.select().from(locations);
    
    // Apply type filter at DB level if provided
    if (filters?.type) {
      allLocations = await db.select().from(locations).where(eq(locations.type, filters.type));
    }
    
    // Get all locations with ratings
    const locationsWithRatings = await Promise.all(
      allLocations.map((location) => this.addRatingsToLocation(location))
    );
    
    // Apply remaining filters
    return locationsWithRatings.filter((location) => {
      // Search filter
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          location.name.toLowerCase().includes(searchLower) ||
          location.address.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }
      
      // Min rating filter
      if (filters?.minRating !== undefined && location.overallScore < filters.minRating) {
        return false;
      }
      
      return true;
    });
  }

  async getLocation(id: string): Promise<LocationWithRatings | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    if (!location) return undefined;
    return this.addRatingsToLocation(location);
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const [location] = await db
      .insert(locations)
      .values(insertLocation)
      .returning();
    return location;
  }

  async updateLocation(id: string, updateData: Partial<InsertLocation>): Promise<Location | undefined> {
    const [location] = await db
      .update(locations)
      .set(updateData)
      .where(eq(locations.id, id))
      .returning();
    return location;
  }

  async deleteLocation(id: string): Promise<boolean> {
    const result = await db.delete(locations).where(eq(locations.id, id)).returning();
    return result.length > 0;
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const [rating] = await db
      .insert(ratings)
      .values(insertRating)
      .returning();
    return rating;
  }

  async getRatingsByLocation(locationId: string): Promise<Rating[]> {
    return db.select().from(ratings).where(eq(ratings.locationId, locationId));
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

export const storage = new DatabaseStorage();
