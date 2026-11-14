import React, { useState } from 'react';

const COMMANDS = [
  { id: 'home', title: 'Đi đến Trang chủ Dashboard', category: 'Điều Hướng', tab: 'home', icon: 'dashboard' },
  { id: 'approvalNew', title: 'Kiểm duyệt khóa học mới nộp', category: 'Điều Hướng', tab: 'approvalNew', icon: 'fact_check' },
  { id: 'approvalUpdate', title: 'Duyệt bản cập nhật (Shadow Draft)', category: 'Điều Hướng', tab: 'approvalUpdate', icon: 'difference' },
  { id: 'violations', title: 'Quản lý khóa học vi phạm', category: 'Điều Hướng', tab: 'violations', icon: 'gavel' },
  { id: 'categories', title: 'Quản trị cây danh mục & chủ đề', category: 'Điều Hướng', tab: 'categories', icon: 'category' },
  { id: 'users', title: 'Quản trị tài khoản & phân quyền', category: 'Điều Hướng', tab: 'users', icon: 'group' },
  { id: 'audit', title: 'Xem nhật ký kiểm toán hệ thống', category: 'Điều Hướng', tab: 'audit', icon: 'history' },
  { id: 'dashboard', title: 'Báo cáo doanh thu & tăng trưởng', category: 'Điều Hướng', tab: 'dashboard', icon: 'analytics' },
  { id: 'services', title: 'Giám sát 6 Microservices', category: 'Điều Hướng', tab: 'services', icon: 'dns' }
];

export default function CommandPaletteModal({ isOpen, onClose, onNavigateTab }) {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const filteredCommands = COMMANDS.filter((cmd) =>
    cmd.title.toLowerCase().includes(search.toLowerCase()) ||
    cmd.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (tab) => {
    if (onNavigateTab) onNavigateTab(tab);
    setSearch('');
    onClose();
  };

  return (
    <div className="lms-modal fixed inset-0 z-[120] modal-backdrop flex items-start justify-center pt-20 p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-xl overflow-hidden animate-pop-in">
        <div className="p-3 border-b border-[#EAECF0] flex items-center gap-3">
          <span className="material-symbols-outlined text-[#667085] text-lg">search</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
            placeholder="Gõ lệnh hoặc tìm trang điều hướng..."
            className="w-full text-sm bg-transparent border-0 focus:outline-none text-[#101828] placeholder-[#98A2B3]"
          />
          <kbd className="px-2 py-0.5 text-[10px] bg-slate-100 border border-[#D0D5DD] rounded text-[#667085] font-mono">ESC</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1 text-xs">
          {filteredCommands.length === 0 ? (
            <div className="p-6 text-center text-[#667085]">
              Không tìm thấy lệnh nào phù hợp.
            </div>
          ) : (
            filteredCommands.map((cmd) => (
              <button
                key={cmd.id}
                onClick={() => handleSelect(cmd.tab)}
                className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-base text-[#667085] group-hover:text-[#D92D20]">
                    {cmd.icon}
                  </span>
                  <span className="font-medium text-[#101828]">{cmd.title}</span>
                </div>
                <span className="badge badge-navy text-[11px]">{cmd.category}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
