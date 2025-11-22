import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
  label?: string;
  className?: string;
}

export function StarRating({ value, onChange, readonly = false, label, className }: StarRatingProps) {
  const handleClick = (rating: number) => {
    if (!readonly && onChange) {
      onChange(rating);
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {label && <span className="text-sm font-medium min-w-[120px]">{label}</span>}
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => handleClick(star)}
            disabled={readonly}
            className={cn(
              "transition-all duration-150",
              !readonly && "hover-elevate active-elevate-2 cursor-pointer rounded-sm",
              readonly && "cursor-default"
            )}
            data-testid={`star-${label?.toLowerCase().replace(/\s+/g, '-')}-${star}`}
          >
            <Star
              className={cn(
                "w-5 h-5 transition-all duration-150",
                value >= star && star > 0 ? "fill-amber-400 text-amber-400" : "fill-transparent text-muted-foreground/40"
              )}
            />
          </button>
        ))}
      </div>
      <span className="text-xs text-muted-foreground ml-1 min-w-[2ch]">
        {value > 0 ? value : ""}
      </span>
    </div>
  );
}
