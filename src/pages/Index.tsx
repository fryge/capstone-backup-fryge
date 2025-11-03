import { useState } from "react";
import { FindingsDashboard } from "@/components/dashboard/FindingsDashboard";

const Index = () => {
  const [activeSection, setActiveSection] = useState("route-analysis");

  return (
    <div className="min-h-screen w-full bg-background">
      <main className="w-full">
        <div className="p-3 sm:p-6">
          <FindingsDashboard activeTab={activeSection} onTabChange={setActiveSection} />
        </div>
      </main>
    </div>
  );
};

export default Index;
