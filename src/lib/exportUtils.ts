// Export utility functions for Carbon Emissions data

export interface CarbonEmissionsData {
    // Summary metrics
    totalCO2e: number | null;
    monthlyCO2e: number | null;
    monthlyPollutionPrevented: number | null;
    monthlyIntensity: number | null;
    treesCount: number | null;

    // GLEC compliance
    glecPct: number | null;
    evEff: number | null;
    evInt: number | null;
    iceInt: number | null;
    fleetInt: number | null;
    industryAvg: number | null;
    perfVsIndustry: number | null;

    // Chart data
    emissionComparison: Array<{ month: string; ICE: number; EV: number }>;
    treesSaved: Array<{ month: string; trees: number }>;
    monthlyGLEC: Array<{
        month: string;
        monthKey: string;
        glecPct: number;
        f1: number;
        f2: number;
        f3: number;
        fleetIntensity: number | null;
        evEfficiency: number | null;
        evIntensity: number | null;
        iceIntensity: number;
        totalKm: number;
        totalKwh: number;
        completeness: number;
    }>;

    // Vehicle data
    vehicles: Array<{
        plateNo: string;
        month?: string;
        monthKey?: string;
        distance: number;
        iceCO2: number;
        evCO2: number;
        prevented: number;
        trees: number;
        riskBand: string;
    }>;

    // Metadata
    dateRange: string;
    fromIso: string | null;
    toIso: string | null;
    exportTimestamp: string;
}

