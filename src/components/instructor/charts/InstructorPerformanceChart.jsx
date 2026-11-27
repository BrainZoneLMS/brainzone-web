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
              backgroundColor: 'rgba(217, 45, 32, 0.82)',
              borderColor: '#D92D20',
              borderWidth: 1,
              borderRadius: 8,
              maxBarThickness: 48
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
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: 'bold' },
              bodyFont: { family: 'JetBrains Mono', size: 12 },
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (context) => ` ${context.parsed.y} lượt thi`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#667085'
              }
            },
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(0, 0, 0, 0.04)' },
              ticks: {
                precision: 0,
                font: { family: 'JetBrains Mono', size: 11 },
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
              backgroundColor: 'rgba(217, 45, 32, 0.78)',
              borderColor: '#D92D20',
              borderWidth: 1,
              borderRadius: 8,
              maxBarThickness: 40,
              yAxisID: 'y'
            },
            {
              type: 'line',
              label: 'Tỷ lệ đạt (%)',
              data: passRateData,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16, 185, 129, 0.08)',
              tension: 0.3,
              borderWidth: 2.5,
              pointRadius: 4,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#10B981',
              pointBorderWidth: 2,
              yAxisID: 'y1'
            },
            {
              type: 'line',
              label: 'Điểm trung bình (%)',
              data: avgScoreData,
              borderColor: '#2563EB',
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#2563EB',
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
              beginAtZero: true,
              grid: { color: 'rgba(0, 0, 0, 0.04)' },
              ticks: {
                precision: 0,
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#667085'
              }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              min: 0,
              max: 100,
              grid: { drawOnChartArea: false },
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
        chartInstanceRef.current = null;
      }
    };
  }, [loading, hasAnyChartData, effectiveMode, distributionEntries, activeModuleStats]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-10 shadow-xs flex flex-col items-center justify-center gap-2.5 text-xs text-[#667085]">
        <span className="material-symbols-outlined text-2xl animate-spin text-[#D92D20]">progress_activity</span>
        <span>Đang đồng bộ biểu đồ thống kê từ máy chủ...</span>
      </div>
    );
  }

  if (!hasAnyChartData) {
    return (
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-8 shadow-xs text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-500 border border-slate-200 flex items-center justify-center mx-auto">
          <span className="material-symbols-outlined text-2xl">monitoring</span>
        </div>
        <div>
          <h4 className="text-sm font-bold text-[#101828]">
            Chưa Có Dữ Liệu Lượt Thi Quiz Cho Khóa Học Này
          </h4>
          <p className="text-xs text-[#667085] max-w-md mx-auto mt-1 leading-relaxed">
            Khóa học <strong>"{courseTitle}"</strong> hiện có {enrolledStudents.toLocaleString('vi-VN')} học viên ghi danh nhưng chưa phát sinh lượt làm bài kiểm tra nào. Biểu đồ phổ điểm và tỷ lệ đạt sẽ tự động cập nhật khi có bài thi được nộp.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#101828]">
            {effectiveMode === 'distribution'
              ? 'Phổ Điểm Thực Tế Các Bài Kiểm Tra (Score Distribution)'
              : 'Hiệu Suất & Tỷ Lệ Đạt Quiz Theo Chương Mục'}
          </h3>
          <p className="text-xs text-[#667085] mt-0.5">
            {effectiveMode === 'distribution'
              ? 'Số lượng lượt nộp bài phân bổ theo từng khoảng điểm phần trăm'
              : 'Dữ liệu thực tế từ hệ thống khảo thí (Assessment Service)'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {hasModuleAttempts && hasDistributionData && (
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-[#EAECF0] text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setChartMode('modules')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  effectiveMode === 'modules'
                    ? 'bg-white text-[#101828] shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                Theo module
              </button>
              <button
                type="button"
                onClick={() => setChartMode('distribution')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  effectiveMode === 'distribution'
                    ? 'bg-white text-[#101828] shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                Phổ điểm
              </button>
            </div>
          )}

          {effectiveMode === 'modules' ? (
            <div className="flex items-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-[#D92D20]">
                <span className="w-2.5 h-2.5 bg-[#D92D20]/80 rounded-xs inline-block" />
                <span>Lượt thi</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-700">
                <span className="w-3 h-0.5 bg-emerald-500 rounded-full inline-block" />
                <span>Tỷ lệ đạt (%)</span>
              </div>
              <div className="flex items-center gap-1.5 text-blue-700">
                <span className="w-3 h-0.5 border-b-2 border-dashed border-blue-600 inline-block" />
                <span>Điểm TB (%)</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D92D20]">
              <span className="w-2.5 h-2.5 bg-[#D92D20]/80 rounded-xs inline-block" />
              <span>Số lượt nộp bài</span>
            </div>
          )}
        </div>
      </div>

      <div className="h-72 w-full relative">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
