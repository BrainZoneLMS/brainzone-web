import React, { useEffect, useRef } from 'react';

export default function HomeDistributionChart() {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let attempts = 0;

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
              data: [18, 2, 2, 1],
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
                  const total = 23;
                  const pct = ((val / total) * 100).toFixed(1);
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
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
