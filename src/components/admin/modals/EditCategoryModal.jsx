import React, { useState, useEffect } from 'react';

export default function EditCategoryModal({ isOpen, category, onClose, onSave, onDelete }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    if (category) {
      setName(category.name || category.title || '');
      setSlug(category.slug || '');
      setDesc(category.desc || '');
    }
  }, [category]);

  if (!isOpen || !category) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (onSave) {
      onSave({
        ...category,
        name: name.trim(),
        title: name.trim(),
        slug: slug.trim(),
        desc: desc.trim()
      });
    }

    onClose();
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
        <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#D92D20]">edit</span>
            <h3 className="font-semibold text-base text-[#101828]">Chỉnh Sửa Danh Mục Đào Tạo</h3>
          </div>
          <button onClick={onClose} className="text-[#667085] hover:text-[#101828] p-1 rounded cursor-pointer">
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#101828] mb-1">Tên danh mục <span className="text-[#D92D20]">*</span></label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#101828] mb-1">Đường dẫn URL (Slug)</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] font-mono text-[#101828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#101828] mb-1">Mô tả chủ đề trực thuộc</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#EAECF0]">
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(category);
                }}
                className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-sm">delete</span>
                <span>Xóa Danh Mục</span>
              </button>
            ) : <div />}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#D0D5DD] font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs cursor-pointer"
              >
                Cập Nhật Thay Đổi
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
