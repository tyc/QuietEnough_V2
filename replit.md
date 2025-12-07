# Quiet Enough? - Video Conference Location Rating Platform

## Overview

Quiet Enough? is a location discovery platform for finding and rating venues suitable for video conferences. Users can browse coffee shops, coworking spaces, and quiet locations on an interactive map, view detailed ratings across multiple criteria (noise level, WiFi quality, privacy, coffee quality), and contribute their own ratings and locations. The application features a map-centric interface with a sidebar for location browsing and filtering, drawing inspiration from location discovery apps like Airbnb and Google Maps.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **Edit Location**: Added edit icon to location cards - allows editing all location info except ratings
- **Data Management**: Import/export CSV with separate address fields (Street, City, Postal Code, Country)
- **Authentication**: Added Replit Auth for user authentication with landing page for logged-out users
- **Near Me Feature**: Implemented browser geolocation to find nearby locations, sorted by distance
- **User Location**: User's location displayed on map with distinct blue marker
- **Distance Display**: Location cards show distance from user's current position

## System Architecture

### Authentication

**Replit Auth Integration:**
- OpenID Connect (OIDC) authentication flow via Replit
- Session storage in PostgreSQL for persistence
- Users table stores profile information (id, email, name, profile image)
- Landing page shown to unauthenticated users with sign-in prompt
- Home page (map view) shown to authenticated users
- User profile dropdown in header with logout functionality

**Auth Files:**
- `server/replitAuth.ts` - OIDC setup, session management, auth middleware
- `client/src/hooks/useAuth.ts` - React hook for auth state
- `client/src/lib/authUtils.ts` - Auth utility functions
- `client/src/pages/landing.tsx` - Landing page for logged-out users

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming

**Design System:**
- Custom Tailwind configuration with semantic color tokens using HSL values
- Support for light/dark modes via CSS variables
- Typography based on DM Sans font family (loaded via Google Fonts)
- Consistent spacing using Tailwind's spacing scale (units of 2, 3, 4, 6, 8)
- Component library following the "New York" shadcn/ui style variant

**Key UI Components:**
- **MapView**: Interactive Leaflet-based map with custom markers for locations and user position
- **LocationCard**: Two variants (compact/expanded) with edit/delete icons for managing locations
- **SearchFilterPanel**: Multi-criteria filtering (search text, location type, minimum rating)
- **StarRating**: Reusable 1-5 star rating component with interactive and readonly modes
- **AddLocationDialog**: Modal form for creating new locations with map coordinate capture
- **EditLocationDialog**: Modal form for editing location details (not ratings)
- **RateLocationDialog**: Modal form for submitting ratings across four categories
- **Landing**: Marketing landing page for unauthenticated users

**Layout Strategy:**
- Map-first architecture with 60-70% viewport width on desktop
- Persistent sidebar (30-40% width) for location cards and filters
- Mobile: collapsible bottom sheet over full-width map
- Responsive breakpoint at 768px (mobile vs desktop)

### Backend Architecture

**Technology Stack:**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for REST API
- **ORM**: Drizzle ORM for type-safe database queries
- **Database**: PostgreSQL (configured via Neon serverless driver)
- **Schema Validation**: Zod for runtime type validation integrated with Drizzle schemas

**API Design:**
- RESTful endpoints under `/api` prefix
- Server-side filtering support (search, type, minRating query parameters)
- JSON request/response format
- Error handling with appropriate HTTP status codes

**Key Endpoints:**
- `GET /api/locations` - List all locations with optional filters and aggregated ratings
- `GET /api/locations/:id` - Get single location with ratings
- `POST /api/locations` - Create new location
- `POST /api/ratings` - Submit rating for a location

**Storage Layer:**
- Interface-based storage abstraction (`IStorage`) for flexibility
- In-memory implementation (`MemStorage`) for development/testing
- Designed for easy swap to database-backed implementation
- Aggregates ratings on-the-fly to calculate averages per location

### Data Model

**Core Entities:**

1. **Location**
   - Unique ID (UUID)
   - Basic info: name, type, address, opening hours
   - Photo URL for visual representation
   - Metadata: typical cost, number of tables
   - Geographic coordinates: latitude, longitude

2. **Rating**
   - Unique ID (UUID)
   - Foreign key to Location
   - Four rating dimensions (0-5 scale):
     - Noise level
     - WiFi quality
     - Privacy
     - Coffee quality

3. **LocationWithRatings** (extended type)
   - Combines Location with aggregated average ratings
   - Calculated overall score from averages
   - Includes rating count

**Schema Definition:**
- Defined in `shared/schema.ts` for code sharing between client and server
- Drizzle schema declarations for PostgreSQL tables
- Zod schemas derived from Drizzle for validation
- Type inference for full type safety across stack

### External Dependencies

**Map Integration:**
- **Leaflet**: Open-source mapping library for interactive maps
- Uses OpenStreetMap tile layer by default
- Custom marker icons and clustering capabilities
- Click-to-add-location functionality
- **Address Geocoding**: Uses OpenStreetMap Nominatim API (free, no API key required) to convert addresses to map coordinates automatically

**Database:**
- **PostgreSQL**: Primary data store (configured for Neon serverless)
- **Drizzle Kit**: Database migrations and schema management
- Connection via `@neondatabase/serverless` driver

**Third-Party UI Libraries:**
- **Radix UI**: Unstyled, accessible component primitives (dialogs, popovers, dropdowns, etc.)
- **Tailwind CSS**: Utility-first CSS framework with PostCSS processing
- **Lucide React**: Icon library for consistent iconography
- **React Hook Form**: Form state management with Zod resolver integration
- **class-variance-authority**: Type-safe variant styling for components
- **date-fns**: Date formatting and manipulation

**Development Tools:**
- **Vite Plugins**: Runtime error overlay, cartographer (Replit-specific), dev banner
- **TypeScript**: Full type safety across frontend and backend
- **ESBuild**: Fast bundling for production server code

**Fonts:**
- Google Fonts integration (DM Sans, Architects Daughter, Fira Code, Geist Mono)