import { useEffect, useRef } from 'react';
import { ApplianceUsage } from '../lib/supabase';

interface EnergyBarChartProps {
  data: ApplianceUsage[];
}

export default function EnergyBarChart({ data }: EnergyBarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 60;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    ctx.clearRect(0, 0, width, height);

    // FIX: Using item.Units_today
    const energyByAppliance = data.reduce((acc, item) => {
      const key = item.appliance_name;
      if (!acc[key]) acc[key] = 0;
      acc[key] += item.Units_today;
      return acc;
    }, {} as Record<string, number>);

    const appliances = Object.keys(energyByAppliance);
    const maxEnergy = Math.max(...Object.values(energyByAppliance), 1);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = '12px sans-serif';
    for (let i = 0; i <= 5; i++) {
      const value = maxEnergy - (maxEnergy / 5) * i;
      const y = padding + (chartHeight / 5) * i;
      ctx.fillText(value.toFixed(2) + ' kWh', 5, y + 4);
    }

    const colors = [
      'rgba(251, 191, 36, 0.8)',
      'rgba(59, 130, 246, 0.8)',
      'rgba(239, 68, 68, 0.8)',
      'rgba(34, 197, 94, 0.8)',
    ];

    const barWidth = chartWidth / appliances.length - 20;
    const spacing = chartWidth / appliances.length;

    appliances.forEach((appliance, index) => {
      const energy = energyByAppliance[appliance];
      const barHeight = (energy / maxEnergy) * chartHeight;
      const x = padding + index * spacing + 10;
      const y = padding + chartHeight - barHeight;

      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, colors[index % colors.length]);
      gradient.addColorStop(1, colors[index % colors.length].replace('0.8', '0.4'));

      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.fillStyle = 'white';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(energy.toFixed(2), x + barWidth / 2, y - 10);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.font = '11px sans-serif';
      ctx.save();
      ctx.translate(x + barWidth / 2, height - padding + 20);
      ctx.rotate(-Math.PI / 6);
      ctx.fillText(appliance, 0, 0);
      ctx.restore();
    });

  }, [data]);

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-cyan-600 rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-opacity" />
      <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl">
        <h3 className="text-xl font-bold text-white mb-4">Energy Consumption by Appliance</h3>
        <canvas
          ref={canvasRef}
          width={800}
          height={300}
          className="w-full h-auto"
        />
      </div>
    </div>
  );
}