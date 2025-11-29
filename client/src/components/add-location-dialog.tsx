import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertLocationSchema, InsertLocation } from "@shared/schema";
import { z } from "zod";
import { useState, useEffect } from "react";
import { Upload, X, MapPin, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AddLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InsertLocation) => void;
  initialCoords?: { lat: number; lng: number };
}

const formSchema = insertLocationSchema.extend({
  latitude: z.number(),
  longitude: z.number(),
});

export function AddLocationDialog({ open, onOpenChange, onSubmit, initialCoords }: AddLocationDialogProps) {
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodedAddress, setGeocodedAddress] = useState<string>("");
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      type: "coffee_shop",
      address: "",
      openingHours: "",
      photo: "",
      typicalCost: "",
      numberOfTables: 1,
      latitude: initialCoords?.lat || 0,
      longitude: initialCoords?.lng || 0,
    },
  });

  // Geocode address using OpenStreetMap Nominatim
  const geocodeAddress = async (address: string) => {
    if (!address || address.length < 5) return;
    
    setIsGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
        {
          headers: {
            'User-Agent': 'ConferenceSpot/1.0'
          }
        }
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        form.setValue("latitude", parseFloat(lat));
        form.setValue("longitude", parseFloat(lon));
        setGeocodedAddress(address);
        toast({
          title: "Location found!",
          description: "Address has been located on the map.",
        });
      } else {
        toast({
          title: "Address not found",
          description: "Please enter a more specific address or click on the map to set location.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Geocoding error:", error);
      toast({
        title: "Geocoding failed",
        description: "Could not locate address. Please try again or click on the map.",
        variant: "destructive",
      });
    } finally {
      setIsGeocoding(false);
    }
  };

  // Reset form when dialog opens or coords change
  useEffect(() => {
    if (open) {
      form.reset({
        name: "",
        type: "coffee_shop",
        address: "",
        openingHours: "",
        photo: "",
        typicalCost: "",
        numberOfTables: 1,
        latitude: initialCoords?.lat || 0,
        longitude: initialCoords?.lng || 0,
      });
      setPhotoPreview("");
      setGeocodedAddress("");
    }
  }, [open, initialCoords, form]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setPhotoPreview(result);
        form.setValue("photo", result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearPhoto = () => {
    setPhotoPreview("");
    form.setValue("photo", "");
  };

  const handleSubmit = (data: z.infer<typeof formSchema>) => {
    onSubmit(data);
    form.reset();
    setPhotoPreview("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-add-location">
        <DialogHeader>
          <DialogTitle>Add New Location</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Blue Bottle Coffee" {...field} data-testid="input-location-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-location-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="coffee_shop">Coffee Shop</SelectItem>
                      <SelectItem value="coworking">Coworking Space</SelectItem>
                      <SelectItem value="school">School</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input placeholder="e.g., 123 Main St, San Francisco, CA" {...field} data-testid="input-address" />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => geocodeAddress(field.value)}
                      disabled={isGeocoding || !field.value || field.value.length < 5}
                      data-testid="button-locate-address"
                    >
                      {isGeocoding ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MapPin className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  {geocodedAddress && form.getValues("latitude") !== 0 && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                      Location found at coordinates: {form.getValues("latitude").toFixed(4)}, {form.getValues("longitude").toFixed(4)}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="openingHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Opening Hours</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Mon-Fri 7am-8pm, Sat-Sun 8am-6pm" {...field} data-testid="input-hours" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="typicalCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Typical Cost</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., $5-15" {...field} data-testid="input-cost" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="numberOfTables"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Number of Tables</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      placeholder="e.g., 10"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      data-testid="input-tables"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="photo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Photo</FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      {photoPreview ? (
                        <div className="relative">
                          <img
                            src={photoPreview}
                            alt="Preview"
                            className="w-full h-48 object-cover rounded-lg"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={clearPhoto}
                            data-testid="button-clear-photo"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-border rounded-lg cursor-pointer hover-elevate">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Upload className="w-8 h-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">Click to upload photo</p>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handlePhotoUpload}
                            data-testid="input-photo"
                          />
                        </label>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {initialCoords && (
              <div className="p-3 bg-muted/50 rounded-lg text-sm">
                <p className="text-muted-foreground">
                  Location: {initialCoords.lat.toFixed(4)}, {initialCoords.lng.toFixed(4)}
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
                data-testid="button-cancel-add"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" data-testid="button-submit-location">
                Add Location
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
