import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

export function CSVOrderUpload() {
  const [file, setFile] = useState<File | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0];
    if (uploadedFile) {
      setFile(uploadedFile);
    }
  };

  const handleSubmit = async () => {
    if (!file) return;
    
    // TODO: Implement file upload logic here
    console.log("Uploading file:", file);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed rounded-lg">
            <Upload className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-2">Drag and drop your CSV file here, or click to browse</p>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileUpload}
              id="csv-upload"
            />
            <Button variant="outline" onClick={() => document.getElementById('csv-upload')?.click()}>
              Browse Files
            </Button>
          </div>
          {file && (
            <div className="w-full">
              <p className="text-sm mb-2">Selected file: {file.name}</p>
              <Button className="w-full" onClick={handleSubmit}>
                Upload and Process Orders
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}