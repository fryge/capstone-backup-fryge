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
  algorithm: string;
}

interface DashboardFiltersProps {
  onFiltersChange: (filters: FiltersState) => void;
}

export function DashboardFilters({ onFiltersChange }: DashboardFiltersProps) {
  const [filters, setFilters] = useState<FiltersState>({
    algorithm: "all",
  });
  const [activeFilters, setActiveFilters] = useState(0);

  const handleFilterChange = (key: keyof FiltersState, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    // Count active filters (non-default values)
    const active = Object.values(newFilters).filter(v => typeof v === 'string' && !["all"].includes(v)).length;
    setActiveFilters(active);
    
    onFiltersChange(newFilters);
  };

  const resetFilters = () => {
    const defaultFilters = {
      algorithm: "all",
    };
    setFilters(defaultFilters);
    setActiveFilters(0);
    onFiltersChange(defaultFilters);
  };

  return (
    <Card className="w-fit">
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

          {/* Algorithm Filter */}
          <Select 
            value={filters.algorithm} 
            onValueChange={(value) => handleFilterChange("algorithm", value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Algorithm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ALL</SelectItem>
              <SelectItem value="ev">EV</SelectItem>
              <SelectItem value="ice">ICE</SelectItem>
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
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}