import { Zap, Home, BarChart3, Sparkles } from 'lucide-react'; // Changed Lightbulb to Sparkles

interface SidebarProps {
    onAIInsightsClick: (e: React.MouseEvent) => void;
}

export default function Sidebar({ onAIInsightsClick }: SidebarProps) {
  return (
    <aside className="hidden lg:flex w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white p-6 flex-col shadow-2xl border-r border-cyan-500/10">
      <div className="flex items-center gap-3 mb-8 p-3 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-xl border border-cyan-500/30 animate-fadeIn">
        <div className="p-2 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg shadow-lg animate-glow-pulse">
          <Zap className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">Smart Watt</h1>
          <p className="text-xs text-cyan-400/70 font-semibold">Energy Dashboard</p>
        </div>
      </div>

      <nav className="flex-1 space-y-2">
        {/* FIX: Updated hrefs to point to section IDs and added scroll-smooth utility class */}
        <a href="#overview" className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 rounded-lg hover:from-cyan-500/30 hover:to-blue-500/30 hover:border-cyan-500/50 transition-all duration-300 card-hover-lift">
          <Home className="w-5 h-5" />
          <span>Overview</span>
        </a>
        <a href="#analytics" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-700/50 hover:border border-slate-600/30 transition-all duration-300 card-hover-lift">
          <BarChart3 className="w-5 h-5" />
          <span>Analytics</span>
        </a>
        {/* Updated AI Insights link to use the new handler */}
        <a 
          href="#ai-insights" 
          onClick={onAIInsightsClick}
          className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-pink-500/20 hover:border border-pink-500/30 transition-all duration-300 cursor-pointer card-hover-lift"
        >
          <Sparkles className="w-5 h-5" />
          <span>AI Insights</span>
        </a>
      </nav>

      <div className="mt-auto pt-6 border-t border-slate-700/50 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 -mx-6 px-6 py-4 rounded-b-lg">
        <p className="text-xs text-cyan-400/70 font-semibold">Smart Watt v1.0</p>
      </div>
    </aside>
  );
}