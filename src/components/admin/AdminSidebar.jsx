import React from 'react';

/**
 * Cấu hình điều hướng Admin Console — đồng bộ ngôn ngữ thiết kế với Instructor Studio.
 */
const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Tổng quan',
    items: [
      { id: 'home', label: 'Trang chủ', icon: 'home' },
    ],
  },
  {
    id: 'courses',
    label: 'Kiểm duyệt',
    items: [
      { id: 'approvalNew', label: 'Duyệt khóa mới', icon: 'fact_check', badgeTone: 'softDanger' },
      { id: 'approvalUpdate', label: 'Duyệt cập nhật', icon: 'difference', badgeTone: 'warning' },
      { id: 'violations', label: 'Khóa học vi phạm', icon: 'gavel', badgeTone: 'solidDanger' },
      { id: 'categories', label: 'Danh mục', icon: 'category' },
    ],
  },
  {
    id: 'security',
    label: 'Quản trị',
    items: [
      { id: 'users', label: 'Người dùng', icon: 'group' },
      { id: 'audit', label: 'Nhật ký kiểm toán', icon: 'history' },
    ],
  },
  {
    id: 'system',
    label: 'Hệ thống',
    items: [
      { id: 'dashboard', label: 'Báo cáo toàn sàn', icon: 'analytics' },
      { id: 'services', label: 'Hạ tầng & Dịch vụ', icon: 'dns' },
    ],
  },
];

const BADGE_CLASSES = {
  softDanger: 'bg-[#FEE4E2] text-[#B42318]',
  solidDanger: 'bg-[#A8241D] text-white',
  warning: 'bg-[#FEF0C7] text-[#93370D]',
  neutral: 'bg-[#F2F4F7] text-[#475467]',
};

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  isMobileOpen,
  onCloseMobile,
  adminName = 'Quản trị viên',
  adminBio = '',
  pendingNewCount = 0,
  pendingUpdateCount = 0,
  reportedViolationsCount = 0,
}) {
  const displayName = adminName || 'Quản trị viên';
  const displayBio = typeof adminBio === 'string' && adminBio.trim() ? adminBio.trim() : 'Quản trị hệ thống';
  const counts = {
    approvalNew: pendingNewCount,
    approvalUpdate: pendingUpdateCount,
    violations: reportedViolationsCount,
  };

  return (
    <aside
      aria-label="Điều hướng quản trị"
      className={`admin-sidebar fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-white border-r border-[#EAECF0] flex flex-col lg:static lg:translate-x-0 ${
        isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Mobile Sidebar Header */}
      <div className="lg:hidden px-4 py-3 border-b border-[#EAECF0] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#667085]">
          BrainZone Admin
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg cursor-pointer transition-colors"
          aria-label="Đóng menu"
          title="Đóng menu"
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">close</span>
        </button>
      </div>

      {/* Admin Identity Banner (đồng bộ phong cách Instructor Studio) */}
      <div className="px-3 pt-3.5 pb-1 shrink-0">
        <div className="relative overflow-hidden rounded-2xl border border-[#6E1A22]/40 bg-gradient-to-br from-[#3A0E16] via-[#681820] to-[#8A2128] px-4 py-3.5 shadow-[0_6px_18px_-8px_rgba(62,15,23,0.42)]">
          <svg
            aria-hidden="true"
            viewBox="0 0 120 80"
            fill="none"
            className="pointer-events-none select-none absolute -right-4 -top-4 h-24 w-24 opacity-80"
          >
            <circle cx="80" cy="24" r="28" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <circle cx="80" cy="24" r="46" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            <circle cx="80" cy="24" r="64" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          </svg>

          <div className="relative z-10 min-w-0">
            <div className="text-[14.5px] font-bold text-white leading-snug tracking-[-0.015em] truncate">
              {displayName}
            </div>
            <p className="text-[12px] text-white/75 leading-[1.45] line-clamp-2 mt-1">
              {displayBio}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav
        className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar"
        role="tablist"
        aria-orientation="vertical"
        aria-label="Điều hướng Admin Console"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {group.label && (
              <div className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#98A2B3] select-none">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const count = counts[item.id] || 0;
                const badgeClass = BADGE_CLASSES[item.badgeTone || 'neutral'];

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectTab(item.id)}
                    className={`admin-nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8241D]/30 ${
                      isActive
                        ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                        : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`material-symbols-outlined admin-nav-icon text-[20px] shrink-0 ${
                          isActive ? 'text-[#A8241D]' : 'text-[#667085]'
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {count > 0 && (
                      <span
                        className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center tabular-nums shrink-0 ${badgeClass}`}
                        aria-label={`${count} mục chờ xử lý`}
                      >
                        {count > 99 ? '99+' : count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
