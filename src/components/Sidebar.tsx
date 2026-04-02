import React from 'react';
import { Settings, Zap, RotateCw, Cpu, Waves, Eye, EyeOff, Activity } from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  bias: number;
  setBias: (val: number) => void;
  temp: number;
  setTemp: (val: number) => void;
  isUncovered: boolean;
  setIsUncovered: (val: boolean) => void;
  isChopperOn: boolean;
  setIsChopperOn: (val: boolean) => void;
  chopperFreq: number;
  setChopperFreq: (val: number) => void;
  isPreampOn: boolean;
  setIsPreampOn: (val: boolean) => void;
  preampGain: number;
  setPreampGain: (val: number) => void;
  darkCurrent: number;
  photoCurrent: number;
  vRms: number;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({ 
  bias, setBias, 
  temp, setTemp, 
  isUncovered, setIsUncovered, 
  isChopperOn, setIsChopperOn, 
  chopperFreq, setChopperFreq,
  isPreampOn, setIsPreampOn,
  preampGain, setPreampGain,
  darkCurrent, photoCurrent, vRms
}) => {

  const handleManualInput = (setter: (val: any) => void, val: string, min: number, max: number, isInt = false) => {
    let num = isInt ? parseInt(val) : parseFloat(val);
    if (isNaN(num)) return;
    num = Math.max(min, Math.min(max, num));
    setter(num);
  };

  return (
    <aside className="w-72 border-r border-slate-200 bg-white flex flex-col shadow-sm">
      <div className="p-4 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
        <Cpu className="w-5 h-5 text-blue-600" />
        <h1 className="font-mono font-bold text-sm tracking-wider uppercase text-slate-900">MCT-SIM V1.2</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">
        {/* Section 1: Detector */}
        <section>
          <div className="flex items-center gap-2 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <Settings className="w-3 h-3" />
            Detector
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-medium text-slate-700">
                <span>Bias Voltage</span>
                <input 
                  type="number" 
                  value={bias} 
                  step="0.1"
                  min="0"
                  max="5"
                  onChange={(e) => handleManualInput(setBias, e.target.value, 0, 5)}
                  className="w-16 text-right font-mono text-blue-600 bg-slate-50 border-none p-0.5 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="0.01"
                value={bias}
                onChange={(e) => setBias(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-medium text-slate-700">
                <span>Temperature</span>
                <div className="flex items-center gap-1">
                  <input 
                    type="number" 
                    value={temp} 
                    min="4"
                    max="300"
                    onChange={(e) => handleManualInput(setTemp, e.target.value, 4, 300, true)}
                    className="w-12 text-right font-mono text-blue-600 bg-slate-50 border-none p-0.5 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">K</span>
                </div>
              </div>
              <input
                type="range"
                min="4"
                max="300"
                step="1"
                value={temp}
                onChange={(e) => setTemp(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Optical */}
        <section>
          <div className="flex items-center gap-2 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <RotateCw className="w-3 h-3" />
            Optical
          </div>
          <div className="space-y-4">
            <button
              onClick={() => setIsUncovered(!isUncovered)}
              className={cn(
                "w-full p-2.5 rounded flex items-center justify-between text-xs transition-all border font-medium",
                isUncovered 
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              )}
            >
              <span className="flex items-center gap-2">
                {isUncovered ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                BB Cover
              </span>
              <span className="font-bold uppercase text-[9px]">
                {isUncovered ? "Open" : "Closed"}
              </span>
            </button>

            <div className="p-3 bg-slate-50/50 rounded border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-2 text-slate-700">
                  <Activity className="w-4 h-4 text-blue-600" />
                  Chopper
                </span>
                <input
                  type="checkbox"
                  checked={isChopperOn}
                  onChange={(e) => setIsChopperOn(e.target.checked)}
                  className="w-3.5 h-3.5 accent-blue-600"
                />
              </div>
              {isChopperOn && (
                <div className="space-y-2 pt-2 border-t border-slate-200/50">
                  <div className="flex justify-between items-center text-[10px] font-medium text-slate-500">
                    <span>Frequency</span>
                    <div className="flex items-center gap-1">
                      <input 
                        type="number" 
                        value={chopperFreq} 
                        min="10"
                        max="1000"
                        onChange={(e) => handleManualInput(setChopperFreq, e.target.value, 10, 1000, true)}
                        className="w-12 text-right font-mono text-blue-600 bg-white border-none p-0.5 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                      <span>Hz</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="1000"
                    step="10"
                    value={chopperFreq}
                    onChange={(e) => setChopperFreq(parseInt(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Signal */}
        <section>
          <div className="flex items-center gap-2 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <Zap className="w-3 h-3" />
            Signal
          </div>
          <div className="p-3 bg-slate-50/50 rounded border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium flex items-center gap-2 text-slate-700">
                <Waves className="w-4 h-4 text-blue-600" />
                Preamp
              </span>
              <input
                type="checkbox"
                checked={isPreampOn}
                onChange={(e) => setIsPreampOn(e.target.checked)}
                className="w-3.5 h-3.5 accent-blue-600"
              />
            </div>
            {isPreampOn && (
              <div className="space-y-2 pt-2 border-t border-slate-200/50">
                <div className="flex justify-between items-center text-[10px] font-medium text-slate-500">
                  <span>Gain</span>
                  <div className="flex items-center gap-1">
                    <input 
                      type="number" 
                      value={preampGain} 
                      min="1"
                      max="100"
                      onChange={(e) => handleManualInput(setPreampGain, e.target.value, 1, 100, true)}
                      className="w-10 text-right font-mono text-blue-600 bg-white border-none p-0.5 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                    <span>x</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  step="1"
                  value={preampGain}
                  onChange={(e) => setPreampGain(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Telemetry */}
        <section className="pt-4 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-slate-50 rounded border border-slate-100">
              <div className="text-[9px] text-slate-400 uppercase font-bold mb-1">Dark Current</div>
              <div className="text-xs font-mono font-bold text-slate-700">{(darkCurrent * 1000).toFixed(3)} mA</div>
            </div>
            <div className="p-2 bg-slate-50 rounded border border-slate-100">
              <div className="text-[9px] text-slate-400 uppercase font-bold mb-1">Photo Current</div>
              <div className="text-xs font-mono font-bold text-emerald-600">{(photoCurrent * 1e6).toFixed(2)} µA</div>
            </div>
            <div className="p-2 bg-slate-50 rounded border border-slate-100 col-span-2">
              <div className="text-[9px] text-slate-400 uppercase font-bold mb-1">RMS Voltage</div>
              <div className="text-xs font-mono font-bold text-blue-600">{(vRms * 1e6).toFixed(2)} µV</div>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
});
