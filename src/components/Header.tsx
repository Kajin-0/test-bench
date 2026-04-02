import React from 'react';
import { Waves, Activity, Zap } from 'lucide-react';
import { cn } from '../lib/utils';

interface HeaderProps {
  activeTab: "scope" | "spectrum" | "iv";
  setActiveTab: (tab: "scope" | "spectrum" | "iv") => void;
}

export const Header: React.FC<HeaderProps> = React.memo(({ activeTab, setActiveTab }) => (
  <header className="h-12 border-b border-slate-200 bg-white flex items-center px-4 gap-6 shadow-sm z-10">
    <button
      onClick={() => setActiveTab("spectrum")}
      className={cn(
        "h-full px-2 flex items-center gap-2 text-xs font-semibold transition-all border-b-2",
        activeTab === "spectrum" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-900"
      )}
    >
      <Waves className="w-4 h-4" />
      Spectrum Analyzer
    </button>
    <button
      onClick={() => setActiveTab("scope")}
      className={cn(
        "h-full px-2 flex items-center gap-2 text-xs font-semibold transition-all border-b-2",
        activeTab === "scope" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-900"
      )}
    >
      <Activity className="w-4 h-4" />
      Oscilloscope
    </button>
    <button
      onClick={() => setActiveTab("iv")}
      className={cn(
        "h-full px-2 flex items-center gap-2 text-xs font-semibold transition-all border-b-2",
        activeTab === "iv" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-900"
      )}
    >
      <Zap className="w-4 h-4" />
      I-V Characteristics
    </button>
  </header>
));
