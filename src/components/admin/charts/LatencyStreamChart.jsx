import React, { useEffect, useRef } from 'react';

export default function LatencyStreamChart({ history = [] }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const hasData = Array.isArray(history) && history.length > 0;

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let attempts = 0;

    if (!hasData) {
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
      const labels = history.map((pt) => pt?.time || '--');
      const gatewaySeries = history.map((pt) => Number(pt?.gatewayMs || 0));
      const avgSeries = history.map((pt) => Number(pt?.avgMs || 0));
      const maxSeries = history.map((pt) => Number(pt?.maxMs || 0));

      chartInstanceRef.current = new window.Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Độ trễ trung bình toàn cụm',
              data: avgSeries,
              borderColor: '#2563EB',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Gateway / Health Endpoint',
              data: gatewaySeries,
              borderColor: '#10B981',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Đỉnh độ trễ (Max Service)',
              data: maxSeries,
              borderColor: '#D92D20',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: {
              position: 'top',
              labels: {
                boxWidth: 10,
                font: { family: 'Plus Jakarta Sans, sans-serif', size: 11, weight: '500' },
                color: '#475467'
              }
            },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
              bodyFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
              padding: 8,
              cornerRadius: 8,
              callbacks: {
                label: function (context) {
                  return ` ${context.dataset.label}: ${context.parsed.y} ms`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans, sans-serif', size: 10 }, color: '#667085' }
            },
            y: {
              beginAtZero: true,
              grid: { color: '#F2F4F7' },
              ticks: {
                font: { family: 'monospace', size: 10 },
                color: '#667085',
                callback: function (val) {
                  return val + 'ms';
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
  }, [hasData, history]);

  if (!hasData) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center bg-slate-50/70 rounded-xl border border-dashed border-[#EAECF0] p-6">
        <span className="material-symbols-outlined text-3xl text-[#98A2B3] mb-2">monitoring</span>
        <p className="text-xs font-semibold text-[#344054]">Đang chờ mẫu đo độ trễ trực tiếp từ Gateway</p>
        <p className="text-[11px] text-[#667085] mt-1">Mỗi 5 giây hệ thống sẽ tự động probe /actuator/services-summary để vẽ biểu đồ thực tế.</p>
      </div>
    );
  }

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
