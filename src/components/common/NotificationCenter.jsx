import React, { useState, useEffect, useRef, useMemo, useId, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../hooks/useNotifications';
import { getNotificationErrorMessage, formatNotificationTime } from '../../api/notification-service';

const DEFAULT_MODAL_TABS = [
  { key: 'all', label: 'Tất cả', isRead: null, type: null },
  { key: 'unread', label: 'Chưa đọc', isRead: false, type: null },
  { key: 'COURSE', label: 'Khóa học', isRead: null, type: 'COURSE' },
  { key: 'ENROLLMENT', label: 'Ghi danh', isRead: null, type: 'ENROLLMENT' },
  { key: 'ASSESSMENT', label: 'Kiểm tra', isRead: null, type: 'ASSESSMENT' },
  { key: 'COMMUNITY', label: 'Cộng đồng', isRead: null, type: 'COMMUNITY' },
  { key: 'SYSTEM', label: 'Hệ thống', isRead: null, type: 'SYSTEM' }
];

const ADMIN_MODAL_TABS = [
  { key: 'all', label: 'Tất cả', isRead: null, type: null },
  { key: 'unread', label: 'Chưa đọc', isRead: false, type: null },
  { key: 'COURSE', label: 'Kiểm duyệt & Khóa học', isRead: null, type: 'COURSE' },
  { key: 'COMMUNITY', label: 'Cộng đồng & Vi phạm', isRead: null, type: 'COMMUNITY' },
  { key: 'SYSTEM', label: 'Hệ thống & Hạ tầng', isRead: null, type: 'SYSTEM' }
];

function isSafeRelativeRoute(rawUrl) {
  return typeof rawUrl === 'string' && /^\/[a-zA-Z0-9\-_/?=&#%]+$/.test(rawUrl);
}

/**
 * Trung tâm Thông báo dùng chung cho Học viên, Giảng viên, Trình phát bài học và Quản trị viên.
 * Kết nối đầy đủ 6 API của NotificationController (/api/v1/notifications/*) và giữ fallback Demo.
 */
export default function NotificationCenter({
  variant = 'default',
  allowDelete = variant !== 'admin',
  onNavigateTab,
  buttonClassName,
  iconClassName = 'text-xl text-[#6E6E7A]',
  badgeSizeClassName = 'min-w-[18px] h-[18px] text-[10px]',
  pageSize = 20
}) {
  const isAdmin = variant === 'admin';
  const navigate = useNavigate();

  const headingId = useId();
  const dropdownId = useId();
  const containerRef = useRef(null);
  const dialogRef = useRef(null);
  const pressedOutsideDialogRef = useRef(false);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownTab, setDropdownTab] = useState('all'); // 'all' | 'unread'
  const [modalTab, setModalTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    notifications,
    unreadCount,
    pagination,
    selectedNotification,
    setSelectedNotification,
    loading,
    actionLoading,
    detailLoading,
    error,
    isDemo,
    fetchNotifications,
    refreshNotifications,
    fetchNotificationDetail,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    loadMore
  } = useNotifications({ variant, pageSize, autoFetch: true });

  const modalTabs = isAdmin ? ADMIN_MODAL_TABS : DEFAULT_MODAL_TABS;

  const openModalDialog = useCallback(() => {
    setIsDropdownOpen(false);
    const dialog = dialogRef.current;
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
    const activeTabConfig = modalTabs.find((t) => t.key === modalTab) || modalTabs[0];
    fetchNotifications({ page: 0, isRead: activeTabConfig.isRead, type: activeTabConfig.type });
  }, [fetchNotifications, modalTab, modalTabs]);

  const closeModalDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  const handleDialogClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
  }, []);

  // Đăng ký cờ quản lý React & bridge tương thích với legacy inline handler nếu còn được gọi
  useEffect(() => {
    window.__reactNotificationsManaged = true;

    window.toggleNotificationDropdown = () => {
      setIsDropdownOpen((prev) => {
        const next = !prev;
        if (next) {
          refreshNotifications({
            page: 0,
            isRead: dropdownTab === 'unread' ? false : null,
            type: null
          });
        }
        return next;
      });
      const roleMenu = document.getElementById('roleSwitcherMenu');
      if (roleMenu) roleMenu.classList.add('hidden');
    };

    if (isAdmin) {
      window.openAdminNotificationsModal = openModalDialog;
    } else {
      window.openAllNotificationsModal = openModalDialog;
    }

    return () => {
      window.__reactNotificationsManaged = false;
      window.toggleNotificationDropdown = undefined;
      if (isAdmin) {
        window.openAdminNotificationsModal = undefined;
      } else {
        window.openAllNotificationsModal = undefined;
      }
    };
  }, [isAdmin, openModalDialog, refreshNotifications, dropdownTab]);

  // Đóng dropdown khi click ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isDropdownOpen) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const handleToggleBell = () => {
    const roleMenu = document.getElementById('roleSwitcherMenu');
    if (roleMenu) roleMenu.classList.add('hidden');

    setIsDropdownOpen((prev) => {
      const next = !prev;
      if (next) {
        refreshNotifications({
          page: 0,
          isRead: dropdownTab === 'unread' ? false : null,
          type: null
        });
      }
      return next;
    });
  };

  const handleSwitchDropdownTab = (tabKey) => {
    setDropdownTab(tabKey);
    fetchNotifications({
      page: 0,
      isRead: tabKey === 'unread' ? false : null,
      type: null
    });
  };

  const handleSwitchModalTab = (tabKey) => {
    setModalTab(tabKey);
    const config = modalTabs.find((t) => t.key === tabKey) || modalTabs[0];
    fetchNotifications({
      page: 0,
      isRead: config.isRead,
      type: config.type
    });
  };

  const handleMarkSingleRead = async (item, e) => {
    if (e) e.stopPropagation();
    if (!item || item.isRead) return;
    try {
      await markAsRead(item.id);
      window.showToast?.('Đã đánh dấu đã đọc', `"${item.title}"`, 'info');
    } catch (err) {
      window.showToast?.('Lỗi thông báo', getNotificationErrorMessage(err), 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markAllAsRead();
      const updated = Number(res?.updatedCount ?? 0);
      window.showToast?.(
        'Thành công',
        isDemo || updated === 0
          ? 'Đã đánh dấu tất cả thông báo là đã đọc.'
          : `Đã đánh dấu ${updated} thông báo là đã đọc.`,
        'success'
      );
    } catch (err) {
      window.showToast?.('Lỗi thông báo', getNotificationErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (item, e) => {
    if (e) e.stopPropagation();
    if (!allowDelete || !item?.id) return;
    try {
      await deleteNotification(item.id);
      window.showToast?.('Đã xóa thông báo', 'Thông báo đã được gỡ khỏi danh sách.', 'info');
    } catch (err) {
      window.showToast?.('Không thể xóa thông báo', getNotificationErrorMessage(err), 'error');
    }
  };

  const handleInspectNotification = async (item, { fromDropdown = false } = {}) => {
    if (!item) return;

    if (!item.isRead) {
      try {
        await markAsRead(item.id);
      } catch (err) {
        console.warn('Could not mark notification read on inspect:', err);
      }
    }

    if (fromDropdown) {
      setIsDropdownOpen(false);
      const dialog = dialogRef.current;
      if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      }
    }

    try {
      await fetchNotificationDetail(item.id);
    } catch (err) {
      setSelectedNotification(item);
      console.warn('Could not fetch notification detail:', err);
    }
  };

  const handleNavigateAction = (item, e) => {
    if (e) e.stopPropagation();
    if (!item) return;

    if (!item.isRead) {
      markAsRead(item.id).catch(() => {});
    }

    const targetTab = item.data?.targetTab;
    const rawUrl = item.data?.url;

    if (isAdmin && targetTab && typeof onNavigateTab === 'function') {
      setIsDropdownOpen(false);
      closeModalDialog();
      onNavigateTab(targetTab);
      window.showToast?.(
        'Điều hướng tác vụ',
        `Đang mở phân hệ liên quan${item.data?.ref ? ` [${item.data.ref}]` : ''}.`,
        'info'
      );
      return;
    }

    if (isSafeRelativeRoute(rawUrl)) {
      setIsDropdownOpen(false);
      closeModalDialog();
      navigate(rawUrl);
      return;
    }

    if (item.data?.courseId) {
      setIsDropdownOpen(false);
      closeModalDialog();
      navigate(`/course-detail?courseId=${encodeURIComponent(item.data.courseId)}`);
      return;
    }

    handleInspectNotification(item, { fromDropdown: isDropdownOpen });
  };

  // Fallback light-dismiss cho Safari (<dialog closedby="any">)
  const isPointerOutsideDialog = (e, dialogEl) => {
    if (!dialogEl) return false;
    const r = dialogEl.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handleDialogPointerDown = (e) => {
    pressedOutsideDialogRef.current = isPointerOutsideDialog(e, dialogRef.current);
  };

  const handleDialogPointerUp = (e) => {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      if (pressedOutsideDialogRef.current && isPointerOutsideDialog(e, dialogRef.current)) {
        closeModalDialog();
      }
    }
    pressedOutsideDialogRef.current = false;
  };

  const dropdownItems = useMemo(() => {
    if (dropdownTab === 'unread') {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, dropdownTab]);

  const modalFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((item) => {
      if (modalTab === 'unread' && item.isRead) return false;
      if (modalTab !== 'all' && modalTab !== 'unread' && item.type !== modalTab) return false;
      if (!q) return true;
      const refStr = String(item.data?.ref || '').toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.typeLabel.toLowerCase().includes(q) ||
        refStr.includes(q)
      );
    });
  }, [notifications, modalTab, searchQuery]);

  const defaultButtonCls =
    buttonClassName ||
    'tactile-btn relative p-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shadow-2xs';

  return (
    <div className="relative" id="notifCenterContainer" ref={containerRef}>
      {/* Bell Trigger */}
      <button
        type="button"
        id="notifBellBtn"
        onClick={handleToggleBell}
        aria-expanded={isDropdownOpen}
        aria-controls={dropdownId}
        aria-label={isAdmin ? 'Trung tâm cảnh báo hệ thống' : 'Trung tâm thông báo'}
        title={isAdmin ? 'Trung tâm thông báo hệ thống' : 'Trung tâm thông báo'}
        className={defaultButtonCls}
      >
        <span className={`material-symbols-outlined ${iconClassName}`}>notifications</span>
        {unreadCount > 0 && (
          <span
            id={isAdmin ? 'notifBellBadge' : undefined}
            className={`notif-badge-count absolute -top-1 -right-1 px-1 bg-[#E5382E] text-white font-bold rounded-full flex items-center justify-center font-mono border-2 border-white ${badgeSizeClassName}`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isDropdownOpen && (
        <div
          id={dropdownId}
          className={`absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#ECECF1] rounded-2xl shadow-2xl z-50 text-xs animate-pop-in text-[#17171C] ${
            isAdmin ? 'overflow-hidden' : 'p-4 space-y-3'
          }`}
        >
          {/* Dropdown Header */}
          <div
            className={
              isAdmin
                ? 'p-3.5 border-b border-[#ECECF1] bg-white flex items-center justify-between'
                : 'flex items-center justify-between pb-2 border-b border-[#ECECF1]'
            }
          >
            <div className="flex items-center gap-2">
              {!isAdmin && (
                <span className="material-symbols-outlined text-[#E5382E] text-base">notifications_active</span>
              )}
              <span className="font-bold text-sm text-[#0E1424]">
                {isAdmin ? 'Cảnh Báo Quản Trị' : 'Thông Báo Cá Nhân'}
              </span>
              <span
                id={isAdmin ? 'notifDropdownBadge' : undefined}
                className="px-2 py-0.5 rounded-full bg-[#FDECEB] text-[#E5382E] text-[11px] font-mono font-bold"
              >
                {unreadCount} mới
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={actionLoading || unreadCount === 0}
                className="text-[11px] text-[#E5382E] hover:underline font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                {isAdmin && <span className="material-symbols-outlined text-xs">done_all</span>}
                <span>Đọc tất cả</span>
              </button>
            </div>
          </div>

          {/* Tabs in Dropdown */}
          <div className={isAdmin ? 'px-3.5 pt-2.5 flex items-center gap-1.5' : 'flex items-center gap-1.5 pb-1'} id="notifTabs">
            <button
              type="button"
              onClick={() => handleSwitchDropdownTab('all')}
              className={`notif-tab-btn px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                dropdownTab === 'all'
                  ? 'font-bold bg-[#E5382E] text-white'
                  : 'font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => handleSwitchDropdownTab('unread')}
              className={`notif-tab-btn px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                dropdownTab === 'unread'
                  ? 'font-bold bg-[#E5382E] text-white'
                  : 'font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
              }`}
            >
              Chưa đọc
            </button>
            <button
              type="button"
              onClick={() =>
                refreshNotifications({
                  page: 0,
                  isRead: dropdownTab === 'unread' ? false : null,
                  type: null
                })
              }
              title="Làm mới"
              className="ml-auto p-1.5 rounded-lg text-[#6E6E7A] hover:text-[#E5382E] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <span className={`material-symbols-outlined text-base ${loading ? 'animate-spin' : ''}`}>refresh</span>
            </button>
          </div>

          {/* Error Notice */}
          {error && (
            <div className={isAdmin ? 'mx-3.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center justify-between gap-2' : 'p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center justify-between gap-2'}>
              <span className="truncate">{error}</span>
              <button
                type="button"
                onClick={() => refreshNotifications({ page: 0 })}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Dropdown List */}
          <div
            id={isAdmin ? 'adminNotifDropdownList' : 'notifListContainer'}
            className={
              isAdmin
                ? 'max-h-[300px] overflow-y-auto custom-scrollbar divide-y divide-[#ECECF1]'
                : 'space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-0.5'
            }
          >
            {loading && dropdownItems.length === 0 ? (
              <div className="py-8 text-center text-[#6E6E7A] text-xs space-y-2">
                <span className="material-symbols-outlined text-2xl animate-spin text-[#E5382E]">progress_activity</span>
                <div>Đang tải thông báo...</div>
              </div>
            ) : dropdownItems.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-xl">notifications_off</span>
                </div>
                <div className="text-xs font-bold text-[#0E1424]">Không có thông báo nào</div>
                <div className="text-[11px] text-[#6E6E7A]">
                  {dropdownTab === 'unread'
                    ? 'Bạn không có thông báo chưa đọc nào.'
                    : 'Bạn đã xem hết toàn bộ các cập nhật trong mục này.'}
                </div>
              </div>
            ) : (
              dropdownItems.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    isAdmin && item.data?.targetTab
                      ? handleNavigateAction(item)
                      : handleInspectNotification(item, { fromDropdown: true })
                  }
                  className={
                    isAdmin
                      ? `p-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                          item.isRead ? 'bg-white opacity-80' : 'bg-[#FDECEB]/25'
                        } cursor-pointer group`
                      : `p-3 rounded-xl transition-all border ${
                          item.isRead ? 'bg-white border-[#ECECF1]' : 'bg-[#FDECEB]/30 border-[#FBD8D6]'
                        } hover:border-[#E5382E]/40 flex items-start gap-3 group cursor-pointer`
                  }
                >
                  <div className={`w-8 h-8 rounded-lg ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5`}>
                    <span className="material-symbols-outlined text-sm">{item.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-bold line-clamp-1 group-hover:text-[#E5382E] transition-colors ${
                          item.isRead ? 'text-[#0E1424]' : 'text-[#E5382E]'
                        }`}
                      >
                        {item.title}
                      </span>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#E5382E] shrink-0" title="Chưa đọc" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6E6E7A] mt-0.5 line-clamp-2 leading-relaxed">{item.message}</p>
                    <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-slate-100/80 text-[10px]">
                      <span className="font-mono text-[#A6A6B0] flex items-center gap-1.5 truncate">
                        <span>{item.time}</span>
                        {item.data?.ref && (
                          <>
                            <span>•</span>
                            <span className="text-[#E5382E] font-semibold">{item.data.ref}</span>
                          </>
                        )}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(item, e)}
                            className="hover:text-[#E5382E] text-slate-500 cursor-pointer transition-colors font-semibold"
                          >
                            Đã đọc
                          </button>
                        )}
                        {allowDelete && (
                          <button
                            type="button"
                            onClick={(e) => handleDelete(item, e)}
                            className="hover:text-[#E5382E] text-slate-400 cursor-pointer transition-colors"
                            title="Xóa thông báo"
                            aria-label="Xóa thông báo"
                          >
                            <span className="material-symbols-outlined text-xs">delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Dropdown Footer */}
          <div className={isAdmin ? 'p-2.5 border-t border-[#ECECF1] bg-slate-50/70' : 'pt-2 border-t border-[#ECECF1]'}>
            <button
              type="button"
              onClick={openModalDialog}
              className="tactile-btn w-full py-2.5 px-3 rounded-xl bg-[#F7F7F9] hover:bg-[#FDECEB] text-[#17171C] hover:text-[#E5382E] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-[#ECECF1] hover:border-[#FBD8D6] cursor-pointer"
            >
              <span>Xem chi tiết</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      {/* Native Top-Layer <dialog> Modal */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby={headingId}
        onClose={handleDialogClose}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        className={`lms-dialog flex-col p-0 m-auto bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-[calc(100vw-1.5rem)] ${
          isAdmin ? 'max-w-3xl max-h-[90vh]' : 'max-w-2xl max-h-[86vh]'
        } overflow-hidden text-[#17171C]`}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">notifications_active</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 id={headingId} className="font-bold text-base text-[#0E1424] truncate">
                  {isAdmin ? 'Trung Tâm Cảnh Báo & Thông Báo Hệ Thống' : 'Chi Tiết Thông Báo'}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                    unreadCount === 0 ? 'bg-slate-100 text-slate-600' : 'bg-[#E5382E] text-white'
                  }`}
                >
                  {unreadCount} chưa đọc
                </span>
                {isDemo && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-mono font-semibold">
                    DEMO DATA
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E6E7A] mt-0.5 truncate">
                {isAdmin
                  ? 'Toàn bộ cảnh báo vận hành, yêu cầu kiểm duyệt và sự kiện an ninh toàn sàn LMS'
                  : 'Toàn bộ thông báo hoạt động học tập, ghi danh, bài thi và hệ thống'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={actionLoading || unreadCount === 0}
              className="tactile-btn hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-[#FDECEB] hover:border-[#FBD8D6] text-xs font-semibold text-[#E5382E] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-sm">done_all</span>
              <span>Đọc tất cả</span>
            </button>
            <button
              type="button"
              onClick={closeModalDialog}
              aria-label="Đóng hộp thoại thông báo"
              title="Đóng"
              className="p-1.5 text-[#6E6E7A] hover:text-[#17171C] rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>

        {/* Admin Immutable Audit Notice Banner */}
        {isAdmin && (
          <div className="px-4 sm:px-5 py-2.5 bg-amber-50/80 border-b border-amber-200/70 flex items-center gap-2.5 text-xs text-amber-950 shrink-0">
            <span className="material-symbols-outlined text-base text-amber-700 shrink-0">verified_user</span>
            <div className="flex-1 leading-relaxed">
              <span className="font-bold">Quy chuẩn kiểm toán an toàn (Audit Trail Policy): </span>
              <span>
                Đối với tài khoản Quản trị viên (Admin), toàn bộ lịch sử thông báo và cảnh báo vận hành được lưu vết bất biến và{' '}
                <strong>không thể bị xóa</strong> nhằm bảo đảm tính minh bạch đối soát.
              </span>
            </div>
          </div>
        )}

        {/* Filter Controls & Search Bar */}
        <div className="p-3.5 sm:p-4 border-b border-[#ECECF1] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            {modalTabs.map((tab) => {
              const active = modalTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleSwitchModalTab(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer shrink-0 ${
                    active
                      ? isAdmin
                        ? 'font-bold bg-[#A8241D] text-white shadow-2xs'
                        : 'font-bold bg-[#E5382E] text-white shadow-2xs'
                      : 'font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56 shrink-0">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm thông báo..."
              aria-label="Tìm kiếm thông báo"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-[#ECECF1] rounded-xl focus:bg-white focus:outline-none focus:border-[#E5382E] transition-colors"
            />
          </div>
        </div>

        {/* Selected Notification Detail Preview (GET /api/v1/notifications/{id}) */}
        {selectedNotification && (
          <div className="mx-3 sm:mx-4 mt-3 p-3.5 rounded-xl bg-slate-50 border border-[#ECECF1] text-xs space-y-1.5 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${selectedNotification.badgeClass}`}>
                  {selectedNotification.typeLabel}
                </span>
                <span className="font-bold text-sm text-[#0E1424]">{selectedNotification.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                aria-label="Đóng chi tiết"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>
            {detailLoading ? (
              <div className="text-[#6E6E7A] italic">Đang tải chi tiết...</div>
            ) : (
              <>
                <p className="text-[#3F3F49] leading-relaxed">{selectedNotification.message}</p>
                <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-[11px] font-mono text-[#6E6E7A]">
                  <span>
                    Tạo lúc: {selectedNotification.createdAt ? formatNotificationTime(selectedNotification.createdAt) : selectedNotification.time}
                    {selectedNotification.readAt && ` • Đọc lúc: ${formatNotificationTime(selectedNotification.readAt)}`}
                  </span>
                  {(selectedNotification.data?.url || selectedNotification.data?.courseId || (isAdmin && selectedNotification.data?.targetTab)) && (
                    <button
                      type="button"
                      onClick={(e) => handleNavigateAction(selectedNotification, e)}
                      className="text-[#E5382E] font-bold hover:underline cursor-pointer"
                    >
                      Mở liên kết chi tiết →
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Notifications List Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-2.5 bg-slate-50/40">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => refreshNotifications({ page: 0 })}
                className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 font-bold hover:bg-rose-100 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          )}

          {loading && modalFilteredItems.length === 0 ? (
            <div className="py-12 text-center text-[#6E6E7A] space-y-2">
              <span className="material-symbols-outlined text-3xl animate-spin text-[#E5382E]">progress_activity</span>
              <div className="text-xs">Đang đồng bộ thông báo từ máy chủ...</div>
            </div>
          ) : modalFilteredItems.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-2xl">notifications_off</span>
              </div>
              <div className="text-sm font-bold text-[#0E1424]">Không tìm thấy thông báo nào</div>
              <div className="text-xs text-[#6E6E7A]">
                Không có thông báo phù hợp với bộ lọc hiện tại.
              </div>
            </div>
          ) : (
            <>
              {modalFilteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleInspectNotification(item)}
                  className={`p-3.5 sm:p-4 rounded-xl border ${
                    item.isRead ? 'bg-white border-[#ECECF1]' : 'bg-rose-50/30 border-rose-200/70'
                  } transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:border-[#FBD8D6] hover:shadow-xs cursor-pointer`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`w-9 h-9 rounded-xl ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                      <span className="material-symbols-outlined text-lg">{item.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#0E1424] group-hover:text-[#E5382E] transition-colors">
                          {item.title}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${item.badgeClass}`}>
                          {item.typeLabel}
                        </span>
                        {item.data?.ref && (
                          <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-slate-100 text-slate-700">
                            {item.data.ref}
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 text-[11px] font-bold rounded-md ${
                            !item.isRead ? 'bg-[#E5382E] text-white' : 'bg-slate-100 text-slate-500 font-medium'
                          }`}
                        >
                          {!item.isRead ? 'Chưa đọc' : 'Đã đọc'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E6E7A] mt-1 leading-relaxed">{item.message}</p>
                      <div className="flex items-center gap-3 text-[11px] text-[#A6A6B0] mt-1.5 font-mono">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">schedule</span>
                          <span>{item.time}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto justify-end">
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={(e) => handleMarkSingleRead(item, e)}
                        className="tactile-btn px-2.5 py-1.5 text-xs text-[#6E6E7A] hover:text-[#17171C] rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 font-medium flex items-center gap-1 cursor-pointer"
                        title="Đánh dấu đã đọc"
                      >
                        <span className="material-symbols-outlined text-sm">mark_email_read</span>
                        <span>Đã đọc</span>
                      </button>
                    )}

                    {allowDelete && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item, e)}
                        className="tactile-btn px-2.5 py-1.5 text-xs text-slate-500 hover:text-[#E5382E] rounded-lg border border-[#ECECF1] bg-white hover:bg-rose-50 font-medium flex items-center gap-1 cursor-pointer"
                        title="Xóa thông báo"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                        <span>Xóa</span>
                      </button>
                    )}

                    {isAdmin && item.data?.targetTab && (
                      <button
                        type="button"
                        onClick={(e) => handleNavigateAction(item, e)}
                        className="tactile-btn px-3 py-1.5 text-xs rounded-xl bg-[#A8241D] hover:bg-[#8D1D17] text-white font-bold flex items-center gap-1 cursor-pointer shadow-2xs transition-colors"
                      >
                        <span>Xử lý ngay</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {!pagination.last && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loading}
                    className="tactile-btn px-4 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#17171C] cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Đang tải...' : 'Tải thêm thông báo'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between text-xs text-[#6E6E7A] shrink-0">
          <div className="flex items-center gap-1.5">
            {isAdmin && <span className="material-symbols-outlined text-base text-slate-400">lock</span>}
            <span>
              Hiển thị <strong>{modalFilteredItems.length}</strong>
              {!isDemo && pagination.totalElements > modalFilteredItems.length
                ? ` / ${pagination.totalElements}`
                : ''}{' '}
              thông báo (<span className="text-[#E5382E] font-bold">{unreadCount} chưa đọc</span>)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={actionLoading || unreadCount === 0}
              className="tactile-btn sm:hidden px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-white text-xs font-semibold text-[#17171C] disabled:opacity-40"
            >
              Đọc tất cả
            </button>
            <button
              type="button"
              onClick={closeModalDialog}
              className="tactile-btn px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-[#17171C] font-semibold border border-[#ECECF1] transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
