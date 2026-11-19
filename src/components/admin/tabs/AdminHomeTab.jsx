import React from 'react';
import HomeOverviewChart from '../charts/HomeOverviewChart';
import HomeDistributionChart from '../charts/HomeDistributionChart';

export default function AdminHomeTab({
  handleNavTab,
  setActiveTab = handleNavTab,
  approvalNewCourses = [],
  approvalUpdateCourses = [],
  metrics = null
}) {
  return (
      <section id="paneHome" className="space-y-6">

          {/* Heading consistent with paneUsers */}
          <div>
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Bảng điều khiển quản trị</h1>
            <p className="text-sm text-[#475467] mt-1">Tổng quan tình trạng vận hành toàn sàn, các nhiệm vụ phê duyệt cần xử lý và cảnh báo hạ tầng quan trọng.</p>
          </div>

          {/* 1. Top 4 Core KPI Cards (Unified with paneUsers stat card design) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Chờ Duyệt Mới */}
            <div onClick={() => handleNavTab('approvalNew')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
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
            <div onClick={() => handleNavTab('approvalUpdate')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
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
                  <p className="text-xs text-[#667085] mt-1">Bản nháp sửa đổi song song v1.3</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-amber-700">
                <span>Đối soát bản cập nhật</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 3: Dịch Vụ Sống */}
            <div onClick={() => handleNavTab('services')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">dns</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    100% Healthy
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Dịch vụ sống</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatHealthyServices">6 / 6</div>
                  <p className="text-xs text-[#667085] mt-1">P99 Latency &lt; 45ms • Zero Downtime</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-emerald-700">
                <span>Giám sát 6 Microservices</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 4: Học Viên Online */}
            <div onClick={() => handleNavTab('users')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">group</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700">
                    Realtime
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Học viên online</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatOnlineUsers">{metrics?.totalUsers ? Number(metrics.totalUsers).toLocaleString('vi-VN') : '1,842'}</div>
                  <p className="text-xs text-[#667085] mt-1">+14.2% so với hôm qua • 418 đang thi Quiz</p>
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
                    Đỉnh: 2,100 lượt
                  </span>
                  <button onClick={() => handleNavTab('dashboard')} className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer">
                    Báo cáo chi tiết →
                  </button>
                </div>
              </div>
              <div className="h-64 sm:h-72 w-full relative pt-2">
                <HomeOverviewChart />
              </div>
            </div>

            {/* Chart 2: Phân bổ trạng thái khóa học (1 col) */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[#101828]">Phân bổ khóa học toàn sàn</h3>
                  <span className="text-xs font-medium text-[#667085]">23 Khóa</span>
                </div>
                <p className="text-xs text-[#475467] mt-0.5">Tỷ lệ theo trạng thái vòng đời xuất bản.</p>
                <div className="h-48 w-full relative mt-4 flex items-center justify-center">
                  <HomeDistributionChart />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#F2F4F7] text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="text-[#475467]">Đang mở:</span>
                  <strong className="text-[#101828] font-semibold">18</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
                  <span className="text-[#475467]">Chờ duyệt:</span>
                  <strong className="text-[#D92D20] font-semibold">2</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-[#475467]">Cập nhật:</span>
                  <strong className="text-amber-700 font-semibold">2</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-[#475467]">Vi phạm:</span>
                  <strong className="text-rose-700 font-semibold">1</strong>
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
                  <h3 className="font-semibold text-base text-[#101828]">Hàng đợi cần xử lý gấp (4 nhiệm vụ)</h3>
                  <p className="text-xs text-[#475467] mt-0.5">Các yêu cầu thẩm định nội dung và báo cáo vi phạm có mức ưu tiên cao.</p>
                </div>
                <button onClick={() => setActiveTab('approvalNew')} className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer">
                  Xem tất cả hàng đợi →
                </button>
              </div>

              <div className="divide-y divide-[#F2F4F7]">
                {/* Task 1 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">school</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#D92D20]">#CRS-8821</span>
                        <span className="badge badge-red font-medium text-xs">DUYỆT MỚI</span>
                        <span className="text-xs text-[#667085]">• TS. Nguyễn Nam</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
                      <div className="text-xs text-[#667085] truncate">8 module • 42 bài học • 12 video 1080p • Gửi lúc 08:30</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('approvalNew')} className="tactile-btn px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-medium text-xs shrink-0 hover:bg-[#B42318] cursor-pointer">
                    Thẩm định ngay
                  </button>
                </div>

                {/* Task 2 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">difference</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-amber-700">#CRS-7719</span>
                        <span className="badge badge-amber font-medium text-xs">BẢN CẬP NHẬT</span>
                        <span className="text-xs text-[#667085]">• KS. Lê Minh Đức</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Cloud-Native DevOps &amp; CI/CD Pipeline với Docker</div>
                      <div className="text-xs text-[#667085] truncate">Bản nháp song song v1.3 • Thay thế 3 video và đính kèm tài liệu YAML</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('approvalUpdate')} className="tactile-btn px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium text-xs shrink-0 hover:bg-amber-700 cursor-pointer">
                    Đối soát Diff
                  </button>
                </div>

                {/* Task 3 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">gavel</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-rose-700">#CRS-6520</span>
                        <span className="badge badge-red font-medium text-xs">BÁO CÁO BẢN QUYỀN</span>
                        <span className="text-xs text-[#667085]">• 3 Báo cáo</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Khóa Học UI/UX Figma Design System Chuyên Sâu</div>
                      <div className="text-xs text-[#667085] truncate">Khiếu nại bản quyền assets trong bài học 3.2 • Cần xác minh gấp</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('violations')} className="tactile-btn px-3 py-1.5 rounded-lg bg-rose-600 text-white font-medium text-xs shrink-0 hover:bg-rose-700 cursor-pointer">
                    Xử lý vi phạm
                  </button>
                </div>
              </div>
            </div>

            {/* Right (1 col): Sức khỏe 6 Microservices tóm tắt */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[#101828]">Sức khỏe Microservices</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                    6 UP
                  </span>
                </div>
                <p className="text-xs text-[#475467] mt-0.5">Độ trễ phản hồi từ Spring Boot Actuator</p>

                <div className="space-y-2.5 mt-4 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Auth Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">28ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Course Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">45ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Media Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">62ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Quiz Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">34ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Notification Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">18ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Analytics Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">55ms</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F2F4F7]">
                <button onClick={() => setActiveTab('services')} className="w-full tactile-btn py-2 px-3 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-medium text-[#344054] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs">
                  <span className="material-symbols-outlined text-sm text-emerald-600">monitor_heart</span>
                  <span>Mở Trung Tâm Viễn Trắc Hạ Tầng →</span>
                </button>
              </div>
            </div>

          </div>

        </section>
  );
}
