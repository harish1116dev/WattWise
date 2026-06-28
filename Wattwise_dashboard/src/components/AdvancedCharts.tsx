// src/components/AdvancedCharts.tsx

import { ArrowLeft, BarChart2, TrendingUp, Sparkles, X } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { DailyEnergy, fetchHistoricalData, fetchWeeklySummaries, fetchMonthlySummaries } from '../lib/supabase'; 
import HistoricalChart from './HistoricalChart';
import PredictionDetailModal from './PredictionDetailModal';

interface AdvancedChartsProps {
    onBack: () => void;
    onChartModalToggle: (isOpen: boolean) => void; 
}

type ChartView = 'weekly' | 'monthly';

interface HistoricalDataPoint {
  label: string;
  usage: number;
}

// Helper function to get the start of the current week (Sunday)
const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday, 1 = Monday
  const diff = d.getDate() - day; // Go back to Sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

// Helper function to get the start of the month
const getStartOfMonth = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

// Helper function to format Date object to YYYY-MM-DD string
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

const getPeriodDates = (view: ChartView, date: Date): { startDate: Date; endDate: Date } => {
    let startDate: Date;
    let endDate: Date;

    if (view === 'weekly') {
      startDate = getStartOfWeek(date);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
    } else { // 'monthly'
      startDate = getStartOfMonth(date);
      endDate = new Date(startDate);
      endDate.setMonth(startDate.getMonth() + 1);
      endDate.setDate(0); 
    }
    return { startDate, endDate };
  };

const formatDataForChart = (data: DailyEnergy[], view: ChartView): HistoricalDataPoint[] => {
    return data
      .map(day => {
        let label: string;
        const date = new Date(day.date); 
        
        if (view === 'weekly') {
          label = date.toLocaleDateString('en-US', { weekday: 'short' });
        } else { // 'monthly' view
          label = date.getDate().toString();
        }

        return {
          label: label,
          usage: day.energy_sum_kwh, 
        };
      });
  };
  
const formatSummaryDataForChart = (data: DailyEnergy[], view: ChartView): HistoricalDataPoint[] => {
    return data
        .map((item, index) => ({
            // Use Week 1, 2, 3 or Month 07, 08, 09
            label: view === 'weekly' ? `Week ${index + 1}` : item.date.split('-')[1],
            usage: item.energy_sum_kwh,
        }));
};


