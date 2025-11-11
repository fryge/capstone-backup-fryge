import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import RouteManagement from "./pages/RouteManagement";
import RoutePlanning from "./pages/RoutePlanning";
import VehicleManagement from "./pages/VehicleManagement";
import OrderManagement from "./pages/OrderManagement";
import Analytics from "./pages/Analytics";
import EfficiencyReport from "./pages/EfficiencyReport";
import CarbonEmissions from "./pages/CarbonEmissions"; // Add this line
import NotFound from "./pages/NotFound";
import ForgotPassword from "./pages/ForgotPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import 'leaflet/dist/leaflet.css';
// app/layout.tsx or _app.tsx
import 'leaflet/dist/leaflet.css';

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Layout />}>
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="routes" element={<RoutePlanning />} />
                <Route path="vehicles" element={<VehicleManagement />} />
                <Route path="orders" element={<OrderManagement />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="efficiency" element={<EfficiencyReport />} />
                <Route path="emissions" element={<CarbonEmissions />} />
              </Route>
            </Route>

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;