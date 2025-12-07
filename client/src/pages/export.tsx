import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Upload, FileSpreadsheet, ArrowLeft, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ExportPage() {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    message: string;
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/export/locations");
      
      if (!response.ok) {
        throw new Error("Failed to export locations");
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "quiet-enough-locations.csv";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Export successful",
        description: "Your locations data has been downloaded as a CSV file.",
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Export failed",
        description: "There was an error exporting the data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = [
      "Name",
      "Type",
      "Street",
      "City",
      "Postal Code",
      "Country",
      "Latitude",
      "Longitude",
      "Opening Hours",
      "Typical Cost",
      "Number of Tables",
      "Photo URL"
    ];
    const csvContent = headers.join(",") + "\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quiet-enough-template.csv";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    toast({
      title: "Template downloaded",
      description: "Fill in the template and upload it to import locations.",
    });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      toast({
        title: "Invalid file",
        description: "Please select a CSV file.",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    setImportResult(null);

    try {
      const csvData = await file.text();
      
      const response = await fetch("/api/import/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvData }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to import locations");
      }

      setImportResult(result);
      
      if (result.success > 0) {
        queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
        toast({
          title: "Import complete",
          description: `Successfully added ${result.success} location(s).`,
        });
      }
    } catch (error: any) {
      console.error("Import error:", error);
      toast({
        title: "Import failed",
        description: error.message || "There was an error importing the data.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Data Management</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Import Locations
            </CardTitle>
            <CardDescription>
              Upload a CSV file to quickly add multiple locations to the database.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-2">CSV format (columns in order):</p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Name (required)</li>
                  <li>Type: coffee_shop, coworking, or school (required)</li>
                  <li>Street (required)</li>
                  <li>City (required)</li>
                  <li>Postal Code (optional)</li>
                  <li>Country (required)</li>
                  <li>Latitude (required)</li>
                  <li>Longitude (required)</li>
                  <li>Opening Hours (required)</li>
                  <li>Typical Cost (required)</li>
                  <li>Number of Tables (required)</li>
                  <li>Photo URL (optional)</li>
                </ol>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file-upload"
              />
              
              <div className="flex gap-2">
                <Button 
                  onClick={handleDownloadTemplate}
                  variant="outline"
                  className="flex-1"
                  data-testid="button-download-template"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Template
                </Button>
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImporting}
                  variant="outline"
                  className="flex-1"
                  data-testid="button-import-csv"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload CSV File
                    </>
                  )}
                </Button>
              </div>

              {importResult && (
                <Alert variant={importResult.failed > 0 ? "destructive" : "default"}>
                  {importResult.failed > 0 ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  <AlertDescription>
                    <p className="font-medium">{importResult.message}</p>
                    {importResult.errors.length > 0 && (
                      <ul className="mt-2 text-sm list-disc list-inside">
                        {importResult.errors.slice(0, 5).map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                        {importResult.errors.length > 5 && (
                          <li>...and {importResult.errors.length - 5} more errors</li>
                        )}
                      </ul>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Export Locations
            </CardTitle>
            <CardDescription>
              Download all location data as a CSV file. This includes location details, 
              addresses, coordinates, and average ratings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-2">The exported CSV will include:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Location name and type</li>
                  <li>Address details (street, city, postal code, country)</li>
                  <li>Geographic coordinates (latitude/longitude)</li>
                  <li>Opening hours, typical cost, and number of tables</li>
                  <li>Average ratings for noise, WiFi, privacy, and coffee quality</li>
                  <li>Overall score and total rating count</li>
                </ul>
              </div>
              
              <Button 
                onClick={handleExport} 
                disabled={isExporting}
                className="w-full"
                data-testid="button-export-csv"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Download CSV
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
