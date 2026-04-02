import React from 'react';

interface FooterProps {
  isUncovered: boolean;
  isChopperOn: boolean;
}

export const Footer: React.FC<FooterProps> = React.memo(({ isUncovered, isChopperOn }) => (
  <footer className="h-20 border-t border-slate-200 bg-slate-50/50 p-4 grid grid-cols-3 gap-4">
    <div className="flex flex-col justify-center">
      <div className="text-[9px] text-slate-400 uppercase font-bold tracking-tighter mb-1">Noise Components</div>
      <div className="flex gap-3">
        <span className="text-[9px] text-red-500 flex items-center gap-1 font-medium">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500" /> 1/f Noise
        </span>
        <span className="text-[9px] text-amber-600 flex items-center gap-1 font-medium">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-600" /> GR Noise
        </span>
        <span className="text-[9px] text-slate-500 flex items-center gap-1 font-medium">
          <div className="w-1.5 h-1.5 rounded-full bg-slate-500" /> Johnson
        </span>
      </div>
    </div>
    <div className="flex flex-col justify-center border-l border-slate-200/50 pl-4">
      <div className="text-[9px] text-slate-400 uppercase font-bold tracking-tighter mb-1">Detection Status</div>
      <div className="text-xs font-mono font-bold">
        {isUncovered ? (
          <span className="text-emerald-700">PHOTONS DETECTED - {isChopperOn ? "MODULATED" : "DC"}</span>
        ) : (
          <span className="text-slate-400">DARK STATE - THERMAL NOISE DOMINANT</span>
        )}
      </div>
    </div>
    <div className="flex flex-col justify-center border-l border-slate-200/50 pl-4">
      <div className="text-[9px] text-slate-400 uppercase font-bold tracking-tighter mb-1">System Health</div>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[9px] font-mono text-emerald-700 font-bold uppercase">Lock-in Synchronized</span>
      </div>
    </div>
  </footer>
));
