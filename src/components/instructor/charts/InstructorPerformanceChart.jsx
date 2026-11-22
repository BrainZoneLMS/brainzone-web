import React, { useEffect, useRef } from 'react';
import { ANALYTICS_CHART_DATA } from '../instructorMockData';

export default function InstructorPerformanceChart({
  range = '30d',
  hasData = true,
  courseTitle = 'Khóa học'
}) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const currentData = ANALYTICS_CHART_DATA[range] || ANALYTICS_CHART_DATA['30d'];

  useEffect(() => {
    if (!canvasRef.current || !hasData) return;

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
              min: 0,
              max: 100,
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#10B981',
                callback: (val) => `${val}%`
              }
            }
          }
        }
      });
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [currentData, hasData]);

  if (!hasData) {
    return (
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-8 shadow-xs text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-500 border border-slate-200 flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-2xl">monitoring</span>
        </div>
        <div>
          <h4 className="text-sm font-bold text-[#101828]">
            Chưa Có Dữ Liệu Học Tập Cho Khóa Học Này
          </h4>
          <p className="text-xs text-[#667085] max-w-md mx-auto mt-1 leading-relaxed">
            Khóa học <strong>"{courseTitle}"</strong> hiện tại chưa có học viên ghi danh hoặc hoàn thành bài học. Khi học viên tham gia học và làm bài kiểm tra, biểu đồ xu hướng theo ngày/tuần sẽ tự động hiển thị tại đây.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#101828]">Xu Hướng Tiến Độ &amp; Phổ Điểm Quiz</h3>
          <p className="text-xs text-[#667085] mt-0.5">So sánh lượt hoàn thành bài học và tỷ lệ đạt bài kiểm tra</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5 text-[#D92D20]">
            <span className="w-3 h-0.5 bg-[#D92D20] rounded-full inline-block" />
            <span>Lượt hoàn thành</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-3 h-0.5 bg-emerald-500 rounded-full border-b border-dashed inline-block" />
            <span>Tỷ lệ đạt Quiz (%)</span>
          </div>
        </div>
      </div>

      <div className="h-72 w-full relative">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
