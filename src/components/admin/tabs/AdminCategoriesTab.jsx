import React from 'react';

export default function AdminCategoriesTab({
  categoriesList = [],
  categoriesFiltered = [],
  categorySearch,
  setCategorySearch,
  categoryStatusFilter,
  setCategoryStatusFilter,
  setIsAddCategoryOpen,
  setEditCategoryData,
  setCategoryDetailData,
  handleToggleCategoryHide,
  handleRequestDeleteCategory
}) {
  return (
      <section id="paneCategories" className="space-y-6">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Danh mục đào tạo &amp; Phân nhóm</h1>
            <p className="text-sm text-[#475467] mt-1">
              Quản lý phân loại chuyên mục khóa học, phân nhóm kỹ năng và kiểm soát hiển thị trên cổng học viên.
            </p>
          </div>
          <button
            onClick={() => setIsAddCategoryOpen(true)}
            className="tactile-btn px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Thêm Danh Mục Mới</span>
          </button>
        </div>

        {/* Filter Bar & Action */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={categoryStatusFilter}
              onChange={(e) => setCategoryStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="VISIBLE">Hiển thị công khai (VISIBLE)</option>
              <option value="HIDDEN">Tạm ẩn (HIDDEN)</option>
            </select>
            <span className="text-xs text-[#475467]">
              {categoriesFiltered.length} danh mục
            </span>
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Tìm theo tên danh mục..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {categorySearch && (
              <button
                onClick={() => setCategorySearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoriesFiltered.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
              <span className="material-symbols-outlined text-4xl text-[#98A2B3]">category</span>
              <h4 className="font-bold text-sm text-[#101828] mt-2">Không tìm thấy danh mục</h4>
              <p className="text-xs text-[#667085] mt-1">Vui lòng thử tìm kiếm với từ khóa khác.</p>
            </div>
          ) : (
            categoriesFiltered.map((cat) => {
              const isHidden = cat.status === 'HIDDEN';
              return (
                <div
                  key={cat.id || cat.categoryId}
                  onClick={() => setCategoryDetailData(cat)}
                  className={`rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-3.5 cursor-pointer hover:border-[#D0D5DD] hover:shadow-sm transition-all group ${
                    isHidden ? 'bg-slate-50/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                        isHidden ? 'bg-slate-100 text-[#667085]' : 'bg-rose-50 text-[#D92D20]'
                      }`}>
                        <span className="material-symbols-outlined text-lg">{cat.icon || 'category'}</span>
                      </span>
                      <span className={`font-semibold text-sm ${isHidden ? 'text-[#475467]' : 'text-[#101828]'}`}>
                        {cat.name || cat.title}
                      </span>
                    </div>
                    <span className="badge badge-red font-medium">
                      {cat.courseCountText || `${cat.courseCount || 0} khóa học`}
                    </span>
                  </div>

                  <p className="text-xs text-[#475467] line-clamp-2 leading-relaxed">
                    {cat.desc}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F2F4F7] text-xs">
                    {isHidden ? (
                      <span className="text-amber-700 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Tạm ẩn
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                      </span>
                    )}

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditCategoryData(cat);
                        }}
                        className="text-blue-600 font-medium hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCategoryHide(cat.id || cat.categoryId);
                        }}
                        className={`font-medium cursor-pointer ${
                          isHidden ? 'text-emerald-700 hover:underline' : 'text-[#667085] hover:text-[#101828]'
                        }`}
                      >
                        {isHidden ? 'Hiển thị' : 'Tạm ẩn'}
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (handleRequestDeleteCategory) handleRequestDeleteCategory(cat);
                        }}
                        className="text-rose-600 font-medium hover:underline cursor-pointer hover:text-rose-700"
                        title="Xóa danh mục"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs text-[#D92D20] font-medium group-hover:text-[#B42318] transition-colors">
                    <span className="flex items-center gap-1">
                      Xem chi tiết &amp; khóa học{' '}
                      <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </span>
                    <span className="text-xs text-[#98A2B3]">Nhấp để mở</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Bar for Pane 4 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{categoriesFiltered.length}</strong> / {categoriesList.length} danh mục</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
  );
}
