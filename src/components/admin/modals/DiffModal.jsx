import React from 'react';

export default function DiffModal({ isOpen, onClose, onApprove, courseTitle = 'Thiết Kế Kiến Trúc Microservices v1.3' }) {
  if (!isOpen) return null;

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#D92D20]">difference</span>
            <span className="font-semibold text-sm text-[#101828]">So Sánh Khác Biệt: Bản Đang Phát Hành ↔ Bản Nháp Mới Đề Xuất</span>
          </div>
          <button onClick={onClose} className="text-[#667085] hover:text-[#101828] p-1 rounded cursor-pointer">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#D0D5DD] bg-slate-50 space-y-2">
              <div className="font-medium text-[#667085] uppercase text-[11px]">Bản Đang Phát Hành (v1.2)</div>
              <div className="font-semibold text-sm text-[#101828]">Module 3: Giao Dịch Phân Tán (3 bài học)</div>
              <ul className="space-y-1.5 text-[#475467] list-disc list-inside">
                <li>Bài 3.1: Hạn chế của Two-Phase Commit (2PC)</li>
                <li>Bài 3.2: Saga Choreography vs Orchestration</li>
                <li>Bài 3.3: Bài Lab thực hành Saga</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
              <div className="font-medium text-emerald-700 uppercase text-[11px]">Bản Nháp Mới Đề Xuất (v1.3)</div>
              <div className="font-semibold text-sm text-emerald-900">Module 3: Giao Dịch Phân Tán (5 bài học)</div>
              <ul className="space-y-1.5 text-emerald-800 list-disc list-inside font-medium">
                <li>Bài 3.1: Hạn chế của Two-Phase Commit (2PC)</li>
                <li>Bài 3.2: Saga Choreography vs Orchestration</li>
                <li className="font-bold text-emerald-700 bg-emerald-100/60 px-1 rounded">[MỚI] Bài 3.3: Transactional Outbox Pattern với Debezium</li>
                <li className="font-bold text-emerald-700 bg-emerald-100/60 px-1 rounded">[MỚI] Bài 3.4: Idempotent Consumer trong Kafka</li>
                <li>Bài 3.5: Bài Lab thực hành hoàn chỉnh</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex justify-end gap-2.5">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer">
            Đóng
          </button>
          <button
            onClick={() => {
              if (onApprove) onApprove(courseTitle);
              onClose();
            }}
            className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs cursor-pointer"
          >
            Duyệt &amp; Hợp Nhất Bản Live
          </button>
        </div>
      </div>
    </div>
  );
}
