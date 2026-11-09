import React from 'react';

/**
 * Reusable Stat Card Component (Thẻ Chỉ Số KPI / Thống Kê)
 * Phục vụ Student Dashboard, Instructor Studio, Admin Console.
 * Nhận trực tiếp các trường số liệu từ API backend (GET /api/v1/metrics hoặc stats).
 *
 * @param {Object} props
 * @param {string} props.title - Tiêu đề chỉ số (vd: "Streak liên tục", "Khóa học", "Doanh thu")
 * @param {string|number} props.value - Giá trị thống kê (vd: "12 ngày", "04 Khóa", 15400000)
 * @param {string} [props.icon] - Tên icon Material Symbols (vd: "local_fire_department", "menu_book", "verified", "schedule")
 * @param {string} [props.iconColor] - Mã màu hoặc class icon (vd: "text-[#E5382E]", "text-emerald-500", "text-blue-500")
 * @param {string} [props.valueColor] - Mã class màu cho text giá trị (vd: "text-[#E5382E]", "text-[#0E1424]")
 * @param {string} [props.subText] - Dòng chữ giải thích phụ bên dưới
 * @param {Object} [props.trend] - Xu hướng thay đổi { direction: 'up'|'down', percent: 12 }
 * @param {Function} [props.onClick] - Callback khi bấm vào thẻ KPI
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function StatCard({
  title = 'Chỉ số',
  value = 0,
  icon = 'analytics',
  iconColor = 'text-[#E5382E]',
  valueColor = 'text-[#0E1424]',
  subText,
  trend,
  onClick,
  className = '',
}) {
  return (
    <div
      onClick={onClick}
      className={`kpi-card bg-white border border-[#ECECF1] rounded-2xl p-4 shadow-xs transition-all ${
        onClick ? 'cursor-pointer hover:border-brand-300 hover:shadow-sm' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-[#6E6E7A] font-semibold truncate">
          <span className={`material-symbols-outlined text-lg ${iconColor} shrink-0`}>
            {icon}
          </span>
          <span className="truncate">{title}</span>
        </div>
        {trend && (
          <span
            className={`text-[11px] font-mono font-bold flex items-center ${
              trend.direction === 'up' ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            <span className="material-symbols-outlined text-xs">
              {trend.direction === 'up' ? 'trending_up' : 'trending_down'}
            </span>
            <span>{trend.percent}%</span>
          </span>
        )}
      </div>

      <div className={`text-xl font-bold ${valueColor} mt-1.5 truncate`}>
        {value}
      </div>

      {subText && (
        <div className="text-[11px] text-[#A6A6B0] mt-1 truncate">
          {subText}
        </div>
      )}
    </div>
  );
}
