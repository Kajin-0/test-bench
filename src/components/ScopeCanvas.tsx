
import React, { useRef, useEffect, useMemo } from 'react';

interface ScopeCanvasProps {
  data: Float32Array;
  vRms: number;
}

export const ScopeCanvas: React.FC<ScopeCanvasProps> = React.memo(({ data, vRms }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scaleRef = useRef(100);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // 1. Auto-Scale
    let maxAbsV = 0;
    for (let i = 1; i < data.length; i += 2) {
      const absV = Math.abs(data[i]);
      if (absV > maxAbsV) maxAbsV = absV;
    }
    const targetScale = Math.max(20, maxAbsV * 1.2);
    scaleRef.current += (targetScale - scaleRef.current) * 0.1;
    const vMax = scaleRef.current;

    // Clear
    ctx.fillStyle = '#0f172a'; 
    ctx.fillRect(0, 0, width, height);

    // 2. Grid
    ctx.strokeStyle = '#1e293b'; 
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const x = (i * width) / 10;
      ctx.moveTo(x, 0); ctx.lineTo(x, height);
    }
    for (let i = 0; i <= 8; i++) {
      const y = (i * height) / 8;
      ctx.moveTo(0, y); ctx.lineTo(width, y);
    }
    ctx.stroke();

    // 3. Axes
    ctx.strokeStyle = '#334155'; 
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2);
    ctx.moveTo(width / 2, 0); ctx.lineTo(width / 2, height);
    ctx.stroke();

    // 4. Waveform
    if (data.length > 2) {
      ctx.strokeStyle = '#22d3ee'; 
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      const tStart = data[0];
      const tEnd = data[data.length - 2];
      const xScale = width / (tEnd - tStart);
      const yScale = height / (2 * vMax);

      for (let i = 0; i < data.length; i += 2) {
        const x = (data[i] - tStart) * xScale;
        const y = height / 2 - data[i + 1] * yScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#22d3ee';
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // 5. Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(`${((vMax * 2) / 8).toFixed(1)} µV/div`, 10, 20);
    const tPerDiv = (data[data.length - 2] - data[0]) / 10;
    ctx.fillText(`${(tPerDiv * 1000).toFixed(0)} µs/div`, 10, 35);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`Vrms: ${(vRms * 1e6).toFixed(2)} µV`, width - 100, 20);
  }, [data, vRms]);

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#1e293b] rounded-lg overflow-hidden border-4 border-[#334155] shadow-inner">
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={400} 
        className="w-full h-full object-contain"
      />
    </div>
  );
});
