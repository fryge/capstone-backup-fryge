import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  Route,
  Truck,
  Package,
  Settings,
  BarChart3,
  Map,
  Users,
  FileText,
} from "lucide-react";
import moberLogo from "@/assets/mober-logo.png";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const menuItems = [
  { 
    title: "Route Dashboard", 
    url: "/dashboard", 
    icon: Home,
    description: "Routing Overview"
  },
  { 
    title: "Route Planning", 
    url: "/routes", 
    icon: Route,
    description: "Create & Optimize"
  },
  { 
    title: "Vehicle Assignment", 
    url: "/vehicles", 
    icon: Truck,
    description: "Fleet Allocation"
  },
  { 
    title: "Delivery Orders", 
    url: "/orders", 
    icon: Package, 
    description: "Order Processing"
  },
  { 
    title: "Carbon Emissions", 
    url: "/carbon-emissions", 
    icon: BarChart3, // Use appropriate icon
    description: "Emission Metrics"
  }, // Add this item
];

const reportsItems = [
  { 
    title: "Route Analytics", 
    url: "/analytics", 
    icon: BarChart3,
    description: "Performance Reports"
  },
  { 
    title: "Efficiency Report", 
    url: "/efficiency", 
    icon: FileText,
    description: "Route Optimization"
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const collapsed = state === "collapsed";

  const isActive = (path: string) => currentPath === path;

  const getNavClasses = ({ isActive }: { isActive: boolean }) =>
    isActive 
      ? "bg-accent text-primary font-medium hover:bg-accent/90 border-l-4 border-warning" 
      : "hover:bg-primary hover:text-white text-white/90 hover:border-l-4 hover:border-warning";

  return (
    <Sidebar className={collapsed ? "w-16" : "w-64"} collapsible="icon">
      <SidebarContent className="bg-primary text-white">
        {/* Logo */}
        <div className="p-6 border-b border-white/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center p-1">
              <img 
                src={moberLogo} 
                alt="Mober Logo" 
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            {!collapsed && (
              <div>
                <h2 className="text-lg font-bold text-white">Mober</h2>
                <p className="text-xs text-white/70">Route Operations</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Navigation */}
        <SidebarGroup className="px-3 py-4">
          <SidebarGroupLabel className="text-xs font-semibold text-white/70 uppercase tracking-wider">
            {!collapsed ? "Main Navigation" : ""}
          </SidebarGroupLabel>
          
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end 
                      className={getNavClasses}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <div className="flex flex-col">
                          <span className="font-medium">{item.title}</span>
                          <span className="text-xs opacity-75">{item.description}</span>
                        </div>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Reports Section */}
        <SidebarGroup className="px-3 py-4">
          <SidebarGroupLabel className="text-xs font-semibold text-white/70 uppercase tracking-wider">
            {!collapsed ? "Reports" : ""}
          </SidebarGroupLabel>
          
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {reportsItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end 
                      className={getNavClasses}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <div className="flex flex-col">
                          <span className="font-medium">{item.title}</span>
                          <span className="text-xs opacity-75">{item.description}</span>
                        </div>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}