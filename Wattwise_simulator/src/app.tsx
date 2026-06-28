// src/app.tsx

import { useState, useEffect } from 'react';
import { Activity, MessageCircle } from 'lucide-react';
import { ApplianceCard } from './components/ApplianceCard';
import { applianceConfigs } from './utils/applianceConfig';
import { supabase, ApplianceUsage } from './lib/supabase';

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<ApplianceUsage[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Fetch current usage data for all appliances
  useEffect(() => {
    const fetchCurrentUsage = async () => {
      try {
        setIsLoadingData(true);
        const { data, error } = await supabase
          .from('appliance_usage')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(applianceConfigs.length);

        if (error) {
          console.error('Error fetching usage data:', error);
          return;
        }

        if (data) {
          // Get latest entry for each appliance
          const latestByAppliance = new Map<string, ApplianceUsage>();
          data.forEach((entry) => {
            if (!latestByAppliance.has(entry.appliance_name)) {
              latestByAppliance.set(entry.appliance_name, entry);
            }
          });

          setDashboardData(Array.from(latestByAppliance.values()));
        }
      } catch (error) {
        console.error('Error in fetchCurrentUsage:', error);
      } finally {
        setIsLoadingData(false);
      }
    };

    // Initial fetch
    fetchCurrentUsage();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel('appliance_usage_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appliance_usage',
        },
        (payload) => {
          if (payload.new) {
            setDashboardData((prev) => {
              const updated = prev.filter((item) => item.appliance_name !== payload.new.appliance_name);
              return [...updated, payload.new as ApplianceUsage];
            });
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Activity className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              WattWise
            </h1>
          </div>
          <p className="text-xl text-gray-600 font-medium">
            Appliance Simulator – Phase 1 Demo
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Real-time energy monitoring and analytics
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {applianceConfigs.map((config) => (
            <ApplianceCard key={config.name} config={config} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <div className="inline-block bg-white/80 backdrop-blur-lg rounded-xl p-6 shadow-lg border border-gray-200/50">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-gray-800">Live Simulation:</span> Toggle appliances to see real-time power consumption data.
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Updates every 5 seconds • Data synced to Supabase
            </p>
          </div>
        </div>
      </div>

      {/* Removed AI Chat button and component to restore original simulator behavior */}
    </div>
  );
}

export default App;