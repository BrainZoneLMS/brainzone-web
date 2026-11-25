import React, { useState, useMemo, useEffect, useCallback } from 'react';
import courseService from '../../../api/course-service';
import CategoryIcon from '../CategoryIcon';

export default function CategoryDetailModal({
  isOpen,
  category,
  onClose,
  onToggleHide,
  onOpenEdit,
  onDelete,
  onCategoryUpdated,
  addToast
}) {
  const [newTopic, setNewTopic] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [categoryDetail, setCategoryDetail] = useState(null);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isAddingTopic, setIsAddingTopic] = useState(false);

  const targetId = category?.id || category?.categoryId || '';
  const title = categoryDetail?.name || category?.name || category?.title || 'Chi Tiết Danh Mục';
  const isHidden = (categoryDetail?.isActive === false) || (category?.status === 'HIDDEN');

  // Tải dữ liệu thật từ Backend: Chi tiết danh mục & Danh sách khóa học trực thuộc
  const fetchCategoryData = useCallback(async () => {
    if (!targetId) return;

    setIsLoadingDetail(true);
    setIsLoadingCourses(true);

    try {
      // 1. Tải chi tiết danh mục: GET /api/v1/categories/{id}
      const catRes = await courseService.getCategoryById(targetId);
      const detail = catRes?.data || catRes;
      setCategoryDetail(detail);

      // Trích xuất danh mục con (children) từ cây phân cấp thực tế
      const rawChildren = detail?.children || category?.children || category?.raw?.children || [];
      if (Array.isArray(rawChildren)) {
        setSubcategories(rawChildren.map((c) => ({
          id: c.id || c.categoryId,
          name: c.name || c.title || 'Chuyên đề',
          raw: c
        })));
      }
    } catch (err) {
      console.warn('[CategoryDetailModal] Lỗi tải chi tiết danh mục:', err.message);
    } finally {
      setIsLoadingDetail(false);
    }

    try {
      // 2. Tải danh sách khóa học thực tế liên kết với danh mục: GET /api/v1/courses?categoryId={id}
      const courseRes = await courseService.getCourses({ categoryId: targetId, size: 50 });
      const rawList = courseRes?.content || courseRes?.data?.content || courseRes?.data || (Array.isArray(courseRes) ? courseRes : []);

      if (Array.isArray(rawList)) {
        const mappedCourses = rawList.map((c) => ({
          id: c.id,
          name: c.title || 'Khóa học',
          title: c.title || 'Khóa học',
          headline: c.headline || '',
          slug: c.slug || '',
          instructor: c.instructor?.name || c.instructorName || 'Giảng viên',
          students: c.enrollmentCount || c.totalStudents || 0,
          rating: c.rating ? Number(c.rating).toFixed(1) : null,
          totalReviews: c.totalReviews || 0,
          price: c.price,
          isFree: Boolean(c.isFree || c.price === 0),
          level: c.level || 'BEGINNER',
          thumbnailUrl: c.thumbnailUrl || null,
          status: c.status || 'PUBLISHED',
          createdAt: c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : '',
          raw: c
        }));
        setCourses(mappedCourses);
      } else {
        setCourses([]);
      }
    } catch (err) {
      console.warn('[CategoryDetailModal] Lỗi tải khóa học theo danh mục:', err.message);
      setCourses([]);
    } finally {
      setIsLoadingCourses(false);
    }
  }, [targetId, category]);

  useEffect(() => {
    if (isOpen && targetId) {
      fetchCategoryData();
    } else {
      setCourses([]);
      setCategoryDetail(null);
      setSubcategories([]);
      setSearchQuery('');
      setNewTopic('');
    }
  }, [isOpen, targetId, fetchCategoryData]);

  if (!isOpen || !category) return null;

  // Thêm chuyên đề con vào cơ sở dữ liệu thật (POST /api/v1/admin/categories với parentId)
  const handleAddTopic = async () => {
    const cleanTopic = newTopic.trim();
    if (!cleanTopic || !targetId) return;

    try {
      setIsAddingTopic(true);
      const res = await courseService.createCategory({
        name: cleanTopic,
        parentId: targetId,
        description: `Chuyên đề trực thuộc ${title}`,
        sortOrder: subcategories.length + 1
      });
      const created = res?.data || res;
      const newChild = {
        id: created?.id || created?.categoryId || `sub-${Date.now()}`,
        name: created?.name || cleanTopic,
        raw: created
      };

      setSubcategories((prev) => [...prev, newChild]);
      setNewTopic('');
      if (addToast) {
        addToast('Thêm chuyên đề con', `Đã thêm chuyên đề "${cleanTopic}" vào cơ sở dữ liệu.`, 'success');
      }
      if (onCategoryUpdated) onCategoryUpdated();
    } catch (err) {
      console.warn('[CategoryDetailModal] Lỗi thêm chuyên đề con:', err.message);
      if (addToast) {
        addToast('Không thể thêm chuyên đề', err?.response?.data?.message || err.message, 'error');
      }
    } finally {
      setIsAddingTopic(false);
    }
  };

  // Xóa chuyên đề con khỏi cơ sở dữ liệu thật
  const handleRemoveTopic = async (subCat) => {
    const subId = subCat.id;
    if (!subId) return;

    try {
      await courseService.deleteCategory(subId);
      setSubcategories((prev) => prev.filter((item) => item.id !== subId));
      if (addToast) {
        addToast('Đã xóa chuyên đề', `Đã gỡ bỏ chuyên đề "${subCat.name}" khỏi danh mục.`, 'info');
      }
      if (onCategoryUpdated) onCategoryUpdated();
    } catch (err) {
      console.warn('[CategoryDetailModal] Lỗi xóa chuyên đề con:', err.message);
      if (addToast) {
        addToast('Lỗi xóa chuyên đề', err?.response?.data?.message || err.message, 'error');
      }
    }
  };

  const filteredCourses = courses.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.instructor.toLowerCase().includes(q) ||
      (c.slug && c.slug.toLowerCase().includes(q))
    );
  });

  const levelLabels = {
    BEGINNER: { label: 'Cơ bản', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    INTERMEDIATE: { label: 'Trung cấp', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
    ADVANCED: { label: 'Nâng cao', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
    ALL_LEVELS: { label: 'Mọi cấp độ', bg: 'bg-slate-50 text-slate-700 border-slate-200' }
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0 overflow-hidden">
              <CategoryIcon
                icon={categoryDetail?.icon || category?.icon}
                iconUrl={categoryDetail?.iconUrl || category?.iconUrl}
                name={title}
                size="lg"
              />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`badge ${isHidden ? 'badge-amber' : 'badge-green'} text-[10px]`}>
                  {isHidden ? 'Tạm ẩn' : 'Hiển thị công khai'}
                </span>
                <span className="text-xs text-[#667085] font-mono">
                  slug: /{categoryDetail?.slug || category.slug || 'danh-muc'}
                </span>
              </div>
              <h3 className="font-bold text-base text-[#101828] truncate mt-0.5">{title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
          
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1">
              <span className="text-[11px] text-[#667085] block">Định danh (UUID)</span>
              <span className="font-mono font-medium text-[#101828] text-[11px] truncate block" title={targetId}>
                {targetId.slice(0, 8)}...{targetId.slice(-4)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1">
              <span className="text-[11px] text-[#667085] block">Khóa học thực tế</span>
              <span className="font-bold text-sm text-[#D92D20] block">
                {isLoadingCourses ? '...' : `${courses.length} khóa học`}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1">
              <span className="text-[11px] text-[#667085] block">Trạng thái vận hành</span>
              <span className={`font-semibold text-xs block ${isHidden ? 'text-amber-700' : 'text-emerald-700'}`}>
                {isHidden ? 'Đang tạm ẩn' : 'Đang công khai'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1">
              <span className="text-[11px] text-[#667085] block">Thứ tự hiển thị</span>
              <span className="font-mono font-semibold text-xs text-[#101828] block">
                #{categoryDetail?.sortOrder || category?.sortOrder || 1}
              </span>
            </div>
          </div>

          {/* Description Callout */}
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-[#EAECF0] space-y-1">
            <span className="text-[11px] font-semibold text-[#344054] block">Mô tả định hướng danh mục</span>
            <p className="text-xs text-[#475467] leading-relaxed">
              {categoryDetail?.description || category?.desc || 'Chưa có thông tin mô tả chi tiết cho danh mục này trên cơ sở dữ liệu.'}
            </p>
          </div>

          {/* Status & Quick Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0]">
            <div>
              <span className="font-semibold text-xs text-[#101828] block">Kiểm soát trạng thái xuất bản</span>
              <p className="text-[11px] text-[#667085] mt-0.5">
                {isHidden
                  ? 'Danh mục đang bị ẩn khỏi thanh điều hướng người học.'
                  : 'Danh mục đang được công khai và hiển thị trên trang chủ học viên.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  if (onToggleHide) onToggleHide(targetId);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isHidden
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-[#D0D5DD] bg-white text-[#344054] hover:bg-slate-100'
                }`}
              >
                {isHidden ? 'Mở hiển thị công khai' : 'Tạm ẩn danh mục'}
              </button>
              <button
                onClick={() => {
                  if (onOpenEdit) onOpenEdit(categoryDetail || category);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors"
              >
                Chỉnh sửa thông tin
              </button>
            </div>
          </div>

          {/* Subtopics Management */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs text-[#101828]">
                Chuyên đề con &amp; Danh mục trực thuộc ({subcategories.length})
              </span>
              <span className="text-[11px] text-[#667085]">Lưu trực tiếp vào cây phân cấp cơ sở dữ liệu</span>
            </div>

            {subcategories.length === 0 ? (
              <div className="p-3 mb-3 rounded-xl bg-slate-50 border border-[#EAECF0] text-[#667085] flex items-center gap-2">
                <span className="material-symbols-outlined text-slate-400 text-base">info</span>
                <span>Chưa có chuyên đề con trực thuộc. Thêm chuyên đề mới bên dưới để thiết lập phân cấp.</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 mb-3">
                {subcategories.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[#344054] text-xs font-medium transition-colors"
                  >
                    <span>{sub.name}</span>
                    <button
                      onClick={() => handleRemoveTopic(sub)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                      title="Xóa chuyên đề con"
                    >
                      <span className="material-symbols-outlined text-xs">close</span>
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTopic();
                  }
                }}
                disabled={isAddingTopic}
                placeholder="Nhập tên chuyên đề con trực thuộc..."
                className="flex-1 px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none placeholder-[#98A2B3] disabled:bg-slate-50"
              />
              <button
                onClick={handleAddTopic}
                disabled={isAddingTopic || !newTopic.trim()}
                className="px-3.5 py-2 rounded-lg bg-[#101828] hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer transition-colors flex items-center gap-1.5"
              >
                {isAddingTopic ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">add</span>
                    <span>Thêm chuyên đề</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Courses List Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-xs text-[#101828]">
                Danh sách khóa học thuộc chuyên mục ({courses.length})
              </span>
              <div className="relative w-56">
                <span className="material-symbols-outlined absolute left-2.5 top-2 text-[#98A2B3] text-sm pointer-events-none">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Lọc khóa học..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white focus:outline-none focus:border-[#D92D20]"
                />
              </div>
            </div>

            <div className="border border-[#EAECF0] rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F9FC] border-b border-[#EAECF0] text-[#475467] font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Tên Khóa Học</th>
                    <th className="py-2.5 px-3">Giảng Viên</th>
                    <th className="py-2.5 px-3">Học Viên</th>
                    <th className="py-2.5 px-3">Học Phí</th>
                    <th className="py-2.5 px-3">Đánh Giá</th>
                    <th className="py-2.5 px-3 text-right">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7] text-[#101828]">
                  {isLoadingCourses ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#667085]">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <span className="w-5 h-5 rounded-full border-2 border-[#D92D20] border-t-transparent animate-spin"></span>
                          <span className="text-xs">Đang tải danh sách khóa học thực tế từ cơ sở dữ liệu...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#667085]">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <span className="material-symbols-outlined text-3xl text-slate-300">menu_book</span>
                          <span className="font-semibold text-xs text-[#344054]">
                            {searchQuery ? 'Không tìm thấy khóa học nào phù hợp với bộ lọc.' : 'Chưa có khóa học nào thuộc chuyên mục này.'}
                          </span>
                          <span className="text-[11px] text-[#98A2B3]">
                            {searchQuery ? 'Thử tìm kiếm với từ khóa khác.' : 'Hệ thống chưa ghi nhận khóa học nào được gán mã danh mục này trong cơ sở dữ liệu.'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map((c) => {
                      const levelMeta = levelLabels[c.level] || levelLabels.BEGINNER;
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-[#101828]">
                            <div className="flex items-center gap-2">
                              {c.thumbnailUrl ? (
                                <img
                                  src={c.thumbnailUrl}
                                  alt=""
                                  className="w-8 h-8 rounded-lg object-cover border border-[#EAECF0] shrink-0"
                                />
                              ) : (
                                <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                                  <span className="material-symbols-outlined text-base">school</span>
                                </span>
                              )}
                              <div className="min-w-0">
                                <span className="truncate block max-w-xs">{c.name}</span>
                                {c.headline && (
                                  <span className="text-[10px] text-[#667085] truncate block max-w-xs font-normal">
                                    {c.headline}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-[#475467]">{c.instructor}</td>
                          <td className="py-2.5 px-3 font-mono font-medium">{c.students}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${levelMeta.bg}`}>
                              {c.isFree ? 'Miễn phí' : (c.price ? `${Number(c.price).toLocaleString('vi-VN')} đ` : 'Miễn phí')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-amber-600 font-semibold">
                            {c.rating ? (
                              <span>{c.rating} ★ <span className="text-[10px] text-[#98A2B3] font-normal">({c.totalReviews})</span></span>
                            ) : (
                              <span className="text-slate-400 font-normal">Mới</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="badge badge-green text-[10px]">Xuất bản</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex items-center justify-between">
          {onDelete ? (
            <button
              onClick={() => {
                onClose();
                onDelete(category);
              }}
              className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-sm">delete</span>
              <span>Xóa Danh Mục Này</span>
            </button>
          ) : <div />}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
