import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertLocationSchema, insertRatingSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  class: string;
  type: string;
  place_rank: number;
  importance: number;
  addresstype: string;
  name: string;
  display_name: string;
  address: {
    road?: string;
    house_number?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
    amenity?: string;
    shop?: string;
    building?: string;
  };
  boundingbox: string[];
}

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

  // Update location
  app.patch("/api/locations/:id", async (req, res) => {
    try {
      const existingLocation = await storage.getLocation(req.params.id);
      if (!existingLocation) {
        return res.status(404).json({ error: "Location not found" });
      }
      
      const validatedData = insertLocationSchema.partial().parse(req.body);
      const updatedLocation = await storage.updateLocation(req.params.id, validatedData);
      if (!updatedLocation) {
        return res.status(404).json({ error: "Location not found" });
      }
      
      const locationWithRatings = await storage.getLocation(updatedLocation.id);
      res.json(locationWithRatings);
    } catch (error: any) {
      console.error("Error updating location:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid location data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update location" });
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

  // Export locations as CSV
  app.get("/api/export/locations", async (req, res) => {
    try {
      const locations = await storage.getAllLocations({});
      
      // CSV header - address broken into parts for easier editing/re-import
      const headers = [
        "ID", "Name", "Type", "Street", "City", "Postal Code", "Country",
        "Latitude", "Longitude", "Opening Hours", "Typical Cost", "Number of Tables",
        "Photo", "Avg Noise Level", "Avg WiFi Quality", "Avg Privacy", 
        "Avg Coffee Quality", "Overall Score", "Rating Count"
      ];
      
      // CSV rows - parse address into components (best effort)
      const rows = locations.map(loc => {
        // Try to parse address into components (street, city, postalCode, country)
        const addressParts = (loc.address || "").split(",").map(s => s.trim());
        const street = addressParts[0] || "";
        const city = addressParts[1] || "";
        const postalCode = addressParts[2] || "";
        const country = addressParts.slice(3).join(", ") || "";
        
        return [
          loc.id,
          `"${(loc.name || "").replace(/"/g, '""')}"`,
          loc.type,
          `"${street.replace(/"/g, '""')}"`,
          `"${city.replace(/"/g, '""')}"`,
          `"${postalCode.replace(/"/g, '""')}"`,
          `"${country.replace(/"/g, '""')}"`,
          loc.latitude,
          loc.longitude,
          `"${(loc.openingHours || "").replace(/"/g, '""')}"`,
          `"${(loc.typicalCost || "").replace(/"/g, '""')}"`,
          loc.numberOfTables || "",
          loc.photo || "",
          loc.avgNoiseLevel?.toFixed(1) || "",
          loc.avgWifiQuality?.toFixed(1) || "",
          loc.avgPrivacy?.toFixed(1) || "",
          loc.avgCoffeeQuality?.toFixed(1) || "",
          loc.overallScore?.toFixed(1) || "",
          loc.ratingCount || 0
        ];
      });
      
      const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
      
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=quiet-enough-locations.csv");
      res.send(csv);
    } catch (error) {
      console.error("Error exporting locations:", error);
      res.status(500).json({ error: "Failed to export locations" });
    }
  });

  // Import locations from CSV
  app.post("/api/import/locations", async (req, res) => {
    try {
      const { csvData } = req.body;
      
      if (!csvData || typeof csvData !== "string") {
        return res.status(400).json({ error: "CSV data is required" });
      }

      // Parse CSV
      const lines = csvData.split("\n").filter(line => line.trim());
      if (lines.length < 2) {
        return res.status(400).json({ error: "CSV must have a header row and at least one data row" });
      }

      // Skip header row
      const dataRows = lines.slice(1);
      const results = { success: 0, failed: 0, errors: [] as string[] };

      for (let i = 0; i < dataRows.length; i++) {
        try {
          // Parse CSV row (handle quoted fields)
          const row = dataRows[i];
          const fields: string[] = [];
          let current = "";
          let inQuotes = false;
          
          for (let j = 0; j < row.length; j++) {
            const char = row[j];
            if (char === '"') {
              if (inQuotes && row[j + 1] === '"') {
                current += '"';
                j++;
              } else {
                inQuotes = !inQuotes;
              }
            } else if (char === "," && !inQuotes) {
              fields.push(current.trim());
              current = "";
            } else {
              current += char;
            }
          }
          fields.push(current.trim());

          // Expected columns: Name, Type, Street, City, Postal Code, Country, Latitude, Longitude, Opening Hours, Typical Cost, Number of Tables, Photo (optional)
          const [name, type, street, city, postalCode, country, lat, lon, openingHours, typicalCost, numberOfTables, photo] = fields;
          
          if (!name || !type || !street || !city || !country || !lat || !lon || !openingHours || !typicalCost || !numberOfTables) {
            results.errors.push(`Row ${i + 2}: Missing required fields`);
            results.failed++;
            continue;
          }

          // Combine address fields like the form does
          const addressParts = [street, city, postalCode, country].filter(Boolean);
          const address = addressParts.join(", ");

          const validTypes = ["coffee_shop", "coworking", "school"];
          const locationType = validTypes.includes(type.toLowerCase()) ? type.toLowerCase() : "coffee_shop";

          await storage.createLocation({
            name,
            type: locationType,
            address,
            latitude: parseFloat(lat),
            longitude: parseFloat(lon),
            openingHours,
            typicalCost,
            numberOfTables: parseInt(numberOfTables) || 1,
            photo: photo || undefined,
          });
          
          results.success++;
        } catch (err: any) {
          results.errors.push(`Row ${i + 2}: ${err.message}`);
          results.failed++;
        }
      }

      res.json({
        message: `Import complete: ${results.success} locations added, ${results.failed} failed`,
        ...results,
      });
    } catch (error) {
      console.error("Error importing locations:", error);
      res.status(500).json({ error: "Failed to import locations" });
    }
  });

  // Search external places via OpenStreetMap Nominatim
  app.get("/api/external-search", async (req, res) => {
    try {
      const { query } = req.query;
      
      if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "Search query is required" });
      }

      // Search OpenStreetMap Nominatim API for places
      const searchUrl = new URL("https://nominatim.openstreetmap.org/search");
      searchUrl.searchParams.append("q", query);
      searchUrl.searchParams.append("format", "json");
      searchUrl.searchParams.append("addressdetails", "1");
      searchUrl.searchParams.append("limit", "5");
      // Focus on places that could be venues (amenities, shops, buildings)
      searchUrl.searchParams.append("extratags", "1");

      const response = await fetch(searchUrl.toString(), {
        headers: {
          "User-Agent": "QuietEnough/1.0 (location rating app)",
          "Accept-Language": "en",
        },
      });

      if (!response.ok) {
        throw new Error(`Nominatim API error: ${response.status}`);
      }

      const results: NominatimResult[] = await response.json();

      // Transform results to our format
      const places = results.map((result) => {
        const address = result.address;
        const street = address.road 
          ? (address.house_number ? `${address.house_number} ${address.road}` : address.road)
          : "";
        const city = address.city || address.town || address.village || address.municipality || "";
        const postalCode = address.postcode || "";
        const country = address.country || "";
        const countryCode = address.country_code?.toUpperCase() || "";

        // Determine location type based on OSM class/type
        let locationType = "coffee_shop"; // default
        if (result.class === "office" || result.type === "coworking_space") {
          locationType = "coworking";
        } else if (result.class === "amenity") {
          if (result.type === "school" || result.type === "university" || result.type === "library") {
            locationType = "school";
          } else if (result.type === "cafe" || result.type === "coffee") {
            locationType = "coffee_shop";
          }
        }

        return {
          externalId: result.place_id.toString(),
          name: result.name || result.display_name.split(",")[0],
          displayName: result.display_name,
          street,
          city,
          postalCode,
          country,
          countryCode: countryCode.toLowerCase(),
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
          type: locationType,
          osmType: result.type,
          osmClass: result.class,
        };
      });

      res.json(places);
    } catch (error) {
      console.error("Error searching external places:", error);
      res.status(500).json({ error: "Failed to search external places" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
