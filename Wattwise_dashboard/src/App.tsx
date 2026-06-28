// src/App.tsx

import { useEffect, useState } from 'react';
import { RefreshCw, Download, Zap, Sparkles } from 'lucide-react';
import { supabase, ApplianceUsage } from './lib/supabase';
import Sidebar from './components/Sidebar';
import ApplianceCard from './components/ApplianceCard';
import DailyOverview from './components/DailyOverview';
import PowerChart from './components/PowerChart';
import EnergyBarChart from './components/EnergyBarChart';
import AIInsights from './components/AIInsights'; // Updated import
import AdvancedCharts from './components/AdvancedCharts'; 
import { exportToCSV } from './utils/exportCSV'; 

// NEW BILLING CONSTANTS AND LOGIC
const RATE_SLAB_2 = 2.5; 
const RATE_SLAB_3 = 8.0; 
const FREE_UNITS_QUOTA = 100;

const calculateMonthlyBill = (monthlyUsage: number) => {
// ... (calculateMonthlyBill implementation remains the same)
  const usage = Math.max(0, monthlyUsage);
    
  if (usage <= FREE_UNITS_QUOTA) {
    return {
      bill: 0,
      quotaUsed: usage,
      quotaRemaining: FREE_UNITS_QUOTA - usage,
      isFree: true,
      monthlyUsage: usage
    };
  }

  let bill = 0;
  let remainingUnits = usage;

  remainingUnits -= FREE_UNITS_QUOTA;

  const slab2Units = Math.min(remainingUnits, 100);
  if (slab2Units > 0) {
    bill += slab2Units * RATE_SLAB_2;
    remainingUnits -= slab2Units;
  }

  if (remainingUnits > 0) {
    bill += remainingUnits * RATE_SLAB_3;
  }

  return {
    bill: bill,
    quotaUsed: FREE_UNITS_QUOTA,
    quotaRemaining: 0,
    isFree: false,
    monthlyUsage: usage
  };
};

// NEW FUNCTION: Aggregates the Units_today from the latest entry for each appliance on each day of the month.
const calculateMonthlyTotalEnergy = (allData: ApplianceUsage[]): number => {
// ... (calculateMonthlyTotalEnergy implementation remains the same)
  // 1. Group by log_date and appliance_name, keeping the latest entry for each
  const latestDailyApplianceUsage = new Map<string, ApplianceUsage>(); // Key: `${log_date}-${appliance_name}`

  allData.forEach(item => {
    const key = `${item.log_date}-${item.appliance_name}`;
    
    // Always take the record with the latest timestamp to ensure we have the final daily unit count
    if (!latestDailyApplianceUsage.has(key) ||
        new Date(item.created_at) > new Date(latestDailyApplianceUsage.get(key)!.created_at)) {
      latestDailyApplianceUsage.set(key, item);
    }
  });
  
  // 2. Sum up the Units_today from all the latest unique daily entries
  const totalMonthlyEnergy = Array.from(latestDailyApplianceUsage.values())
    // Units_today is the total energy for that appliance *on that day*.
    .reduce((sum, item) => sum + item.Units_today, 0);

  return totalMonthlyEnergy;
};


