import React, { useEffect, useRef } from 'react';

export default function HomeDistributionChart({
  published = 0,
  pendingNew = 0,
  pendingUpdate = 0,
  suspended = 0
}) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const total = Number(published) + Number(pendingNew) + Number(pendingUpdate) + Number(suspended);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let attempts = 0;

    if (total <= 0) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      return undefined;
    }

    const initChart = () => {
      if (cancelled) return;
      if (typeof window.Chart === 'undefined') {
        if (attempts < 40) {
          attempts++;
          timer = setTimeout(initChart, 100);
        }
        return;
      }
      if (!canvasRef.current) return;

      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const canvas = canvasRef.current;

      chartInstanceRef.current = new window.Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: ['Đang mở', 'Chờ duyệt', 'Cập nhật', 'Vi phạm'],
          datasets: [
            {
              data: [Number(published), Number(pendingNew), Number(pendingUpdate), Number(suspended)],
              backgroundColor: ['#10B981', '#D92D20', '#F59E0B', '#F43F5E'],
              borderWidth: 2,
              borderColor: '#FFFFFF'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '70%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
              bodyFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: function (context) {
                  const val = context.parsed;
                  const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                  return ` ${context.label}: ${val} khóa (${pct}%)`;
                }
              }
            }
          }
        }
      });
    };

    initChart();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [published, pendingNew, pendingUpdate, suspended, total]);

  if (total <= 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center bg-slate-50/70 rounded-xl border border-dashed border-[#EAECF0] p-4">
        <span className="material-symbols-outlined text-2xl text-[#98A2B3] mb-1">donut_large</span>
        <p className="text-xs font-semibold text-[#344054]">Chưa có dữ liệu khóa học</p>
      </div>
    );
  }

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
