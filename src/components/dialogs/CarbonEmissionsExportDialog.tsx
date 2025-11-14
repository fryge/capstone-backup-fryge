import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    CalendarIcon,
    Download,
    FileText,
    Table,
    BarChart3,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface CarbonEmissionsExportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    dateRange?: string;
    onExport: (options: ExportOptions) => void;
}

interface ExportOptions {
    format: string;
    reportType: string;
    dateRange: string;
    startDate?: Date;
    endDate?: Date;
    includeCharts: boolean;
    includeGLEC: boolean;
    includeVehicleData: boolean;
    includeSummary: boolean;
}

export function CarbonEmissionsExportDialog({
    open,
    onOpenChange,
    dateRange = "Select Date Range",
    onExport,
}: CarbonEmissionsExportDialogProps) {
    const [exportFormat, setExportFormat] = useState("pdf");
    const [reportType, setReportType] = useState("comprehensive");
    const [selectedDateRange, setSelectedDateRange] = useState("current");
    const [startDate, setStartDate] = useState<Date>();
    const [endDate, setEndDate] = useState<Date>();
    const [includeCharts, setIncludeCharts] = useState(true);
    const [includeGLEC, setIncludeGLEC] = useState(true);
    const [includeVehicleData, setIncludeVehicleData] = useState(true);
    const [includeSummary, setIncludeSummary] = useState(true);
    const { toast } = useToast();

    const handleExport = () => {
        const options: ExportOptions = {
            format: exportFormat,
            reportType,
            dateRange: selectedDateRange,
            startDate,
            endDate,
            includeCharts,
            includeGLEC,
            includeVehicleData,
            includeSummary,
        };

        onExport(options);

        const formatLabel =
            exportFormat === "pdf"
                ? "PDF"
                : exportFormat === "excel"
                ? "Excel"
                : "CSV";
        const dateLabel =
            selectedDateRange === "custom" && startDate && endDate
                ? `from ${format(startDate, "MMM dd")} to ${format(
                      endDate,
                      "MMM dd"
                  )}`
                : selectedDateRange === "current"
                ? "current period"
                : selectedDateRange;

        toast({
            title: "Export Started",
            description: `${
                reportType.charAt(0).toUpperCase() + reportType.slice(1)
            } carbon emissions report (${formatLabel}) for ${dateLabel} is being generated.`,
        });

        onOpenChange(false);
    };

    const resetForm = () => {
        setExportFormat("pdf");
        setReportType("comprehensive");
        setSelectedDateRange("current");
        setStartDate(undefined);
        setEndDate(undefined);
        setIncludeCharts(true);
        setIncludeGLEC(true);
        setIncludeVehicleData(true);
        setIncludeSummary(true);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="h-5 w-5 text-primary" />
                        Export Carbon Emissions Report
                    </DialogTitle>
                    <DialogDescription>
                        Generate and download comprehensive carbon emissions
                        analysis reports
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label>Export Format</Label>
                        <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                            <Table className="h-4 w-4" />
                            <span className="text-sm">CSV Format Only</span>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>Report Type</Label>
                        <Select
                            value={reportType}
                            onValueChange={setReportType}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="summary">
                                    Executive Summary (Key Metrics Only)
                                </SelectItem>
                                <SelectItem value="glec">
                                    GLEC Compliance Report
                                </SelectItem>
                                <SelectItem value="trends">
                                    Monthly Trends Analysis
                                </SelectItem>
                                <SelectItem value="vehicles">
                                    Vehicle Performance Report
                                </SelectItem>
                                <SelectItem value="comprehensive">
                                    Comprehensive Analysis (All Data)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>Date Range</Label>
                        <Select
                            value={selectedDateRange}
                            onValueChange={setSelectedDateRange}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="current">
                                    Current Period ({dateRange})
                                </SelectItem>
                                <SelectItem value="last7days">
                                    Last 7 Days
                                </SelectItem>
                                <SelectItem value="last30days">
                                    Last 30 Days
                                </SelectItem>
                                <SelectItem value="lastquarter">
                                    Last Quarter
                                </SelectItem>
                                <SelectItem value="custom">
                                    Custom Range
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedDateRange === "custom" && (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Start Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "justify-start text-left font-normal",
                                                !startDate &&
                                                    "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {startDate
                                                ? format(startDate, "PPP")
                                                : "Select start"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={startDate}
                                            onSelect={setStartDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            <div className="grid gap-2">
                                <Label>End Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "justify-start text-left font-normal",
                                                !endDate &&
                                                    "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {endDate
                                                ? format(endDate, "PPP")
                                                : "Select end"}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={endDate}
                                            onSelect={setEndDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    )}

                    <div className="grid gap-3">
                        <Label>Include in Report</Label>
                        <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="summary"
                                    checked={includeSummary}
                                    onCheckedChange={(checked) =>
                                        setIncludeSummary(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="summary"
                                    className="text-sm font-normal"
                                >
                                    Summary Metrics & KPIs
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="glec"
                                    checked={includeGLEC}
                                    onCheckedChange={(checked) =>
                                        setIncludeGLEC(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="glec"
                                    className="text-sm font-normal"
                                >
                                    GLEC Compliance Analysis
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="charts"
                                    checked={includeCharts}
                                    onCheckedChange={(checked) =>
                                        setIncludeCharts(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="charts"
                                    className="text-sm font-normal"
                                >
                                    Performance Charts & Trends
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="vehicles"
                                    checked={includeVehicleData}
                                    onCheckedChange={(checked) =>
                                        setIncludeVehicleData(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="vehicles"
                                    className="text-sm font-normal"
                                >
                                    Vehicle-Level Data
                                </Label>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleExport}
                        disabled={
                            selectedDateRange === "custom" &&
                            (!startDate || !endDate)
                        }
                        className="min-w-[100px]"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Export Report
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
