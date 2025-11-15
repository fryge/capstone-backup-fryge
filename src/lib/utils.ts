import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function loadSegments(type: 'ev' | 'ice' | 'all' = 'ev'): Promise<Array<{
  segment_id: string;
  trip_id: string;
  start: [number, number];
  end: [number, number];
  energy: number;
  emissions: number;
}>> {
  const fetchCsv = async (path: string) => {
    const res = await fetch(path);
    return res.text();
  };
  const texts: string[] = [];
  if (type === 'ev' || type === 'all') {
    texts.push(await fetchCsv('/data/EV_segments.csv'));
  }
  if (type === 'ice' || type === 'all') {
    texts.push(await fetchCsv('/data/ICE_segments.csv'));
  }
  const text = texts.join('\n');
  const rows = text.split('\n').slice(1); // skip header
  
  // Filter out segments with zero distance or invalid coordinates
  // Also limit to first 5000 segments for performance
  return rows
    .filter(row => row.trim())
    .slice(0, 5000) // Limit to first 5000 segments
    .map(row => {
      const [segment_id, trip_id, start_lat, start_lon, end_lat, end_lon, distance_km, energy_kwh, emissions_kg] = row.split(',');
      
      // Skip segments with zero distance or invalid coordinates
      const distance = parseFloat(distance_km) || 0;
      const startLat = parseFloat(start_lat) || 0;
      const startLon = parseFloat(start_lon) || 0;
      const endLat = parseFloat(end_lat) || 0;
      const endLon = parseFloat(end_lon) || 0;
      
      // Only include segments with actual movement and valid coordinates
      if (distance === 0 || (startLat === 0 && startLon === 0) || (endLat === 0 && endLon === 0)) {
        return null;
      }
      
      return {
        segment_id,
        trip_id,
        start: [startLat, startLon] as [number, number],
        end: [endLat, endLon] as [number, number],
        energy: parseFloat(energy_kwh) || 0,
        emissions: parseFloat(emissions_kg) || 0,
      };
    })
    .filter(Boolean); // Remove null entries
}
