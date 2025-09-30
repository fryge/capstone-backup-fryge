import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast"; // Import useToast

interface AddDriverDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddDriverDialog({ isOpen, onClose }: AddDriverDialogProps) {
  const [driverName, setDriverName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const { toast } = useToast(); // Initialize useToast

  const handleSubmit = () => {
    // Here you would typically send this data to your backend
    console.log("New Driver:", { driverName, phoneNumber });

    // Simulate an API call
    try {
      // Assuming a successful API call
      toast({
        title: "Driver Added!",
        description: `Driver ${driverName} has been successfully added.`, // Dynamic message
      });
      // Reset form fields
      setDriverName("");
      setPhoneNumber("");
      onClose(); // Close the dialog after successful submission
    } catch (error) {
      // Handle API call errors
      toast({
        title: "Error",
        description: "Failed to add driver. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Driver</DialogTitle>
          <DialogDescription>
            Fill in the details to add a new driver to the system.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="driverName" className="text-right">
              Driver Name
            </Label>
            <Input
              id="driverName"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="phoneNumber" className="text-right">
              Phone Number
            </Label>
            <Input
              id="phoneNumber"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleSubmit}>Add Driver</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}