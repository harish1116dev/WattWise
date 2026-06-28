// src/components/ApplianceCard.tsx

import { Lightbulb, Fan, WashingMachine, Refrigerator, Video as Tv, Utensils, Zap, Coffee, Microwave, Snowflake, Plug, Sun, Droplet, Server as LucideIconComponent } from 'lucide-react';
import { ApplianceUsage } from '../lib/supabase';

interface ApplianceCardProps {
  data: ApplianceUsage;
  icon: string; // Retained for interface compatibility but its value is the appliance name
}

// Mapping all known/potential appliance names (lowercased) to Lucide icons
// FIX: Replaced 'Drip' with 'Droplet' for compatibility.
const iconMap: Record<string, typeof LucideIconComponent> = {
  light: Lightbulb,
  fan: Fan,
  'washing machine': WashingMachine,
  refrigerator: Refrigerator,
  // NEW APPLIANCES MAPPING
  'water heater': Zap, 
  'toaster': Sun, // Sun for heating element
  'tv': Tv,
  'air conditioner': Snowflake,
  'dishwasher': Utensils,
  'tumble dryer': Plug, 
  'microwave': Microwave,
  'coffee maker': Coffee,
  'laptop charger': Plug, 
  'iron': Zap, 
  'kettle': Zap, 
  'pump': Droplet, // Droplet used for water pump
};

export default function ApplianceCard({ data, icon }: ApplianceCardProps) {
  // Use the appliance name from the data, converted to lowercase, for a reliable lookup.
  const iconKey = data.appliance_name.toLowerCase();
  // Fallback to Plug icon if a specific icon is not found in the map.
  const IconComponent = iconMap[iconKey] || Plug; 
  const isOn = data.status.toLowerCase() === 'on';

  return (
    <div className="relative group animate-fadeIn">
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/30 via-blue-500/20 to-purple-600/30 rounded-2xl blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-300 animate-gradient-shift" />
      <div className="relative backdrop-blur-xl bg-gradient-to-br from-slate-800/40 to-slate-900/40 border border-cyan-500/20 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/40 group-hover:animate-glow-pulse">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl ${isOn ? 'bg-gradient-to-br from-green-400 to-emerald-500 animate-glow-pulse' : 'bg-gradient-to-br from-red-400 to-pink-500'} shadow-lg transition-all duration-300`}>
              <IconComponent className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{data.appliance_name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${isOn ? 'bg-green-400 animate-pulse-ring' : 'bg-red-400'}`} />
                <span className={`text-sm font-medium ${isOn ? 'text-green-300' : 'text-red-300'}`}>
                  {data.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-1">Voltage</p>
            <p className="text-lg font-bold text-white">{data.voltage.toFixed(1)} V</p>
          </div>
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-1">Current</p>
            <p className="text-lg font-bold text-white">{data.current.toFixed(2)} A</p>
          </div>
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-1">Power</p>
            <p className="text-lg font-bold text-yellow-400">{data.power.toFixed(1)} W</p>
          </div>
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-1">Energy Today</p>
            {/* FIX: Using data.Units_today */}
            <p className="text-lg font-bold text-green-400">{data.Units_today.toFixed(2)} kWh</p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-400">Hours Today</span>
            <span className="text-sm font-semibold text-white">{data.hours_today.toFixed(1)} hrs</span>
          </div>
        </div>
      </div>
    </div>
  );
}