import React, { useState } from 'react';

export default function AddCategoryModal({ isOpen, onClose, onAdd }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [desc, setDesc] = useState('');
  const [icon, setIcon] = useState('category');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (onAdd) {
      onAdd({
        name: name.trim(),
        slug: slug.trim() || name.toLowerCase().replace(/\s+/g, '-'),
        desc: desc.trim() || 'Chủ đề đào tạo chuyên sâu.',
        icon: icon || 'category',
        count: '0 khóa học',
        status: 'VISIBLE'
      });
    }

    setName('');
    setSlug('');
    setDesc('');
    onClose();
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4 animate-pop-in">
        <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#D92D20]">category</span>
            <h3 className="font-semibold text-base text-[#101828]">Thêm Danh Mục Đào Tạo Mới</h3>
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
              onChange={(e) => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
              }}
              required
              placeholder="Ví dụ: AI & Machine Learning"
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#101828] mb-1">Đường dẫn URL (Slug)</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ai-machine-learning"
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] font-mono text-[#101828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#101828] mb-1">Biểu tượng (Material Symbol Icon)</label>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="neurology, hub, code, database..."
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#101828] mb-1">Mô tả chủ đề trực thuộc</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              placeholder="Chủ đề: LLM, PyTorch, LangChain, RAG..."
              className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-xs bg-white focus:outline-none focus:border-[#D92D20] text-[#101828]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#EAECF0]">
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
              Lưu Danh Mục
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
