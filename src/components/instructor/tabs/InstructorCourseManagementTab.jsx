import React, { useState, useMemo } from 'react';

const LEVEL_LABELS = {
  BEGINNER: 'Cơ bản',
  INTERMEDIATE: 'Trung cấp',
  ADVANCED: 'Chuyên sâu',
  ALL_LEVELS: 'Mọi cấp độ'
};

const formatLevel = (level = '') => {
  const upper = String(level).toUpperCase();
  return LEVEL_LABELS[upper] || level || 'Cơ bản';
};

const formatCount = (value) => {
  const num = Number(value) || 0;
  return num >= 0 && num < 10 ? `0${num}` : num.toLocaleString('vi-VN');
};

const getStatusMeta = (status = '') => {
  const st = String(status).toLowerCase();
  if (st === 'live' || st === 'published') {
    return {
      key: 'live',
      label: 'Đã xuất bản',
      pillClass: 'bg-[#ECFDF3] text-[#067647]'
    };
  }
  if (st === 'pending_review' || st === 'review') {
    return {
      key: 'pending_review',
      label: 'Chờ duyệt',
      pillClass: 'bg-[#EFF8FF] text-[#175CD3]'
    };
  }
  if (st === 'rejected') {
    return {
      key: 'rejected',
      label: 'Cần chỉnh sửa',
      pillClass: 'bg-[#FEF3F2] text-[#B42318]'
    };
  }
  return {
    key: 'draft',
    label: 'Bản nháp',
    pillClass: 'bg-[#FEF8E7] text-[#B54708]'
  };
};

