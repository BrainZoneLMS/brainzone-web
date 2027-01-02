import React, { useMemo } from 'react';
import HomeOverviewChart from '../charts/HomeOverviewChart';
import HomeDistributionChart from '../charts/HomeDistributionChart';

export default function AdminHomeTab({
  handleNavTab,
  setActiveTab = handleNavTab,
  approvalNewCourses = [],
  approvalUpdateCourses = [],
  violationsList = [],
  metrics = null,
  courseMetrics = null,
  enrollmentMetrics = null,
  servicesSummary = null
}) {
  const urgentTasks = useMemo(() => {
    const list = [];

    // 1. Phê duyệt khóa học mới nộp
    (approvalNewCourses || []).forEach((c) => {
      if (!c) return;
      list.push({
        id: c.id || `cn-${Math.random()}`,
        code: c.id ? `#CRS-${String(c.id).slice(0, 6).toUpperCase()}` : '#CRS-NEW',
        type: 'NEW',
        badge: 'DUYỆT MỚI',
        badgeColor: 'badge-red',
        icon: 'school',
        iconBg: 'bg-rose-50 text-[#D92D20]',
        author: typeof c.instructor === 'object' ? (c.instructor?.fullName || c.instructor?.name || 'Giảng viên') : (c.instructor || 'Giảng viên'),
        title: c.title || 'Khóa học mới nộp',
        desc: `${c.duration || '12 giờ'} • Danh mục: ${typeof c.category === 'object' ? (c.category?.name || 'Công nghệ') : (c.category || 'Công nghệ')} • Gửi lúc ${c.submittedAt || 'Hôm nay'}`,
        btnText: 'Thẩm định ngay',
        btnClass: 'bg-[#D92D20] text-white hover:bg-[#B42318]',
        action: () => (handleNavTab ? handleNavTab('approvalNew') : setActiveTab('approvalNew'))
      });
    });

    // 2. Phê duyệt cập nhật Shadow Draft
    (approvalUpdateCourses || []).forEach((c) => {
      if (!c) return;
      list.push({
        id: c.id || `up-${Math.random()}`,
        code: c.id ? `#CRS-${String(c.id).slice(0, 6).toUpperCase()}` : '#CRS-UPD',
        type: 'UPDATE',
        badge: 'BẢN CẬP NHẬT',
        badgeColor: 'badge-amber',
        icon: 'difference',
        iconBg: 'bg-amber-50 text-amber-700',
        author: typeof c.instructor === 'object' ? (c.instructor?.fullName || c.instructor?.name || 'Giảng viên') : (c.instructor || 'Giảng viên'),
        title: c.title || 'Bản cập nhật khóa học',
        desc: `${c.metaText || 'Bản nháp đang chờ duyệt'} • Gửi lúc ${c.submittedAt || 'Hôm nay'}`,
        btnText: 'Đối soát Diff',
        btnClass: 'bg-amber-600 text-white hover:bg-amber-700',
        action: () => (handleNavTab ? handleNavTab('approvalUpdate') : setActiveTab('approvalUpdate'))
      });
    });

    // 3. Khóa học có báo cáo vi phạm
    (violationsList || [])
      .filter((v) => v && (Number(v.reports) > 0 || v.status === 'REPORTED'))
      .forEach((v) => {
        list.push({
          id: v.id || `vip-${Math.random()}`,
          code: v.id ? `#CRS-${String(v.id).slice(0, 6).toUpperCase()}` : '#CRS-VIP',
          type: 'VIOLATION',
          badge: 'BÁO CÁO VI PHẠM',
          badgeColor: 'badge-red',
          icon: 'gavel',
          iconBg: 'bg-rose-50 text-rose-700',
          author: typeof v.instructor === 'object' ? (v.instructor?.fullName || v.instructor?.name || 'Giảng viên') : (v.instructor || 'Giảng viên'),
          title: v.title || 'Khóa học bị khiếu nại',
          desc: `${v.reportsText || `${v.reports || 1} báo cáo vi phạm`} • ${(v.students || 0).toLocaleString('vi-VN')} học viên`,
          btnText: 'Xử lý vi phạm',
          btnClass: 'bg-rose-600 text-white hover:bg-rose-700',
          action: () => (handleNavTab ? handleNavTab('violations') : setActiveTab('violations'))
        });
      });

    return list;
  }, [approvalNewCourses, approvalUpdateCourses, violationsList, handleNavTab, setActiveTab]);

  const publishedCount = useMemo(() => {
    if (courseMetrics && courseMetrics.publishedCourses !== undefined && courseMetrics.publishedCourses !== null) {
      return Number(courseMetrics.publishedCourses) || 0;
    }
    return (violationsList || []).filter((v) => v && v.status === 'PUBLISHED').length;
  }, [courseMetrics, violationsList]);

  const pendingNewCount = useMemo(() => {
    if (courseMetrics && courseMetrics.pendingReviewCourses !== undefined && courseMetrics.pendingReviewCourses !== null) {
      return Number(courseMetrics.pendingReviewCourses) || 0;
    }
    return approvalNewCourses.length;
  }, [courseMetrics, approvalNewCourses.length]);

  const pendingUpdateCount = useMemo(() => {
    if (courseMetrics && courseMetrics.pendingUpdateCourses !== undefined && courseMetrics.pendingUpdateCourses !== null) {
      return Number(courseMetrics.pendingUpdateCourses) || 0;
    }
    return approvalUpdateCourses.length;
  }, [courseMetrics, approvalUpdateCourses.length]);

  const suspendedCount = useMemo(() => {
    if (courseMetrics && (courseMetrics.suspendedCourses !== undefined || courseMetrics.rejectedCourses !== undefined)) {
      return (Number(courseMetrics.suspendedCourses) || 0) + (Number(courseMetrics.rejectedCourses) || 0);
    }
    return (violationsList || []).filter((v) => v && (v.status === 'HIDDEN' || v.reports > 0)).length;
  }, [courseMetrics, violationsList]);

  const totalCoursesCount = useMemo(() => {
    const total = courseMetrics?.totalCourses !== undefined && courseMetrics?.totalCourses !== null
      ? Number(courseMetrics.totalCourses)
      : (publishedCount + pendingNewCount + pendingUpdateCount + suspendedCount);
    return `${total.toLocaleString('vi-VN')} Khóa`;
  }, [courseMetrics, publishedCount, pendingNewCount, pendingUpdateCount, suspendedCount]);

  const liveServices = useMemo(() => {
    return Array.isArray(servicesSummary?.services) ? servicesSummary.services : [];
  }, [servicesSummary]);

  const healthyCoreCount = servicesSummary?.healthyCoreCount ?? liveServices.filter((s) => !s.optional && s.status === 'UP').length;
  const totalCoreServices = servicesSummary?.totalCoreServices ?? liveServices.filter((s) => !s.optional).length;

  const avgServiceLatency = useMemo(() => {
    const latencies = liveServices.map((s) => Number(s.latencyMs)).filter((n) => Number.isFinite(n) && n >= 0);
    if (latencies.length === 0) return null;
    return Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  }, [liveServices]);

  const overviewPeak = useMemo(() => {
    const pts = Array.isArray(enrollmentMetrics?.timeSeries) ? enrollmentMetrics.timeSeries : [];
    if (pts.length === 0) return 0;
    return Math.max(...pts.map((p) => Number(p?.activeUsers || 0) + Number(p?.enrollments || 0)));
  }, [enrollmentMetrics]);

  return (
    <section id="paneHome" className="space-y-6">

      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Bảng điều khiển quản trị</h1>
        <p className="text-sm text-[#475467] mt-1">Tổng quan tình trạng vận hành toàn sàn, các nhiệm vụ phê duyệt cần xử lý và cảnh báo hạ tầng quan trọng.</p>
      </div>

      {/* 1. Top 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Chờ Duyệt Mới */}
        <div onClick={() => (handleNavTab ? handleNavTab('approvalNew') : setActiveTab('approvalNew'))} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">fact_check</span>
              </div>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-[#FEF3F2] text-[#D92D20]">
                Ưu tiên 24h
              </span>
            </div>
            <div className="mt-4">
              <div className="text-xs text-[#475467] font-medium">Chờ duyệt mới</div>
              <div className="text-2xl font-bold text-[#101828] mt-1">{approvalNewCourses.length}</div>
              <p className="text-xs text-[#667085] mt-1">Khóa học mới nộp thẩm định lần đầu</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-[#D92D20]">
            <span>Duyệt khóa học ngay</span>
            <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
          </div>
        </div>

        {/* Card 2: Chờ Cập Nhật */}
        <div onClick={() => (handleNavTab ? handleNavTab('approvalUpdate') : setActiveTab('approvalUpdate'))} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">difference</span>
              </div>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-50 text-amber-700">
                Shadow Draft
              </span>
            </div>
            <div className="mt-4">
              <div className="text-xs text-[#475467] font-medium">Chờ cập nhật</div>
              <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatPendingUpdate">{String(approvalUpdateCourses.length).padStart(2, '0')}</div>
              <p className="text-xs text-[#667085] mt-1">Bản nháp sửa đổi song song</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Đối soát bản cập nhật</span>
            <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
          </div>
        </div>

        {/* Card 3: Dịch Vụ Sống */}
        <div onClick={() => (handleNavTab ? handleNavTab('services') : setActiveTab('services'))} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">dns</span>
              </div>
              <span className={`px-2 py-0.5 text-xs font-medium rounded-full flex items-center gap-1.5 ${
                !servicesSummary
                  ? 'bg-slate-100 text-[#667085]'
                  : healthyCoreCount === totalCoreServices && totalCoreServices > 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  !servicesSummary ? 'bg-slate-400' : healthyCoreCount === totalCoreServices ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></span>
                {servicesSummary ? (healthyCoreCount === totalCoreServices ? 'Tất cả UP' : 'Cảnh báo') : 'Chờ kiểm tra'}
              </span>
            </div>
            <div className="mt-4">
              <div className="text-xs text-[#475467] font-medium">Dịch vụ sống</div>
              <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatHealthyServices">
                {servicesSummary ? `${healthyCoreCount} / ${totalCoreServices}` : '-- / --'}
              </div>
              <p className="text-xs text-[#667085] mt-1">
                {avgServiceLatency !== null
                  ? `Độ trễ TB: ${avgServiceLatency}ms • ${liveServices.length} dịch vụ theo dõi`
                  : 'Truy vấn trực tiếp từ API Gateway Actuator'}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-emerald-700">
            <span>Giám sát Microservices</span>
            <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
          </div>
        </div>

        {/* Card 4: Người dùng hoạt động */}
        <div onClick={() => (handleNavTab ? handleNavTab('users') : setActiveTab('users'))} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">group</span>
              </div>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700">
                Thực tế (DB)
              </span>
            </div>
            <div className="mt-4">
              <div className="text-xs text-[#475467] font-medium">Tài khoản hoạt động</div>
              <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatOnlineUsers">
                {metrics ? Number(metrics.active ?? metrics.total ?? 0).toLocaleString('vi-VN') : '0'}
              </div>
              <p className="text-xs text-[#667085] mt-1">
                Tổng {Number(metrics?.total ?? 0).toLocaleString('vi-VN')} tài khoản • Mới (
                {typeof metrics?.period === 'string'
                  ? metrics.period
                  : (metrics?.period?.from && metrics?.period?.to ? 'kỳ hiện tại' : '24h')}
                ): +{Number(metrics?.newUsers ?? 0).toLocaleString('vi-VN')}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-blue-700">
            <span>Quản trị tài khoản &amp; quyền</span>
            <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
          </div>
        </div>

      </div>

      {/* 2. Visual Analytics (Charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

        {/* Chart 1: Hoạt động học tập & Ghi danh 7 ngày (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base text-[#101828]">Xu hướng học tập &amp; Ghi danh (7 ngày qua)</h3>
              <p className="text-xs text-[#475467] mt-0.5">Biểu đồ tổng hợp lượng người truy cập học bài giảng và số lượt ghi danh mới toàn hệ thống.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-[#EAECF0] text-xs font-medium text-[#344054]">
                Đỉnh: {overviewPeak.toLocaleString('vi-VN')} lượt
              </span>
              <button onClick={() => (handleNavTab ? handleNavTab('dashboard') : setActiveTab('dashboard'))} className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer">
                Báo cáo chi tiết →
              </button>
            </div>
          </div>
          <div className="h-64 sm:h-72 w-full relative pt-2">
            <HomeOverviewChart timeSeries={enrollmentMetrics?.timeSeries || []} />
          </div>
        </div>

        {/* Chart 2: Phân bổ trạng thái khóa học (1 col) */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-[#101828]">Phân bổ khóa học toàn sàn</h3>
              <span className="text-xs font-medium text-[#667085]">{totalCoursesCount}</span>
            </div>
            <p className="text-xs text-[#475467] mt-0.5">Tỷ lệ theo trạng thái vòng đời xuất bản.</p>
            <div className="h-48 w-full relative mt-4 flex items-center justify-center">
              <HomeDistributionChart
                published={publishedCount}
                pendingNew={pendingNewCount}
                pendingUpdate={pendingUpdateCount}
                suspended={suspendedCount}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#F2F4F7] text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-[#475467]">Đang mở:</span>
              <strong className="text-[#101828] font-semibold">{publishedCount}</strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
              <span className="text-[#475467]">Chờ duyệt:</span>
              <strong className="text-[#D92D20] font-semibold">{pendingNewCount}</strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span className="text-[#475467]">Cập nhật:</span>
              <strong className="text-amber-700 font-semibold">{pendingUpdateCount}</strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span className="text-[#475467]">Vi phạm:</span>
              <strong className="text-rose-700 font-semibold">{suspendedCount}</strong>
            </div>
          </div>
        </div>

      </div>

      {/* 3. Urgent Queue & Microservices Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

        {/* Left (2 cols): Hàng đợi việc cần xử lý gấp */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-base text-[#101828]">
                Hàng đợi cần xử lý gấp ({urgentTasks.length} nhiệm vụ)
              </h3>
              <p className="text-xs text-[#475467] mt-0.5">Các yêu cầu thẩm định nội dung và báo cáo vi phạm có mức ưu tiên cao.</p>
            </div>
            <button
              onClick={() => (handleNavTab ? handleNavTab('approvalNew') : setActiveTab('approvalNew'))}
              className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Xem tất cả hàng đợi →
            </button>
          </div>

          <div className="divide-y divide-[#F2F4F7]">
            {urgentTasks.length === 0 ? (
              <div className="py-8 text-center text-[#667085] space-y-2">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-xl">check_circle</span>
                </div>
                <p className="text-sm font-semibold text-[#101828]">Không có nhiệm vụ cần xử lý gấp</p>
                <p className="text-xs text-[#667085]">Tất cả các khóa học mới nộp và báo cáo vi phạm đều đã được giải quyết.</p>
              </div>
            ) : (
              urgentTasks.map((task) => (
                <div
                  key={`${task.type}-${task.id}`}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl ${task.iconBg} flex items-center justify-center shrink-0`}>
                      <span className="material-symbols-outlined text-lg">{task.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#D92D20]">{task.code}</span>
                        <span className={`badge ${task.badgeColor} font-medium text-xs`}>{task.badge}</span>
                        <span className="text-xs text-[#667085]">• {task.author}</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">{task.title}</div>
                      <div className="text-xs text-[#667085] truncate">{task.desc}</div>
                    </div>
                  </div>
                  <button
                    onClick={task.action}
                    className={`tactile-btn px-3 py-1.5 rounded-lg font-medium text-xs shrink-0 cursor-pointer ${task.btnClass}`}
                  >
                    {task.btnText}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right (1 col): Sức khỏe Microservices tóm tắt */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-[#101828]">Sức khỏe Microservices</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                !servicesSummary
                  ? 'bg-slate-100 text-[#667085]'
                  : healthyCoreCount === totalCoreServices
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}>
                {servicesSummary ? `${healthyCoreCount}/${totalCoreServices} UP` : '--'}
              </span>
            </div>
            <p className="text-xs text-[#475467] mt-0.5">Độ trễ phản hồi trực tiếp từ API Gateway</p>

            <div className="space-y-2 mt-4 text-xs">
              {liveServices.length === 0 ? (
                <div className="py-6 text-center text-[#667085] bg-slate-50 rounded-xl border border-dashed border-[#EAECF0]">
                  <p className="font-medium text-[#344054]">Chưa tải được trạng thái dịch vụ</p>
                  <p className="text-[11px] mt-1">Nhấn nút bên dưới để mở trung tâm viễn trắc.</p>
                </div>
              ) : (
                liveServices.slice(0, 6).map((srv) => {
                  const isUp = String(srv.status || '').toUpperCase() === 'UP';
                  return (
                    <div key={srv.serviceKey} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isUp ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                        <span className="font-medium text-[#101828] truncate">{srv.name}</span>
                      </div>
                      <span className={`font-semibold font-mono shrink-0 ${isUp ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {isUp ? `${srv.latencyMs ?? 0}ms` : srv.status || 'DOWN'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2F4F7]">
            <button onClick={() => (handleNavTab ? handleNavTab('services') : setActiveTab('services'))} className="w-full tactile-btn py-2 px-3 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-medium text-[#344054] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs">
              <span className="material-symbols-outlined text-sm text-emerald-600">monitor_heart</span>
              <span>Mở Trung Tâm Viễn Trắc Hạ Tầng →</span>
            </button>
          </div>
        </div>

      </div>

    </section>
  );
}
