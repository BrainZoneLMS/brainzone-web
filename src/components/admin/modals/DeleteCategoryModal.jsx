import React from 'react';

export default function DeleteCategoryModal({
  isOpen,
  category,
  onClose,
  isDeleting,
  onConfirmDelete
}) {
  if (!isOpen || !category) return null;

  const catName = category.name || category.title || 'Danh mục';
  const courseCount = Number(category.courseCount) || 0;

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
        {/* Header */}
        <div className="flex items-center gap-2.5 text-rose-600">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-xl">delete_forever</span>
          </div>
          <div>
            <h3 className="font-bold text-base text-[#101828]">Xác Nhận Xóa Danh Mục</h3>
            <span className="text-xs text-[#667085] font-mono">ID: {category.id || category.categoryId}</span>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3 text-xs text-[#475467] leading-relaxed">
          <p>
            Bạn có chắc chắn muốn xóa vĩnh viễn danh mục{' '}
            <strong className="text-[#101828] font-semibold font-sans">"{catName}"</strong> khỏi hệ thống không? Thao tác này không thể hoàn tác.
          </p>

          {courseCount > 0 ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
              <span className="material-symbols-outlined text-amber-600 text-base shrink-0 mt-0.5">warning</span>
              <div className="space-y-0.5">
                <span className="font-semibold block">Lưu ý ràng buộc nghiệp vụ:</span>
                <span className="text-[11px] block text-amber-800">
                  Danh mục này hiện đang liên kết với <strong>{courseCount} khóa học</strong>. Theo quy tắc BR-CAT-01, hệ thống máy chủ sẽ từ chối xóa (409 Conflict) nếu danh mục vẫn còn khóa học trực thuộc.
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0] text-[#475467] flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-500 text-base">info</span>
              <span>Danh mục chưa có khóa học nào trực thuộc. Có thể xóa an toàn.</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EAECF0]">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer disabled:opacity-50 transition-colors"
          >
            Hủy Bỏ
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelete(category)}
            disabled={isDeleting}
            className="tactile-btn px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition-colors"
          >
            {isDeleting ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                <span>Đang xóa...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">delete</span>
                <span>Xác Nhận Xóa</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