function CourseThumbnail({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-[#1D2432] text-white/80 flex items-center justify-center shrink-0 ${className}`}
      >
        <span className="material-symbols-outlined text-[20px]">menu_book</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover bg-[#F2F4F7] shrink-0 ${className}`}
    />
  );
}

export default function InstructorCourseManagementTab({
  instructorCourses = [],
  currentSelectedCourseId,
  handleSelectCourse,
  handleOpenCreateCourse,
  handleOpenEditCourse,
  handleDeleteDraftCourse,
  handleOpenSubmitReview,
  setActiveTab
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'live' | 'draft' | 'pending_review'
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'

  const metrics = useMemo(() => {
    let live = 0;
    let draft = 0;
    let review = 0;
    instructorCourses.forEach((c) => {
      const st = String(c.status || '').toLowerCase();
      if (st === 'live' || st === 'published') live += 1;
      else if (st === 'pending_review' || st === 'review') review += 1;
      else draft += 1;
    });
    return {
      total: instructorCourses.length,
      live,
      draft,
      review
    };
  }, [instructorCourses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return instructorCourses.filter((course) => {
      const st = String(course.status || '').toLowerCase();
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'live' && (st === 'live' || st === 'published')) ||
        (statusFilter === 'draft' && (st === 'draft' || st === 'rejected' || !st)) ||
        (statusFilter === 'pending_review' && (st === 'pending_review' || st === 'review'));

      const matchQuery =
        !q ||
        String(course.id || '').toLowerCase().includes(q) ||
        String(course.title || '').toLowerCase().includes(q) ||
        String(course.category || '').toLowerCase().includes(q);

      return matchStatus && matchQuery;
    });
  }, [instructorCourses, statusFilter, searchQuery]);

  const statCards = [
    {
      id: 'all',
      icon: 'folder',
      iconClass: 'bg-[#FEF3F2] text-[#A8241D]',
      label: 'Tổng khóa học',
      value: metrics.total
    },
    {
      id: 'live',
      icon: 'check_circle',
      iconClass: 'bg-[#ECFDF3] text-[#067647]',
      label: 'Đã xuất bản',
      value: metrics.live
    },
    {
      id: 'draft',
      icon: 'edit_document',
      iconClass: 'bg-[#FEF8E7] text-[#B54708]',
      label: 'Bản nháp',
      value: metrics.draft
    },
    {
      id: 'pending_review',
      icon: 'schedule',
      iconClass: 'bg-[#EFF8FF] text-[#175CD3]',
      label: 'Chờ duyệt',
      value: metrics.review
    }
  ];

  const filterTabs = [
    { id: 'all', label: 'Tất cả', count: metrics.total },
    { id: 'live', label: 'Đã xuất bản', count: metrics.live },
    { id: 'draft', label: 'Bản nháp', count: metrics.draft },
    { id: 'pending_review', label: 'Chờ duyệt', count: metrics.review }
  ];

  const hasActiveFilter = statusFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <section className="space-y-5 sm:space-y-6 animate-pop-in">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#101828] tracking-[-0.025em] leading-tight">
            Quản lý khóa học
          </h1>
          <p className="text-[13.5px] text-[#667085] mt-1">
            Khởi tạo, cập nhật thông tin và theo dõi trạng thái xuất bản của các khóa học.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateCourse}
          className="h-10 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.08)] self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Tạo khóa học</span>
        </button>
      </div>

      {/* 2. Summary Stat Strip (consistent with Studio Home KPI cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {statCards.map((card) => {
          const isActive = statusFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setStatusFilter(card.id)}
              className={`bg-white rounded-2xl border p-4 sm:p-5 text-left cursor-pointer transition-all ${
                isActive
                  ? 'border-[#A8241D]/45 shadow-[0_0_0_1px_rgba(168,36,29,0.14),0_4px_12px_-4px_rgba(16,24,40,0.06)]'
                  : 'border-[#EAECF0] hover:border-[#D0D5DD] shadow-[0_1px_2px_rgba(16,24,40,0.03)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <span className="material-symbols-outlined text-[19px]">
                    {card.icon}
                  </span>
                </span>
                <span className="text-[24px] sm:text-[26px] font-bold text-[#101828] leading-none tabular-nums tracking-[-0.025em]">
                  {formatCount(card.value)}
                </span>
              </div>
              <div className="mt-3 text-[13px] font-semibold text-[#344054]">
                {card.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Main Course Catalog Card (Unified Toolbar + List / Grid) */}
      <div className="studio-card overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[#F2F4F7] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Status Tabs */}
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#F2F4F7] overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Lọc theo trạng thái"
          >
            {filterTabs.map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    isActive
                      ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                      : 'text-[#667085] font-medium hover:text-[#101828]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isActive ? 'text-[#A8241D] font-semibold' : 'text-[#98A2B3]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & View Toggle */}
          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-[272px]">
              <span
                className="material-symbols-outlined text-[18px] text-[#98A2B3] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên, danh mục..."
                className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#D0D5DD] bg-white text-[13px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#475467] cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center p-0.5 rounded-xl border border-[#EAECF0] bg-[#FAFBFD] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                    : 'text-[#98A2B3] hover:text-[#475467]'
                }`}
                aria-label="Dạng bảng"
                title="Dạng bảng"
              >
                <span className="material-symbols-outlined text-[18px]">view_list</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                    : 'text-[#98A2B3] hover:text-[#475467]'
                }`}
                aria-label="Dạng thẻ"
                title="Dạng thẻ"
              >
                <span className="material-symbols-outlined text-[18px]">grid_view</span>
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredCourses.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-[#F2F4F7] text-[#667085] inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                {hasActiveFilter ? 'search_off' : 'folder_open'}
              </span>
            </span>
            <div className="space-y-1">
              <div className="text-[15px] font-bold text-[#101828]">
                {hasActiveFilter
                  ? 'Không tìm thấy khóa học phù hợp'
                  : 'Bạn chưa có khóa học nào'}
              </div>
              <p className="text-[13px] text-[#667085] max-w-sm mx-auto">
                {hasActiveFilter
                  ? 'Thử đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc trạng thái.'
                  : 'Bắt đầu tạo khóa học đầu tiên để xây dựng đề cương và xuất bản.'}
              </p>
            </div>
            <div className="pt-1 flex items-center justify-center gap-2.5">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="h-9 px-4 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] text-[#344054] text-[13px] font-semibold cursor-pointer transition-colors"
                >
                  Đặt lại bộ lọc
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenCreateCourse}
                  className="h-9 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[17px]">add</span>
                  <span>Tạo khóa học</span>
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'list' ? (
          /* List / Table View (Default) */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#F2F4F7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#667085]">
                  <th className="py-3 pl-5 pr-4">Khóa học</th>
                  <th className="py-3 px-4 w-[140px]">Trạng thái</th>
                  <th className="py-3 px-4 w-[150px]">Quy mô</th>
                  <th className="py-3 px-4 w-[125px]">Cập nhật</th>
                  <th className="py-3 pl-4 pr-5 text-right w-[230px]">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {filteredCourses.map((c) => {
                  const isSelected = c.id === currentSelectedCourseId;
                  const statusMeta = getStatusMeta(c.status);
                  const isDraft = statusMeta.key === 'draft' || statusMeta.key === 'rejected';
                  const canSubmit = isDraft || Boolean(c.hasDraftEdits);

                  return (
                    <tr
                      key={c.id}
                      className={`transition-colors ${
                        isSelected ? 'bg-[#FEF3F2]/35' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      {/* Course Info */}
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <CourseThumbnail
                            src={c.thumbnail}
                            alt={c.title}
                            className="w-16 h-11 rounded-lg border border-[#EAECF0]"
                          />
                          <div className="min-w-0 max-w-[380px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectCourse(c.id);
                                  setActiveTab('curriculum');
                                }}
                                className="text-[14px] font-semibold text-[#101828] hover:text-[#A8241D] truncate text-left cursor-pointer transition-colors"
                                title={c.title}
                              >
                                {c.title}
                              </button>
                              {isSelected && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEE4E2] text-[#A8241D] shrink-0 whitespace-nowrap">
                                  Đang chọn
                                </span>
                              )}
                            </div>
                            <div className="text-[12px] text-[#667085] mt-0.5 truncate">
                              {c.category || 'Chuyên đề công nghệ'} · {formatLevel(c.level)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${statusMeta.pillClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      {/* Scale */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-[13px] font-semibold text-[#101828] tabular-nums">
                          {c.modules || 0} chương
                        </div>
                        <div className="text-[12px] text-[#667085] tabular-nums">
                          {(c.studentsCount || 0).toLocaleString('vi-VN')} học viên
                        </div>
                      </td>

                      {/* Last updated */}
                      <td className="py-3.5 px-4 text-[13px] text-[#667085] whitespace-nowrap tabular-nums">
                        {c.updatedAt || 'Gần đây'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pl-4 pr-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectCourse(c.id);
                              setActiveTab('curriculum');
                            }}
                            className="h-8 px-3 rounded-lg bg-white hover:bg-[#FEF3F2] border border-[#D0D5DD] hover:border-[#FECDCA] text-[#344054] hover:text-[#A8241D] text-[12.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                          >
                            Mở đề cương
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditCourse(c)}
                            className="w-8 h-8 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] inline-flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Sửa thông tin khóa học"
                            title="Sửa thông tin"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              edit
                            </span>
                          </button>

                          {canSubmit && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectCourse(c.id);
                                handleOpenSubmitReview();
                              }}
                              className="w-8 h-8 rounded-lg text-[#A8241D] hover:bg-[#FEF3F2] inline-flex items-center justify-center cursor-pointer transition-colors"
                              aria-label="Gửi kiểm duyệt"
                              title="Gửi duyệt"
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                send
                              </span>
                            </button>
                          )}

                          {statusMeta.key === 'draft' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDraftCourse(c.id)}
                              className="w-8 h-8 rounded-lg text-[#98A2B3] hover:text-[#B42318] hover:bg-[#FEF3F2] inline-flex items-center justify-center cursor-pointer transition-colors"
                              aria-label="Xóa bản nháp"
                              title="Xóa bản nháp"
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                delete
                              </span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Clean Grid View */
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredCourses.map((c) => {
              const isSelected = c.id === currentSelectedCourseId;
              const statusMeta = getStatusMeta(c.status);
              const isDraft = statusMeta.key === 'draft' || statusMeta.key === 'rejected';
              const canSubmit = isDraft || Boolean(c.hasDraftEdits);

              return (
                <article
                  key={c.id}
                  className={`rounded-2xl border bg-white overflow-hidden flex flex-col transition-all ${
                    isSelected
                      ? 'border-[#A8241D]/45 shadow-[0_0_0_1px_rgba(168,36,29,0.12),0_6px_16px_-6px_rgba(16,24,40,0.08)]'
                      : 'border-[#EAECF0] hover:border-[#D0D5DD] shadow-[0_1px_2px_rgba(16,24,40,0.03)]'
                  }`}
                >
                  <div className="relative aspect-[16/9] w-full bg-[#F2F4F7] overflow-hidden">
                    <CourseThumbnail
                      src={c.thumbnail}
                      alt={c.title}
                      className="w-full h-full"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-sm ${statusMeta.pillClass}`}
                      >
                        {statusMeta.label}
                      </span>
                      {isSelected && (
                        <span className="px-2 py-1 rounded-full text-[10.5px] font-semibold bg-[#101828]/80 text-white backdrop-blur-sm">
                          Đang chọn
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-[12px] text-[#667085] truncate">
                        {c.category || 'Chuyên đề công nghệ'} · {formatLevel(c.level)}
                      </div>
                      <h3 className="mt-1 text-[15px] font-bold text-[#101828] leading-snug line-clamp-2">
                        {c.title}
                      </h3>
                      <div className="mt-2.5 flex items-center gap-2 text-[12.5px] text-[#667085] tabular-nums">
                        <span>{c.modules || 0} chương</span>
                        <span aria-hidden="true">·</span>
                        <span>{(c.studentsCount || 0).toLocaleString('vi-VN')} học viên</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.updatedAt || 'Gần đây'}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectCourse(c.id);
                          setActiveTab('curriculum');
                        }}
                        className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#FEF3F2] border border-[#D0D5DD] hover:border-[#FECDCA] text-[#344054] hover:text-[#A8241D] text-[12.5px] font-semibold cursor-pointer transition-colors"
                      >
                        Mở đề cương
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCourse(c)}
                          className="w-8 h-8 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] inline-flex items-center justify-center cursor-pointer transition-colors"
                          aria-label="Sửa thông tin khóa học"
                          title="Sửa thông tin"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            edit
                          </span>
                        </button>

                        {canSubmit && (
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectCourse(c.id);
                              handleOpenSubmitReview();
                            }}
                            className="w-8 h-8 rounded-lg text-[#A8241D] hover:bg-[#FEF3F2] inline-flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Gửi kiểm duyệt"
                            title="Gửi duyệt"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              send
                            </span>
                          </button>
                        )}

                        {statusMeta.key === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDraftCourse(c.id)}
                            className="w-8 h-8 rounded-lg text-[#98A2B3] hover:text-[#B42318] hover:bg-[#FEF3F2] inline-flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Xóa bản nháp"
                            title="Xóa bản nháp"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              delete
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
