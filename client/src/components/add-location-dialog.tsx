import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.string().min(1, "Type is required"),
  street: z.string().min(1, "Street is required"),
  city: z.string().min(1, "City is required"),
  postalCode: z.string().optional(),
  country: z.string().min(1, "Country is required"),
  openingHours: z.string().min(1, "Opening hours is required"),
  photo: z.string(),
  typicalCost: z.string().min(1, "Typical cost is required"),
  numberOfTables: z.number().min(1),
  latitude: z.number(),
  longitude: z.number(),
});

const COUNTRIES = [
  { code: "de", name: "Germany" },
  { code: "at", name: "Austria" },
  { code: "ch", name: "Switzerland" },
  { code: "us", name: "United States" },
  { code: "gb", name: "United Kingdom" },
  { code: "fr", name: "France" },
  { code: "nl", name: "Netherlands" },
  { code: "be", name: "Belgium" },
  { code: "es", name: "Spain" },
  { code: "it", name: "Italy" },
  { code: "pl", name: "Poland" },
  { code: "cz", name: "Czech Republic" },
  { code: "dk", name: "Denmark" },
  { code: "se", name: "Sweden" },
  { code: "no", name: "Norway" },
  { code: "au", name: "Australia" },
  { code: "sg", name: "Singapore" },
  { code: "jp", name: "Japan" },
  { code: "ca", name: "Canada" },
  { code: "br", name: "Brazil" },
  { code: "mx", name: "Mexico" },
  { code: "ar", name: "Argentina" },
  { code: "cl", name: "Chile" },
  { code: "za", name: "South Africa" },
  { code: "my", name: "Malaysia" },
  { code: "id", name: "Indonesia" },
  { code: "in", name: "India" },
  { code: "ru", name: "Russia" },
  { code: "tr", name: "Turkey" },
  { code: "pt", name: "Portugal" },
  { code: "gr", name: "Greece" },
  { code: "fi", name: "Finland" },
  { code: "ie", name: "Ireland" },
  { code: "hu", name: "Hungary" },
  { code: "ro", name: "Romania" },
  { code: "si", name: "Slovenia" },
  { code: "hr", name: "Croatia" },
  { code: "bg", name: "Bulgaria" },
  { code: "sk", name: "Slovakia" },
  { code: "lt", name: "Lithuania" },
  { code: "lv", name: "Latvia" },
  { code: "ee", name: "Estonia" },
];

