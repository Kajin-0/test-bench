import React, { useRef, useEffect, useState, useMemo } from 'react';

interface IvCanvasProps {
  data: Float32Array;
  currentBias: number;
}

export const IvCanvas: React.FC<IvCanvasProps> = React.memo(({ data, currentBias }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverData, setHoverData] = useState<{ x: number, y: number, v: number, i: number, signal: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = { top: 20, right: 60, bottom: 40, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Scaling
    let maxI = 1.5;
    for (let i = 1; i < data.length; i += 3) {
      if (data[i] !== -1 && data[i] > maxI) maxI = data[i];
    }
    const chartMaxI = maxI > 10 ? Math.ceil(maxI / 10) * 10 : Math.ceil(maxI * 2) / 2;
    
    const getX = (v: number) => padding.left + (v / 5) * chartWidth;
    const getY = (i: number) => padding.top + chartHeight - (i / chartMaxI) * chartHeight;

    // Clear
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let v = 0; v <= 5; v += 1) {
      const x = getX(v);
      ctx.moveTo(x, padding.top); ctx.lineTo(x, padding.top + chartHeight);
      ctx.fillStyle = '#9ca3af'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(v + 'V', x, padding.top + chartHeight + 15);
    }
    const step = chartMaxI / 5;
    for (let i = 0; i <= chartMaxI; i += step) {
      const y = getY(i);
      ctx.moveTo(padding.left, y); ctx.lineTo(padding.left + chartWidth, y);
      ctx.fillStyle = '#9ca3af'; ctx.textAlign = 'right';
      ctx.fillText(i.toFixed(i < 1 ? 2 : 1) + ' mA', padding.left - 10, y + 3);
    }
    ctx.stroke();

    // Total Current (Blue)
    ctx.beginPath();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    let first = true;
    for (let i = 0; i < data.length; i += 3) {
      const v = data[i];
      const iTotal = data[i + 1];
      if (iTotal === -1) continue;
      const x = getX(v);
      const y = getY(iTotal);
      if (first) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      first = false;
    }
    ctx.stroke();

    // Operating Point
    const opX = getX(currentBias);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(opX, padding.top); ctx.lineTo(opX, padding.top + chartHeight); ctx.stroke();
    ctx.setLineDash([]);

    // Titles
    ctx.fillStyle = '#6b7280'; ctx.textAlign = 'center';
    ctx.fillText('Bias Voltage (V)', padding.left + chartWidth/2, height - 5);
    ctx.save(); ctx.translate(15, padding.top + chartHeight/2); ctx.rotate(-Math.PI/2); ctx.fillText('Current (mA)', 0, 0); ctx.restore();

    // Legend
    ctx.textAlign = 'left'; ctx.fillStyle = '#2563eb'; ctx.fillRect(width - 80, padding.top, 10, 10);
    ctx.fillStyle = '#6b7280'; ctx.fillText('Total', width - 65, padding.top + 9);
    if (hoverData) {
      const x = getX(hoverData.v);
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.arc(x, getY(hoverData.i), 4, 0, Math.PI * 2); ctx.fill();
    }
  }, [data, currentBias, hoverData]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;
    
    const padding = { top: 20, right: 60, bottom: 40, left: 60 };
    const chartWidth = canvas.width - padding.left - padding.right;

    if (mouseX < padding.left || mouseX > padding.left + chartWidth) {
      setHoverData(null);
      return;
    }

    let nearestIdx = 0;
    let minDist = Infinity;

    for (let i = 0; i < data.length; i += 3) {
      const x = padding.left + (data[i] / 5) * chartWidth;
      const dist = Math.abs(x - mouseX);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = i;
      }
    }

    if (data[nearestIdx + 1] === -1) {
      setHoverData(null);
      return;
    }

    setHoverData({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      v: data[nearestIdx],
      i: data[nearestIdx + 1],
      signal: data[nearestIdx + 2]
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
          className="absolute pointer-events-none bg-white/95 border border-slate-200 p-2 rounded shadow-xl text-[10px] font-mono z-50 flex flex-col gap-1 min-w-[120px]"
          style={{ 
            left: Math.min(hoverData.x + 15, (canvasRef.current?.clientWidth || 0) - 135), 
            top: Math.min(hoverData.y + 15, (canvasRef.current?.clientHeight || 0) - 80) 
          }}
        >
          <div className="font-bold border-b border-slate-100 pb-1 mb-1 text-slate-900">
            Bias: {hoverData.v.toFixed(2)} V
          </div>
          <div className="flex justify-between items-center text-blue-600">
            <span>Total:</span>
            <span className="font-bold">{hoverData.i.toFixed(3)} mA</span>
          </div>
        </div>
      )}
    </div>
  );
});
