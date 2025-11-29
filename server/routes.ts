import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertLocationSchema, insertRatingSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up Replit Auth
  await setupAuth(app);

  // Auth route to get current user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get all locations with ratings
  app.get("/api/locations", async (req, res) => {
    try {
      const { search, type, minRating } = req.query;
      const filters = {
        search: search as string | undefined,
        type: type as string | undefined,
        minRating: minRating ? parseFloat(minRating as string) : undefined,
      };
      const locations = await storage.getAllLocations(filters);
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ error: "Failed to fetch locations" });
    }
  });

  // Get single location with ratings
  app.get("/api/locations/:id", async (req, res) => {
    try {
      const location = await storage.getLocation(req.params.id);
      if (!location) {
        return res.status(404).json({ error: "Location not found" });
      }
      res.json(location);
    } catch (error) {
      console.error("Error fetching location:", error);
      res.status(500).json({ error: "Failed to fetch location" });
    }
  });

  // Create new location
  app.post("/api/locations", async (req, res) => {
    try {
      const validatedData = insertLocationSchema.parse(req.body);
      const location = await storage.createLocation(validatedData);
      const locationWithRatings = await storage.getLocation(location.id);
      res.status(201).json(locationWithRatings);
    } catch (error: any) {
      console.error("Error creating location:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid location data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create location" });
    }
  });

  // Add rating to location
  app.post("/api/locations/:id/ratings", async (req, res) => {
    try {
      // Check if location exists
      const location = await storage.getLocation(req.params.id);
      if (!location) {
        return res.status(404).json({ error: "Location not found" });
      }

      // Validate rating data
      const validatedData = insertRatingSchema.parse({
        ...req.body,
        locationId: req.params.id,
      });

      const rating = await storage.createRating(validatedData);
      
      // Return updated location with new rating average
      const updatedLocation = await storage.getLocation(req.params.id);
      res.status(201).json(updatedLocation);
    } catch (error: any) {
      console.error("Error creating rating:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid rating data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create rating" });
    }
  });

  // Delete location
  app.delete("/api/locations/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteLocation(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Location not found" });
      }
      res.status(200).json({ success: true, message: "Location deleted" });
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ error: "Failed to delete location" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
