import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import { LocationWithRatings } from "@shared/schema";
import L from "leaflet";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in React-Leaflet
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapViewProps {
  locations: LocationWithRatings[];
  selectedLocation: LocationWithRatings | null;
  onLocationSelect: (location: LocationWithRatings) => void;
  onMapClick?: (coords: { lat: number; lng: number }) => void;
  center?: [number, number];
  zoom?: number;
  userLocation?: { lat: number; lng: number } | null;
}

function MapClickHandler({ onMapClick }: { onMapClick?: (coords: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click: (e) => {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
}

function MapController({ 
  userLocation, 
  selectedLocation 
}: { 
  userLocation?: { lat: number; lng: number } | null;
  selectedLocation: LocationWithRatings | null;
}) {
  const map = useMap();
  const hasFlownToUser = useRef(false);

  // Fly to selected location when it changes
  useEffect(() => {
    if (selectedLocation) {
      map.flyTo([selectedLocation.latitude, selectedLocation.longitude], 15, {
        duration: 0.5,
      });
    }
  }, [selectedLocation, map]);

  // Fly to user location when first detected or when clicking "Near me"
  useEffect(() => {
    if (userLocation && !selectedLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], 14, {
        duration: 0.5,
      });
      hasFlownToUser.current = true;
    }
  }, [userLocation, map, selectedLocation]);

  return null;
}

export function MapView({
  locations,
  selectedLocation,
  onLocationSelect,
  onMapClick,
  center = [37.7749, -122.4194], // San Francisco default
  zoom = 13,
  userLocation,
}: MapViewProps) {
  const userLocationIcon = L.divIcon({
    className: "user-location-marker",
    html: `
      <div style="
        position: relative;
        width: 24px;
        height: 24px;
      ">
        <div style="
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: #3b82f6;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 0 0 8px rgba(59, 130, 246, 0.2), 0 3px 8px rgba(0,0,0,0.3);
        "></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const createCustomIcon = (location: LocationWithRatings) => {
    const color = location.overallScore >= 4 ? "#22c55e" : location.overallScore >= 3 ? "#f59e0b" : "#ef4444";
    const isSelected = selectedLocation?.id === location.id;
    
    return L.divIcon({
      className: "custom-marker",
      html: `
        <div style="
          position: relative;
          width: ${isSelected ? "40px" : "32px"};
          height: ${isSelected ? "40px" : "32px"};
          transition: all 0.2s ease;
        ">
          <div style="
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: ${color};
            border: ${isSelected ? "4px" : "3px"} solid white;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            box-shadow: 0 3px 8px rgba(0,0,0,0.3);
          "></div>
          <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -60%);
            color: white;
            font-weight: bold;
            font-size: ${isSelected ? "14px" : "12px"};
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
            z-index: 1;
          ">${location.overallScore.toFixed(1)}</div>
        </div>
      `,
      iconSize: [isSelected ? 40 : 32, isSelected ? 40 : 32],
      iconAnchor: [isSelected ? 20 : 16, isSelected ? 40 : 32],
    });
  };

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height: "100%", width: "100%" }}
      className="z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapController userLocation={userLocation} selectedLocation={selectedLocation} />
      {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
      {userLocation && (
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={userLocationIcon}
        >
          <Popup>
            <div className="text-sm font-semibold">Your location</div>
          </Popup>
        </Marker>
      )}
      {locations.map((location) => (
        <Marker
          key={location.id}
          position={[location.latitude, location.longitude]}
          icon={createCustomIcon(location)}
          eventHandlers={{
            click: () => onLocationSelect(location),
          }}
        >
          <Popup>
            <div className="text-sm">
              <p className="font-semibold">{location.name}</p>
              <p className="text-xs text-muted-foreground">{location.address}</p>
              <p className="text-xs font-bold mt-1">Rating: {location.overallScore.toFixed(1)}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
