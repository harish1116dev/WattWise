import { Power } from 'lucide-react';
import { ApplianceConfig, LogEntry } from '../types/appliance';
import { useApplianceState } from '../hooks/useApplianceState';

interface ApplianceCardProps {
  config: ApplianceConfig;
}

const getLogColor = (log: LogEntry) => {
  switch (log.status) {
    case 'ON':
      return 'text-green-600';
    case 'OFF':
      return 'text-red-600';
    case 'CYCLE_CHANGE':
      return 'text-blue-600'; // Neutral/Progress color
    default:
      return 'text-gray-600';
  }
};

export const ApplianceCard = ({ config }: ApplianceCardProps) => {
  // Destructure the new loading state
  const { state, logs, toggleStatus, isInitialLoading } = useApplianceState(config);

  // Display a loading spinner while fetching initial usage data
  if (isInitialLoading) {
    return (
      <div className="group relative bg-white/80 backdrop-blur-lg rounded-2xl p-6 shadow-xl border border-gray-200/50 min-h-[300px] flex items-center justify-center">
        <div className="flex flex-col items-center">
          <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4 text-sm text-gray-600">Loading daily data...</p>
        </div>
      </div>
    );
  }


  return (
    <div className="group relative bg-white/80 backdrop-blur-lg rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-200/50 hover:scale-[1.02]">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-purple-50/50 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="text-5xl">{config.icon}</span>
            <div>
              <h3 className="text-xl font-bold text-gray-800">{state.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${state.status === 'ON' ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                <span className={`text-sm font-semibold ${state.status === 'ON' ? 'text-green-600' : 'text-red-600'}`}>
                  {state.status}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={toggleStatus}
            className={`p-3 rounded-xl transition-all duration-300 transform hover:scale-110 ${
              state.status === 'ON'
                ? 'bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/50'
                : 'bg-gray-300 hover:bg-gray-400 shadow-lg shadow-gray-400/50'
            }`}
          >
            <Power className={`w-6 h-6 ${state.status === 'ON' ? 'text-white' : 'text-gray-600'}`} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3">
            <p className="text-xs text-blue-600 font-medium mb-1">Voltage</p>
            {/* Added toFixed(2) for consistency */}
            <p className="text-xl font-bold text-blue-900">{state.voltage.toFixed(2)}<span className="text-sm ml-1">V</span></p>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-3">
            <p className="text-xs text-amber-600 font-medium mb-1">Current</p>
            {/* Added toFixed(2) for consistency */}
            <p className="text-xl font-bold text-amber-900">{state.current.toFixed(2)}<span className="text-sm ml-1">A</span></p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-3">
            <p className="text-xs text-purple-600 font-medium mb-1">Power</p>
            {/* Added toFixed(2) for consistency */}
            <p className="text-xl font-bold text-purple-900">{state.power.toFixed(2)}<span className="text-sm ml-1">W</span></p>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-3">
            <p className="text-xs text-red-600 font-medium mb-1">Units Today</p>
            <p className="text-xl font-bold text-red-900">{state.units_today.toFixed(3)}<span className="text-sm ml-1">kWh</span></p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-3">
          <p className="text-xs text-slate-600 font-medium mb-1">Hours Today</p>
          <p className="text-lg font-bold text-slate-900">{state.hours_today.toFixed(2)} hrs</p>
        </div>

        {logs.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">Recent Activity</h4>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {logs.map((log, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-xs bg-white/50 rounded-lg px-3 py-2"
                >
                  <span className={`font-medium ${getLogColor(log)}`}>
                    {log.cycleName || log.status}
                  </span>
                  {/* Added toFixed(2) for consistency */}
                  <span className="font-semibold text-gray-700">{log.power.toFixed(2)}W</span>
                  <span className="text-gray-500">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};