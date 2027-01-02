import React from 'react';

/**
 * Thanh công cụ tìm kiếm, lọc loại bài (Video / Bài đọc) và sắp xếp cho Sổ tay Ghi chú.
 */
export default function NotebookToolbar({
  searchQuery = '',
  onSearchChange,
  typeFilter = 'all',
  onTypeFilterChange,
  sortMode = 'curriculum',
  onSortModeChange,
  counts = { all: 0, video: 0, reading: 0 },
  allExpanded = true,
  onToggleExpandAll,
  showExpandToggle = false,
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#ECECF1] p-3.5 shadow-xs space-y-3">
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0">
          <span className="material-symbols-outlined text-base text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            data-testid="notebook-search-input"
            aria-label="Tìm kiếm trong ghi chú"
            placeholder="Tìm nội dung ghi chú, tên bài học hoặc chương..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:border-[#E5382E] focus:outline-none text-xs text-[#0E1424] placeholder:text-[#98A2B3] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#98A2B3] hover:text-[#0E1424] hover:bg-slate-100 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          )}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="notebookSortSelect" className="text-[11px] font-semibold text-[#6E6E7A] whitespace-nowrap">
            Sắp xếp:
          </label>
          <select
            id="notebookSortSelect"
            data-testid="notebook-sort-select"
            value={sortMode}
            onChange={(e) => onSortModeChange(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#ECECF1] bg-white text-xs font-semibold text-[#0E1424] focus:border-[#E5382E] focus:outline-none cursor-pointer"
          >
            <option value="curriculum">Theo thứ tự bài học</option>
            <option value="newest">Mới cập nhật nhất</option>
            <option value="oldest">Cũ nhất trước</option>
          </select>
        </div>
      </div>

      {/* Type Filter + Expand/Collapse */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[#F4F5F8]">
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Lọc theo loại bài học">
          {[
            { id: 'all', label: `Tất cả (${counts.all})` },
            { id: 'VIDEO', label: `Video (${counts.video})` },
            { id: 'READING', label: `Bài đọc (${counts.reading})` },
          ].map((f) => {
            const active = typeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`notebook-type-${f.id.toLowerCase()}`}
                onClick={() => onTypeFilterChange(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
                  active
                    ? 'bg-[#E5382E] text-white'
                    : 'bg-slate-100 text-[#3F3F49] hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {showExpandToggle && (
          <button
            type="button"
            onClick={onToggleExpandAll}
            data-testid="notebook-toggle-expand-all"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-sm">
              {allExpanded ? 'unfold_less' : 'unfold_more'}
            </span>
            <span>{allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

