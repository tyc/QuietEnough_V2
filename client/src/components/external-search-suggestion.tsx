import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Plus, Loader2, ExternalLink, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export interface ExternalPlace {
  externalId: string;
  name: string;
  displayName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  type: string;
  osmType: string;
  osmClass: string;
}

interface ExternalSearchSuggestionProps {
  searchQuery: string;
  onSelectPlace: (place: ExternalPlace) => void;
  hasLocalResults: boolean;
}

export function ExternalSearchSuggestion({
  searchQuery,
  onSelectPlace,
  hasLocalResults,
}: ExternalSearchSuggestionProps) {
  const { data: externalPlaces = [], isLoading, error } = useQuery<ExternalPlace[]>({
    queryKey: ["/api/external-search", searchQuery],
    queryFn: async () => {
      if (!searchQuery || searchQuery.length < 3) return [];
      const response = await fetch(`/api/external-search?query=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error("Failed to search");
      return response.json();
    },
    enabled: searchQuery.length >= 3 && !hasLocalResults,
    staleTime: 60000,
  });

  if (hasLocalResults || searchQuery.length < 3) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Searching online for "{searchQuery}"...</span>
        </div>
      </Card>
    );
  }

  if (error || externalPlaces.length === 0) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Search className="w-5 h-5" />
          <span>No places found for "{searchQuery}". Try a different search or add it manually.</span>
        </div>
      </Card>
    );
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "coffee_shop":
        return "Coffee Shop";
      case "coworking":
        return "Coworking";
      case "school":
        return "School/Library";
      default:
        return "Location";
    }
  };

  return (
    <Card className="p-4 border-dashed border-2">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ExternalLink className="w-4 h-4 text-primary" />
          <p className="text-sm font-medium">
            Found {externalPlaces.length} place{externalPlaces.length !== 1 ? "s" : ""} online
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          These places aren't in our database yet. Add one to rate it!
        </p>
        
        <div className="space-y-2">
          {externalPlaces.map((place) => (
            <div
              key={place.externalId}
              className="flex items-start gap-3 p-3 rounded-lg border bg-card hover-elevate cursor-pointer"
              onClick={() => onSelectPlace(place)}
              data-testid={`external-place-${place.externalId}`}
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-medium text-sm truncate">{place.name}</h4>
                  <Badge variant="secondary" className="text-xs">
                    {getTypeLabel(place.type)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-1">
                  {place.displayName}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlace(place);
                }}
                data-testid={`button-add-external-${place.externalId}`}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
