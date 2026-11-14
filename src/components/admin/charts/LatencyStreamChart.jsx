import React, { useEffect, useRef } from 'react';

export default function LatencyStreamChart() {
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
        type: 'line',
        data: {
          labels: ['10:00', '10:10', '10:20', '10:30', '10:40', '10:50', '11:00'],
          datasets: [
            {
              label: 'Xác thực & User (Auth)',
              data: [12, 15, 14, 18, 14, 13, 14],
              borderColor: '#2563EB',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Khóa học & Nội dung (Course)',
              data: [20, 24, 22, 28, 25, 22, 22],
              borderColor: '#D92D20',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Ghi danh & Tiến độ',
              data: [8, 10, 9, 12, 11, 9, 9],
              borderColor: '#10B981',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Media Transcoder',
              data: [310, 340, 380, 420, 360, 340, 350],
              borderColor: '#F59E0B',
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
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