export function AddLocationDialog({
  open,
  onOpenChange,
  onSubmit,
  initialCoords,
}: AddLocationDialogProps) {
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodedAddress, setGeocodedAddress] = useState<string>("");
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      type: "coffee_shop",
      street: "",
      city: "",
      postalCode: "",
      country: "de",
      openingHours: "",
      photo: "",
      typicalCost: "",
      numberOfTables: 1,
      latitude: initialCoords?.lat || 0,
      longitude: initialCoords?.lng || 0,
    },
  });

  // Geocode address using OpenStreetMap Nominatim with structured query
  const geocodeAddress = async () => {
    const street = form.getValues("street");
    const city = form.getValues("city");
    const postalCode = form.getValues("postalCode");
    const countryCode = form.getValues("country");

    if (!street || !city) {
      toast({
        title: "Missing address information",
        description: "Please enter at least a street and city.",
        variant: "destructive",
      });
      return;
    }

    setIsGeocoding(true);
    try {
      // Build structured query parameters
      const params = new URLSearchParams({
        format: "json",
        limit: "1",
        addressdetails: "1",
      });

      // Add structured address components
      params.append("street", street);
      params.append("city", city);
      if (postalCode) {
        params.append("postalcode", postalCode);
      }
      params.append("countrycodes", countryCode);

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          headers: {
            "User-Agent": "QuietEnough/1.0",
          },
        },
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        form.setValue("latitude", parseFloat(lat));
        form.setValue("longitude", parseFloat(lon));
        setGeocodedAddress(display_name);
        toast({
          title: "Location found!",
          description: "Address has been located on the map.",
        });
      } else {
        // Fallback to free-form search if structured fails
        const fullAddress = `${street}, ${postalCode || ""} ${city}`.trim();
        const fallbackResponse = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}&countrycodes=${countryCode}&limit=1`,
          {
            headers: {
              "User-Agent": "QuietEnough/1.0",
            },
          },
        );
        const fallbackData = await fallbackResponse.json();

        if (fallbackData && fallbackData.length > 0) {
          const { lat, lon, display_name } = fallbackData[0];
          form.setValue("latitude", parseFloat(lat));
          form.setValue("longitude", parseFloat(lon));
          setGeocodedAddress(display_name);
          toast({
            title: "Location found!",
            description: "Address has been located on the map.",
          });
        } else {
          toast({
            title: "Address not found",
            description:
              "Please check the address details or click on the map to set location manually.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Geocoding error:", error);
      toast({
        title: "Geocoding failed",
        description:
          "Could not locate address. Please try again or click on the map.",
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
        street: "",
        city: "",
        postalCode: "",
        country: "de",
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
    // Combine address components into a single address string
    const countryName =
      COUNTRIES.find((c) => c.code === data.country)?.name || data.country;
    const addressParts = [data.street];
    if (data.postalCode) addressParts.push(data.postalCode);
    addressParts.push(data.city);
    addressParts.push(countryName);
    const fullAddress = addressParts.join(", ");

    const locationData: InsertLocation = {
      name: data.name,
      type: data.type,
      address: fullAddress,
      openingHours: data.openingHours,
      photo: data.photo,
      typicalCost: data.typicalCost,
      numberOfTables: data.numberOfTables,
      latitude: data.latitude,
      longitude: data.longitude,
    };

    onSubmit(locationData);
    form.reset();
    setPhotoPreview("");
    onOpenChange(false);
  };

  const canGeocode = form.watch("street") && form.watch("city");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        data-testid="dialog-add-location"
      >
        <DialogHeader>
          <DialogTitle>Add New Location</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Blue Bottle Coffee"
                      {...field}
                      data-testid="input-location-name"
                    />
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
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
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

            {/* Structured Address Fields */}
            <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Address Details</h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={geocodeAddress}
                  disabled={isGeocoding || !canGeocode}
                  data-testid="button-locate-address"
                >
                  {isGeocoding ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <MapPin className="w-4 h-4 mr-2" />
                  )}
                  Locate on Map
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="street"
                  render={({ field }) => (
                    <FormItem className="col-span-full">
                      <FormLabel>Street & House Number</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Alexanderplatz 1"
                          {...field}
                          data-testid="input-street"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="postalCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Postal Code</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., 10178"
                          {...field}
                          data-testid="input-postal-code"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Berlin"
                          {...field}
                          data-testid="input-city"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem className="col-span-full md:col-span-1">
                      <FormLabel>Country</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-country">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.code} value={country.code}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {geocodedAddress && form.getValues("latitude") !== 0 && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                  Found: {geocodedAddress}
                </p>
              )}
            </div>

            <FormField
              control={form.control}
              name="openingHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Opening Hours</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Mon-Fri 7am-8pm, Sat-Sun 8am-6pm"
                      {...field}
                      data-testid="input-hours"
                    />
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
                    <Input
                      placeholder="e.g., €5-15"
                      {...field}
                      data-testid="input-cost"
                    />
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
                      onChange={(e) =>
                        field.onChange(parseInt(e.target.value) || 1)
                      }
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
                        <div className="border-2 border-dashed rounded-lg p-6 text-center">
                          <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground mb-2">
                            Click to upload or drag and drop
                          </p>
                          <Input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            id="photo-upload"
                            onChange={handlePhotoUpload}
                            data-testid="input-photo"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              document.getElementById("photo-upload")?.click()
                            }
                            data-testid="button-upload-photo"
                          >
                            Choose File
                          </Button>
                        </div>
                      )}
                      <Input
                        placeholder="Or paste image URL"
                        value={field.value}
                        onChange={(e) => {
                          field.onChange(e.target.value);
                          setPhotoPreview(e.target.value);
                        }}
                        data-testid="input-photo-url"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Hidden fields for coordinates */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="latitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Latitude</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                        data-testid="input-latitude"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="longitude"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Longitude</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                        data-testid="input-longitude"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Click "Locate on Map" to find coordinates from the address, or
              click on the map to set location manually.
            </p>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button type="submit" data-testid="button-submit-location">
                Add Location
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
