import { useEffect, useRef } from 'react';
import simpleheat from 'simpleheat';

interface HeatmapPoint {
  x: number;
  y: number;
  value: number;
}

export function RouteHeatmap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const heat = simpleheat(canvas);

    // Metro Manila route density mock data
    // Coordinates are normalized to canvas size (0-1 range)
    const heatmapData: HeatmapPoint[] = [
      // Makati CBD - High density
      { x: 0.25, y: 0.35, value: 1.0 },
      { x: 0.27, y: 0.37, value: 0.9 },
      { x: 0.23, y: 0.33, value: 0.85 },
      
      // BGC - High density
      { x: 0.70, y: 0.65, value: 0.95 },
      { x: 0.72, y: 0.67, value: 0.88 },
      { x: 0.68, y: 0.63, value: 0.82 },
      
      // Ortigas - High density
      { x: 0.85, y: 0.25, value: 0.92 },
      { x: 0.87, y: 0.27, value: 0.87 },
      { x: 0.83, y: 0.23, value: 0.80 },
      
      // Quezon City - Medium density
      { x: 0.45, y: 0.15, value: 0.65 },
      { x: 0.47, y: 0.17, value: 0.60 },
      { x: 0.43, y: 0.13, value: 0.55 },
      
      // Manila - Medium density
      { x: 0.15, y: 0.45, value: 0.70 },
      { x: 0.17, y: 0.47, value: 0.65 },
      { x: 0.13, y: 0.43, value: 0.60 },
      
      // Pasig - Medium density
      { x: 0.60, y: 0.35, value: 0.68 },
      { x: 0.62, y: 0.37, value: 0.63 },
      
      // Alabang - Medium density
      { x: 0.35, y: 0.75, value: 0.58 },
      { x: 0.37, y: 0.77, value: 0.53 },
      
      // Mandaluyong - Low to Medium
      { x: 0.50, y: 0.40, value: 0.48 },
      { x: 0.52, y: 0.42, value: 0.45 },
      
      // Marikina - Low density
      { x: 0.75, y: 0.20, value: 0.35 },
      { x: 0.77, y: 0.22, value: 0.32 },
      
      // Parañaque - Low density
      { x: 0.28, y: 0.82, value: 0.38 },
      { x: 0.30, y: 0.84, value: 0.35 },
      
      // Additional scattered points for realism
      { x: 0.55, y: 0.55, value: 0.42 },
      { x: 0.40, y: 0.60, value: 0.40 },
      { x: 0.65, y: 0.45, value: 0.50 },
      { x: 0.20, y: 0.25, value: 0.38 },
      { x: 0.80, y: 0.70, value: 0.45 },
      { x: 0.32, y: 0.52, value: 0.43 },
    ];

    // Convert normalized coordinates to canvas pixels
    const width = canvas.width;
    const height = canvas.height;
    
    const canvasData = heatmapData.map(point => [
      point.x * width,
      point.y * height,
      point.value
    ]);

    // Configure heatmap
    heat.data(canvasData);
    heat.radius(60, 80); // inner radius, outer radius (blur)
    heat.max(1.0);
    
    // Custom gradient from low (green) to medium (yellow) to high (red)
    heat.gradient({
      0.0: 'rgba(76, 175, 80, 0)',      // Transparent green
      0.2: 'rgba(76, 175, 80, 0.3)',    // Light green
      0.4: 'rgba(139, 195, 74, 0.5)',   // Yellow-green
      0.6: 'rgba(255, 235, 59, 0.7)',   // Yellow
      0.8: 'rgba(255, 152, 0, 0.8)',    // Orange
      1.0: 'rgba(244, 67, 54, 0.9)'     // Red
    });

    heat.draw();

    return () => {
      heat.clear();
    };
  }, []);

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-lg border overflow-hidden">
      {/* Map background grid pattern */}
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(rgba(148, 163, 184, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />
      
      {/* Map title */}
      <div className="absolute top-4 left-4 z-10 bg-card/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border">
        <h3 className="text-sm font-semibold text-foreground">Metro Manila Route Density</h3>
      </div>
      
      {/* Heatmap canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={400}
        className="absolute inset-0 w-full h-full"
        style={{ mixBlendMode: 'multiply' }}
      />
      
      {/* Location labels */}
      <div className="absolute top-[35%] left-[25%] text-xs font-medium text-slate-700 dark:text-slate-300 pointer-events-none">
        Makati CBD
      </div>
      <div className="absolute top-[65%] left-[70%] text-xs font-medium text-slate-700 dark:text-slate-300 pointer-events-none">
        BGC
      </div>
      <div className="absolute top-[25%] left-[85%] text-xs font-medium text-slate-700 dark:text-slate-300 pointer-events-none">
        Ortigas
      </div>
      <div className="absolute top-[15%] left-[45%] text-xs font-medium text-slate-700 dark:text-slate-300 pointer-events-none">
        Quezon City
      </div>
      <div className="absolute top-[45%] left-[15%] text-xs font-medium text-slate-700 dark:text-slate-300 pointer-events-none">
        Manila
      </div>
      
      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-card/95 backdrop-blur-sm rounded-lg p-3 text-xs border shadow-lg">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5">
            <div className="w-3 h-3 rounded-full bg-success shadow-sm"></div>
            <span className="text-foreground font-medium">Low</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <div className="w-3 h-3 rounded-full bg-warning shadow-sm"></div>
            <span className="text-foreground font-medium">Medium</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <div className="w-3 h-3 rounded-full bg-destructive shadow-sm"></div>
            <span className="text-foreground font-medium">High</span>
          </div>
        </div>
      </div>
    </div>
  );
}
