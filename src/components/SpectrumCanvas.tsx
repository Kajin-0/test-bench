
import React, { useRef, useEffect, useState, useMemo } from 'react';

interface SpectrumCanvasProps {
  data: Float32Array;
  isLogLog: boolean;
}

export const SpectrumCanvas: React.FC<SpectrumCanvasProps> = React.memo(({ data, isLogLog }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverData, setHoverData] = useState<{ x: number, y: number, f: number, noise: number, total: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const getX = (f: number) => {
      if (isLogLog) {
        const val = Math.log10(Math.max(1, f));
        return padding.left + (val / 7) * chartWidth;
      } else {
        return padding.left + (f / 2000) * chartWidth;
      }
    };

    const getY = (v: number) => {
      if (isLogLog) {
        const val = Math.log10(Math.max(0.1, v));
        return padding.top + chartHeight - ((val + 1) / 4) * chartHeight;
      } else {
        return padding.top + chartHeight - (v / 1000) * chartHeight;
      }
    };

    // Clear
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Grid & Labels
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    
    const xTicks = isLogLog ? [1, 10, 100, 1000, 10000, 100000, 1000000, 10000000] : [0, 500, 1000, 1500, 2000];
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    xTicks.forEach(tick => {
      const x = getX(tick);
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, padding.top + chartHeight);
      let label = tick >= 1000000 ? tick/1000000 + 'M' : tick >= 1000 ? tick/1000 + 'k' : tick.toString();
      ctx.fillText(label, x, padding.top + chartHeight + 15);
    });

    const yTicks = isLogLog ? [0.1, 1, 10, 100, 1000] : [0, 250, 500, 750, 1000];
    ctx.textAlign = 'right';
    yTicks.forEach(tick => {
      const y = getY(tick);
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartWidth, y);
      ctx.fillText(tick.toString(), padding.left - 10, y + 3);
    });
    ctx.stroke();

    // Noise Floor (Red)
    ctx.beginPath();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < data.length; i += 3) {
      const x = getX(data[i]);
      const y = getY(data[i + 1]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Total Signal (Blue)
    ctx.beginPath();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    for (let i = 0; i < data.length; i += 3) {
      const x = getX(data[i]);
      const y = getY(data[i + 2]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Fill
    ctx.lineTo(getX(data[data.length - 3]), padding.top + chartHeight);
    ctx.lineTo(getX(data[0]), padding.top + chartHeight);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.1)';
    ctx.fill();

    // Titles
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'center';
    ctx.fillText('Frequency (Hz)', padding.left + chartWidth/2, height - 5);
    ctx.save();
    ctx.translate(15, padding.top + chartHeight/2);
    ctx.rotate(-Math.PI/2);
    ctx.fillText('Density (nV/√Hz)', 0, 0);
    ctx.restore();

    if (hoverData) {
      const x = getX(hoverData.f);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(x, padding.top); ctx.lineTo(x, padding.top + chartHeight);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(x, getY(hoverData.noise), 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.arc(x, getY(hoverData.total), 4, 0, Math.PI * 2); ctx.fill();
    }
  }, [data, isLogLog, hoverData]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;
    
    const padding = { top: 20, right: 20, bottom: 40, left: 60 };
    const chartWidth = canvas.width - padding.left - padding.right;

    if (mouseX < padding.left || mouseX > padding.left + chartWidth) {
      setHoverData(null);
      return;
    }

    // Find nearest data point
    let nearestIdx = 0;
    let minDist = Infinity;

    const getX = (f: number) => {
      if (isLogLog) {
        const logMin = Math.log10(1);
        const logMax = Math.log10(10000000);
        const val = Math.log10(Math.max(1, f));
        return padding.left + ((val - logMin) / (logMax - logMin)) * chartWidth;
      } else {
        return padding.left + (f / 2000) * chartWidth;
      }
    };

    for (let i = 0; i < data.length; i += 3) {
      const x = getX(data[i]);
      const dist = Math.abs(x - mouseX);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = i;
      }
    }

    setHoverData({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      f: data[nearestIdx],
      noise: data[nearestIdx + 1],
      total: data[nearestIdx + 2]
    });
  };

  return (
    <div className="w-full h-full bg-white rounded-lg overflow-hidden relative group">
      <canvas 
        ref={canvasRef} 
        width={1000} 
        height={500} 
        className="w-full h-full cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverData(null)}
      />
      {hoverData && (
        <div 
          className="absolute pointer-events-none bg-white/95 border border-slate-200 p-2 rounded shadow-xl text-[10px] font-mono z-50 flex flex-col gap-1 min-w-[140px]"
          style={{ 
            left: Math.min(hoverData.x + 15, (canvasRef.current?.clientWidth || 0) - 155), 
            top: Math.min(hoverData.y + 15, (canvasRef.current?.clientHeight || 0) - 80) 
          }}
        >
          <div className="font-bold border-b border-slate-100 pb-1 mb-1 text-slate-900">
            Freq: {hoverData.f >= 1000000 ? (hoverData.f/1000000).toFixed(2) + ' MHz' : hoverData.f >= 1000 ? (hoverData.f/1000).toFixed(2) + ' kHz' : hoverData.f.toFixed(1) + ' Hz'}
          </div>
          <div className="flex justify-between items-center text-red-600">
            <span>Noise:</span>
            <span className="font-bold">{hoverData.noise.toFixed(2)} nV/√Hz</span>
          </div>
          <div className="flex justify-between items-center text-blue-600">
            <span>Total:</span>
            <span className="font-bold">{hoverData.total.toFixed(2)} nV/√Hz</span>
          </div>
        </div>
      )}
    </div>
  );
});
