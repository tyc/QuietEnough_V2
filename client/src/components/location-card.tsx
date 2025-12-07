import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { MapPin, Clock, DollarSign, Table2, Coffee, Trash2, Navigation, Pencil } from "lucide-react";
import { LocationWithRatings } from "@shared/schema";
import { StarRating } from "./star-rating";
import { cn } from "@/lib/utils";

interface LocationCardProps {
  location: LocationWithRatings;
  variant?: "compact" | "expanded";
  onExpand?: () => void;
  onRate?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  className?: string;
  distanceText?: string | null;
}

export function LocationCard({ location, variant = "compact", onExpand, onRate, onEdit, onDelete, isDeleting, className, distanceText }: LocationCardProps) {
  const typeLabels: Record<string, string> = {
    coffee_shop: "Coffee Shop",
    coworking: "Coworking",
    school: "School",
  };

  const typeIcons: Record<string, React.ReactNode> = {
    coffee_shop: <Coffee className="w-3 h-3" />,
    coworking: <Table2 className="w-3 h-3" />,
    school: <MapPin className="w-3 h-3" />,
  };

  const getScoreColor = (score: number) => {
    if (score >= 4) return "text-green-600 dark:text-green-400";
    if (score >= 3) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  if (variant === "compact") {
    return (
      <Card
        className={cn("p-4 hover-elevate cursor-pointer transition-all", className)}
        onClick={onExpand}
        data-testid={`card-location-${location.id}`}
      >
        <div className="flex gap-3">
          {location.photo && (
            <img
              src={location.photo}
              alt={location.name}
              className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
              data-testid={`img-location-photo-${location.id}`}
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-base truncate" data-testid={`text-location-name-${location.id}`}>
                {location.name}
              </h3>
              <span className={cn("text-lg font-bold flex-shrink-0", getScoreColor(location.overallScore))}>
                {location.overallScore.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge variant="secondary" className="text-xs gap-1">
                {typeIcons[location.type]}
                {typeLabels[location.type]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {location.ratingCount} {location.ratingCount === 1 ? 'rating' : 'ratings'}
              </span>
              {distanceText && (
                <span className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  {distanceText}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <DollarSign className="w-3 h-3" />
                  {location.typicalCost}
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Table2 className="w-3 h-3" />
                  {location.numberOfTables} tables
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit?.();
                  }}
                  data-testid={`button-edit-${location.id}`}
                >
                  <Pencil className="w-4 h-4 text-muted-foreground" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => e.stopPropagation()}
                      disabled={isDeleting}
                      data-testid={`button-delete-${location.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Location</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{location.name}"? This action cannot be undone and will also remove all ratings for this location.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={onDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        data-testid="button-confirm-delete"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("overflow-hidden", className)} data-testid={`card-location-expanded-${location.id}`}>
      {location.photo && (
        <img
          src={location.photo}
          alt={location.name}
          className="w-full h-64 object-cover"
          data-testid={`img-location-photo-expanded-${location.id}`}
        />
      )}
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <h2 className="text-2xl font-semibold mb-2" data-testid={`text-location-name-expanded-${location.id}`}>
              {location.name}
            </h2>
            <Badge variant="secondary" className="gap-1 mb-3">
              {typeIcons[location.type]}
              {typeLabels[location.type]}
            </Badge>
          </div>
          <div className="text-right">
            <div className={cn("text-4xl font-bold", getScoreColor(location.overallScore))}>
              {location.overallScore.toFixed(1)}
            </div>
            <div className="text-xs text-muted-foreground">
              {location.ratingCount} {location.ratingCount === 1 ? 'rating' : 'ratings'}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-sm text-muted-foreground mb-4">
          <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{location.address}</span>
        </div>

        {distanceText && (
          <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 mb-4">
            <Navigation className="w-4 h-4 flex-shrink-0" />
            <span>{distanceText}</span>
          </div>
        )}

        <div className="flex items-start gap-2 text-sm mb-6">
          <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{location.openingHours}</span>
        </div>

        <div className="space-y-3 mb-6">
          <h3 className="font-semibold text-sm mb-3">Rating Breakdown</h3>
          <StarRating
            value={Math.round(location.avgNoiseLevel)}
            readonly
            label="Noise Level"
          />
          <StarRating
            value={Math.round(location.avgWifiQuality)}
            readonly
            label="WiFi Quality"
          />
          <StarRating
            value={Math.round(location.avgPrivacy)}
            readonly
            label="Privacy"
          />
          <StarRating
            value={Math.round(location.avgCoffeeQuality)}
            readonly
            label="Coffee Quality"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">Typical Cost</div>
              <div className="font-medium">{location.typicalCost}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Table2 className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">Tables</div>
              <div className="font-medium">{location.numberOfTables}</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            className="flex-1"
            onClick={onRate}
            data-testid="button-rate-location"
          >
            Rate this location
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={onEdit}
            data-testid={`button-edit-expanded-${location.id}`}
          >
            <Pencil className="w-4 h-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                disabled={isDeleting}
                data-testid={`button-delete-expanded-${location.id}`}
              >
                <Trash2 className="w-4 h-4 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Location</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{location.name}"? This action cannot be undone and will also remove all ratings for this location.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="button-confirm-delete"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  );
}
