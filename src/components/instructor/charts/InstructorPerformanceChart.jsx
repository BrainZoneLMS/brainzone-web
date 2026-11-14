import React, { useEffect, useRef } from 'react';
import { ANALYTICS_CHART_DATA } from '../instructorMockData';

export default function InstructorPerformanceChart({ range = '30d' }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const currentData = ANALYTICS_CHART_DATA[range] || ANALYTICS_CHART_DATA['30d'];

  useEffect(() => {
    if (!canvasRef.current) return;

    if (window.Chart) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const ctx = canvasRef.current.getContext('2d');
      chartInstanceRef.current = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels: currentData.labels,
          datasets: [
            {
              label: 'Lượt Hoàn Thành Bài Học',
              data: currentData.completions,
              borderColor: '#D92D20',
              backgroundColor: 'rgba(217, 45, 32, 0.05)',
              fill: true,
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 4,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#D92D20',
              pointBorderWidth: 2,
              pointHoverRadius: 6,
              yAxisID: 'y'
            },
            {
              label: 'Tỷ Lệ Đạt Quiz (%)',
              data: currentData.quizPassRate,
              borderColor: '#10B981',
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 3,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#10B981',
              pointBorderWidth: 2,
              pointHoverRadius: 5,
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
              display: false
            },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: 'bold' },
              bodyFont: { family: 'JetBrains Mono', size: 12 },
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            },
            y: {
              type: 'linear',
              display: true,
              position: 'left',
              grid: {
                color: 'rgba(0, 0, 0, 0.04)'
              },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#667085'
              }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              grid: {
                drawOnChartArea: false
              },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#10B981',
                callback: (val) => `${val}%`
              },
              min: 50,
              max: 100
            }
          }
        }
      });
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [range, currentData]);

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#101828]">Xu Hướng Học Tập - Tỷ Lệ Hoàn Thành Khóa Học</h3>
          <p className="text-xs text-[#667085] mt-0.5">Theo dõi số lượt học bài hoàn tất và tỷ lệ đạt bài kiểm tra theo chu kỳ</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
            <span className="text-[#344054]">Lượt hoàn thành</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span>
            <span className="text-[#344054]">Tỷ lệ đạt Quiz (%)</span>
          </div>
        </div>
      </div>

      <div className="relative h-[280px] w-full">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
