// src/components/PredictionDetailModal.tsx

import { X, Sparkles } from 'lucide-react';
import HistoricalChart from './HistoricalChart'; 

interface HistoricalDataPoint {
  label: string;
  usage: number;
}

interface PredictionDetailModalProps {
  weeklyData: HistoricalDataPoint[];
  monthlyData: HistoricalDataPoint[];
  onClose: () => void;
}

export default function PredictionDetailModal({ 
    weeklyData, 
    monthlyData, 
    onClose 
}: PredictionDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/20 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl animate-fadeIn">
        
        {/* Modal Header */}
        <div className="flex justify-between items-center p-6 border-b border-white/10 flex-shrink-0">
          <div className='flex items-center gap-3'>
            <Sparkles className="w-6 h-6 text-pink-500" />
            <h2 className="text-2xl font-bold text-white">AI Usage Predictions</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
            title="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Content - Charts for Prediction */}
        <div className="p-6 overflow-y-auto space-y-8 flex-1 min-h-0"> 
            
            {/* Weekly Prediction Chart */}
            <div className="min-h-[400px] h-[450px]">
                <h3 className="text-xl font-semibold text-white mb-4">Weekly Forecast (Past 4 Weeks)</h3>
                {/* HistoricalChart now uses the correct weekly data for both visualization and prediction */}
                <HistoricalChart 
                    historicalData={weeklyData} 
                    timeframe="weekly" 
                    predictionBasisData={weeklyData}
                />
            </div>
            
            {/* Monthly Prediction Chart */}
            {/* FIX: Add mt-8 to the monthly section to enforce a clean, large vertical gap 
                     between the weekly chart content and this monthly section. */}
            <div className="min-h-[400px] h-[450px] mt-8"> 
                <h3 className="text-xl font-semibold text-white mb-4">Monthly Forecast (Past 4 Months)</h3>
                {/* HistoricalChart now uses the correct monthly data for both visualization and prediction */}
                <HistoricalChart 
                    historicalData={monthlyData} 
                    timeframe="monthly" 
                    predictionBasisData={monthlyData}
                />
            </div>
        </div>
      </div>
    </div>
  );
}