import React, { useEffect, useRef, useState, useMemo } from 'react';

export default function InstructorPerformanceChart({
  courseTitle = 'Khóa học',
  moduleStats = [],
  scoreDistribution = null,
  loading = false,
  enrolledStudents = 0
}) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const distributionEntries = useMemo(() => {
    if (!scoreDistribution || typeof scoreDistribution !== 'object') return [];
    return Object.entries(scoreDistribution);
  }, [scoreDistribution]);

  const hasDistributionData = useMemo(
    () => distributionEntries.some(([, count]) => Number(count) > 0),
    [distributionEntries]
  );

  const activeModuleStats = useMemo(
    () => (Array.isArray(moduleStats) ? moduleStats.filter((m) => m.hasQuiz) : []),
    [moduleStats]
  );

  const hasModuleAttempts = useMemo(
    () => activeModuleStats.some((m) => Number(m.totalAttempts || 0) > 0),
    [activeModuleStats]
  );

  const hasAnyChartData = hasDistributionData || hasModuleAttempts;

  const [chartMode, setChartMode] = useState('modules'); // 'modules' | 'distribution'

  const effectiveMode = useMemo(() => {
    if (chartMode === 'distribution' && hasDistributionData) return 'distribution';
    if (chartMode === 'modules' && hasModuleAttempts) return 'modules';
    if (hasModuleAttempts) return 'modules';
    if (hasDistributionData) return 'distribution';
    return 'modules';
  }, [chartMode, hasDistributionData, hasModuleAttempts]);

  useEffect(() => {
    if (!canvasRef.current || loading || !hasAnyChartData) return;
    if (typeof window.Chart === 'undefined') return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const ctx = canvasRef.current.getContext('2d');

    if (effectiveMode === 'distribution') {
      const labels = distributionEntries.map(([range]) =>
        String(range).includes('%') ? String(range) : `${range}%`
      );
      const counts = distributionEntries.map(([, count]) => Number(count || 0));

      chartInstanceRef.current = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Số lượt nộp bài',
              data: counts,
              backgroundColor: 'rgba(168, 36, 29, 0.85)',
              hoverBackgroundColor: '#881B15',
              borderWidth: 0,
              borderRadius: 6,
              maxBarThickness: 44
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: '600' },
              bodyFont: { family: 'Be Vietnam Pro', size: 12 },
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (context) => ` ${context.parsed.y} lượt nộp bài`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            },
            y: {
              beginAtZero: true,
              border: { display: false },
              grid: { color: 'rgba(16, 24, 40, 0.05)' },
              ticks: {
                precision: 0,
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            }
          }
        }
      });
    } else {
      const labels = activeModuleStats.map((m) =>
        m.label.length > 26 ? `${m.label.slice(0, 24)}…` : m.label
      );
      const attemptsData = activeModuleStats.map((m) => Number(m.totalAttempts || 0));
      const passRateData = activeModuleStats.map((m) => Number((m.passRatePercent || 0).toFixed(1)));
      const avgScoreData = activeModuleStats.map((m) => Number((m.averageScorePercent || 0).toFixed(1)));

      chartInstanceRef.current = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              type: 'bar',
              label: 'Tổng lượt thi',
              data: attemptsData,
              backgroundColor: 'rgba(168, 36, 29, 0.82)',
              hoverBackgroundColor: '#881B15',
              borderWidth: 0,
              borderRadius: 6,
              maxBarThickness: 38,
              yAxisID: 'y'
            },
            {
              type: 'line',
              label: 'Tỷ lệ đạt (%)',
              data: passRateData,
              borderColor: '#067647',
              backgroundColor: 'rgba(6, 118, 71, 0.08)',
              tension: 0.35,
              borderWidth: 2.25,
              pointRadius: 4,
              pointHoverRadius: 5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#067647',
              pointBorderWidth: 2,
              yAxisID: 'y1'
            },
            {
              type: 'line',
              label: 'Điểm TB (%)',
              data: avgScoreData,
              borderColor: '#1D4ED8',
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 3.5,
              pointHoverRadius: 5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#1D4ED8',
              pointBorderWidth: 2,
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
            legend: { display: false },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: '600' },
              bodyFont: { family: 'Be Vietnam Pro', size: 12 },
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4
            }
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            },
            y: {
              type: 'linear',
              display: true,
              position: 'left',
              beginAtZero: true,
              border: { display: false },
              grid: { color: 'rgba(16, 24, 40, 0.05)' },
              ticks: {
                precision: 0,
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              min: 0,
              max: 100,
              border: { display: false },
              grid: { drawOnChartArea: false },
              ticks: {
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#067647',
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
        chartInstanceRef.current = null;
      }
    };
  }, [loading, hasAnyChartData, effectiveMode, distributionEntries, activeModuleStats]);

  if (loading) {
    return (
      <div className="studio-card px-6 py-12 flex flex-col items-center justify-center gap-2.5 text-[13px] text-[#667085]">
        <span className="material-symbols-outlined text-[24px] animate-spin text-[#A8241D]">
          progress_activity
        </span>
        <span>Đang tải biểu đồ thống kê...</span>
      </div>
    );
  }

  if (!hasAnyChartData) {
    return (
      <div className="studio-card px-6 py-10 text-center space-y-2.5">
        <span className="w-11 h-11 rounded-2xl bg-[#F2F4F7] text-[#667085] inline-flex items-center justify-center">
          <span className="material-symbols-outlined text-[22px]">monitoring</span>
        </span>
        <div className="space-y-1">
          <h4 className="text-[14.5px] font-bold text-[#101828]">
            Chưa có dữ liệu lượt thi
          </h4>
          <p className="text-[13px] text-[#667085] max-w-md mx-auto leading-relaxed">
            Khóa học <strong className="font-semibold text-[#344054]">{courseTitle}</strong> hiện có{' '}
            {enrolledStudents.toLocaleString('vi-VN')} học viên ghi danh nhưng chưa phát sinh bài nộp kiểm tra. Biểu đồ sẽ tự động hiển thị khi có lượt thi.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="studio-card overflow-hidden">
      <div className="px-6 py-4 border-b border-[#F2F4F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-bold text-[#101828] tracking-[-0.02em]">
            {effectiveMode === 'distribution'
              ? 'Phổ điểm các bài kiểm tra'
              : 'Hiệu suất kiểm tra theo chương'}
          </h3>
          <p className="text-[12.5px] text-[#667085] mt-0.5">
            {effectiveMode === 'distribution'
              ? 'Số lượng lượt nộp bài theo từng khoảng điểm phần trăm.'
              : 'So sánh lượt thi, tỷ lệ đạt và điểm trung bình giữa các chương có bài kiểm tra.'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {hasModuleAttempts && hasDistributionData && (
            <div className="inline-flex items-center p-0.5 rounded-xl bg-[#F2F4F7] text-[12px]">
              <button
                type="button"
                onClick={() => setChartMode('modules')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  effectiveMode === 'modules'
                    ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                    : 'text-[#667085] font-medium hover:text-[#101828]'
                }`}
              >
                Theo chương
              </button>
              <button
                type="button"
                onClick={() => setChartMode('distribution')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  effectiveMode === 'distribution'
                    ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                    : 'text-[#667085] font-medium hover:text-[#101828]'
                }`}
              >
                Phổ điểm
              </button>
            </div>
          )}

          {effectiveMode === 'modules' ? (
            <div className="flex items-center gap-3 text-[12px] font-medium text-[#475467]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#A8241D] rounded-xs inline-block" />
                <span>Lượt thi</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#067647] rounded-full inline-block" />
                <span>Tỷ lệ đạt</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-b-2 border-dashed border-[#1D4ED8] inline-block" />
                <span>Điểm TB</span>
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475467]">
              <span className="w-2.5 h-2.5 bg-[#A8241D] rounded-xs inline-block" />
              <span>Số lượt nộp bài</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="h-[280px] w-full relative">
          <canvas ref={canvasRef} />
        </div>
      </div>
    </div>
  );
}
