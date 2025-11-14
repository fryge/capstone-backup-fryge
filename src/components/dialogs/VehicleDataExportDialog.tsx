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
import { Download, FileText, Table, Car } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VehicleDataExportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    totalVehicles: number;
    filteredVehicles: number;
    searchQuery?: string;
    onExport: (options: VehicleExportOptions) => void;
}

interface VehicleExportOptions {
    format: string;
    dataScope: string;
    includeMetadata: boolean;
    includeRiskAnalysis: boolean;
    includeMonthlyBreakdown: boolean;
    includeCalculations: boolean;
}

export function VehicleDataExportDialog({
    open,
    onOpenChange,
    totalVehicles,
    filteredVehicles,
    searchQuery = "",
    onExport,
}: VehicleDataExportDialogProps) {
    const [exportFormat, setExportFormat] = useState("csv");
    const [dataScope, setDataScope] = useState("filtered");
    const [includeMetadata, setIncludeMetadata] = useState(true);
    const [includeRiskAnalysis, setIncludeRiskAnalysis] = useState(true);
    const [includeMonthlyBreakdown, setIncludeMonthlyBreakdown] =
        useState(true);
    const [includeCalculations, setIncludeCalculations] = useState(true);
    const { toast } = useToast();

    const handleExport = () => {
        const options: VehicleExportOptions = {
            format: exportFormat,
            dataScope,
            includeMetadata,
            includeRiskAnalysis,
            includeMonthlyBreakdown,
            includeCalculations,
        };

        onExport(options);

        const formatLabel =
            exportFormat === "csv"
                ? "CSV"
                : exportFormat === "excel"
                ? "Excel"
                : "JSON";
        const scopeLabel = dataScope === "filtered" ? "filtered" : "all";
        const recordCount =
            dataScope === "filtered" ? filteredVehicles : totalVehicles;

        toast({
            title: "Export Started",
            description: `Vehicle data export (${formatLabel}) with ${recordCount} ${scopeLabel} records is being generated.`,
        });

        onOpenChange(false);
    };

    const resetForm = () => {
        setExportFormat("csv");
        setDataScope("filtered");
        setIncludeMetadata(true);
        setIncludeRiskAnalysis(true);
        setIncludeMonthlyBreakdown(true);
        setIncludeCalculations(true);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="h-5 w-5 text-primary" />
                        Export Vehicle Data
                    </DialogTitle>
                    <DialogDescription>
                        Export detailed vehicle emissions and performance data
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
                        <Label>Data Scope</Label>
                        <Select value={dataScope} onValueChange={setDataScope}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="filtered">
                                    <div className="flex items-center gap-2">
                                        <Car className="h-4 w-4" />
                                        Filtered Results ({
                                            filteredVehicles
                                        }{" "}
                                        records)
                                        {searchQuery && (
                                            <span className="text-xs text-muted-foreground">
                                                (Search: "{searchQuery}")
                                            </span>
                                        )}
                                    </div>
                                </SelectItem>
                                <SelectItem value="all">
                                    <div className="flex items-center gap-2">
                                        <Car className="h-4 w-4" />
                                        All Vehicle Data ({totalVehicles}{" "}
                                        records)
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-3">
                        <Label>Include in Export</Label>
                        <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="metadata"
                                    checked={includeMetadata}
                                    onCheckedChange={(checked) =>
                                        setIncludeMetadata(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="metadata"
                                    className="text-sm font-normal"
                                >
                                    Export Metadata (timestamps, filters, etc.)
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="risk"
                                    checked={includeRiskAnalysis}
                                    onCheckedChange={(checked) =>
                                        setIncludeRiskAnalysis(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="risk"
                                    className="text-sm font-normal"
                                >
                                    Risk Band Analysis
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="monthly"
                                    checked={includeMonthlyBreakdown}
                                    onCheckedChange={(checked) =>
                                        setIncludeMonthlyBreakdown(
                                            checked === true
                                        )
                                    }
                                />
                                <Label
                                    htmlFor="monthly"
                                    className="text-sm font-normal"
                                >
                                    Monthly Breakdown Data
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="calculations"
                                    checked={includeCalculations}
                                    onCheckedChange={(checked) =>
                                        setIncludeCalculations(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor="calculations"
                                    className="text-sm font-normal"
                                >
                                    Calculation Formulas & Methods
                                </Label>
                            </div>
                        </div>
                    </div>

                    {searchQuery && (
                        <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground">
                                <strong>Current Filter:</strong> "{searchQuery}"
                                <br />
                                <strong>Filtered Records:</strong>{" "}
                                {filteredVehicles} of {totalVehicles} total
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button onClick={handleExport} className="min-w-[100px]">
                        <Download className="h-4 w-4 mr-2" />
                        Export Data
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
