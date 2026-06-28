// ===== COMPREHENSIVE DEBUG & FIX HistoricalChart.tsx =====

import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import { Sparkles, AlertCircle } from 'lucide-react';
import { predictNextUsage } from '../utils/prediction';

interface HistoricalDataPoint {
  label: string;
  usage: number;
}

interface ChartDataPoint extends HistoricalDataPoint {
  isPrediction?: boolean;
}

interface HistoricalChartProps {
  historicalData: HistoricalDataPoint[];
  predictionBasisData?: HistoricalDataPoint[]; 
  timeframe: 'weekly' | 'monthly';
}

export default function HistoricalChart({ 
  historicalData, 
  predictionBasisData, 
  timeframe 
}: HistoricalChartProps) {
  
  // ============ COMPREHENSIVE DEBUGGING ============
  console.group('🔍 HistoricalChart Debug');
  console.log('📊 Timeframe:', timeframe);
  console.log('📈 Historical Data Received:', historicalData);
  console.log('📉 Prediction Basis Data:', predictionBasisData);
  console.log('✅ Historical Data Length:', historicalData?.length || 0);
  console.log('✅ Prediction Basis Length:', predictionBasisData?.length || 0);
  
  // Detailed data inspection
  if (historicalData && historicalData.length > 0) {
    console.log('🔎 First Historical Item:', historicalData[0]);
    console.log('🔎 Last Historical Item:', historicalData[historicalData.length - 1]);
    console.log('🔎 Sample Labels:', historicalData.map(d => d.label));
    console.log('🔎 Sample Usage Values:', historicalData.map(d => d.usage));
  }
  
  try {
    // ============ VALIDATION 1: Check if data exists ============
    if (!historicalData) {
      console.error('❌ ERROR: historicalData is null or undefined');
      console.groupEnd();
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-semibold">Data Error</p>
            <p className="text-slate-400 text-sm mt-2">Historical data is null or undefined</p>
          </div>
        </div>
      );
    }

    if (!Array.isArray(historicalData)) {
      console.error('❌ ERROR: historicalData is not an array, received:', typeof historicalData);
      console.groupEnd();
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-semibold">Data Type Error</p>
            <p className="text-slate-400 text-sm mt-2">Expected array, received: {typeof historicalData}</p>
          </div>
        </div>
      );
    }

    if (historicalData.length === 0) {
      console.warn('⚠️ WARNING: historicalData array is empty');
      console.groupEnd();
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
            <AlertCircle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
            <p className="text-yellow-400 font-semibold">No Data Available</p>
            <p className="text-slate-400 text-sm mt-2">
              No {timeframe} data found for visualization.
              <br/>
              Try fetching data from your database.
            </p>
          </div>
        </div>
      );
    }

    // ============ VALIDATION 2: Validate data structure ============
    const invalidItems = historicalData.filter(item => 
      !item || 
      typeof item !== 'object' || 
      !('label' in item) || 
      !('usage' in item)
    );

    if (invalidItems.length > 0) {
      console.error('❌ ERROR: Invalid data structure found:', invalidItems);
      console.groupEnd();
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-semibold">Invalid Data Structure</p>
            <p className="text-slate-400 text-sm mt-2">
              {invalidItems.length} items missing 'label' or 'usage' properties
            </p>
          </div>
        </div>
      );
    }

    // ============ PREDICTION CALCULATION ============
    const basisData = predictionBasisData && predictionBasisData.length > 0 
      ? predictionBasisData 
      : historicalData;

    console.log('🎯 Using for prediction:', basisData.length, 'data points');

    // Clean and validate usage values
    const usageValues = basisData
      .map(d => {
        const val = Number(d.usage);
        if (isNaN(val) || val === null || val === undefined) {
          console.warn('⚠️ Invalid usage value found:', d);
          return null;
        }
        return val;
      })
      .filter((v): v is number => v !== null);
    
    console.log('📊 Clean Usage Values:', usageValues);
    
    if (usageValues.length === 0) {
      console.error('❌ ERROR: No valid usage values after cleaning');
      console.groupEnd();
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-semibold">Invalid Usage Data</p>
            <p className="text-slate-400 text-sm mt-2">
              All usage values are NaN, null, or undefined
            </p>
          </div>
        </div>
      );
    }

    const predictedUsage = predictNextUsage(usageValues, Math.min(4, usageValues.length));
    console.log('🔮 Predicted Usage:', predictedUsage);

    // ============ BUILD CHART DATA ============
    const lastLabel = historicalData[historicalData.length - 1]?.label || '';
    let predictionLabel = 'Next';
    
    if (timeframe === 'weekly') {
      if (lastLabel.includes('Week')) {
        const weekNum = parseInt(lastLabel.split(' ')[1]) || 0;
        predictionLabel = `Week ${weekNum + 1}`;
      } else {
        predictionLabel = 'Next Week';
      }
    } else {
      if (lastLabel.match(/^\d{2}$/)) {
        const monthNum = parseInt(lastLabel) || 0;
        predictionLabel = (monthNum + 1).toString().padStart(2, '0');
      } else if (!isNaN(parseInt(lastLabel))) {
        predictionLabel = 'Next Month';
      } else {
        predictionLabel = 'Next Month';
      }
    }

    const predictionPoint: ChartDataPoint = {
      label: predictionLabel,
      usage: predictedUsage,
      isPrediction: true,
    };

    const chartData: ChartDataPoint[] = [
      ...historicalData.map(d => ({ 
        label: String(d.label), 
        usage: Number(d.usage) || 0, 
        isPrediction: false 
      })),
      predictionPoint
    ];
    
    console.log('📈 Final Chart Data:', chartData);
    console.log('📊 Chart Data Length:', chartData.length);
    console.groupEnd();

    // ============ VALIDATE CHART DATA ============
    const hasValidData = chartData.length > 1 && chartData.some(d => 
      !isNaN(d.usage) && d.usage !== null && d.usage !== undefined && d.usage >= 0
    );

    if (!hasValidData) {
      console.error('❌ Chart data validation failed');
      return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
          <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 font-semibold">Chart Validation Failed</p>
            <p className="text-slate-400 text-sm mt-2">
              Data points: {chartData.length}<br/>
              All values appear to be invalid
            </p>
          </div>
        </div>
      );
    }

    // ============ TOOLTIP COMPONENT ============
    const CustomTooltip = ({ active, payload, label }: any) => {
      if (active && payload && payload.length) {
        const dataPoint = payload[0].payload as ChartDataPoint;
        
        return (
          <div className="bg-slate-800/95 p-4 border border-slate-600 rounded-lg shadow-2xl backdrop-blur-sm">
            <p className="font-bold text-lg text-white mb-1">{label}</p>
            <p className="text-blue-300 font-semibold">
              {dataPoint.usage.toFixed(2)} kWh
            </p>
            {dataPoint.isPrediction && (
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-600">
                <Sparkles className="w-4 h-4 text-pink-400" /> 
                <span className="text-pink-300 text-sm font-semibold">AI Prediction</span>
              </div>
            )}
          </div>
        );
      }
      return null;
    };

    // ============ CUSTOM DOT RENDERER ============
    const renderCustomDot = (props: any): React.ReactElement<SVGElement> => {
      const { cx, cy, payload, index } = props;
      
      if (!payload || typeof cx !== 'number' || typeof cy !== 'number') {
        return <circle cx={0} cy={0} r={0} fill="transparent" />;
      }

      const data = payload as ChartDataPoint;
      
      if (data.isPrediction) {
        return (
          <g>
            <circle 
              cx={cx} 
              cy={cy} 
              r={8} 
              fill="#ec4899" 
              stroke="#fff" 
              strokeWidth={3}
            />
          </g>
        );
      }
      
      const isLastPoint = index === chartData.length - 2;
      
      if (isLastPoint) {
        return (
          <circle 
            cx={cx} 
            cy={cy} 
            r={6} 
            fill="#3b82f6" 
            stroke="#fff" 
            strokeWidth={2} 
          />
        );
      }
      
      return (
        <circle 
          cx={cx} 
          cy={cy} 
          r={4} 
          fill="#3b82f6" 
        />
      );
    };

    const chartTitle = timeframe === 'weekly' 
      ? 'Weekly Energy Consumption' 
      : 'Monthly Energy Consumption';

    // ============ RENDER CHART ============
    return (
      <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex flex-col">
        <h2 className="text-xl font-bold text-white mb-2">{chartTitle}</h2>
        <p className="text-slate-400 text-sm mb-4">
          {basisData.length} {timeframe === 'weekly' ? 'week' : 'month'}{basisData.length !== 1 ? 's' : ''} of data
        </p>
        
        {/* Prediction Summary */}
        <div className="text-center p-4 bg-gradient-to-r from-pink-600/30 to-purple-600/30 border border-pink-500/50 rounded-lg mb-6 shadow-lg">
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="w-6 h-6 text-pink-400 animate-pulse" />
            <div className="text-left">
              <p className="text-sm text-slate-300 uppercase tracking-wide">Predicted Usage</p>
              <p className="text-3xl font-bold text-white">
                {predictedUsage.toFixed(2)} <span className="text-lg text-slate-300">kWh</span>
              </p>
            </div>
          </div>
        </div>

        {/* Chart Container - Removed explicit height/width styles, relying on flex and minHeight from parent */}
        <div className='flex-1' style={{ minHeight: '400px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              // FIX: Increased bottom margin again (from 90 to 110) to reliably prevent XAxis label overflow.
              margin={{ top: 20, right: 30, left: 20, bottom: 110 }} 
            >
              <defs>
                <linearGradient id={`colorUsage-${timeframe}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
              <XAxis 
                dataKey="label" 
                stroke="#ffffff" 
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                angle={-45}
                textAnchor="end"
                height={70}
                interval={0}
              />
              <YAxis 
                stroke="#ffffff" 
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                label={{ 
                  value: 'Energy (kWh)', 
                  angle: -90, 
                  position: 'insideLeft', 
                  fill: '#94a3b8',
                  style: { textAnchor: 'middle' }
                }}
                domain={[0, 'dataMax + 5']}
              />
              <Tooltip content={<CustomTooltip />} />
              
              <Line 
                type="monotone"
                dataKey="usage"
                stroke="#3b82f6"
                strokeWidth={3}
                fill={`url(#colorUsage-${timeframe})`}
                dot={renderCustomDot}
                activeDot={{ r: 8, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }}
                isAnimationActive={false} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* Debug Info */}
        <div className="mt-2 p-2 bg-slate-800/50 rounded text-xs text-slate-400 font-mono">
          <p>✅ {chartData.length} points | Range: {Math.min(...usageValues).toFixed(1)}-{Math.max(...usageValues).toFixed(1)} kWh</p>
        </div>
        
        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span className="text-sm text-slate-300">Historical Data</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-pink-500 animate-pulse"></div>
            <span className="text-sm text-slate-300">AI Prediction</span>
          </div>
        </div>
      </div>
    );

  } catch (error) {
    // ============ CATCH ALL ERRORS ============
    console.error('💥 CRITICAL ERROR in HistoricalChart:', error);
    console.groupEnd();
    
    return (
      <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex items-center justify-center">
        <div className="text-center p-8 bg-red-500/10 rounded-lg border border-red-500/30">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-400 font-semibold">Critical Error</p>
          <p className="text-slate-400 text-sm mt-2">
            {error instanceof Error ? error.message : 'Unknown error occurred'}
            <br/>
            <span className="text-xs">Check console for details</span>
          </p>
        </div>
      </div>
    );
  }
}