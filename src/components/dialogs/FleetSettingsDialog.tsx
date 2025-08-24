import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

interface FleetSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FleetSettingsDialog({ open, onOpenChange }: FleetSettingsDialogProps) {
  const [autoAssignment, setAutoAssignment] = useState(true);
  const [maintenanceAlerts, setMaintenanceAlerts] = useState(true);
  const [batteryThreshold, setBatteryThreshold] = useState(20);
  const { toast } = useToast();

  const handleSave = () => {
    toast({
      title: "Settings Updated",
      description: "Fleet management settings have been successfully updated.",
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Fleet Settings</DialogTitle>
          <DialogDescription>
            Configure fleet management preferences and operational settings
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="automation">Automation</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fleetName">Fleet Name</Label>
                <Input id="fleetName" defaultValue="Mober EV Fleet" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="defaultCapacity">Default Vehicle Capacity</Label>
                  <Select defaultValue="2.1">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1.5">1.5 tons</SelectItem>
                      <SelectItem value="2.0">2.0 tons</SelectItem>
                      <SelectItem value="2.1">2.1 tons</SelectItem>
                      <SelectItem value="2.5">2.5 tons</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="operatingHours">Operating Hours</Label>
                  <Select defaultValue="24/7">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="24/7">24/7 Operations</SelectItem>
                      <SelectItem value="8-20">8:00 AM - 8:00 PM</SelectItem>
                      <SelectItem value="6-22">6:00 AM - 10:00 PM</SelectItem>
                      <SelectItem value="custom">Custom Hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="baseLocation">Base Location</Label>
                <Input id="baseLocation" defaultValue="Manila Depot, Philippines" />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="automation" className="space-y-4">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Auto Vehicle Assignment</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically assign vehicles to routes based on capacity and availability
                  </p>
                </div>
                <Switch
                  checked={autoAssignment}
                  onCheckedChange={setAutoAssignment}
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="assignmentAlgorithm">Assignment Algorithm</Label>
                <Select defaultValue="efficient">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efficient">Most Efficient</SelectItem>
                    <SelectItem value="balanced">Load Balanced</SelectItem>
                    <SelectItem value="nearest">Nearest Available</SelectItem>
                    <SelectItem value="priority">Priority Based</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rebalancing">Auto Route Rebalancing</Label>
                <Select defaultValue="daily">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="realtime">Real-time</SelectItem>
                    <SelectItem value="hourly">Every Hour</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="manual">Manual Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Maintenance Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications for scheduled maintenance and repairs
                  </p>
                </div>
                <Switch
                  checked={maintenanceAlerts}
                  onCheckedChange={setMaintenanceAlerts}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="batteryThreshold">Low Battery Threshold (%)</Label>
                <Input
                  id="batteryThreshold"
                  type="number"
                  value={batteryThreshold}
                  onChange={(e) => setBatteryThreshold(Number(e.target.value))}
                  min="5"
                  max="50"
                />
                <p className="text-xs text-muted-foreground">
                  Alert when vehicle battery falls below this percentage
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="alertFrequency">Alert Frequency</Label>
                <Select defaultValue="immediate">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="15min">Every 15 minutes</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily Summary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}