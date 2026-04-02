import React, { useState, useMemo, useEffect, useRef } from "react";
import { Zap, BarChart3, Activity, RotateCw } from "lucide-react";
import { cn } from "./lib/utils";
import { BURNOUT_VOLTAGE } from "./constants";
import { SpectrumCanvas } from "./components/SpectrumCanvas";
import { ScopeCanvas } from "./components/ScopeCanvas";
import { IvCanvas } from "./components/IvCanvas";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";

// Import worker
// @ts-ignore
import PhysicsWorker from './physics.worker?worker';

type Tab = "scope" | "spectrum" | "iv";

export default function App() {
  const [bias, setBias] = useState(0.0);
  const [temp, setTemp] = useState(300);
  const [isUncovered, setIsUncovered] = useState(false);
  const [isChopperOn, setIsChopperOn] = useState(false);
  const [isPreampOn, setIsPreampOn] = useState(false);
  const [preampGain, setPreampGain] = useState(10);
  const [isGrounded, setIsGrounded] = useState(false);
  const [chopperFreq, setChopperFreq] = useState(400);
  const [activeTab, setActiveTab] = useState<Tab>("spectrum");
  const [isLogLog, setIsLogLog] = useState(false);
  const [time, setTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isBurnedOut, setIsBurnedOut] = useState(false);

  // Worker results state
  const [results, setResults] = useState<any>({
    darkCurrent: 0,
    photoCurrent: 0,
    totalCurrent: 0,
    spectrumData: new Float32Array(0),
    scopeData: new Float32Array(0),
    vRms: 0,
    ivData: new Float32Array(0)
  });

  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    workerRef.current = new PhysicsWorker();
    workerRef.current.onmessage = (e) => {
      if (e.data.type === 'CALCULATION_RESULT') {
        setResults((prev: any) => ({
          ...prev,
          ...e.data.payload,
          ...(e.data.payload.physics || {})
        }));
      }
    };
    return () => workerRef.current?.terminate();
  }, []);

  // Trigger calculation when inputs change (Throttled)
  const throttleRef = useRef<number | null>(null);
  useEffect(() => {
    if (throttleRef.current) cancelAnimationFrame(throttleRef.current);
    
    throttleRef.current = requestAnimationFrame(() => {
      workerRef.current?.postMessage({
        type: 'CALCULATE_ALL',
        payload: { bias, temp, isUncovered, isChopperOn, isGrounded, chopperFreq, isLogLog, isBurnedOut, time, isPreampOn, preampGain }
      });
    });
  }, [bias, temp, isUncovered, isChopperOn, isGrounded, chopperFreq, isLogLog, isBurnedOut, time, isPreampOn, preampGain]);

  // Animation loop for the scope
  useEffect(() => {
    if (isBurnedOut || isPaused) return;
    const interval = setInterval(() => {
      setTime((t) => (t + 0.002) % 1);
    }, 60);
    return () => clearInterval(interval);
  }, [isBurnedOut, isPaused]);

  // Check for burnout
  useEffect(() => {
    if (bias > BURNOUT_VOLTAGE) {
      setIsBurnedOut(true);
    }
  }, [bias]);

  const { darkCurrent, photoCurrent, totalCurrent, spectrumData, scopeData, vRms, ivData } = results;

  return (
    <div className="flex h-screen w-full bg-[#f0f2f5] text-[#333] font-sans overflow-hidden">
      <Sidebar 
        bias={bias} setBias={setBias}
        temp={temp} setTemp={setTemp}
        isUncovered={isUncovered} setIsUncovered={setIsUncovered}
        isChopperOn={isChopperOn} setIsChopperOn={setIsChopperOn}
        chopperFreq={chopperFreq} setChopperFreq={setChopperFreq}
        isPreampOn={isPreampOn} setIsPreampOn={setIsPreampOn}
        preampGain={preampGain} setPreampGain={setPreampGain}
        darkCurrent={darkCurrent} photoCurrent={photoCurrent} vRms={vRms}
      />

      <main className="flex-1 flex flex-col bg-white">
        <Header activeTab={activeTab} setActiveTab={setActiveTab} />

        <div className="flex-1 p-6 relative flex flex-col">
          <div className="absolute top-8 right-8 z-10 flex gap-2">
             {activeTab === "spectrum" && (
               <button 
                 onClick={() => setIsLogLog(!isLogLog)}
                 className={cn(
                   "px-3 py-1 border rounded text-[10px] font-bold flex items-center gap-2 transition-all shadow-sm",
                   isLogLog ? "bg-[#2563eb] border-[#2563eb] text-white" : "bg-white border-[#d1d5db] text-[#374151] hover:bg-[#f9fafb]"
                 )}
               >
                 <BarChart3 className="w-3 h-3" />
                 {isLogLog ? "Log-Log Scale" : "Linear Scale"}
               </button>
             )}
             <button 
               onClick={() => setIsGrounded(!isGrounded)}
               className={cn(
                 "px-3 py-1 border rounded text-[10px] font-bold flex items-center gap-2 transition-all shadow-sm",
                 isGrounded ? "bg-emerald-100 border-emerald-200 text-emerald-700" : "bg-red-100 border-red-200 text-red-700 animate-pulse"
               )}
             >
               <Zap className={cn("w-3 h-3", !isGrounded && "fill-current")} />
               {isGrounded ? "Grounded" : "Ungrounded (Hum)"}
             </button>
             <div className="px-3 py-1 bg-white border border-[#e5e7eb] rounded text-[10px] font-mono flex items-center gap-2 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-[#2563eb]" />
                Signal
             </div>
             <div className="px-3 py-1 bg-white border border-[#e5e7eb] rounded text-[10px] font-mono flex items-center gap-2 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-[#ef4444]" />
                Noise Floor
             </div>
          </div>

          <div className="flex-1 bg-white rounded-xl border border-[#e5e7eb] p-4 shadow-sm mt-6">
            {activeTab === "spectrum" && (
              <SpectrumCanvas data={spectrumData} isLogLog={isLogLog} />
            )}

            {activeTab === "scope" && (
              <div className="w-full h-full relative">
                <div className="absolute top-2 left-12 z-10 flex gap-2">
                  <button 
                    onClick={() => setIsPaused(!isPaused)}
                    className="bg-white/80 hover:bg-white px-2 py-1 rounded border border-[#e5e7eb] shadow-sm text-[10px] font-bold flex items-center gap-1 transition-colors"
                  >
                    {isPaused ? <Activity className="w-3 h-3 text-green-500" /> : <div className="w-3 h-3 border-2 border-[#2563eb] rounded-sm" />}
                    {isPaused ? "RESUME" : "PAUSE"}
                  </button>
                </div>
                <ScopeCanvas data={scopeData} vRms={vRms} />
              </div>
            )}

            {activeTab === "iv" && (
              <IvCanvas data={ivData} currentBias={bias} />
            )}
          </div>

          {isBurnedOut && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-50 flex items-center justify-center">
              <div className="bg-white border-2 border-red-500 p-6 rounded-xl shadow-2xl max-w-xs text-center space-y-4">
                <Zap className="w-12 h-12 text-red-500 mx-auto animate-pulse" />
                <h3 className="text-lg font-bold text-red-600">Detector Burnout!</h3>
                <p className="text-xs text-gray-600">
                  Bias voltage exceeded safe limits (3.5V). The MCT element has been permanently damaged.
                </p>
                <button
                  onClick={() => {
                    setIsBurnedOut(false);
                    setBias(1.0);
                  }}
                  className="w-full py-2 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
                >
                  <RotateCw className="w-4 h-4" />
                  Replace Detector
                </button>
              </div>
            </div>
          )}
        </div>

        <Footer isUncovered={isUncovered} isChopperOn={isChopperOn} />
      </main>
    </div>
  );
}
