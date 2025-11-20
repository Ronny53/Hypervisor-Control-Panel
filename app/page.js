"use client";

import { useState } from "react";
import HypervisorMain from "./components/HypervisorMain";
import VMDashboard from "./components/VMDashboard";
import SharedFiles from "./components/SharedFiles";

export default function Home() {
  const [selectedVM, setSelectedVM] = useState(null);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        {selectedVM ? (
          <VMDashboard vm={selectedVM} onBack={() => setSelectedVM(null)} />
        ) : (
          <div className="space-y-6">
            <HypervisorMain onSelectVM={setSelectedVM} />
            <SharedFiles />
          </div>
        )}
      </div>
    </div>
  );
}
