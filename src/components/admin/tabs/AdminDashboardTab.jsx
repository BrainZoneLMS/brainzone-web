import React, { useMemo } from 'react';
import GrowthTimeChart from '../charts/GrowthTimeChart';

export default function AdminDashboardTab({
  dashboardTimeRange,
  setDashboardTimeRange,
  setCourseAnalyticsData,
  metrics = null,
  courseMetrics = null,
  enrollmentMetrics = null
}) {
  const newUsersCount = Number(metrics?.newUsers ?? 0);
  const totalUsersCount = Number(metrics?.total ?? 0);
  const activeCoursesCount = Number(courseMetrics?.publishedCourses ?? 0);
  const pendingReviewCount = Number(courseMetrics?.pendingReviewCourses ?? 0);
  const newEnrollmentsPeriod = Number(enrollmentMetrics?.newEnrollmentsInPeriod ?? 0);
  const totalEnrollmentsCount = Number(enrollmentMetrics?.totalEnrollments ?? 0);
  const completionRate = Number(enrollmentMetrics?.platformCompletionRatePercent ?? 0);
  const totalCompletions = Number(enrollmentMetrics?.totalCompletions ?? 0);
  const activeLearnersPeriod = Number(enrollmentMetrics?.activeLearnersInPeriod ?? 0);

  const topCourseRows = useMemo(() => {
    const rawCourses = Array.isArray(courseMetrics?.topCourses) ? courseMetrics.topCourses : [];
    const enrollmentStatsMap = new Map();
    if (Array.isArray(enrollmentMetrics?.courseStats)) {
      enrollmentMetrics.courseStats.forEach((stat) => {
        if (stat?.courseId) {
          enrollmentStatsMap.set(String(stat.courseId), stat);
        }
      });
    }

    return rawCourses.map((c) => {
      const stat = enrollmentStatsMap.get(String(c.courseId));
      const enrollNum = stat ? Number(stat.totalEnrollments ?? 0) : Number(c.enrolledCount ?? 0);
      const compRate = stat ? Number(stat.completionRatePercent ?? 0) : null;
      const revNum = Number(c.estimatedRevenue ?? 0);
      const ratingVal = Number(c.ratingAvg ?? 0);
      const revCount = Number(c.ratingCount ?? 0);

      return {
        courseId: c.courseId,
        title: c.title || 'Khóa học',
        category: c.categoryName || 'Chưa phân loại',
        instructor: c.instructorId ? `GV #${String(c.instructorId).slice(0, 6).toUpperCase()}` : 'Giảng viên',
        enrollments: enrollNum.toLocaleString('vi-VN'),
        completionRate: compRate !== null ? `${compRate.toFixed(1)}%` : '--',
        completion: compRate !== null ? `${compRate.toFixed(1)}%` : '--',
        rating: ratingVal > 0 ? ratingVal.toFixed(1) : '0.0',
        reviewsCount: revCount,
        ratingText: ratingVal > 0 ? `${ratingVal.toFixed(1)} ★ (${revCount})` : 'Chưa có đánh giá',
        estimatedRevenueFormatted: c.isFree ? 'Miễn phí' : `${revNum.toLocaleString('vi-VN')} đ`,
        revenue: c.isFree ? 'Miễn phí' : `${revNum.toLocaleString('vi-VN')} đ`
      };
    });
  }, [courseMetrics, enrollmentMetrics]);

  return (
      <section id="paneDashboard" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Báo cáo &amp; Tăng trưởng toàn sàn</h1>
          <p className="text-sm text-[#475467] mt-1">
            Phân tích chuyên sâu về lượt ghi danh, hoạt động học tập thực tế và hiệu quả xuất bản khóa học từ dữ liệu hệ thống.
          </p>
        </div>

        {/* Period Selector Bar */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#101828]">Chỉ Số Hoạt Động &amp; Tăng Trưởng:</span>
            <span className="text-xs text-[#475467]">Tổng hợp dữ liệu trực tiếp theo chu kỳ phân tích</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#101828]">Khoảng thời gian:</span>
            <select
              value={dashboardTimeRange}
              onChange={(e) => setDashboardTimeRange(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20] shadow-2xs"
            >
              <option value="24h">Hôm nay (24 giờ)</option>
              <option value="7d">7 ngày gần nhất</option>
              <option value="30d">30 ngày gần nhất</option>
              <option value="12m">12 tháng gần nhất</option>
            </select>
          </div>
        </div>

        {/* 4 Core Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">NGƯỜI DÙNG MỚI ({dashboardTimeRange.toUpperCase()})</div>
            <div className="text-2xl font-bold text-[#101828] mt-2">+{newUsersCount.toLocaleString('vi-VN')}</div>
            <div className="text-xs text-[#475467] font-sans mt-1">
              Tổng hệ thống: {totalUsersCount.toLocaleString('vi-VN')} tài khoản
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">KHÓA HỌC ĐANG HOẠT ĐỘNG</div>
            <div className="text-2xl font-bold text-[#D92D20] mt-2">{activeCoursesCount.toLocaleString('vi-VN')}</div>
            <div className="text-xs text-[#475467] font-sans mt-1">{pendingReviewCount} khóa đang chờ duyệt</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">LƯỢT GHI DANH MỚI ({dashboardTimeRange.toUpperCase()})</div>
            <div className="text-2xl font-bold text-[#101828] mt-2">{newEnrollmentsPeriod.toLocaleString('vi-VN')}</div>
            <div className="text-xs text-[#475467] font-sans mt-1">
              Tổng tích lũy: {totalEnrollmentsCount.toLocaleString('vi-VN')} lượt
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">TỶ LỆ HOÀN THÀNH KHÓA</div>
            <div className="text-2xl font-bold text-emerald-600 mt-2">{completionRate.toFixed(1)}%</div>
            <div className="text-xs text-[#475467] font-sans mt-1">{totalCompletions.toLocaleString('vi-VN')} lượt đã hoàn thành</div>
          </div>
        </div>

        {/* ================= SƠ ĐỒ THEO THỜI GIAN (TIME-SERIES GROWTH CHART) ================= */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
                <h3 className="font-bold text-base text-[#101828]">Sơ Đồ Xu Hướng Tăng Trưởng Toàn Sàn Theo Thời Gian</h3>
              </div>
              <p className="text-xs text-[#475467] mt-0.5">Biểu đồ so sánh số lượng học viên ghi danh mới và người học hoạt động theo từng mốc thời gian.</p>
            </div>

            {/* Time Range Selector Buttons */}
            <div className="flex items-center gap-1 bg-[#F8F9FC] p-1 rounded-xl border border-[#EAECF0] shrink-0 self-start md:self-auto font-mono text-xs">
              {[
                { id: '24h', label: '24 Giờ' },
                { id: '7d', label: '7 Ngày' },
                { id: '30d', label: '30 Ngày' },
                { id: '12m', label: '12 Tháng' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setDashboardTimeRange(item.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    dashboardTimeRange === item.id
                      ? 'bg-white shadow-2xs text-[#D92D20] border border-[#EAECF0]'
                      : 'text-[#475467] hover:text-[#101828]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Metric Summary Bar for Time Series */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-[#F8F9FC] rounded-xl border border-[#EAECF0] text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#D92D20] flex items-center justify-center">
                <span className="material-symbols-outlined text-base">how_to_reg</span>
              </span>
              <div>
                <div className="text-xs text-[#475467] font-sans">Ghi Danh Mới (Chu kỳ):</div>
                <div className="text-sm font-bold text-[#101828]">
                  {newEnrollmentsPeriod.toLocaleString('vi-VN')} lượt
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-base">group</span>
              </span>
              <div>
                <div className="text-xs text-[#475467] font-sans">Người Học Tích Cực:</div>
                <div className="text-sm font-bold text-[#101828]">
                  {activeLearnersPeriod.toLocaleString('vi-VN')} người
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-base">check_circle</span>
              </span>
              <div>
                <div className="text-xs text-[#475467] font-sans">Hoàn Thành Toàn Sàn:</div>
                <div className="text-sm font-bold text-emerald-600">
                  {totalCompletions.toLocaleString('vi-VN')} lượt ({completionRate.toFixed(1)}%)
                </div>
              </div>
            </div>
          </div>

          {/* Pure React Growth Chart */}
          <div className="h-72 sm:h-80 relative w-full">
            <GrowthTimeChart timeSeries={enrollmentMetrics?.timeSeries || []} />
          </div>

          {/* Chart Legend */}
          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-[#475467] border-t border-[#F2F4F7]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#D92D20]"></span>
              <span>Lượt Ghi Danh Mới</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span>Người Dùng Học Tập Tích Cực</span>
            </div>
          </div>
        </div>

        {/* Top Courses Performance Table */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#101828]">Khóa Học Có Hiệu Suất Cao Nhất (Top Performance)</h3>
            <span className="text-xs text-[#475467]">Nhấp vào khóa học để xem phân tích chuyên sâu</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FC] text-[#475467] font-semibold border-b border-[#EAECF0]">
                <tr>
                  <th className="py-3 px-4">TÊN KHÓA HỌC</th>
                  <th className="py-3 px-4">DANH MỤC</th>
                  <th className="py-3 px-4">LƯỢT GHI DANH</th>
                  <th className="py-3 px-4">TỶ LỆ HOÀN THÀNH</th>
                  <th className="py-3 px-4">ĐÁNH GIÁ</th>
                  <th className="py-3 px-4 text-right">DOANH THU ƯỚC TÍNH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {topCourseRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#667085]">
                      <span className="material-symbols-outlined text-2xl text-[#98A2B3] block mb-1">table_rows</span>
                      <span>Chưa có dữ liệu hiệu suất khóa học từ Course Service.</span>
                    </td>
                  </tr>
                ) : (
                  topCourseRows.map((item) => (
                    <tr
                      key={item.courseId || item.title}
                      onClick={() => setCourseAnalyticsData(item)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-semibold text-[#101828] hover:text-[#D92D20]">
                        {item.title}
                      </td>
                      <td className="py-3.5 px-4 text-[#475467]">{item.category}</td>
                      <td className="py-3.5 px-4 font-mono font-medium text-[#101828]">{item.enrollments}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-600 font-medium">{item.completionRate}</td>
                      <td className="py-3.5 px-4">
                        <span className="badge badge-navy">⭐ {item.rating}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#101828]">{item.revenue}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
  );
}
