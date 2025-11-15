import { useMemo } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface SegmentCharacteristic {
  segment_id: string;
  road_type: string;
  steepness: number;
  distance_km: number;
  energy_kwh: number;
  traffic_level: string;
}

interface SegmentEnergyHeatgridProps {
  segments: SegmentCharacteristic[];
  onCellClick?: (roadType: string, steepness: string) => void;
  showHeader?: boolean;
}

const SegmentEnergyHeatgrid = ({ segments, onCellClick, showHeader = true }: SegmentEnergyHeatgridProps) => {
  // Process segment data into heatgrid format
  const heatgridData = useMemo<HeatgridCell[]>(() => {
    if (!segments || segments.length === 0) return [];
    
    const roadTypes = ['Urban', 'Highway', 'Provincial', 'Mixed'];
    const steepnessCategories = ['Flat', 'Gentle', 'Moderate', 'Steep'];
    const normalizeRoadType = (rt: string) => {
      const v = (rt || '').toLowerCase();
      if (v.includes('highway') || v.includes('state')) return 'Highway';
      if (v.includes('urban') || v.includes('residential') || v.includes('city')) return 'Urban';
      if (v.includes('provincial') || v.includes('rural') || v.includes('county')) return 'Provincial';
      return 'Mixed';
    };
    
    const getSteepnessCategory = (steepness: number) => {
      if (steepness < 2) return 'Flat';
      if (steepness < 5) return 'Gentle';
      if (steepness < 10) return 'Moderate';
      return 'Steep';
    };
    
    const grid: HeatgridCell[] = [];
    
    roadTypes.forEach(roadType => {
      steepnessCategories.forEach(steepnessCat => {
        const filtered = segments.filter(s => 
          normalizeRoadType(s.road_type) === roadType && 
          getSteepnessCategory(Math.abs(s.steepness)) === steepnessCat
        );
        
        if (filtered.length > 0) {
          const totalEnergy = filtered.reduce((sum, s) => sum + s.energy_kwh, 0);
          const totalDistance = filtered.reduce((sum, s) => sum + s.distance_km, 0);
          
          grid.push({
            road_type: roadType,
            steepness: steepnessCat,
            avg_energy: totalEnergy / filtered.length,
            avg_distance: totalDistance / filtered.length,
            total_distance: totalDistance,
            segment_count: filtered.length,
            energy_per_km: totalDistance > 0 ? totalEnergy / totalDistance : 0,
          });
        }
      });
    });
    
    return grid;
  }, [segments]);

  const maxHeatgridEnergy = useMemo(() => {
    if (heatgridData.length === 0) return 1;
    return Math.max(...heatgridData.map(d => d.avg_energy));
  }, [heatgridData]);

  if (!segments || segments.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center border rounded-lg text-muted-foreground">
        No segment data available
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {showHeader && (
        <>
          <h3 className="text-lg font-semibold">Segment Energy Consumption Heatgrid</h3>
          <p className="text-xs text-muted-foreground">
            How road type and steepness interact to affect energy consumption across {segments.length.toLocaleString()} segments
          </p>
        </>
      )}
      
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-border">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left p-3 font-semibold text-sm border-r">Road Type \ Steepness</th>
              <th className="text-center p-3 font-semibold text-sm border-r">Flat (0-2%)</th>
              <th className="text-center p-3 font-semibold text-sm border-r">Gentle (2-5%)</th>
              <th className="text-center p-3 font-semibold text-sm border-r">Moderate (5-10%)</th>
              <th className="text-center p-3 font-semibold text-sm">Steep (10%+)</th>
            </tr>
          </thead>
          <tbody>
            {['Urban', 'Highway', 'Provincial', 'Mixed'].map(roadType => (
              <tr key={roadType} className="border-b hover:bg-muted/30 transition-colors">
                <td className="p-3 font-medium text-sm border-r bg-muted/20">{roadType}</td>
                {['Flat', 'Gentle', 'Moderate', 'Steep'].map(steepness => {
                  const cell = heatgridData.find(
                    d => d.road_type === roadType && d.steepness === steepness
                  );
                  
                  if (!cell) {
                    return (
                      <td key={steepness} className="text-center p-3 border-r bg-muted/5">
                        <span className="text-muted-foreground text-xs">No data</span>
                      </td>
                    );
                  }
                  
                  const intensity = cell.avg_energy / maxHeatgridEnergy;
                  const bgColor = 
                    intensity > 0.7 ? 'bg-red-500/25 hover:bg-red-500/35' : 
                    intensity > 0.4 ? 'bg-yellow-500/25 hover:bg-yellow-500/35' : 
                    'bg-green-500/25 hover:bg-green-500/35';
                  
                  return (
                    <Tooltip key={steepness}>
                      <TooltipTrigger asChild>
                        <td 
                          className={`text-center p-3 border-r cursor-pointer transition-colors ${bgColor}`}
                          onClick={() => onCellClick?.(roadType, steepness)}
                        >
                          <div className="space-y-1">
                            <div className="text-sm font-bold">
                              {cell.avg_energy.toFixed(2)} kWh
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {cell.segment_count} segments
                            </div>
                          </div>
                        </td>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold">{roadType} - {steepness}</p>
                          <p className="text-xs">Avg Energy: {cell.avg_energy.toFixed(2)} kWh</p>
                          <p className="text-xs">Segments: {cell.segment_count.toLocaleString()}</p>
                          <p className="text-xs">Avg Distance: {cell.avg_distance.toFixed(2)} km</p>
                          <p className="text-xs">Energy/km: {cell.energy_per_km.toFixed(3)} kWh/km</p>
                          <p className="text-xs">Total Distance: {cell.total_distance.toFixed(1)} km</p>
                          {onCellClick && (
                            <p className="text-xs text-muted-foreground mt-2">Click to view on map</p>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Legend */}
        <div className="flex items-center gap-4 text-xs pt-3 mt-2 border-t">
          <span className="text-muted-foreground font-medium">Energy Level:</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-green-500/25 border border-green-500/50"></div>
            <span>Low (&lt;40% of max)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-yellow-500/25 border border-yellow-500/50"></div>
            <span>Medium (40-70%)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-red-500/25 border border-red-500/50"></div>
            <span>High (&gt;70%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SegmentEnergyHeatgrid;
interface HeatgridCell {
  road_type: string;
  steepness: string;
  avg_energy: number;
  avg_distance: number;
  total_distance: number;
  segment_count: number;
  energy_per_km: number;
}
