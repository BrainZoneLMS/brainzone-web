import React from 'react';
import { isImageUrl } from '../CategoryIcon';

/**
 * Ảnh nền minh họa chất lượng cao theo chuyên đề khi database chưa có ảnh hoặc URL không tải được
 */
export const getCategoryFallbackImage = (cat) => {
  const name = String(cat?.name || cat?.title || '').toLowerCase();
  const code = String(cat?.code || cat?.slug || '').toLowerCase();
  const desc = String(cat?.desc || cat?.description || '').toLowerCase();
  const text = `${name} ${code} ${desc}`;

  if (text.includes('python') || text.includes('llm') || text.includes('django')) {
    return 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('machine learning') || text.includes('merching') || text.includes('ai') || text.includes('trí tuệ nhân tạo')) {
    return 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('security') || text.includes('an ninh') || text.includes('bảo mật') || text.includes('hacker') || text.includes('cyber')) {
    return 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('cloud') || text.includes('devops') || text.includes('aws') || text.includes('docker') || text.includes('k8s')) {
    return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('website') || text.includes('frontend') || text.includes('react') || text.includes('web') || text.includes('html')) {
    return 'https://images.unsplash.com/photo-1547658719-da2b51169166?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('data') || text.includes('dữ liệu') || text.includes('bigdata') || text.includes('analytics')) {
    return 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1000&auto=format&fit=crop&q=80';
  }
  if (text.includes('node') || text.includes('microservice') || text.includes('backend')) {
    return 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png';
  }
  if (text.includes('thông tin') || text.includes('phần mềm') || text.includes('lập trình') || text.includes('kiến trúc') || text.includes('it')) {
    return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1000&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1000&auto=format&fit=crop&q=80';
};

/**
 * Trích xuất chuẩn hóa URL ảnh nền Banner từ Backend (Microservices / Database / MinIO)
 * Ưu tiên số 1: trường `thumbnail_url` từ backend theo yêu cầu nghiệp vụ
 */
export const resolveCategoryBannerUrl = (cat) => {
  if (!cat) return getCategoryFallbackImage(null);

  // Ưu tiên hàng đầu trường thumbnail_url / thumbnailUrl từ backend
  const raw =
    cat.thumbnail_url ||
    cat.thumbnailUrl ||
    cat.raw?.thumbnail_url ||
    cat.raw?.thumbnailUrl ||
    cat.imageUrl ||
    cat.image_url ||
    cat.bannerUrl ||
    cat.banner_url ||
    cat.coverUrl ||
    cat.cover_url ||
    cat.iconUrl ||
    (isImageUrl(cat.icon) ? cat.icon : null) ||
    cat.raw?.imageUrl ||
    cat.raw?.image_url ||
    cat.raw?.bannerUrl ||
    cat.raw?.coverUrl ||
    cat.raw?.iconUrl ||
    null;

  if (!raw || typeof raw !== 'string') {
    return getCategoryFallbackImage(cat);
  }

  let finalUrl = raw.trim();
  if (!finalUrl) return getCategoryFallbackImage(cat);

  // Xử lý container docker internal minio:9000 thành localhost:9000
  if (finalUrl.includes('minio:9000')) {
    finalUrl = finalUrl.replace('http://minio:9000', 'http://localhost:9000');
  }

  // URL tuyệt đối (http, https, data:, blob:)
  if (
    finalUrl.startsWith('http://') ||
    finalUrl.startsWith('https://') ||
    finalUrl.startsWith('data:') ||
    finalUrl.startsWith('blob:')
  ) {
    return finalUrl;
  }

  // URL tương đối từ API Gateway backend
  if (finalUrl.startsWith('/')) {
    const apiGateway = (import.meta.env?.VITE_API_GATEWAY_URL || 'http://localhost:8080').replace(/\/+$/, '');
    return `${apiGateway}${finalUrl}`;
  }

  // Khóa đối tượng MinIO S3 bucket
  const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
  const minioBucket = import.meta.env?.VITE_MINIO_BUCKET || 'lms-docs';
  return `${minioEndpoint}/${minioBucket}/${finalUrl}`;
};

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
          type="button"
          data-testid="btn-add-category"
          onClick={() => setIsAddCategoryOpen(true)}
          className="tactile-btn px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs flex items-center gap-2 shadow-xs cursor-pointer shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-base">add</span>
          <span>Thêm Danh Mục Mới</span>
        </button>
      </div>

      {/* Filter Bar & Search */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={categoryStatusFilter}
            onChange={(e) => setCategoryStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20] cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="VISIBLE">Hiển thị công khai (VISIBLE)</option>
            <option value="HIDDEN">Tạm ẩn (HIDDEN)</option>
          </select>
          <span className="text-xs text-[#475467] font-medium">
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
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
          />
          {categorySearch && (
            <button
              type="button"
              onClick={() => setCategorySearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Xóa tìm kiếm"
            >
              <span className="material-symbols-outlined text-xs">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Categories Grid: 1 hàng 3 card (grid-cols-1 md:grid-cols-2 lg:grid-cols-3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categoriesFiltered.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
            <span className="material-symbols-outlined text-4xl text-[#98A2B3]">category</span>
            <h4 className="font-bold text-sm text-[#101828] mt-2">Không tìm thấy danh mục</h4>
            <p className="text-xs text-[#667085] mt-1">Vui lòng thử tìm kiếm với từ khóa khác.</p>
          </div>
        ) : (
          categoriesFiltered.map((cat) => {
            const isHidden = cat.status === 'HIDDEN';
            const bannerUrl = resolveCategoryBannerUrl(cat);

            return (
              <div
                key={cat.id || cat.categoryId}
                data-testid="admin-category-card"
                onClick={() => setCategoryDetailData(cat)}
                className={`rounded-2xl border border-[#EAECF0] bg-white shadow-xs hover:border-[#D0D5DD] hover:shadow-md transition-all duration-200 overflow-hidden group cursor-pointer flex flex-col justify-between ${
                  isHidden ? 'opacity-90' : ''
                }`}
              >
                {/* 1. Nửa trên: Cover Image Banner lấy từ Backend + Overlay Gradient + Text trắng */}
                <div className="relative h-56 sm:h-60 w-full overflow-hidden p-5 flex flex-col justify-between shrink-0 bg-slate-900">
                  {/* Ảnh bìa Cover từ Backend */}
                  <img
                    src={bannerUrl}
                    alt={cat.name || cat.title || 'Danh mục'}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    loading="lazy"
                    onError={(e) => {
                      // Fallback tự động sang ảnh minh họa Unsplash nếu URL backend lỗi tải
                      e.currentTarget.src = getCategoryFallbackImage(cat);
                    }}
                  />

                  {/* Lớp phủ Gradient tối (Dark Vignette Overlay) tăng độ tương phản đọc text */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/25 pointer-events-none" />

                  {/* Góc trên: Badge số lượng khóa học */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/60 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-sm">
                      <span className="material-symbols-outlined text-sm leading-none">menu_book</span>
                      <span>{cat.courseCountText || `${cat.courseCount || 0} khóa học`}</span>
                    </div>
                  </div>

                  {/* Góc dưới: Tiêu đề danh mục lớn màu trắng + Mô tả ngắn */}
                  <div className="relative z-10 space-y-1.5 mt-auto pt-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug line-clamp-1 group-hover:text-rose-200 transition-colors">
                      {cat.name || cat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200/90 line-clamp-2 leading-relaxed font-normal">
                      {cat.desc || 'Chưa có mô tả cho chuyên đề đào tạo này.'}
                    </p>
                  </div>
                </div>

                {/* 2. Nửa dưới: Trạng thái hiển thị + Cụm Action Buttons + Xem chi tiết */}
                <div className="p-5 bg-white space-y-4 flex-1 flex flex-col justify-between">
                  {/* Hàng 1: Trạng thái + 3 Action Buttons */}
                  <div className="flex items-center justify-between gap-3">
                    {isHidden ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 text-xs font-semibold shrink-0">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                        <span>Tạm ẩn</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>Hiển thị công khai</span>
                      </span>
                    )}

                    {/* Cụm 3 nút icon: Sửa, Ẩn/Hiện, Xóa */}
                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {/* Nút Sửa */}
                      <button
                        type="button"
                        data-testid="btn-edit-category"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditCategoryData(cat);
                        }}
                        className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Chỉnh sửa danh mục"
                        aria-label="Chỉnh sửa"
                      >
                        <span className="material-symbols-outlined text-lg leading-none">edit</span>
                      </button>

                      {/* Nút Ẩn/Hiện */}
                      <button
                        type="button"
                        data-testid="btn-toggle-category"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCategoryHide(cat.id || cat.categoryId);
                        }}
                        className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        title={isHidden ? 'Hiển thị công khai' : 'Tạm ẩn danh mục'}
                        aria-label={isHidden ? 'Hiển thị công khai' : 'Tạm ẩn danh mục'}
                      >
                        <span className="material-symbols-outlined text-lg leading-none">
                          {isHidden ? 'visibility' : 'visibility_off'}
                        </span>
                      </button>

                      {/* Nút Xóa */}
                      <button
                        type="button"
                        data-testid="btn-delete-category"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (handleRequestDeleteCategory) handleRequestDeleteCategory(cat);
                        }}
                        className="p-2 rounded-xl text-rose-600 bg-rose-50/70 hover:bg-rose-100 border border-rose-100 transition-colors cursor-pointer"
                        title="Xóa danh mục"
                        aria-label="Xóa danh mục"
                      >
                        <span className="material-symbols-outlined text-lg leading-none">delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Đường kẻ phân cách mảnh */}
                  <div className="border-t border-[#F2F4F7]" />

                  {/* Hàng 2: Link Xem chi tiết khóa học */}
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#D92D20] group-hover:text-[#B42318] transition-colors pt-0.5">
                    <span>Xem chi tiết khóa học</span>
                    <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Bar for Categories */}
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
