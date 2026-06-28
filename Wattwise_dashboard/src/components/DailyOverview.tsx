import { Zap, IndianRupee, TrendingUp } from 'lucide-react';

// NEW INTERFACE for the billing status
interface MonthlyBillingStatus {
  bill: number;
  quotaUsed: number;
  quotaRemaining: number;
  isFree: boolean;
  monthlyUsage: number;
}

interface DailyOverviewProps {
  totalEnergy: number;
  totalHours: number; // Retained for compatibility but not displayed
  estimatedBill: number;
  monthlyBillingStatus: MonthlyBillingStatus;
  onViewAnalytics: () => void;
}

export default function DailyOverview({
  totalEnergy,
  totalHours, // Retained for type compatibility
  estimatedBill,
  monthlyBillingStatus,
  onViewAnalytics,
}: DailyOverviewProps) {
  const { quotaRemaining, isFree, monthlyUsage } = monthlyBillingStatus;

  return (
    // Grid layout set to 3 columns: Energy, Bill/Quota, Analytics
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      
      {/* 1. Total Daily Energy */}
      <div className="relative group animate-fadeIn">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity animate-gradient-shift" />
        <div className="relative backdrop-blur-xl bg-gradient-to-br from-slate-800/40 to-slate-900/40 border border-cyan-500/20 rounded-2xl p-6 shadow-xl h-full flex items-center hover:border-cyan-500/40 transition-colors card-hover-lift">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-xl shadow-lg flex-shrink-0 animate-glow-pulse">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Total Daily Energy</p>
              <p className="text-3xl font-bold text-white">
                {totalEnergy.toFixed(2)} <span className="text-lg">kWh</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Estimated Bill / Subsidy Status */}
      <div className="relative group animate-fadeIn\" style={{animationDelay: '0.1s'}}>
        <div
          className={`absolute inset-0 bg-gradient-to-br ${
            isFree
              ? 'from-emerald-400 to-lime-500'
              : 'from-red-500 to-pink-600'
          } rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity animate-gradient-shift`}
        />
        {/* Fixed spacing/alignment: Used h-full and flex-col for better vertical centering */}
        <div className="relative backdrop-blur-xl bg-gradient-to-br from-slate-800/40 to-slate-900/40 border border-white/20 rounded-2xl p-6 shadow-xl h-full flex flex-col justify-center hover:border-white/30 transition-colors card-hover-lift">
          <div className="flex items-center gap-4">
            <div
              className={`p-4 bg-gradient-to-br ${
                isFree
                  ? 'from-emerald-400 to-lime-500'
                  : 'from-red-500 to-pink-600'
              } rounded-xl shadow-lg flex-shrink-0`}
            >
              <IndianRupee className="w-8 h-8 text-white" />
            </div>
            <div>
              {isFree ? (
                <>
                  {/* FIX: Swapped to show Units Used as the primary metric when still in the free quota */}
                  <p className="text-sm text-slate-400 mb-1">
                    Units Used (This Month)
                  </p>
                  <p className="text-3xl font-bold text-white">
                    {monthlyUsage.toFixed(2)}{' '} 
                    <span className="text-lg">Units</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-400 mb-1">
                    Projected Monthly Bill
                  </p>
                  <p className="text-3xl font-bold text-white">
                    ₹{estimatedBill.toFixed(2)}
                  </p>
                </>
              )}
            </div>
          </div>
          {/* Aligned detail text */}
          <p
            className={`text-xs ${
              isFree ? 'text-green-300' : 'text-red-300'
            } mt-3 pl-16`}
          >
            {isFree ? (
                // FIX: Display Quota Remaining as the secondary text
                `Quota Remaining: ${quotaRemaining.toFixed(1)} Units Left`
            ) : (
                `Total Used: ${monthlyUsage.toFixed(2)} Units`
            )}
          </p>
        </div>
      </div>

      {/* 3. View Analytics Card */}
      <button
        onClick={onViewAnalytics}
        className="relative group text-left cursor-pointer transition-all duration-300 hover:-translate-y-1 animate-fadeIn" style={{animationDelay: '0.2s'}}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 to-purple-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-35 transition-opacity duration-300 animate-gradient-shift" />
        <div className="relative backdrop-blur-xl bg-gradient-to-br from-slate-800/40 to-slate-900/40 border border-cyan-500/20 rounded-2xl p-6 shadow-xl h-full flex flex-col justify-center hover:border-cyan-500/40 hover:shadow-2xl transition-all duration-300 card-hover-lift">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-br from-cyan-400 to-purple-500 rounded-xl shadow-lg flex-shrink-0 animate-glow-pulse">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Historical Data</p>
              <p className="text-2xl font-bold text-white">View Analytics</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Weekly & Monthly Trends
          </p>
        </div>
      </button>
    </div>
  );
}