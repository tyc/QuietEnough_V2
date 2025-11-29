import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LocationWithRatings, Location, InsertLocation } from "@shared/schema";
import { MapView } from "@/components/map-view";
import { LocationCard } from "@/components/location-card";
import { SearchFilterPanel } from "@/components/search-filter-panel";
import { AddLocationDialog } from "@/components/add-location-dialog";
import { RateLocationDialog } from "@/components/rate-location-dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, MapPin, Navigation, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export default function Home() {
  const [selectedLocation, setSelectedLocation] = useState<LocationWithRatings | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [minRating, setMinRating] = useState(0);
  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [rateLocationOpen, setRateLocationOpen] = useState(false);
  const [locationToRate, setLocationToRate] = useState<Location | null>(null);
  const [clickedCoords, setClickedCoords] = useState<{ lat: number; lng: number } | undefined>();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const { toast } = useToast();

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support location services.",
        variant: "destructive",
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsLocating(false);
        toast({
          title: "Location found!",
          description: "Showing locations near you, sorted by distance.",
        });
      },
      (error) => {
        setIsLocating(false);
        let message = "Could not get your location.";
        if (error.code === error.PERMISSION_DENIED) {
          message = "Please allow location access to use this feature.";
        }
        toast({
          title: "Location error",
          description: message,
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Build query params for server-side filtering
  const queryParams = new URLSearchParams();
  if (searchQuery) queryParams.append("search", searchQuery);
  if (selectedType) queryParams.append("type", selectedType);
  if (minRating > 0) queryParams.append("minRating", minRating.toString());
  
  const queryString = queryParams.toString();
  const apiUrl = queryString ? `/api/locations?${queryString}` : "/api/locations";

  const { data: locations = [], isLoading } = useQuery<LocationWithRatings[]>({
    queryKey: ["/api/locations", searchQuery, selectedType, minRating],
    queryFn: async () => {
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error("Failed to fetch locations");
      return response.json();
    },
  });

  // Sync selectedLocation with updated data from server after mutations
  useEffect(() => {
    if (selectedLocation && locations.length > 0) {
      const updatedLocation = locations.find(loc => loc.id === selectedLocation.id);
      if (updatedLocation) {
        setSelectedLocation(updatedLocation);
      }
    }
  }, [locations, selectedLocation?.id]);

  // Sort locations by distance when user location is available
  const sortedLocations = useMemo(() => {
    if (!userLocation) return locations;
    
    return [...locations].sort((a, b) => {
      const distA = calculateDistance(userLocation.lat, userLocation.lng, a.latitude, a.longitude);
      const distB = calculateDistance(userLocation.lat, userLocation.lng, b.latitude, b.longitude);
      return distA - distB;
    });
  }, [locations, userLocation]);

  const getDistanceText = (location: LocationWithRatings) => {
    if (!userLocation) return null;
    const distance = calculateDistance(userLocation.lat, userLocation.lng, location.latitude, location.longitude);
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m away`;
    }
    return `${distance.toFixed(1)}km away`;
  };

  const addLocationMutation = useMutation({
    mutationFn: async (data: InsertLocation) => {
      return apiRequest("POST", "/api/locations", data);
    },
    onSuccess: () => {
      // Invalidate all queries starting with /api/locations to refresh filtered views
      queryClient.invalidateQueries({ queryKey: ["/api/locations"], exact: false });
      toast({
        title: "Success!",
        description: "Location added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add location. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addRatingMutation = useMutation({
    mutationFn: async ({ locationId, ratings }: { locationId: string; ratings: any }) => {
      return apiRequest("POST", `/api/locations/${locationId}/ratings`, ratings);
    },
    onSuccess: () => {
      // Invalidate all queries starting with /api/locations to refresh filtered views
      queryClient.invalidateQueries({ queryKey: ["/api/locations"], exact: false });
      toast({
        title: "Success!",
        description: "Rating submitted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit rating. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteLocationMutation = useMutation({
    mutationFn: async (locationId: string) => {
      return apiRequest("DELETE", `/api/locations/${locationId}`);
    },
    onSuccess: () => {
      // Clear selected location if it was deleted
      setSelectedLocation(null);
      // Invalidate all queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/locations"], exact: false });
      toast({
        title: "Deleted",
        description: "Location has been removed",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete location. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleMapClick = (coords: { lat: number; lng: number }) => {
    setClickedCoords(coords);
    setAddLocationOpen(true);
  };

  const handleAddLocation = async (data: InsertLocation) => {
    await addLocationMutation.mutateAsync(data);
  };

  const handleRateLocation = async (ratings: any) => {
    if (locationToRate) {
      await addRatingMutation.mutateAsync({ locationId: locationToRate.id, ratings });
    }
  };

  const handleOpenRating = (location: Location) => {
    setLocationToRate(location);
    setRateLocationOpen(true);
  };

  return (
    <div className="h-screen w-full flex">
      {/* Sidebar */}
      <div className="w-full md:w-[400px] flex flex-col border-r bg-background">
        {/* Header */}
        <div className="p-4 border-b space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Quiet Enough?</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={userLocation ? "secondary" : "outline"}
                onClick={handleNearMe}
                disabled={isLocating}
                data-testid="button-near-me"
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4 mr-1" />
                )}
                Near me
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setClickedCoords(undefined);
                  setAddLocationOpen(true);
                }}
                data-testid="button-add-location"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
          <SearchFilterPanel
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedType={selectedType}
            onTypeChange={setSelectedType}
            minRating={minRating}
            onMinRatingChange={setMinRating}
          />
        </div>

        {/* Location List */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {isLoading ? (
              <>
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="p-4 border rounded-lg space-y-3">
                    <div className="flex gap-3">
                      <Skeleton className="w-20 h-20 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <div className="flex gap-2">
                          <Skeleton className="h-3 w-16" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            ) : sortedLocations.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                <h3 className="font-semibold mb-1">No locations found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchQuery || selectedType || minRating > 0
                    ? "Try adjusting your filters"
                    : "Be the first to add a location!"}
                </p>
                {!searchQuery && !selectedType && minRating === 0 && (
                  <Button onClick={() => setAddLocationOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Location
                  </Button>
                )}
              </div>
            ) : (
              <>
                {userLocation && (
                  <div className="text-sm text-muted-foreground mb-2 flex items-center gap-1">
                    <Navigation className="w-3 h-3" />
                    Sorted by distance from your location
                  </div>
                )}
                {selectedLocation && (
                  <LocationCard
                    location={selectedLocation}
                    variant="expanded"
                    onRate={() => handleOpenRating(selectedLocation)}
                    onDelete={() => deleteLocationMutation.mutate(selectedLocation.id)}
                    isDeleting={deleteLocationMutation.isPending}
                    className="mb-6"
                    distanceText={getDistanceText(selectedLocation)}
                  />
                )}
                {sortedLocations
                  .filter((loc) => loc.id !== selectedLocation?.id)
                  .map((location) => (
                    <LocationCard
                      key={location.id}
                      location={location}
                      variant="compact"
                      onExpand={() => setSelectedLocation(location)}
                      onDelete={() => deleteLocationMutation.mutate(location.id)}
                      isDeleting={deleteLocationMutation.isPending}
                      distanceText={getDistanceText(location)}
                    />
                  ))}
              </>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        {!isLoading && sortedLocations.length > 0 ? (
          <MapView
            locations={sortedLocations}
            selectedLocation={selectedLocation}
            onLocationSelect={setSelectedLocation}
            onMapClick={handleMapClick}
            userLocation={userLocation}
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-muted">
            <div className="text-center">
              <MapPin className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">
                {isLoading ? "Loading map..." : "Add your first location to see it on the map"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <AddLocationDialog
        open={addLocationOpen}
        onOpenChange={setAddLocationOpen}
        onSubmit={handleAddLocation}
        initialCoords={clickedCoords}
      />
      <RateLocationDialog
        location={locationToRate}
        open={rateLocationOpen}
        onOpenChange={setRateLocationOpen}
        onSubmit={handleRateLocation}
      />
    </div>
  );
}