export default function AdvancedCharts({ onBack, onChartModalToggle }: AdvancedChartsProps) {
  const [activeChartModal, setActiveChartModal] = useState<ChartView | null>(null);
  const [isPredictionModalOpen, setIsPredictionModalOpen] = useState(false);
  
  // Data for the main historical charts (current period daily usage)
  const [weeklyData, setWeeklyData] = useState<DailyEnergy[]>([]);
  const [monthlyData, setMonthlyData] = useState<DailyEnergy[]>([]);
  
  // Data for the prediction calculation (past period totals)
  const [pastWeeklyTotals, setPastWeeklyTotals] = useState<DailyEnergy[]>([]);
  const [pastMonthlyTotals, setPastMonthlyTotals] = useState<DailyEnergy[]>([]);
  
  const [loading, setLoading] = useState(false);
  
  const today = new Date(); 

  const { startDate: weeklyStart, endDate: weeklyEnd } = getPeriodDates('weekly', today);
  const { startDate: monthlyStart, endDate: monthlyEnd } = getPeriodDates('monthly', today);
  
  const weeklyStartStr = formatDate(weeklyStart);
  const weeklyEndStr = formatDate(weeklyEnd);
  const monthlyStartStr = formatDate(monthlyStart);
  const monthlyEndStr = formatDate(monthlyEnd);
  
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    
    // 1. Fetch current period daily data (for Chart Modal visualization)
    const weekData = await fetchHistoricalData(weeklyStartStr, weeklyEndStr);
    setWeeklyData(weekData || []);

    const monthData = await fetchHistoricalData(monthlyStartStr, monthlyEndStr);
    setMonthlyData(monthData || []);
    
    // 2. Fetch past period summary data (for Prediction Modal calculation)
    const weeklySummaries = await fetchWeeklySummaries();
    setPastWeeklyTotals(weeklySummaries || []);
    
    const monthlySummaries = await fetchMonthlySummaries();
    setPastMonthlyTotals(monthlySummaries || []);

    setLoading(false);
  }, [weeklyStartStr, weeklyEndStr, monthlyStartStr, monthlyEndStr]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);
  
  // FIX: NEW EFFECT to manage parent state for scrollbar lock/flickering fix
  useEffect(() => {
      // Notify parent when either chart modal or prediction modal is open
      const isOpen = !!activeChartModal || isPredictionModalOpen;
      onChartModalToggle(isOpen);
      
      // Cleanup function to ensure it is reset when this component unmounts
      return () => onChartModalToggle(false); 
  }, [activeChartModal, isPredictionModalOpen, onChartModalToggle]);
  
  const getPeriodTitle = (view: ChartView) => {
    const { startDate, endDate } = getPeriodDates(view, today);
    if (view === 'weekly') {
      const monthDayStart = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const monthDayEnd = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `Week of ${monthDayStart} - ${monthDayEnd}, ${startDate.getFullYear()}`;
    } else {
      return startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
  };

  const weeklyChartData = formatDataForChart(weeklyData, 'weekly');
  const monthlyChartData = formatDataForChart(monthlyData, 'monthly');
  
  const pastWeeklyChartData = formatSummaryDataForChart(pastWeeklyTotals, 'weekly');
  const pastMonthlyChartData = formatSummaryDataForChart(pastMonthlyTotals, 'monthly');

  const modalChartData = activeChartModal === 'weekly' ? weeklyChartData : monthlyChartData;
  const modalTimeframe = activeChartModal || 'weekly';

  // --- Modal Component for Historical Charts (Weekly/Monthly Trend) ---
  const ChartModal = () => (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-white/20 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-fadeIn">
            
            <div className="flex justify-between items-center p-6 border-b border-white/10 flex-shrink-0">
                <h2 className="text-2xl font-bold text-white">{modalTimeframe === 'weekly' ? 'Weekly' : 'Monthly'} Historical Usage</h2>
                <button 
                    onClick={() => setActiveChartModal(null)}
                    className="p-2 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
                    title="Close"
                >
                    <X className="w-6 h-6" />
                </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 flex flex-col min-h-0">
                <p className="text-slate-400 mb-4">{getPeriodTitle(modalTimeframe)}</p>
                {/* FIX: Set a fixed height for the chart container to ensure ResponsiveContainer can measure it */}
                <div className="min-h-[400px] h-[450px]"> 
                    <HistoricalChart 
                        historicalData={modalChartData} 
                        // FIX: Pass the past summary data here as the PREDICTION BASIS
                        predictionBasisData={
                            modalTimeframe === 'weekly' ? pastWeeklyChartData : pastMonthlyChartData
                        }
                        timeframe={modalTimeframe} 
                    />
                </div>
            </div>
        </div>
    </div>
  );

  return (
    <div className="p-4 lg:p-8 space-y-8">
        
      <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-5 h-5" />
        <span className="font-semibold text-lg">Back to Dashboard</span>
      </button>

      <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl">
        <h2 className="text-3xl font-bold text-white mb-6">Advanced Analytics: Historical Usage & Predictions</h2>
        
        {loading ? (
            <div className="flex items-center justify-center h-64">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-400 ml-4">Loading historical data...</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1. Prediction Card */}
                <button 
                    onClick={() => setIsPredictionModalOpen(true)}
                    className="relative group text-left cursor-pointer transition-all duration-300 hover:-translate-y-1"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-pink-500 to-purple-600 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity" />
                    <div className="relative backdrop-blur-xl bg-white/10 border border-pink-500/20 rounded-2xl p-6 shadow-xl h-full flex flex-col justify-center items-center text-center">
                        <Sparkles className="w-12 h-12 text-pink-400 mb-3" />
                        <p className="text-xl font-bold text-white">View AI Predictions</p>
                        <p className="text-sm text-slate-400 mt-1">Weekly & Monthly Forecast</p>
                    </div>
                </button>

                {/* 2. Weekly Chart Button */}
                <button 
                    onClick={() => setActiveChartModal('weekly')}
                    className="relative group text-left cursor-pointer transition-all duration-300 hover:-translate-y-1"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-teal-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity" />
                    <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl h-full flex flex-col justify-center items-center text-center">
                        <BarChart2 className="w-12 h-12 text-blue-400 mb-3" />
                        <p className="text-xl font-bold text-white">Weekly Usage Trend</p>
                        <p className="text-sm text-slate-400 mt-1">Click to view chart for current week</p>
                    </div>
                </button>

                {/* 3. Monthly Chart Button */}
                <button 
                    onClick={() => setActiveChartModal('monthly')}
                    className="relative group text-left cursor-pointer transition-all duration-300 hover:-translate-y-1"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-cyan-500 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity" />
                    <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl h-full flex flex-col justify-center items-center text-center">
                        <TrendingUp className="w-12 h-12 text-green-400 mb-3" />
                        <p className="text-xl font-bold text-white">Monthly Usage Trend</p>
                        <p className="text-sm text-slate-400 mt-1">Click to view chart for current month</p>
                    </div>
                </button>
            </div>
        )}
      </div>
      
      {/* RENDER MODALS */}
      {activeChartModal && <ChartModal />}
      
      {isPredictionModalOpen && (
          <PredictionDetailModal 
              weeklyData={pastWeeklyChartData}
              monthlyData={pastMonthlyChartData}
              onClose={() => setIsPredictionModalOpen(false)}
          />
      )}
    </div>
  );
}