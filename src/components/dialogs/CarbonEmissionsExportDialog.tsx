import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer } from "recharts";
import { Tooltip as RechartsTooltip } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion"; // Re-adding framer-motion for sliding effect

// Data for previews
const emissionComparison = [
  { month: "Jan", ICE: 8500, EV: 2200 },
  { month: "Feb", ICE: 9200, EV: 2400 },
  { month: "Mar", ICE: 8800, EV: 2100 },
  { month: "Apr", ICE: 9500, EV: 2600 },
];

const treesSaved = [
  { month: "Jan", trees: 24 },
  { month: "Feb", trees: 28 },
  { month: "Mar", trees: 26 },
  { month: "Apr", trees: 31 },
];

const vehicleEmissionsPreview = [
  { plateNo: "EH7152", iceCO2: 278400, evCO2: 72500, trees: 10 },
  { plateNo: "NH1234", iceCO2: 360960, evCO2: 94400, trees: 13 },
  { plateNo: "EB1283", iceCO2: 167040, evCO2: 43500, trees: 6 },
]; // Sample data from screenshot

interface CarbonEmissionsExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CarbonEmissionsExportDialog({ open, onOpenChange }: CarbonEmissionsExportDialogProps) {
  const [includeKPIs, setIncludeKPIs] = useState(true);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeTable, setIncludeTable] = useState(true);
  const [currentChart, setCurrentChart] = useState(0);
  const [direction, setDirection] = useState(0); // Re-adding state for animation direction
  const { toast } = useToast();

  const handleExport = (format: 'csv' | 'pdf') => {
    const formatLabel = format.toUpperCase();
    toast({
      title: "Export Started",
      description: `Your carbon emissions report (${formatLabel}) is being generated.`,
    });

    // Simulate export process
    setTimeout(() => {
      toast({
        title: "Export Complete",
        description: `Your ${formatLabel} report has been downloaded successfully.`,
      });
    }, 2500);

    onOpenChange(false);
  };

  const charts = [
    {
      title: "ICE vs EV Emissions",
      component: (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={emissionComparison}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <RechartsTooltip />
            <Legend />
            <Bar dataKey="ICE" fill="#032A6C" name="ICE Emissions" />
            <Bar dataKey="EV" fill="#78C12C" name="EV Emissions" />
          </BarChart>
        </ResponsiveContainer>
      )
    },
    {
      title: "Trees Saved",
      component: (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={treesSaved}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <RechartsTooltip />
            <Bar dataKey="trees" fill="#78C12C" name="Trees Saved" />
          </BarChart>
        </ResponsiveContainer>
      )
    }
  ];

  const nextChart = () => {
    setDirection(1); // Set direction for next animation
    setCurrentChart((prev) => (prev + 1) % charts.length);
  };

  const prevChart = () => {
    setDirection(-1); // Set direction for previous animation
    setCurrentChart((prev) => (prev - 1 + charts.length) % charts.length);
  };

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 1000 : -1000,
      opacity: 0,
    }),
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Export Report: Carbon Emissions</DialogTitle>
          <DialogDescription>Select the data you want to export and choose your preferred format.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="kpis" className="relative mr-auto w-full">
          <div className="flex items-center justify-between pb-3">
            <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0">
              <TabsTrigger
                value="kpis"
                className="relative h-10 rounded-none border-b-2 border-b-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-b-primary data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                KPIs
              </TabsTrigger>
              <TabsTrigger
                value="charts"
                className="relative h-10 rounded-none border-b-2 border-b-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-b-primary data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                Charts
              </TabsTrigger>
              <TabsTrigger
                value="table"
                className="relative h-10 rounded-none border-b-2 border-b-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-b-primary data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                Table
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="kpis">
            <div className="space-y-3 p-4 bg-background rounded-md">
              <div className="flex justify-between items-center gap-2">
                <span className="text-base">Total CO₂e</span>
                <span className="text-lg font-semibold">1,573 kg</span>
              </div>
              <Separator className="my-1" />
              <div className="flex justify-between items-center">
                <span className="text-base">Pollution Prevented</span>
                <span className="text-lg font-semibold">1,245 kg</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between items-center">
                <span className="text-base">Emissions Intensity</span>
                <span className="text-lg font-semibold">0.112 kg CO₂e/km</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between items-center">
                <span className="text-base">GLEC Compliance</span>
                <span className="text-lg font-semibold">94%</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 mt-4">
              <Checkbox id="include-kpis" checked={includeKPIs} onCheckedChange={(checked) => setIncludeKPIs(checked as boolean)} />
              <Label htmlFor="include-kpis" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Include in export
              </Label>
            </div>
          </TabsContent>
          <TabsContent value="charts">
            <div className="p-4 bg-background rounded-md relative overflow-hidden h-[250px]"> {/* Added overflow-hidden and fixed height */}
              <AnimatePresence initial={false} custom={direction}>
                <motion.div
                  key={currentChart}
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    x: { type: "spring", stiffness: 300, damping: 30 },
                    opacity: { duration: 0.2 },
                  }}
                  className="absolute w-full h-full top-0 left-0 flex flex-col justify-center items-center"
                >
                  <div className="text-center font-medium mb-2">{charts[currentChart].title}</div>
                  {charts[currentChart].component}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex justify-between items-center mt-4 px-4"> {/* Added px-4 for horizontal padding */}
              <Button 
                variant="ghost" 
                className="p-2 rounded-full"
                onClick={prevChart}
                disabled={charts.length <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center space-x-2">
                <Checkbox id="include-charts" checked={includeCharts} onCheckedChange={(checked) => setIncludeCharts(checked as boolean)} />
                <Label htmlFor="include-charts" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Include in export
                </Label>
              </div>
              <Button 
                variant="ghost" 
                className="p-2 rounded-full"
                onClick={nextChart}
                disabled={charts.length <= 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="table">
            <div className="p-2 bg-background rounded-md overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-bold py-3 px-4 text-right">Plate No.</TableHead>
                    <TableHead className="font-bold py-3 px-4 text-right">ICE Emissions (g)</TableHead>
                    <TableHead className="font-bold py-3 px-4 text-right">EV Emissions (g)</TableHead>
                    <TableHead className="font-bold py-3 px-4 text-right">Trees Helped</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehicleEmissionsPreview.map((vehicle, index) => (
                    <TableRow key={vehicle.plateNo} className={index % 2 === 0 ? "bg-muted/30" : ""}>
                      <TableCell className="py-2 px-3 font-medium">{vehicle.plateNo}</TableCell>
                      <TableCell className="py-3 px-4 text-right">{vehicle.iceCO2.toLocaleString()}</TableCell>
                      <TableCell className="py-3 px-4 text-right">{vehicle.evCO2.toLocaleString()}</TableCell>
                      <TableCell className="py-3 px-4 text-right">{vehicle.trees}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center space-x-2 mt-4">
              <Checkbox id="include-table" checked={includeTable} onCheckedChange={(checked) => setIncludeTable(checked as boolean)} />
              <Label htmlFor="include-table" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Include in export
              </Label>
            </div>
          </TabsContent>
        </Tabs>
        <DialogFooter className="flex flex-col sm:flex-row sm:justify-between sm:space-x-2 mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto mb-2 sm:mb-0">
            Cancel
          </Button>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="outline" onClick={() => handleExport('csv')} className="flex-1">
              Export as CSV
            </Button>
            <Button onClick={() => handleExport('pdf')} className="flex-1">
              Export as PDF
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}