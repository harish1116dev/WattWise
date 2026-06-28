// src/lib/supabase.ts

import { createClient } from '@supabase/supabase-js';

// Use hardcoded values from .env as fallback if environment variables aren't loading
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://gxbbdrygkwxdhhgfwalb.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd4YmJkcnlna3d4ZGhoZ2Z3YWxiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyOTI3NzMsImV4cCI6MjA3NDg2ODc3M30.A_8UlFJft-BwMj6t2s_VVBNWjL2maWZLPUp1ytjOJiQ";

// Log to help with debugging
console.log("Supabase URL:", supabaseUrl);
console.log("Supabase Key exists:", !!supabaseAnonKey);

// FIX: Export supabase for use in all components
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ApplianceUsage {
  id: number;
  appliance_name: string;
  status: string;
  voltage: number;
  current: number;
  power: number;
  // CRITICAL FIX: Matches the exact PascalCase name from the SQL schema
  Units_today: number; 
  hours_today: number;
  log_date: string;
  created_at: string;
}

// FIX: Export DailyEnergy for use in AdvancedCharts.tsx
export interface DailyEnergy {
  date: string; // The log_date, e.g., "2025-10-06"
  // FIX: Renamed property to accurately reflect the aggregated metric (kWh)
  energy_sum_kwh: number; // The sum of Units_today (kWh) recorded for that day
}

/**
 * Fetches and aggregates ENERGY USAGE data between a start and end date (DAILY AGGREGATION).
 * This data is used to plot the historical line chart.
 */
export async function fetchHistoricalData(startDate: string, endDate: string): Promise<DailyEnergy[] | null> {
    console.log(`Fetching historical data from ${startDate} to ${endDate}`);
    
    // We fetch ALL columns within the range and aggregate on the client-side,
    // as Supabase RLS policies might not allow complex SQL aggregates.
    const { data, error } = await supabase
        .from('appliance_usage')
        .select('log_date, Units_today, created_at, appliance_name') 
        .gte('log_date', startDate)
        .lte('log_date', endDate)
        ;

    if (error) {
        console.error("Historical Data Supabase error:", error);
        return null;
    }

    if (!data || data.length === 0) {
        return [];
    }
    
    const sortedData = data.sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    
    const latestDailyApplianceUsage = new Map<string, number>(); 
    sortedData.forEach(item => {
        const key = `${item.log_date}-${item.appliance_name}`;
        latestDailyApplianceUsage.set(key, item.Units_today);
    });

    const dailyTotalEnergy = new Map<string, number>(); 
    for (const [key, units] of latestDailyApplianceUsage.entries()) {
        const dayKey = key.split('-')[0];
        const currentSum = dailyTotalEnergy.get(dayKey) || 0;
        dailyTotalEnergy.set(dayKey, currentSum + units);
    }
    
    const result: DailyEnergy[] = Array.from(dailyTotalEnergy.entries())
        .map(([date, energy_sum_kwh]) => ({
            date,
            energy_sum_kwh: parseFloat(energy_sum_kwh.toFixed(2))
        }))
        .sort((a, b) => a.date.localeCompare(b.date)); 

    return result;
}

// --- NEW FUNCTIONS FOR PREDICTION BASIS DATA (Past Period Totals) ---

/**
 * MOCK: Simulates fetching the total energy usage for the last 4 full weeks.
 * This is the correct basis for predicting NEXT WEEK's usage.
 */
export async function fetchWeeklySummaries(): Promise<DailyEnergy[] | null> {
    await new Promise(resolve => setTimeout(resolve, 300)); // Simulate API delay
    
    // Mock data: Total kWh used in the last 4 weeks
    const mockData: DailyEnergy[] = [
        { date: '2025-10-06', energy_sum_kwh: 12.5 }, // Week 1 Total
        { date: '2025-10-13', energy_sum_kwh: 14.1 }, // Week 2 Total
        { date: '2025-10-20', energy_sum_kwh: 11.9 }, // Week 3 Total
        { date: '2025-10-27', energy_sum_kwh: 15.3 }, // Week 4 Total
    ];
    
    return mockData;
}

/**
 * MOCK: Simulates fetching the total energy usage for the last 4 full months.
 * This is the correct basis for predicting NEXT MONTH's usage.
 */
export async function fetchMonthlySummaries(): Promise<DailyEnergy[] | null> {
    await new Promise(resolve => setTimeout(resolve, 300)); // Simulate API delay
    
    // Mock data: Total kWh used in the last 4 months
    const mockData: DailyEnergy[] = [
        { date: '2025-07-01', energy_sum_kwh: 75.8 }, // Month 1 Total
        { date: '2025-08-01', energy_sum_kwh: 68.4 }, // Month 2 Total
        { date: '2025-09-01', energy_sum_kwh: 81.2 }, // Month 3 Total
        { date: '2025-10-01', energy_sum_kwh: 79.5 }, // Month 4 Total
    ];
    
    return mockData;
}