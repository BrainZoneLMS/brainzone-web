import React, { useEffect, useRef } from 'react';

export default function GrowthTimeChart({ timeSeries = [] }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const hasData = Array.isArray(timeSeries) && timeSeries.length > 0;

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
      const ctx = canvas.getContext('2d');

      const redGrad = ctx.createLinearGradient(0, 0, 0, 280);
      redGrad.addColorStop(0, 'rgba(217, 45, 32, 0.22)');
      redGrad.addColorStop(1, 'rgba(217, 45, 32, 0.0)');

      const blueGrad = ctx.createLinearGradient(0, 0, 0, 280);
      blueGrad.addColorStop(0, 'rgba(37, 99, 235, 0.12)');
      blueGrad.addColorStop(1, 'rgba(37, 99, 235, 0.0)');

      const labels = timeSeries.map((pt) => pt?.label || '--');
      const enrollments = timeSeries.map((pt) => Number(pt?.enrollments || 0));
      const activeUsers = timeSeries.map((pt) => Number(pt?.activeUsers || 0));

      chartInstanceRef.current = new window.Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Lượt Ghi Danh Mới',
              data: enrollments,
              borderColor: '#D92D20',
              backgroundColor: redGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#D92D20',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'y'
            },
            {
              label: 'Người Học Tích Cực (Active Learners)',
              data: activeUsers,
              borderColor: '#2563EB',
              backgroundColor: blueGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#2563EB',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false
          },
          plugins: {
            legend: {
              position: 'top',
              labels: {
                boxWidth: 12,
                font: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: '500' },
                color: '#475467'
              }
            },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
              bodyFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
              padding: 10,
              cornerRadius: 8
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans, sans-serif', size: 11 }, color: '#667085' }
            },
            y: {
              type: 'linear',
              display: true,
              beginAtZero: true,
              position: 'left',
              grid: { color: '#F2F4F7' },
              ticks: { font: { family: 'monospace', size: 11 }, color: '#667085', precision: 0 }
            },
            y1: {
              type: 'linear',
              display: true,
              beginAtZero: true,
              position: 'right',
              grid: { drawOnChartArea: false },
              ticks: { font: { family: 'monospace', size: 11 }, color: '#667085', precision: 0 }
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
  }, [hasData, timeSeries]);

  if (!hasData) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center bg-slate-50/70 rounded-xl border border-dashed border-[#EAECF0] p-6">
        <span className="material-symbols-outlined text-3xl text-[#98A2B3] mb-2">timeline</span>
        <p className="text-xs font-semibold text-[#344054]">Chưa có dữ liệu tăng trưởng trong chu kỳ này</p>
        <p className="text-[11px] text-[#667085] mt-1">Dữ liệu được tổng hợp trực tiếp từ bảng ghi danh trong Enrollment Service.</p>
      </div>
    );
  }

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