export interface ExportOptions {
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

export interface VehicleExportOptions {
    format: string;
    dataScope: string;
    includeMetadata: boolean;
    includeRiskAnalysis: boolean;
    includeMonthlyBreakdown: boolean;
    includeCalculations: boolean;
    dateRange?: string;
    startDate?: Date;
    endDate?: Date;
}

// Generate CSV content for vehicle data
export function generateVehicleCSV(
    vehicles: CarbonEmissionsData["vehicles"],
    options: VehicleExportOptions,
    metadata?: {
        totalVehicles: number;
        filteredVehicles: number;
        searchQuery?: string;
        dateRange: string;
    }
): string {
    let csvContent = "";

    // Add metadata section if requested
    if (options.includeMetadata && metadata) {
        csvContent += "# EXPORT METADATA\n";
        csvContent += `# Export Timestamp,${new Date().toISOString()}\n`;
        csvContent += `# Date Range,"${metadata.dateRange}"\n`;
        csvContent += `# Total Vehicles,${metadata.totalVehicles}\n`;
        csvContent += `# Filtered Vehicles,${metadata.filteredVehicles}\n`;
        if (metadata.searchQuery) {
            csvContent += `# Search Query,"${metadata.searchQuery}"\n`;
        }
        csvContent += `# Data Scope,${options.dataScope}\n`;
        csvContent += "\n";
    }

    // Add risk analysis section if requested
    if (options.includeRiskAnalysis) {
        csvContent += "# RISK BAND ANALYSIS\n";
        csvContent += "Risk Band,Description,Count,Percentage\n";

        const riskBands = vehicles.reduce((acc, vehicle) => {
            acc[vehicle.riskBand] = (acc[vehicle.riskBand] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const total = vehicles.length;
        Object.entries(riskBands).forEach(([band, count]) => {
            const percentage =
                total > 0 ? ((count / total) * 100).toFixed(1) : "0.0";
            const description =
                band === "Low"
                    ? "> 15,000g prevented"
                    : band === "Medium"
                    ? "10,000-15,000g prevented"
                    : band === "High"
                    ? "< 10,000g prevented"
                    : "Unknown";
            csvContent += `"${band}","${description}",${count},${percentage}%\n`;
        });
        csvContent += "\n";
    }

    // Add monthly breakdown section if requested
    if (options.includeMonthlyBreakdown) {
        csvContent += "# MONTHLY BREAKDOWN\n";
        csvContent +=
            "Month,Vehicle Count,Total Distance (km),Total ICE CO₂e (g),Total EV CO₂e (g),Total Prevented (g),Total Trees\n";

        const monthlyData = vehicles.reduce((acc, vehicle) => {
            const month = vehicle.month || "Unknown";
            if (!acc[month]) {
                acc[month] = {
                    count: 0,
                    distance: 0,
                    iceCO2: 0,
                    evCO2: 0,
                    prevented: 0,
                    trees: 0,
                };
            }
            acc[month].count++;
            acc[month].distance += vehicle.distance;
            acc[month].iceCO2 += vehicle.iceCO2;
            acc[month].evCO2 += vehicle.evCO2;
            acc[month].prevented += vehicle.prevented;
            acc[month].trees += vehicle.trees;
            return acc;
        }, {} as Record<string, any>);

        Object.entries(monthlyData).forEach(([month, data]) => {
            csvContent += `"${month}",${data.count},${data.distance},${data.iceCO2},${data.evCO2},${data.prevented},${data.trees}\n`;
        });
        csvContent += "\n";
    }

    // Add calculation formulas section if requested
    if (options.includeCalculations) {
        csvContent += "# CALCULATION FORMULAS & METHODS\n";
        csvContent += "Metric,Formula,Description\n";
        csvContent += `"ICE CO₂e","(distance_km / 5.0) * 2.68","ICE emissions based on 5.0 km/L efficiency and 2.68 kg CO₂/L fuel"\n`;
        csvContent += `"EV CO₂e","distance_km * 0.05","EV emissions at 0.05 kg CO₂/km (grid average)"\n`;
        csvContent += `"Pollution Prevented","ICE CO₂e - EV CO₂e","Difference between ICE and EV emissions"\n`;
        csvContent += `"Trees Saved","prevented_g / 22000","Each tree absorbs ~22kg CO₂ annually"\n`;
        csvContent += `"Risk Band","Low: >15kg, Medium: 10-15kg, High: <10kg","Based on pollution prevented amount"\n`;
        csvContent += "\n";
    }

    // Add main vehicle data
    csvContent += "# VEHICLE EMISSIONS DATA\n";
    const headers = [
        "Plate Number",
        "Month",
        "Month Key",
        "Distance (km)",
        "ICE CO₂e (g)",
        "EV CO₂e (g)",
        "Prevented (g)",
        "Trees (est.)",
        "Risk Band",
    ];
    csvContent += headers.join(",") + "\n";

    // Add data rows
    vehicles.forEach((vehicle) => {
        const row = [
            `"${vehicle.plateNo}"`,
            `"${vehicle.month || "—"}"`,
            `"${vehicle.monthKey || "—"}"`,
            vehicle.distance.toString(),
            vehicle.iceCO2.toString(),
            vehicle.evCO2.toString(),
            vehicle.prevented.toString(),
            vehicle.trees.toString(),
            `"${vehicle.riskBand}"`,
        ];
        csvContent += row.join(",") + "\n";
    });

    return csvContent;
}

// Generate JSON content for vehicle data
export function generateVehicleJSON(
    vehicles: CarbonEmissionsData["vehicles"],
    options: VehicleExportOptions,
    metadata?: {
        totalVehicles: number;
        filteredVehicles: number;
        searchQuery?: string;
        dateRange: string;
    }
): string {
    const exportData: any = {};

    // Add metadata if requested
    if (options.includeMetadata) {
        exportData.metadata = {
            exportTimestamp: new Date().toISOString(),
            dateRange: metadata?.dateRange,
            totalVehicles: metadata?.totalVehicles,
            filteredVehicles: metadata?.filteredVehicles,
            searchQuery: metadata?.searchQuery,
            dataScope: options.dataScope,
            exportOptions: options,
        };
    }

    // Add risk analysis if requested
    if (options.includeRiskAnalysis) {
        const riskBands = vehicles.reduce((acc, vehicle) => {
            acc[vehicle.riskBand] = (acc[vehicle.riskBand] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const total = vehicles.length;
        exportData.riskAnalysis = {
            summary: Object.entries(riskBands).map(([band, count]) => ({
                riskBand: band,
                count,
                percentage:
                    total > 0 ? ((count / total) * 100).toFixed(1) : "0.0",
                description:
                    band === "Low"
                        ? "> 15,000g prevented"
                        : band === "Medium"
                        ? "10,000-15,000g prevented"
                        : band === "High"
                        ? "< 10,000g prevented"
                        : "Unknown",
            })),
            totalVehicles: total,
        };
    }

    // Add monthly breakdown if requested
    if (options.includeMonthlyBreakdown) {
        const monthlyData = vehicles.reduce((acc, vehicle) => {
            const month = vehicle.month || "Unknown";
            if (!acc[month]) {
                acc[month] = {
                    vehicleCount: 0,
                    totalDistance: 0,
                    totalIceCO2: 0,
                    totalEvCO2: 0,
                    totalPrevented: 0,
                    totalTrees: 0,
                };
            }
            acc[month].vehicleCount++;
            acc[month].totalDistance += vehicle.distance;
            acc[month].totalIceCO2 += vehicle.iceCO2;
            acc[month].totalEvCO2 += vehicle.evCO2;
            acc[month].totalPrevented += vehicle.prevented;
            acc[month].totalTrees += vehicle.trees;
            return acc;
        }, {} as Record<string, any>);

        exportData.monthlyBreakdown = Object.entries(monthlyData).map(
            ([month, data]) => ({
                month,
                ...data,
            })
        );
    }

    // Add calculation formulas if requested
    if (options.includeCalculations) {
        exportData.calculationMethods = {
            iceCO2: {
                formula: "(distance_km / 5.0) * 2.68",
                description:
                    "ICE emissions based on 5.0 km/L efficiency and 2.68 kg CO₂/L fuel",
            },
            evCO2: {
                formula: "distance_km * 0.05",
                description: "EV emissions at 0.05 kg CO₂/km (grid average)",
            },
            pollutionPrevented: {
                formula: "ICE CO₂e - EV CO₂e",
                description: "Difference between ICE and EV emissions",
            },
            treesSaved: {
                formula: "prevented_g / 22000",
                description: "Each tree absorbs ~22kg CO₂ annually",
            },
            riskBand: {
                formula: "Low: >15kg, Medium: 10-15kg, High: <10kg",
                description: "Based on pollution prevented amount",
            },
        };
    }

    // Add main vehicle data
    exportData.vehicles = vehicles.map((vehicle) => ({
        plateNo: vehicle.plateNo,
        month: vehicle.month,
        monthKey: vehicle.monthKey,
        distance: vehicle.distance,
        iceCO2: vehicle.iceCO2,
        evCO2: vehicle.evCO2,
        prevented: vehicle.prevented,
        trees: vehicle.trees,
        riskBand: vehicle.riskBand,
    }));

    return JSON.stringify(exportData, null, 2);
}

// Generate comprehensive report data
export function generateComprehensiveReport(
    data: CarbonEmissionsData,
    options: ExportOptions
): any {
    const report = {
        metadata: {
            exportTimestamp: new Date().toISOString(),
            reportType: options.reportType,
            dateRange: data.dateRange,
            fromDate: data.fromIso,
            toDate: data.toIso,
            exportOptions: options,
        },
        summary: options.includeSummary
            ? {
                  totalCO2e: data.totalCO2e,
                  monthlyCO2e: data.monthlyCO2e,
                  monthlyPollutionPrevented: data.monthlyPollutionPrevented,
                  monthlyIntensity: data.monthlyIntensity,
                  treesCount: data.treesCount,
              }
            : undefined,
        glecCompliance: options.includeGLEC
            ? {
                  overallCompliance: data.glecPct,
                  evEfficiency: data.evEff,
                  evIntensity: data.evInt,
                  iceIntensity: data.iceInt,
                  fleetIntensity: data.fleetInt,
                  industryAverage: data.industryAvg,
                  performanceVsIndustry: data.perfVsIndustry,
                  monthlyTrends: data.monthlyGLEC,
              }
            : undefined,
        charts: options.includeCharts
            ? {
                  emissionComparison: data.emissionComparison,
                  treesSaved: data.treesSaved,
                  monthlyGLEC: data.monthlyGLEC,
              }
            : undefined,
        vehicleData: options.includeVehicleData
            ? {
                  vehicles: data.vehicles,
                  totalVehicles: data.vehicles.length,
                  summary: {
                      totalDistance: data.vehicles.reduce(
                          (sum, v) => sum + v.distance,
                          0
                      ),
                      totalIceCO2: data.vehicles.reduce(
                          (sum, v) => sum + v.iceCO2,
                          0
                      ),
                      totalEvCO2: data.vehicles.reduce(
                          (sum, v) => sum + v.evCO2,
                          0
                      ),
                      totalPrevented: data.vehicles.reduce(
                          (sum, v) => sum + v.prevented,
                          0
                      ),
                      totalTrees: data.vehicles.reduce(
                          (sum, v) => sum + v.trees,
                          0
                      ),
                  },
              }
            : undefined,
    };

    return report;
}

// Download file utility
export function downloadFile(
    content: string,
    filename: string,
    mimeType: string
) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Format filename with timestamp
export function formatFilename(prefix: string, format: string): string {
    const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, 19);
    return `${prefix}_${timestamp}.${format}`;
}
