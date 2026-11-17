import React, { useState, useEffect } from 'react';

/**
 * Global Toast Notification Manager
 * Đồng bộ với Toast Notification Engine từ common.js
 */
export default function Toast() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    // Đăng ký window.showToast thống nhất toàn hệ thống nối thẳng vào React state
    window.showToast = (title, message, type = 'info') => {
      window.dispatchEvent(
        new CustomEvent('lms:toast', {
          detail: { title, message, type, id: Date.now() + Math.random() }
        })
      );
    };

    // Lắng nghe sự kiện hiển thị Toast từ React components hoặc vanilla JS
    const handleShowToast = (event) => {
      const { title, message, type = 'info', id = Date.now() + Math.random() } = event.detail || {};
      setToasts((prev) => [...prev, { id, title, message, type }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    };

    window.addEventListener('lms:toast', handleShowToast);
    return () => {
      window.removeEventListener('lms:toast', handleShowToast);
    };
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[250] space-y-3 pointer-events-none">
      {toasts.map((toast) => {
        let icon = 'info';
        let borderColor = 'border-[#ECECF1]';
        let iconBg = 'bg-blue-50 text-blue-600';

        if (toast.type === 'success') {
          icon = 'check_circle';
          borderColor = 'border-emerald-200';
          iconBg = 'bg-emerald-50 text-emerald-600';
        } else if (toast.type === 'error') {
          icon = 'error';
          borderColor = 'border-rose-200';
          iconBg = 'bg-rose-50 text-[#E5382E]';
        } else if (toast.type === 'warning') {
          icon = 'warning';
          borderColor = 'border-amber-200';
          iconBg = 'bg-amber-50 text-amber-600';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 bg-white rounded-xl border shadow-xl max-w-sm w-full transition-all duration-300 animate-pop-in ${borderColor}`}
          >
            <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
              <span className="material-symbols-outlined text-lg">{icon}</span>
            </div>
            <div className="flex-1 min-w-0 text-xs">
              <div className="font-bold text-[#17171C] text-sm">{toast.title}</div>
              <div className="text-[#6E6E7A] mt-0.5 leading-relaxed">{toast.message}</div>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-[#A6A6B0] hover:text-[#17171C] transition-colors p-0.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Helper gọi hiển thị Toast
 */
export const triggerToast = (title, message, type = 'info') => {
  if (typeof window.showToast === 'function') {
    window.showToast(title, message, type);
  } else {
    window.dispatchEvent(
      new CustomEvent('lms:toast', {
        detail: { title, message, type, id: Date.now() }
      })
    );
  }
};
