import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3,
  Battery,
  TrendingUp,
  Settings,
  FileText,
  Map,
  Zap,
  Target,
  ChevronLeft,
  ChevronRight,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigationItems = [
  {
    title: "MAIN NAVIGATION",
    items: [
      { name: "Findings Dashboard", href: "#", section: "overview", icon: BarChart3 },
      { name: "Route Analysis", href: "#", section: "route-analysis", icon: Map },
      { name: "Energy Analysis", href: "#", section: "energy", icon: Battery },
      { name: "Model Diagnostics", href: "#", section: "model-diagnostics", icon: TrendingUp },
      { name: "Optimization", href: "#", section: "optimization", icon: Target },
    ],
  },
  {
    title: "ANALYSIS",
    items: [
      { name: "Performance Metrics", href: "/metrics", section: null, icon: Activity },
      { name: "Optimization Results", href: "/optimization", section: null, icon: Target },
      { name: "Energy Reports", href: "/reports", section: null, icon: Zap },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onSectionChange?: (section: string) => void;
}

export function Sidebar({ collapsed, onToggle, onSectionChange }: SidebarProps) {
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => currentPath === path;

  return (
    <div
      className={cn(
        "h-screen bg-sidebar-primary border-r border-sidebar-border transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border shrink-0">
        {!collapsed && (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden">
              <img 
                src="/mober-logo.png" 
                alt="Mober Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-bold text-sidebar-foreground">Mober</h1>
              <p className="text-xs text-sidebar-foreground/70">Findings Analysis</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="text-sidebar-foreground hover:bg-sidebar-accent shrink-0"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <div className="p-4 space-y-6 flex-1 overflow-y-auto">
        {navigationItems.map((section, sectionIndex) => (
          <div key={sectionIndex} className="space-y-2">
            {!collapsed && (
              <h3 className="text-xs font-semibold text-sidebar-foreground/60 uppercase tracking-wider px-2">
                {section.title}
              </h3>
            )}
            <nav className="space-y-1">
              {section.items.map((item) => {
                const handleClick = (e: React.MouseEvent) => {
                  if (item.section && onSectionChange) {
                    e.preventDefault();
                    onSectionChange(item.section);
                  }
                };

                return item.section ? (
                  <button
                    key={item.name}
                    onClick={handleClick}
                    className={cn(
                      "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left",
                      "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4", !collapsed && "mr-3")} />
                    {!collapsed && <span>{item.name}</span>}
                  </button>
                ) : (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={cn(
                      "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive(item.href)
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4", !collapsed && "mr-3")} />
                    {!collapsed && <span>{item.name}</span>}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ))}
      </div>
    </div>
  );
}