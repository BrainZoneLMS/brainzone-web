import React from 'react';

/**
 * Reusable Notification Card Component (Thẻ Thông Báo Cá Nhân)
 * Phục vụ trung tâm thông báo học viên, giảng viên và quản trị viên.
 * Nhận trực tiếp dữ liệu từ API (GET /api/v1/notifications).
 *
 * @param {Object} props
 * @param {Object} props.notification - Dữ liệu thông báo từ API
 * @param {string|number} props.notification.id - ID thông báo
 * @param {string} props.notification.title - Tiêu đề thông báo
 * @param {string} props.notification.content - Nội dung tóm tắt
 * @param {string} [props.notification.time] - Thời gian phát hành (vd: "10 phút trước", "Hôm qua")
 * @param {boolean} [props.notification.isRead=false] - Trạng thái đã đọc
 * @param {'course'|'cert'|'system'|'quiz'|'badge'} [props.notification.type='system'] - Phân loại
 * @param {string} [props.notification.actionUrl] - Link hành động khi click
 * @param {Function} [props.onMarkRead] - Callback đánh dấu đã đọc
 * @param {Function} [props.onAction] - Callback khi bấm vào thông báo
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function NotificationCard({
  notification = {},
  onMarkRead,
  onAction,
  className = '',
}) {
  const id = notification.id || 'notif-1';
  const title = notification.title || 'Thông báo mới';
  const content = notification.content || notification.message || '';
  const time = notification.time || notification.createdAt || 'Vừa xong';
  const isRead = Boolean(notification.isRead || notification.read);
  const type = notification.type || 'system';

  const typeConfig = {
    course: { icon: 'school', color: 'text-indigo-600', bg: 'bg-indigo-50' },
    cert: { icon: 'workspace_premium', color: 'text-emerald-600', bg: 'bg-emerald-50' },
    quiz: { icon: 'quiz', color: 'text-amber-600', bg: 'bg-amber-50' },
    badge: { icon: 'military_tech', color: 'text-purple-600', bg: 'bg-purple-50' },
    system: { icon: 'notifications', color: 'text-[#E5382E]', bg: 'bg-rose-50' },
  };

  const currentType = typeConfig[type] || typeConfig.system;

  const handleClick = () => {
    if (!isRead && typeof onMarkRead === 'function') {
      onMarkRead(id);
    }
    if (typeof onAction === 'function') {
      onAction(notification);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
        isRead
          ? 'bg-white border-[#ECECF1] hover:bg-slate-50'
          : 'bg-[#FDECEB]/25 border-rose-200 hover:bg-[#FDECEB]/40'
      } ${className}`}
    >
      <div
        className={`w-8 h-8 rounded-lg ${currentType.bg} ${currentType.color} flex items-center justify-center shrink-0 mt-0.5`}
      >
        <span className="material-symbols-outlined text-base">
          {currentType.icon}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className={`text-xs font-bold truncate ${isRead ? 'text-[#0E1424]' : 'text-[#E5382E]'}`}>
            {title}
          </h4>
          {!isRead && (
            <span className="w-2 h-2 rounded-full bg-[#E5382E] shrink-0" title="Chưa đọc"></span>
          )}
        </div>
        <p className="text-[11px] text-[#6E6E7A] line-clamp-2 mt-0.5 leading-snug">
          {content}
        </p>
        <span className="text-[10px] text-[#A6A6B0] block mt-1 font-mono">
          {time}
        </span>
      </div>
    </div>
  );
}
