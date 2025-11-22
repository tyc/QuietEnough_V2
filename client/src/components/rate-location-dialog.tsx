import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StarRating } from "./star-rating";
import { useState, useEffect } from "react";
import { Location } from "@shared/schema";

interface RateLocationDialogProps {
  location: Location | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (ratings: {
    noiseLevel: number;
    wifiQuality: number;
    privacy: number;
    coffeeQuality: number;
  }) => void;
}

export function RateLocationDialog({ location, open, onOpenChange, onSubmit }: RateLocationDialogProps) {
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [wifiQuality, setWifiQuality] = useState(0);
  const [privacy, setPrivacy] = useState(0);
  const [coffeeQuality, setCoffeeQuality] = useState(0);

  // Reset ratings when dialog opens or location changes
  useEffect(() => {
    if (open) {
      setNoiseLevel(0);
      setWifiQuality(0);
      setPrivacy(0);
      setCoffeeQuality(0);
    }
  }, [open, location]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (noiseLevel > 0 && wifiQuality > 0 && privacy > 0 && coffeeQuality > 0) {
      onSubmit({ noiseLevel, wifiQuality, privacy, coffeeQuality });
      // Reset form
      setNoiseLevel(0);
      setWifiQuality(0);
      setPrivacy(0);
      setCoffeeQuality(0);
      onOpenChange(false);
    }
  };

  const overallScore = noiseLevel > 0 && wifiQuality > 0 && privacy > 0 && coffeeQuality > 0
    ? ((noiseLevel + wifiQuality + privacy + coffeeQuality) / 4).toFixed(1)
    : "0.0";

  const allRated = noiseLevel > 0 && wifiQuality > 0 && privacy > 0 && coffeeQuality > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="dialog-rate-location">
        <DialogHeader>
          <DialogTitle>Rate {location?.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Rate each category from 0 (impossible for calls) to 5 (perfect for calls)
            </p>
            
            <StarRating
              value={noiseLevel}
              onChange={setNoiseLevel}
              label="Noise Level"
            />
            <StarRating
              value={wifiQuality}
              onChange={setWifiQuality}
              label="WiFi Quality"
            />
            <StarRating
              value={privacy}
              onChange={setPrivacy}
              label="Privacy"
            />
            <StarRating
              value={coffeeQuality}
              onChange={setCoffeeQuality}
              label="Coffee Quality"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <span className="font-semibold">Overall Suitability</span>
            <span className="text-3xl font-bold text-primary">{overallScore}</span>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              data-testid="button-cancel-rating"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={!allRated}
              data-testid="button-submit-rating"
            >
              Submit Rating
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
