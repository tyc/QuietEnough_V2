# Design Guidelines: Video Conference Location Rating Platform

## Design Approach

**Reference-Based:** Drawing inspiration from location discovery apps (Airbnb, Google Maps, Foursquare) with emphasis on map-centricity and quick location assessment. The interface prioritizes efficient browsing, clear information hierarchy, and trust-building through user-generated ratings.

## Layout System

**Map-First Architecture:**
- Full-height map interface occupying 60-70% of viewport width on desktop
- Persistent sidebar (30-40% width) for location cards and filters
- Mobile: Collapsible bottom sheet over full-width map

**Spacing Primitives:**
Use Tailwind units of 2, 3, 4, 6, 8 for consistent rhythm (p-4, gap-6, m-8, etc.)

## Typography

**Font Stack:**
- Primary: Inter or DM Sans via Google Fonts (clean, readable at small sizes on maps)
- Headings: 600-700 weight
- Body: 400-500 weight
- Small text (map labels, metadata): 14px / 12px

**Hierarchy:**
- Location names: text-lg font-semibold
- Rating labels: text-sm font-medium
- Metadata (hours, cost): text-sm
- Map markers: text-xs font-medium

## Core Components

### Map Interface
- Full-viewport interactive map with custom location markers
- Cluster markers when zoomed out showing location count
- Active location highlighted with larger/emphasized marker
- Add location via map click reveals inline form overlay

### Location Cards (Sidebar)
**Compact Card (List View):**
- Photo thumbnail (80x80px, rounded-lg)
- Location name, type badge, overall score
- Quick-view rating bars (4 categories, compact horizontal display)
- Typical cost and table count as metadata icons

**Expanded Card (Detail View):**
- Hero image (full-width, 16:9 ratio, max-h-64)
- Name, type, address with map pin icon
- Opening hours with current status indicator
- 4-category rating display: horizontal progress bars with star count
- Photo, cost, tables in info grid layout
- "Rate this location" CTA button

### Rating Interface
**Star Rating Component:**
- Interactive 0-5 star selector per category
- Category labels: "Noise Level", "WiFi Quality", "Privacy", "Coffee Quality"
- Visual: outlined stars (empty) → filled stars (rated)
- Stacked vertically with gap-4 between categories
- Overall suitability auto-calculated, displayed prominently

### Filter & Search Panel
**Compact Header:**
- Search input with magnifying glass icon (full-width, rounded-lg, p-3)
- Filter chips: Type (coffee shop, coworking, school), minimum rating
- Active filters clearly indicated, easily dismissible

### Add Location Form
**Modal Overlay (centered, max-w-2xl):**
- "Click on map to set location" instruction
- Form fields: Name, Type (dropdown), Address, Opening Hours, Photo upload, Typical Cost, Number of Tables
- Two-column layout for desktop (form left, map preview right)
- Primary CTA: "Add Location" button (full-width on mobile)

## Navigation

**Minimal Top Bar:**
- Logo/app name (left)
- Search bar (center, expandable on mobile)
- "Add Location" button (right, prominent)
- User profile/menu (right-most)

## Component Library

**Markers:**
- Default: Circular with location type icon
- Rated: Display average star rating badge
- Selected: Larger scale, emphasized border
- Cluster: Circle with count, expands on hover/click

**Badges:**
- Location type: Small pills with icons (coffee cup, building, school)
- Status: "Open Now" (success), "Closed" (muted)
- Rating tier: Color-coded (0-2: warn, 3-4: neutral, 5: success)

**Buttons:**
- Primary: "Add Location", "Submit Rating" - bold, high contrast
- Secondary: "View Details", filters - subtle, outlined
- Icon buttons: Close, expand, favorite - minimal, ghost style

**Icons:**
Use Heroicons via CDN for consistency:
- MapPin, Star, WiFi, VolumeUp, LockClosed, Coffee
- Clock, CurrencyDollar, Table, Camera, Search, Filter

## Images

**Location Photos:**
- Required upload for each location
- Display: 16:9 aspect ratio in cards
- Thumbnail in list view: 80x80px, rounded-lg, object-cover
- Detail view: Full-width hero, max-h-64, rounded-t-lg
- Placeholder: Generic location type illustration if no photo

**No hero image** - The map IS the hero element occupying primary visual focus

## Interaction Patterns

**Map Interactions:**
- Hover marker: Show location name tooltip
- Click marker: Open location card in sidebar, center map
- Drag map: Update visible locations list
- Zoom: Adjust marker clustering

**Progressive Disclosure:**
- Sidebar shows compact cards by default
- Click card → Expand to full details
- Click "Rate" → Open rating modal with 4-category interface

**Responsive Behavior:**
- Desktop: Side-by-side map + sidebar
- Tablet: Narrower sidebar, stacks filters
- Mobile: Full map with bottom sheet (swipe up for location list)

## Accessibility

- Keyboard navigation for map controls
- ARIA labels for all interactive markers
- Form labels properly associated with inputs
- Focus states on all interactive elements
- Sufficient contrast for text overlays on photos