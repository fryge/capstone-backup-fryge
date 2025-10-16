import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, RotateCcw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

interface FiltersState {
  dateRange: string;
  algorithm: string;
  vehicleType: string;
  customDateFrom?: Date;
  customDateTo?: Date;
}

interface DashboardFiltersProps {
  onFiltersChange: (filters: FiltersState) => void;
}

export function DashboardFilters({ onFiltersChange }: DashboardFiltersProps) {
  const [filters, setFilters] = useState<FiltersState>({
    dateRange: "last-7-days",
    algorithm: "all",
    vehicleType: "all",
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [activeFilters, setActiveFilters] = useState(0);

  const handleFilterChange = (key: keyof FiltersState, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    // Count active filters (non-default values)
    const active = Object.values(newFilters).filter(v => typeof v === 'string' && !["all", "last-7-days"].includes(v)).length;
    setActiveFilters(active);
    
    onFiltersChange(newFilters);
  };

  const resetFilters = () => {
    const defaultFilters = {
      dateRange: "last-7-days",
      algorithm: "all",
      vehicleType: "all",
    };
    setFilters(defaultFilters);
    setActiveFilters(0);
    onFiltersChange(defaultFilters);
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Filter Title */}
          <div className="flex items-center space-x-2">
            <span className="font-medium text-sm text-muted-foreground">Filters</span>
            {activeFilters > 0 && (
              <Badge variant="secondary" className="text-xs">
                {activeFilters} active
              </Badge>
            )}
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            {filters.dateRange === "custom" ? (
              <div className="flex items-center space-x-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-[280px] justify-start text-left font-normal">
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, "MMM dd, yyyy")} - {format(dateRange.to, "MMM dd, yyyy")}
                          </>
                        ) : (
                          format(dateRange.from, "MMM dd, yyyy")
                        )
                      ) : (
                        <span className="text-muted-foreground">Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="range"
                      selected={dateRange}
                      onSelect={setDateRange}
                      numberOfMonths={2}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setDateRange(undefined);
                    handleFilterChange("dateRange", "last-7-days");
                  }}
                >
                  Clear
                </Button>
              </div>
            ) : (
              <Select 
                value={filters.dateRange} 
                onValueChange={(value) => handleFilterChange("dateRange", value)}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Date range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="last-7-days">Last 7 days</SelectItem>
                  <SelectItem value="last-30-days">Last 30 days</SelectItem>
                  <SelectItem value="last-90-days">Last 90 days</SelectItem>
                  <SelectItem value="custom">Custom range</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Algorithm Filter */}
          <Select 
            value={filters.algorithm} 
            onValueChange={(value) => handleFilterChange("algorithm", value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Algorithm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Algorithms</SelectItem>
              <SelectItem value="ice">ICE Algorithm</SelectItem>
              <SelectItem value="ev">EV Algorithm</SelectItem>
            </SelectContent>
          </Select>

          {/* Vehicle Type Filter */}
          <Select 
            value={filters.vehicleType} 
            onValueChange={(value) => handleFilterChange("vehicleType", value)}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Vehicle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Vehicles</SelectItem>
              <SelectItem value="ev">Electric (EV)</SelectItem>
              <SelectItem value="ice">ICE Vehicle</SelectItem>
            </SelectContent>
          </Select>

          {/* Reset Filters */}
          {activeFilters > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="h-9"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          )}
        </div>

        {/* Active Filter Tags */}
        {activeFilters > 0 && (
          <div className="mt-3 pt-3 border-t border-border">
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <span>Active filters:</span>
              {filters.algorithm !== "all" && (
                <Badge variant="outline" className="text-xs">
                  Algorithm: {filters.algorithm}
                </Badge>
              )}
              {filters.vehicleType !== "all" && (
                <Badge variant="outline" className="text-xs">
                  Vehicle: {filters.vehicleType}
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}