import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  Route,
  Truck,
  Package,
  Leaf,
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

// Menu Items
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
    url: "/emissions", 
    icon: Leaf,
    description: "Environmental Impact"
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const collapsed = state === "collapsed";

  // Function to set classes for active and inactive links
  const getNavClasses = (isActive: boolean) =>
    isActive
      ? "bg-white text-primary font-semibold border-l-4 border-yellow-400 shadow-md transition-all duration-200"
      : "text-white/90 hover:bg-white/10 hover:text-white transition-all duration-200";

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
              {menuItems.map((item) => {
                // Detect if current route is active (including nested routes)
                const isActive = currentPath.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.url}
                        end
                        className={`flex items-center gap-3 rounded-md px-5 py-5 ${getNavClasses(isActive)}`}
                      >
                        <item.icon className={`h-4 w-4 shrink-0 ${collapsed ? "mx-auto" : ""}`} />
                        {!collapsed && (
                          <div className="flex flex-col">
                            <span className="font-medium">{item.title}</span>
                            <span className="text-xs opacity-75">{item.description}</span>
                          </div>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
