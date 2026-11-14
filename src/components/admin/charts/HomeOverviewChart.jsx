import React, { useEffect, useRef } from 'react';

export default function HomeOverviewChart() {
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
      const ctx = canvas.getContext('2d');

      const redGrad = ctx.createLinearGradient(0, 0, 0, 260);
      redGrad.addColorStop(0, 'rgba(217, 45, 32, 0.2)');
      redGrad.addColorStop(1, 'rgba(217, 45, 32, 0.0)');

      const navyGrad = ctx.createLinearGradient(0, 0, 0, 260);
      navyGrad.addColorStop(0, 'rgba(16, 24, 40, 0.1)');
      navyGrad.addColorStop(1, 'rgba(16, 24, 40, 0.0)');

      chartInstanceRef.current = new window.Chart(canvas, {
        type: 'line',
        data: {
          labels: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Hôm nay'],
          datasets: [
            {
              label: 'Lượt học bài giảng (Sessions)',
              data: [1240, 1450, 1380, 1620, 1750, 2100, 1842],
              borderColor: '#101828',
              backgroundColor: navyGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#101828',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6
            },
            {
              label: 'Lượt ghi danh mới',
              data: [185, 240, 210, 310, 290, 452, 380],
              borderColor: '#D92D20',
              backgroundColor: redGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#D92D20',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6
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
              grid: { color: '#F2F4F7' },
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
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
