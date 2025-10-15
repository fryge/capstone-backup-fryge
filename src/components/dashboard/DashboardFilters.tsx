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
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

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

  const calculateActiveFilters = (currentFilters: FiltersState) => {
    let count = 0;
    if (currentFilters.algorithm !== "all") {
      count++;
    }
    if (currentFilters.vehicleType !== "all") {
      count++;
    }
    // Only count date range as active if it's a predefined active range,
    // or if it's a custom range with both dates set.
    if (
      (currentFilters.dateRange !== "all" && currentFilters.dateRange !== "last-7-days" && currentFilters.dateRange !== "custom") ||
      (currentFilters.dateRange === "custom" && currentFilters.customDateFrom && currentFilters.customDateTo)
    ) {
      count++;
    }
    return count;
  };

  const handleFilterChange = (key: keyof FiltersState, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    setActiveFilters(calculateActiveFilters(newFilters));
    
    onFiltersChange(newFilters);
  };

  const handleCustomDateChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setDateRange({ from: start || undefined, to: end || undefined });

    if (start && end) {
      const newFilters = {
        ...filters,
        dateRange: "custom",
        customDateFrom: start,
        customDateTo: end,
      };
      setFilters(newFilters);
      onFiltersChange(newFilters);
      
      setActiveFilters(calculateActiveFilters(newFilters));

    } else if (!start && !end && filters.dateRange === "custom") {
      // Clear custom date if both dates are undefined and custom was selected
      const newFilters = {
        ...filters,
        dateRange: "last-7-days", // Reset to default
        customDateFrom: undefined,
        customDateTo: undefined,
      };
      setFilters(newFilters);
      onFiltersChange(newFilters);
      
      setActiveFilters(calculateActiveFilters(newFilters));
    }
  };

  const resetFilters = () => {
    const defaultFilters = {
      dateRange: "last-7-days",
      algorithm: "all",
      vehicleType: "all",
      customDateFrom: undefined,
      customDateTo: undefined,
    };
    setFilters(defaultFilters);
    setDateRange(undefined); // Clear custom date range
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
          {filters.dateRange !== "custom" ? (
            <Select
              value={filters.dateRange}
              onValueChange={(value) => handleFilterChange("dateRange", value)}
            >
              <SelectTrigger className="w-[160px]">
                <Calendar className="h-4 w-4 text-muted-foreground mr-2" />
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="last-7-days">Last 7 days</SelectItem>
                <SelectItem value="last-30-days">Last 30 days</SelectItem>
                <SelectItem value="last-90-days">Last 90 days</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={`w-[240px] justify-start text-left font-normal ${
                    !dateRange?.from ? "text-muted-foreground" : ""
                  }`}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <DatePicker
                  selected={dateRange?.from || null}
                  onChange={handleCustomDateChange}
                  startDate={dateRange?.from || null}
                  endDate={dateRange?.to || null}
                  selectsRange
                  inline
                />
                <div className="p-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => handleCustomDateChange([null, null])}
                  >
                    Clear
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}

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
          
          <Button
            variant="outline"
            size="sm"
            onClick={resetFilters}
            className="h-9"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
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
              {filters.dateRange === "custom" && filters.customDateFrom && filters.customDateTo && (
                <Badge variant="outline" className="text-xs">
                  Date: {format(filters.customDateFrom, "LLL dd, y")} - {format(filters.customDateTo, "LLL dd, y")}
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}