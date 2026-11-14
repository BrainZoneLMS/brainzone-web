import React from 'react';

export default function ChangeLogModal({
  isOpen,
  onClose,
  setIsChangeLogModalOpen = onClose
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">Bản Ghi Thay Đổi (ChangeLog v1.3 vs v1.2)</h3>
              <button
                type="button"
                onClick={() => setIsChangeLogModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="font-bold">+ Bổ sung bài giảng 3.3: Transactional Outbox Pattern</div>
                <div className="text-[11px] text-emerald-800">Thời lượng 32:10 • Nguồn MinIO S3 1080p</div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="font-bold">+ Bổ sung tài liệu đính kèm docker-compose-debezium-postgres.yml</div>
                <div className="text-[11px] text-emerald-800">Kích thước 15.4 KB</div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 space-y-1">
                <div className="font-bold">~ Tối ưu cấu hình bài thi Quiz Module 3</div>
                <div className="text-[11px] text-blue-800">Cập nhật 10 câu hỏi trắc nghiệm chuyên sâu</div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsChangeLogModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#101828] text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
  );
}
