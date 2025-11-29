import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(), // "coffee_shop", "coworking", "school"
  address: text("address").notNull(),
  openingHours: text("opening_hours").notNull(),
  photo: text("photo"), // Optional photo URL
  typicalCost: text("typical_cost").notNull(),
  numberOfTables: integer("number_of_tables").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
});

export const ratings = pgTable("ratings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  noiseLevel: integer("noise_level").notNull(), // 1-5
  wifiQuality: integer("wifi_quality").notNull(), // 1-5
  privacy: integer("privacy").notNull(), // 1-5
  coffeeQuality: integer("coffee_quality").notNull(), // 1-5
});

// Define relations after both tables are declared
export const locationsRelations = relations(locations, ({ many }) => ({
  ratings: many(ratings),
}));

export const ratingsRelations = relations(ratings, ({ one }) => ({
  location: one(locations, {
    fields: [ratings.locationId],
    references: [locations.id],
  }),
}));

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
});

export const insertRatingSchema = createInsertSchema(ratings).omit({
  id: true,
}).extend({
  noiseLevel: z.number().min(1).max(5),
  wifiQuality: z.number().min(1).max(5),
  privacy: z.number().min(1).max(5),
  coffeeQuality: z.number().min(1).max(5),
});

export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratings.$inferSelect;

// Extended location type with average ratings
export type LocationWithRatings = Location & {
  avgNoiseLevel: number;
  avgWifiQuality: number;
  avgPrivacy: number;
  avgCoffeeQuality: number;
  overallScore: number;
  ratingCount: number;
};
