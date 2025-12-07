import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LocationWithRatings, Location, InsertLocation } from "@shared/schema";
import { MapView } from "@/components/map-view";
import { LocationCard } from "@/components/location-card";
import { SearchFilterPanel } from "@/components/search-filter-panel";
import {
  AddLocationDialog,
  PrefilledLocationData,
} from "@/components/add-location-dialog";
import {
  EditLocationDialog,
  EditLocationData,
} from "@/components/edit-location-dialog";
import { RateLocationDialog } from "@/components/rate-location-dialog";
import {
  ExternalSearchSuggestion,
  ExternalPlace,
} from "@/components/external-search-suggestion";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  MapPin,
  Navigation,
  Loader2,
  LogOut,
  User,
  Clock,
  Download,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function Home() {
  const [selectedLocation, setSelectedLocation] =
    useState<LocationWithRatings | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [minRating, setMinRating] = useState(0);
  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [rateLocationOpen, setRateLocationOpen] = useState(false);
  const [locationToRate, setLocationToRate] = useState<Location | null>(null);
  const [clickedCoords, setClickedCoords] = useState<
    { lat: number; lng: number } | undefined
  >();
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [demoTimeLeft, setDemoTimeLeft] = useState<number | null>(null);
  const [prefilledData, setPrefilledData] = useState<
    PrefilledLocationData | undefined
  >();
  const [editLocationOpen, setEditLocationOpen] = useState(false);
  const [locationToEdit, setLocationToEdit] =
    useState<LocationWithRatings | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const isDemo = user?.id === "demo-user";

  // Auto-detect user location on app load and center map
  useEffect(() => {
    if (!navigator.geolocation) return;

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsLocating(false);
      },
      () => {
        // Silently fail - user may have denied permission
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    if (!isDemo) return;

    const checkDemoExpiry = () => {
      const demoStart = sessionStorage.getItem("demoStartTime");
      if (!demoStart) {
        sessionStorage.setItem("demoStartTime", Date.now().toString());
      }
      const startTime = parseInt(
        sessionStorage.getItem("demoStartTime") || Date.now().toString(),
      );
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 10 * 60 * 1000 - elapsed);
      setDemoTimeLeft(Math.ceil(remaining / 1000));

      if (remaining <= 0) {
        sessionStorage.removeItem("demoStartTime");
        toast({
          title: "Demo session expired",
          description:
            "Your 10-minute demo has ended. Sign in to continue using the app.",
        });
        window.location.href = "/api/logout";
      }
    };

    checkDemoExpiry();
    const interval = setInterval(checkDemoExpiry, 1000);
    return () => clearInterval(interval);
  }, [isDemo, toast]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getUserInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user?.firstName) {
      return user.firstName[0].toUpperCase();
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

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
    setSelectedLocation(null);
    setUserLocation(null);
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
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Build query params for server-side filtering
  const queryParams = new URLSearchParams();
  if (searchQuery) queryParams.append("search", searchQuery);
  if (selectedType) queryParams.append("type", selectedType);
  if (minRating > 0) queryParams.append("minRating", minRating.toString());

  const queryString = queryParams.toString();
  const apiUrl = queryString
    ? `/api/locations?${queryString}`
    : "/api/locations";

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
      const updatedLocation = locations.find(
        (loc) => loc.id === selectedLocation.id,
      );
      if (updatedLocation) {
        setSelectedLocation(updatedLocation);
      }
    }
  }, [locations, selectedLocation?.id]);

  // Sort locations by distance when user location is available
  const sortedLocations = useMemo(() => {
    if (!userLocation) return locations;

    return [...locations].sort((a, b) => {
      const distA = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        a.latitude,
        a.longitude,
      );
      const distB = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        b.latitude,
        b.longitude,
      );
      return distA - distB;
    });
  }, [locations, userLocation]);

  const getDistanceText = (location: LocationWithRatings) => {
    if (!userLocation) return null;
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      location.latitude,
      location.longitude,
    );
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
      queryClient.invalidateQueries({
        queryKey: ["/api/locations"],
        exact: false,
      });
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
    mutationFn: async ({
      locationId,
      ratings,
    }: {
      locationId: string;
      ratings: any;
    }) => {
      return apiRequest(
        "POST",
        `/api/locations/${locationId}/ratings`,
        ratings,
      );
    },
    onSuccess: () => {
      // Invalidate all queries starting with /api/locations to refresh filtered views
      queryClient.invalidateQueries({
        queryKey: ["/api/locations"],
        exact: false,
      });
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
      queryClient.invalidateQueries({
        queryKey: ["/api/locations"],
        exact: false,
      });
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

  const editLocationMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: EditLocationData;
    }) => {
      return apiRequest("PATCH", `/api/locations/${id}`, data);
    },
    onSuccess: () => {
      setEditLocationOpen(false);
      setLocationToEdit(null);
      queryClient.invalidateQueries({
        queryKey: ["/api/locations"],
        exact: false,
      });
      toast({
        title: "Success!",
        description: "Location updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update location. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEditLocation = (location: LocationWithRatings) => {
    setLocationToEdit(location);
    setEditLocationOpen(true);
  };

  const handleMapClick = (coords: { lat: number; lng: number }) => {
    setClickedCoords(coords);
    setPrefilledData(undefined);
    setAddLocationOpen(true);
  };

  const handleSelectExternalPlace = (place: ExternalPlace) => {
    // List of valid country codes (subset for validation)
    const validCountryCodes = [
      "af",
      "al",
      "dz",
      "ad",
      "ao",
      "ag",
      "ar",
      "am",
      "au",
      "at",
      "az",
      "bs",
      "bh",
      "bd",
      "bb",
      "by",
      "be",
      "bz",
      "bj",
      "bt",
      "bo",
      "ba",
      "bw",
      "br",
      "bn",
      "bg",
      "bf",
      "bi",
      "cv",
      "kh",
      "cm",
      "ca",
      "cf",
      "td",
      "cl",
      "cn",
      "co",
      "km",
      "cg",
      "cd",
      "cr",
      "hr",
      "cu",
      "cy",
      "cz",
      "dk",
      "dj",
      "dm",
      "do",
      "ec",
      "eg",
      "sv",
      "gq",
      "er",
      "ee",
      "sz",
      "et",
      "fj",
      "fi",
      "fr",
      "ga",
      "gm",
      "ge",
      "de",
      "gh",
      "gr",
      "gd",
      "gt",
      "gn",
      "gw",
      "gy",
      "ht",
      "hn",
      "hu",
      "is",
      "in",
      "id",
      "ir",
      "iq",
      "ie",
      "il",
      "it",
      "ci",
      "jm",
      "jp",
      "jo",
      "kz",
      "ke",
      "ki",
      "kp",
      "kr",
      "xk",
      "kw",
      "kg",
      "la",
      "lv",
      "lb",
      "ls",
      "lr",
      "ly",
      "li",
      "lt",
      "lu",
      "mg",
      "mw",
      "my",
      "mv",
      "ml",
      "mt",
      "mh",
      "mr",
      "mu",
      "mx",
      "fm",
      "md",
      "mc",
      "mn",
      "me",
      "ma",
      "mz",
      "mm",
      "na",
      "nr",
      "np",
      "nl",
      "nz",
      "ni",
      "ne",
      "ng",
      "mk",
      "no",
      "om",
      "pk",
      "pw",
      "ps",
      "pa",
      "pg",
      "py",
      "pe",
      "ph",
      "pl",
      "pt",
      "qa",
      "ro",
      "ru",
      "rw",
      "kn",
      "lc",
      "vc",
      "ws",
      "sm",
      "st",
      "sa",
      "sn",
      "rs",
      "sc",
      "sl",
      "sg",
      "sk",
      "si",
      "sb",
      "so",
      "za",
      "ss",
      "es",
      "lk",
      "sd",
      "sr",
      "se",
      "ch",
      "sy",
      "tw",
      "tj",
      "tz",
      "th",
      "tl",
      "tg",
      "to",
      "tt",
      "tn",
      "tr",
      "tm",
      "tv",
      "ug",
      "ua",
      "ae",
      "gb",
      "us",
      "uy",
      "uz",
      "vu",
      "va",
      "ve",
      "vn",
      "ye",
      "zm",
      "zw",
    ];

    // Validate and normalize country code
    const rawCode = place.countryCode?.toLowerCase() || "";
    const countryCode = validCountryCodes.includes(rawCode) ? rawCode : "de";

    setPrefilledData({
      name: place.name,
      street: place.street,
      city: place.city,
      postalCode: place.postalCode,
      country: countryCode,
      latitude: place.latitude,
      longitude: place.longitude,
      type: place.type,
    });
    setClickedCoords(undefined);
    setAddLocationOpen(true);
    toast({
      title: "Place selected",
      description: `Adding "${place.name}" - please fill in the remaining details.`,
    });
  };

  const handleAddLocation = async (data: InsertLocation) => {
    await addLocationMutation.mutateAsync(data);
  };

  const handleRateLocation = async (ratings: any) => {
    if (locationToRate) {
      await addRatingMutation.mutateAsync({
        locationId: locationToRate.id,
        ratings,
      });
    }
  };

  const handleOpenRating = (location: Location) => {
    setLocationToRate(location);
    setRateLocationOpen(true);
  };

  return (
    <div className="h-screen w-full flex">
      {/* Sidebar */}
      <div className="w-full md:w-[600px] flex flex-col border-r bg-background">
        {/* Header */}
        <div className="p-4 border-b space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Quiet Enough?</h1>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {isDemo && demoTimeLeft !== null && (
                <Badge
                  variant="secondary"
                  className="text-xs"
                  data-testid="badge-demo-timer"
                >
                  <Clock className="w-3 h-3 mr-1" />
                  Demo: {formatTime(demoTimeLeft)}
                </Badge>
              )}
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
                  setPrefilledData(undefined);
                  setAddLocationOpen(true);
                }}
                data-testid="button-add-location"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    data-testid="button-user-menu"
                  >
                    <Avatar className="w-8 h-8">
                      <AvatarImage
                        src={user?.profileImageUrl || undefined}
                        className="object-cover"
                      />
                      <AvatarFallback>{getUserInitials()}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="px-2 py-1.5">
                    <p
                      className="text-sm font-medium"
                      data-testid="text-user-name"
                    >
                      {user?.firstName && user?.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user?.email || "User"}
                    </p>
                    {user?.email && (
                      <p
                        className="text-xs text-muted-foreground"
                        data-testid="text-user-email"
                      >
                        {user.email}
                      </p>
                    )}
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <a
                      href="/export"
                      className="cursor-pointer"
                      data-testid="link-export"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Data
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a
                      href="/api/logout"
                      className="cursor-pointer"
                      data-testid="button-logout-dropdown"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign out
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                size="icon"
                variant="outline"
                asChild
                data-testid="button-logout"
                title="Log out"
              >
                <a href="/api/logout">
                  <LogOut className="w-4 h-4" />
                </a>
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
              <div className="space-y-4">
                <div className="text-center py-8">
                  <MapPin className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <h3 className="font-semibold mb-1">No locations found</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {searchQuery || selectedType || minRating > 0
                      ? "Try adjusting your filters"
                      : "Be the first to add a location!"}
                  </p>
                  {!searchQuery && !selectedType && minRating === 0 && (
                    <Button
                      onClick={() => {
                        setPrefilledData(undefined);
                        setAddLocationOpen(true);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Location
                    </Button>
                  )}
                </div>
                {searchQuery && !selectedType && minRating === 0 && (
                  <ExternalSearchSuggestion
                    searchQuery={searchQuery}
                    onSelectPlace={handleSelectExternalPlace}
                    hasLocalResults={false}
                  />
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
                    onEdit={() => handleEditLocation(selectedLocation)}
                    onDelete={() =>
                      deleteLocationMutation.mutate(selectedLocation.id)
                    }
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
                      onEdit={() => handleEditLocation(location)}
                      onDelete={() =>
                        deleteLocationMutation.mutate(location.id)
                      }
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
        {isLoading ? (
          <div className="h-full w-full flex items-center justify-center bg-muted">
            <div className="text-center">
              <MapPin className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">Loading map...</p>
            </div>
          </div>
        ) : (
          <MapView
            locations={sortedLocations}
            selectedLocation={selectedLocation}
            onLocationSelect={setSelectedLocation}
            onMapClick={handleMapClick}
            userLocation={userLocation}
          />
        )}
      </div>

      {/* Dialogs */}
      <AddLocationDialog
        open={addLocationOpen}
        onOpenChange={setAddLocationOpen}
        onSubmit={handleAddLocation}
        initialCoords={clickedCoords}
        prefilledData={prefilledData}
      />
      <RateLocationDialog
        location={locationToRate}
        open={rateLocationOpen}
        onOpenChange={setRateLocationOpen}
        onSubmit={handleRateLocation}
      />
      {locationToEdit && (
        <EditLocationDialog
          open={editLocationOpen}
          onOpenChange={setEditLocationOpen}
          onSubmit={(data) =>
            editLocationMutation.mutate({ id: locationToEdit.id, data })
          }
          location={locationToEdit}
          isSubmitting={editLocationMutation.isPending}
        />
      )}
    </div>
  );
}
