import React, { useEffect, useRef } from 'react';

const GROWTH_DATASETS = {
  '24h': {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Hiện tại'],
    enrollments: [45, 20, 85, 140, 210, 342, 128],
    activeUsers: [320, 180, 540, 890, 1420, 1842, 1100],
    peak: '342 lượt (18:00)',
    avg: '138 lượt / giờ',
    total: '967 lượt (+14.2%)'
  },
  '7d': {
    labels: ['T2 (16/09)', 'T3 (17/09)', 'T4 (18/09)', 'T5 (19/09)', 'T6 (20/09)', 'T7 (21/09)', 'CN (22/09)'],
    enrollments: [185, 240, 210, 310, 290, 452, 380],
    activeUsers: [1240, 1450, 1380, 1620, 1750, 2100, 1842],
    peak: '452 lượt / ngày',
    avg: '295 lượt / ngày',
    total: '2,067 lượt (+18.4%)'
  },
  '30d': {
    labels: ['Tuần 1 (01-07)', 'Tuần 2 (08-14)', 'Tuần 3 (15-21)', 'Tuần 4 (22-28)'],
    enrollments: [1420, 1650, 1890, 2067],
    activeUsers: [5200, 6100, 6800, 7420],
    peak: '2,067 lượt / tuần',
    avg: '1,756 lượt / tuần',
    total: '7,027 lượt (+22.8%)'
  },
  '12m': {
    labels: ['T10', 'T11', 'T12', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09'],
    enrollments: [4200, 4800, 5600, 6100, 6700, 7500, 8200, 9100, 10400, 11800, 13200, 14850],
    activeUsers: [18500, 21000, 24500, 26800, 29400, 32100, 35600, 39200, 43500, 48200, 54100, 61200],
    peak: '14,850 lượt / tháng',
    avg: '8,537 lượt / tháng',
    total: '102,450 lượt (+45.2%)'
  }
};

export default function GrowthTimeChart({ timeRange = '7d' }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const dataConfig = GROWTH_DATASETS[timeRange] || GROWTH_DATASETS['7d'];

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
      const ctx = canvas.getContext('2d');

      const redGrad = ctx.createLinearGradient(0, 0, 0, 280);
      redGrad.addColorStop(0, 'rgba(217, 45, 32, 0.22)');
      redGrad.addColorStop(1, 'rgba(217, 45, 32, 0.0)');

      const blueGrad = ctx.createLinearGradient(0, 0, 0, 280);
      blueGrad.addColorStop(0, 'rgba(37, 99, 235, 0.12)');
      blueGrad.addColorStop(1, 'rgba(37, 99, 235, 0.0)');

      chartInstanceRef.current = new window.Chart(canvas, {
        type: 'line',
        data: {
          labels: dataConfig.labels,
          datasets: [
            {
              label: 'Lượt Ghi Danh Mới',
              data: dataConfig.enrollments,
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
              label: 'Người Dùng Hoạt Động (Active Users)',
              data: dataConfig.activeUsers,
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
              position: 'left',
              grid: { color: '#F2F4F7' },
              ticks: { font: { family: 'monospace', size: 11 }, color: '#667085' }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              grid: { drawOnChartArea: false },
              ticks: { font: { family: 'monospace', size: 11 }, color: '#667085' }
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
  }, [timeRange, dataConfig]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}

export { GROWTH_DATASETS };
