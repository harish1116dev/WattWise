// src/components/PowerChart.tsx

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Zap } from 'lucide-react';
import { ApplianceUsage } from '../lib/supabase'; 

interface PowerChartProps {
    data: ApplianceUsage[]; // Full monthly data fetched by App.tsx
}

interface HourlyPower {
    time: string; // e.g., "09:30"
    total_power: number; // Sum of instantaneous power (W) across all appliances
}

/**
 * Aggregates instantaneous power (W) readings from all appliances by minute/hour for a smooth line chart.
 * This is crucial for visualizing real-time power draw trends.
 */
const aggregateByTime = (data: ApplianceUsage[]): HourlyPower[] => {
    // Filter data to only include the last 24 hours or today's data for real-time relevance
    const today = new Date().toISOString().split('T')[0];
    const todayData = data.filter(item => item.log_date === today);

    // Group by hour and minute (e.g., "09:30")
    const hourlyMap = new Map<string, number>();

    todayData.forEach(item => {
        // Extract hour and minute from created_at timestamp
        const date = new Date(item.created_at);
        const hourMinute = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        
        // Sum instantaneous power (W) across all appliances for that specific minute
        const currentPower = hourlyMap.get(hourMinute) || 0;
        hourlyMap.set(hourMinute, currentPower + item.power);
    });

    // Convert map to array and sort by time
    const result = Array.from(hourlyMap.entries()).map(([time, total_power]) => ({
        time,
        total_power: parseFloat(total_power.toFixed(0))
    })).sort((a, b) => a.time.localeCompare(b.time));

    return result;
};


export default function PowerChart({ data }: PowerChartProps) {
    // FIX: Ensure the data is transformed correctly before use
    const chartData = aggregateByTime(data);

    const isDataAvailable = chartData.length > 0;

    const maxPower = isDataAvailable ? Math.max(...chartData.map(d => d.total_power)) : 0;
    const yMax = Math.ceil((maxPower + 100) / 500) * 500; // Round up to the nearest 500 for a clean Y-axis

    return (
        <div className="bg-white/10 p-6 rounded-xl shadow-2xl backdrop-blur-sm h-full flex flex-col">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" /> Real-time Power Draw
            </h2>
            <p className="text-slate-400 mb-4">Total instantaneous power (Watts) over the last 24 hours.</p>

            {isDataAvailable ? (
                <div className='flex-1 min-h-[300px]'>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff30" />
                            <XAxis 
                                dataKey="time" 
                                stroke="#ffffff" 
                                // Use TickFormatter for cleaner X-Axis labels (e.g., show only every 4th label)
                                tickFormatter={(value, index) => index % 4 === 0 ? value : ''}
                            />
                            <YAxis 
                                stroke="#ffffff" 
                                domain={[0, yMax]}
                                label={{ value: 'Power (W)', angle: -90, position: 'insideLeft', fill: '#ffffff' }} 
                            />
                            <Tooltip 
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                                labelStyle={{ fontWeight: 'bold' }}
                                formatter={(value: number) => [`${value.toFixed(0)} W`, 'Power']}
                            />
                            {/* FIX: Ensure the Line component exists and the dataKey is set to 'total_power' */}
                            <Line 
                                type="monotone" 
                                dataKey="total_power" // MUST match the property in HourlyPower
                                stroke="#facc15" // Yellow color
                                strokeWidth={2}
                                dot={false} // Hide dots for a cleaner look
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                    No recent real-time power data available to display the line chart.
                </div>
            )}
        </div>
    );
}