export default function App() {
  const [applianceData, setApplianceData] = useState<ApplianceUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'daily' | 'analytics'>('daily'); 
  // NEW STATE: Tracks if the insights are full screen or minimized
  const [aiInsightView, setAiInsightView] = useState<'full' | 'minimized'>('minimized'); 
  const [isChartModalOpen, setIsChartModalOpen] = useState(false); // FIX: NEW STATE for chart modal visibility

  const fetchData = async () => {
// ... (fetchData implementation remains the same)
    setLoading(true);
    setError(null); // Reset error state on new fetch attempt
    
    try {
      // FIX 1: Fetch data from the start of the current month instead of just today.
      const today = new Date();
      // Set to the first day of the current month (e.g., 2025-10-01)
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];

      console.log("Fetching data from Supabase...");
      const { data, error } = await supabase
        .from('appliance_usage')
        // Using SELECT * relies on the updated interface matching the DB column name
        .select('*') 
        .gte('log_date', firstDayOfMonth) // Fetch data from the start of the month
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Supabase error:", error);
        setError(`Failed to load data: ${error.message}`);
        // Don't throw, let the app continue rendering with error state
      } else {
        setApplianceData(data || []);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(`An unexpected error occurred: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  };
  
  // UPDATED function to handle closing the insights section, by minimizing it
  const handleCloseAIInsights = () => {
    setAiInsightView('minimized');
  };
  
  // Helper function for the sidebar link click to force full view
  const handleSidebarAIInsightsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setAiInsightView('full');
    document.getElementById('ai-insights')?.scrollIntoView({ behavior: 'smooth' });
  };


  useEffect(() => {
// ... (useEffect hook implementation remains the same)
    fetchData();

    const interval = setInterval(fetchData, 5000);

    const channel = supabase
      .channel('appliance_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appliance_usage',
        },
        () => {
          (() => {
            fetchData();
          })();
        }
      )
      .subscribe();

    // FIX: NEW SCROLLBAR MANAGEMENT LOGIC to prevent flickering
    const isModalOpen = viewMode === 'analytics' || aiInsightView === 'full' || isChartModalOpen;
    document.body.style.overflow = isModalOpen ? 'hidden' : 'auto';


    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
      // Ensure scroll is restored on unmount/cleanup
      document.body.style.overflow = 'auto'; 
    };
  }, [viewMode, aiInsightView, isChartModalOpen]); // FIX: Added dependencies for view/modal states


  const getLatestByAppliance = () => {
// ... (getLatestByAppliance implementation remains the same)
    // FIX 2: Filter the monthly data to only include today's records for daily overview
    const todayString = new Date().toISOString().split('T')[0];
    const todayData = applianceData.filter(item => item.log_date === todayString);

    const latestMap = new Map<string, ApplianceUsage>();
    todayData.forEach(item => {
      if (!latestMap.has(item.appliance_name) ||
          new Date(item.created_at) > new Date(latestMap.get(item.appliance_name)!.created_at)) {
        latestMap.set(item.appliance_name, item);
      }
    });
    return Array.from(latestMap.values());
  };

  const latestData = getLatestByAppliance();

  // FIX: totalDailyEnergy remains correct, using only today's data
  const totalDailyEnergy = latestData.reduce((sum, item) => sum + item.Units_today, 0);
  const totalHours = latestData.reduce((sum, item) => sum + item.hours_today, 0); 
  
  // FIX 3: Calculate ACTUAL Monthly Energy from all fetched data
  const totalMonthlyEnergy = calculateMonthlyTotalEnergy(applianceData);

  // FIX 4: Use the actual monthly energy for the billing calculation
  const monthlyBillingStatus = calculateMonthlyBill(totalMonthlyEnergy);

  // REMOVED: The hardcoded applianceIcons map is no longer needed.
  // const applianceIcons: Record<string, string> = {
  //   'Light': 'light',
  //   'Fan': 'fan',
  //   'Washing Machine': 'washing',
  //   'Refrigerator': 'refrigerator',
  // };

  const handleExport = () => {
    const today = new Date().toISOString().split('T')[0];
    exportToCSV(applianceData, `smart-watt-report-${today}.csv`);
  };

  const renderContent = () => {
// ... (renderContent before ApplianceCard section remains the same)
    if (viewMode === 'analytics') {
        return <AdvancedCharts 
          onBack={() => setViewMode('daily')}
          onChartModalToggle={setIsChartModalOpen} // FIX: Pass new state setter as prop
        />;
    }

    return (
        <div className="p-4 lg:p-8 space-y-6 lg:space-y-8">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-2">Energy Monitoring Dashboard</h2>
                    <p className="text-slate-400">Real-time appliance tracking and intelligent insights</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 lg:gap-4 w-full lg:w-auto">
                    <div className="text-right flex-1 lg:flex-none">
                        <p className="text-xs text-slate-400">Last Updated</p>
                        <p className="text-sm text-white font-mono">{lastUpdate.toLocaleTimeString()}</p>
                    </div>
                    <button
                        onClick={fetchData}
                        disabled={loading}
                        className="p-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
                        title="Refresh Data"
                    >
                        <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                        title="Export to CSV"
                    >
                        <Download className="w-5 h-5" />
                        <span className="font-medium hidden sm:inline">Export</span>
                    </button>
                </div>
            </div>

            {/* Section ID for Sidebar 'Overview' link */}
            <div id="overview"> 
              <DailyOverview
                totalEnergy={totalDailyEnergy}
                totalHours={totalHours}
                estimatedBill={monthlyBillingStatus.bill} 
                monthlyBillingStatus={monthlyBillingStatus} 
                onViewAnalytics={() => setViewMode('analytics')} 
              />
            </div>

            {/* Show appropriate UI based on loading/error state */}
            {loading && applianceData.length === 0 ? (
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-slate-400">Loading appliance data...</p>
                    </div>
                </div>
            ) : error ? (
                <div className="flex items-center justify-center h-64">
                    <div className="text-center bg-red-900/20 p-6 rounded-xl border border-red-500/30 max-w-lg">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <h3 className="text-xl font-bold text-white mb-2">Data Loading Error</h3>
                        <p className="text-slate-300 mb-4">{error}</p>
                        <button 
                            onClick={fetchData}
                            className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-lg shadow-lg transition-all duration-300"
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div>
                        <h3 className="text-2xl font-bold text-white mb-4 animate-fadeIn">Appliance Status</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {latestData.map((appliance, index) => (
                                <div key={appliance.id} style={{animationDelay: `${index * 0.08}s`}}>
                                  <ApplianceCard
                                    data={appliance}
                                    icon={appliance.appliance_name} 
                                  />
                                </div>
                            ))}
                        </div>
                    </div>
                    
                    {/* Section ID for Sidebar 'Analytics' link */}
                    <div id="analytics" className="pt-8"> 
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Render charts only if there is data to prevent runtime errors in Canvas API */}
                            {applianceData.length > 0 && (
                                <>
                                    <PowerChart data={applianceData} />
                                    <EnergyBarChart data={applianceData} />
                                </>
                            )}
                        </div>
                    </div>

                    {/* AI Insights Section */}
                    <div id="ai-insights" className="pt-8"> 
                        {/* AIInsights component manages its own animation and delay before calling onClose */}
                        {aiInsightView === 'full' ? (
                            <AIInsights 
                              applianceData={applianceData}
                              onClose={handleCloseAIInsights} 
                            />
                        ) : null}
                    </div>
                </>
            )}
            
            {/* NEW: Minimized AI Insight Icon/Card - fixed position */}
            {aiInsightView === 'minimized' && (
                <div className="fixed bottom-8 right-8 z-50 animate-float-up">
                    <button
                        onClick={() => setAiInsightView('full')}
                        className="p-4 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-full shadow-2xl transition-all duration-300 transform hover:scale-110 flex items-center gap-2 hover:shadow-pink-500/50 animate-pulse-ring"
                        title="Open AI Insights Chat"
                    >
                        <Sparkles className="w-6 h-6 animate-float-up" />
                        <span className="font-semibold text-sm hidden lg:inline">AI Chat</span>
                    </button>
                </div>
            )}
        </div>
    );
  };

  return (
// ... (rest of App component implementation remains the same)
    <div className="flex h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
      <Sidebar onAIInsightsClick={handleSidebarAIInsightsClick} /> {/* UPDATED Sidebar to handle click */}

      <main className="flex-1 overflow-y-auto">
        <div className="lg:hidden bg-gradient-to-r from-slate-800 to-slate-700 border-b border-cyan-500/20 p-4 sticky top-0 z-10 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg shadow-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">Smart Watt</h1>
              <p className="text-xs text-cyan-400/60 font-semibold">Energy Dashboard</p>
            </div>
          </div>
        </div>

        {renderContent()}

      </main>
    </div>
  );
}