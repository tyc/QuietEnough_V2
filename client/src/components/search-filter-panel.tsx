import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SearchFilterPanelProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedType: string | null;
  onTypeChange: (type: string | null) => void;
  minRating: number;
  onMinRatingChange: (rating: number) => void;
}

export function SearchFilterPanel({
  searchQuery,
  onSearchChange,
  selectedType,
  onTypeChange,
  minRating,
  onMinRatingChange,
}: SearchFilterPanelProps) {
  const types = [
    { value: "coffee_shop", label: "Coffee Shop" },
    { value: "coworking", label: "Coworking" },
    { value: "school", label: "School" },
  ];

  const ratings = [
    { value: 0, label: "All" },
    { value: 3, label: "3+ Stars" },
    { value: 4, label: "4+ Stars" },
    { value: 5, label: "5 Stars" },
  ];

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search locations..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
          data-testid="input-search"
        />
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">Type</p>
        <div className="flex flex-wrap gap-2">
          {types.map((type) => (
            <Badge
              key={type.value}
              variant={selectedType === type.value ? "default" : "outline"}
              className="cursor-pointer hover-elevate"
              onClick={() => onTypeChange(selectedType === type.value ? null : type.value)}
              data-testid={`filter-type-${type.value}`}
            >
              {type.label}
              {selectedType === type.value && <X className="w-3 h-3 ml-1" />}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">Minimum Rating</p>
        <div className="flex flex-wrap gap-2">
          {ratings.map((rating) => (
            <Badge
              key={rating.value}
              variant={minRating === rating.value ? "default" : "outline"}
              className="cursor-pointer hover-elevate"
              onClick={() => onMinRatingChange(rating.value)}
              data-testid={`filter-rating-${rating.value}`}
            >
              {rating.label}
            </Badge>
          ))}
        </div>
      </div>

      {(searchQuery || selectedType || minRating > 0) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onSearchChange("");
            onTypeChange(null);
            onMinRatingChange(0);
          }}
          className="w-full"
          data-testid="button-clear-filters"
        >
          Clear all filters
        </Button>
      )}
    </div>
  );
}
