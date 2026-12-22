import React, { useEffect, useState } from 'react';

const INPUT_BASE =
  'w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] placeholder:text-[#98A2B3] transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

const SELECT_BASE =
  'w-full h-10 pl-3.5 pr-9 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] cursor-pointer transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

const TEXTAREA_BASE =
  'w-full px-3.5 py-2.5 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] placeholder:text-[#98A2B3] leading-relaxed resize-y transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

function SectionHeading({ number, title }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="inline-flex items-center justify-center h-5 min-w-[24px] px-1.5 rounded-md bg-[#FEF3F2] text-[#B42318] text-[11px] font-bold tabular-nums leading-none">
        {number}
      </span>
      <h4 className="text-[15px] font-bold text-[#101828] tracking-[-0.015em]">
        {title}
      </h4>
    </div>
  );
}

export default function NewCourseModal({
  isOpen,
  onClose,
  setIsNewCourseModalOpen = onClose,
  newCourseForm,
  setNewCourseForm,
  handleCreateCourseSubmit,
  isEditing = false,
  categories = []
}) {
  const [thumbError, setThumbError] = useState(false);

  useEffect(() => {
    setThumbError(false);
  }, [newCourseForm?.thumbnail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsNewCourseModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsNewCourseModalOpen]);

  if (!isOpen) return null;

  const thumbnailUrl = String(newCourseForm.thumbnail || '').trim();
  const durationValue = String(newCourseForm.estimatedDuration ?? '24').replace(/\D/g, '');

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#101828]/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 animate-pop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-course-modal-title"
    >
      <div className="bg-white rounded-[22px] border border-[#EAECF0] shadow-[0_24px_48px_-12px_rgba(16,24,40,0.18)] w-full max-w-[940px] max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 sm:px-7 border-b border-[#EAECF0] flex items-center justify-between gap-4 shrink-0 bg-white">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FEF3F2] text-[#B42318] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">
                {isEditing ? 'edit_note' : 'library_add'}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3
                  id="new-course-modal-title"
                  className="text-[20px] sm:text-[22px] font-bold text-[#101828] leading-tight tracking-[-0.02em]"
                >
                  {isEditing ? 'Cập nhật khóa học' : 'Tạo khóa học mới'}
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold leading-5 ${
                    isEditing
                      ? 'bg-[#EFF8FF] text-[#175CD3]'
                      : 'bg-[#F2F4F7] text-[#475467]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isEditing ? 'bg-[#175CD3]' : 'bg-[#667085]'
                    }`}
                    aria-hidden="true"
                  />
                  {isEditing ? 'Chỉnh sửa' : 'Bản nháp'}
                </span>
              </div>
              <p className="text-[13px] text-[#667085] mt-0.5">
                {isEditing ? (
                  <>
                    Cập nhật thông tin khóa học. Các trường có dấu{' '}
                    <span className="text-[#B42318] font-semibold">*</span> là bắt buộc.
                  </>
                ) : (
                  <>
                    Điền thông tin khóa học. Các trường có dấu{' '}
                    <span className="text-[#B42318] font-semibold">*</span> là bắt buộc.
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNewCourseModalOpen(false)}
            className="w-9 h-9 rounded-xl text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Đóng hộp thoại"
            title="Đóng hộp thoại"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Form Body + Sticky Footer */}
        <form
          onSubmit={handleCreateCourseSubmit}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-6 sm:px-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
              {/* Left Column: 01 Thông tin cơ bản + 02 Thiết lập khóa học */}
              <div className="lg:col-span-7 space-y-6">
                {/* 01 Thông tin cơ bản */}
                <div className="space-y-4">
                  <SectionHeading number="01" title="Thông tin cơ bản" />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-title-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      Tiêu đề khóa học <span className="text-[#B42318]">*</span>
                    </label>
                    <input
                      id="course-title-input"
                      type="text"
                      required
                      value={newCourseForm.title || ''}
                      onChange={(e) =>
                        setNewCourseForm({ ...newCourseForm, title: e.target.value })
                      }
                      placeholder="Ví dụ: Thiết kế hệ thống với Apache Kafka & Debezium"
                      className={INPUT_BASE}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-category-select"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Danh mục chủ đề <span className="text-[#B42318]">*</span>
                      </label>
                      <select
                        id="course-category-select"
                        required
                        value={newCourseForm.categoryId || ''}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          const found = categories.find(
                            (c) => String(c.id || c.categoryId) === String(selectedId)
                          );
                          setNewCourseForm({
                            ...newCourseForm,
                            categoryId: selectedId,
                            category: found ? found.name || found.title : ''
                          });
                        }}
                        className={SELECT_BASE}
                      >
                        <option value="" disabled>
                          Chọn danh mục
                        </option>
                        {categories && categories.length > 0 ? (
                          categories.map((cat) => {
                            const catId = cat.id || cat.categoryId;
                            const catName = cat.name || cat.title;
                            return (
                              <option key={catId} value={catId}>
                                {catName}
                              </option>
                            );
                          })
                        ) : (
                          <option value="" disabled>
                            Đang tải danh mục...
                          </option>
                        )}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-level-select"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Cấp độ chuyên môn <span className="text-[#B42318]">*</span>
                      </label>
                      <select
                        id="course-level-select"
                        value={newCourseForm.level || 'BEGINNER'}
                        onChange={(e) =>
                          setNewCourseForm({ ...newCourseForm, level: e.target.value })
                        }
                        className={SELECT_BASE}
                      >
                        <option value="BEGINNER">Cơ bản</option>
                        <option value="INTERMEDIATE">Trung cấp</option>
                        <option value="ADVANCED">Chuyên sâu</option>
                        <option value="ALL_LEVELS">Mọi cấp độ</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-thumbnail-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      URL ảnh bìa <span className="text-[#B42318]">*</span>
                    </label>
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex-1 min-w-0">
                        <span
                          className="material-symbols-outlined text-[18px] text-[#98A2B3] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        >
                          link
                        </span>
                        <input
                          id="course-thumbnail-input"
                          type="url"
                          required
                          value={newCourseForm.thumbnail || ''}
                          onChange={(e) =>
                            setNewCourseForm({ ...newCourseForm, thumbnail: e.target.value })
                          }
                          placeholder="https://images.unsplash.com/..."
                          className={`${INPUT_BASE} pl-9`}
                        />
                      </div>

                      <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#EAECF0] bg-[#F2F4F7] shrink-0 flex items-center justify-center">
                        {thumbnailUrl && !thumbError ? (
                          <img
                            src={thumbnailUrl}
                            alt="Xem trước ảnh bìa"
                            onError={() => setThumbError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="material-symbols-outlined text-[18px] text-[#98A2B3]">
                            image
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-description-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      Mô tả tổng quan <span className="text-[#B42318]">*</span>
                    </label>
                    <textarea
                      id="course-description-input"
                      rows={3}
                      required
                      value={newCourseForm.description || ''}
                      onChange={(e) =>
                        setNewCourseForm({ ...newCourseForm, description: e.target.value })
                      }
                      placeholder="Tóm tắt mục tiêu và nội dung chính của khóa học."
                      className={TEXTAREA_BASE}
                    />
                  </div>
                </div>

                {/* Divider */}
                <hr className="border-[#EAECF0]" />

                {/* 02 Thiết lập khóa học */}
                <div className="space-y-4">
                  <SectionHeading number="02" title="Thiết lập khóa học" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-mode-select"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Chế độ học tập
                      </label>
                      <select
                        id="course-mode-select"
                        value={newCourseForm.learningMode || 'FREE'}
                        onChange={(e) =>
                          setNewCourseForm({
                            ...newCourseForm,
                            learningMode: e.target.value
                          })
                        }
                        className={SELECT_BASE}
                      >
                        <option value="FREE">Học tự do</option>
                        <option value="SEQUENTIAL">Học tuần tự</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-language-select"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Ngôn ngữ giảng dạy
                      </label>
                      <select
                        id="course-language-select"
                        value={newCourseForm.language || 'vi'}
                        onChange={(e) =>
                          setNewCourseForm({ ...newCourseForm, language: e.target.value })
                        }
                        className={SELECT_BASE}
                      >
                        <option value="vi">Tiếng Việt</option>
                        <option value="en">English</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-price-input"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Học phí
                      </label>
                      <div className="relative">
                        <input
                          id="course-price-input"
                          type="number"
                          min="0"
                          step="10000"
                          value={newCourseForm.price ?? 0}
                          onChange={(e) =>
                            setNewCourseForm({
                              ...newCourseForm,
                              price: Math.max(0, Number(e.target.value))
                            })
                          }
                          placeholder="0"
                          className={`${INPUT_BASE} pr-14 tabular-nums`}
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-medium text-[#667085]">
                          VNĐ
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="course-duration-input"
                        className="block text-[13px] font-semibold text-[#101828]"
                      >
                        Thời lượng ước tính
                      </label>
                      <div className="relative">
                        <input
                          id="course-duration-input"
                          type="number"
                          min="1"
                          value={durationValue}
                          onChange={(e) =>
                            setNewCourseForm({
                              ...newCourseForm,
                              estimatedDuration: e.target.value
                            })
                          }
                          placeholder="24"
                          className={`${INPUT_BASE} pr-12 tabular-nums`}
                        />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-medium text-[#667085]">
                          giờ
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: 03 Nội dung chi tiết + Mã khóa học */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-[#F9FAFB] border border-[#EAECF0] p-5 space-y-4">
                  <div className="space-y-1.5">
                    <SectionHeading number="03" title="Nội dung chi tiết" />
                    <p className="text-[12.5px] text-[#667085] leading-relaxed">
                      Hiển thị trên trang chi tiết khóa học. Nhập mỗi ý trên một dòng.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-learn-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      Bạn sẽ học được gì?
                    </label>
                    <textarea
                      id="course-learn-input"
                      rows={3}
                      value={newCourseForm.whatYouWillLearn || ''}
                      onChange={(e) =>
                        setNewCourseForm({
                          ...newCourseForm,
                          whatYouWillLearn: e.target.value
                        })
                      }
                      placeholder="Ví dụ: Thiết kế hệ thống xử lý sự kiện"
                      className={TEXTAREA_BASE}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-skills-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      Kỹ năng đạt được
                    </label>
                    <textarea
                      id="course-skills-input"
                      rows={3}
                      value={newCourseForm.skillsAcquired || ''}
                      onChange={(e) =>
                        setNewCourseForm({
                          ...newCourseForm,
                          skillsAcquired: e.target.value
                        })
                      }
                      placeholder="Ví dụ: Tối ưu độ trễ và khả năng chịu lỗi"
                      className={TEXTAREA_BASE}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="course-tools-input"
                      className="block text-[13px] font-semibold text-[#101828]"
                    >
                      Công cụ sẽ học
                    </label>
                    <textarea
                      id="course-tools-input"
                      rows={3}
                      value={newCourseForm.toolsLearned || ''}
                      onChange={(e) =>
                        setNewCourseForm({
                          ...newCourseForm,
                          toolsLearned: e.target.value
                        })
                      }
                      placeholder="Ví dụ: Apache Kafka, Docker"
                      className={TEXTAREA_BASE}
                    />
                  </div>
                </div>

                {/* Course Code Notice Card */}
                <div className="rounded-2xl bg-white border border-[#EAECF0] px-4 py-3.5 flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#667085] mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    info
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#101828]">
                      Mã khóa học
                    </div>
                    {isEditing ? (
                      <p className="text-[12px] font-mono text-[#475467] mt-0.5 break-all select-all">
                        {newCourseForm.code || newCourseForm.id || '—'}
                      </p>
                    ) : (
                      <p className="text-[12.5px] text-[#667085] mt-0.5 leading-snug">
                        Hệ thống tự động cấp mã (UUID) khi lưu.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 sm:px-7 border-t border-[#EAECF0] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-[12.5px] text-[#667085]">
              <span
                className="material-symbols-outlined text-[17px] text-[#667085] shrink-0"
                aria-hidden="true"
              >
                arrow_forward
              </span>
              {isEditing ? (
                <span>
                  Thay đổi sẽ được cập nhật trực tiếp vào{' '}
                  <strong className="font-semibold text-[#101828]">
                    thông tin khóa học
                  </strong>
                  .
                </span>
              ) : (
                <span>
                  Sau khi lưu nháp, bạn sẽ chuyển sang bước{' '}
                  <strong className="font-semibold text-[#101828]">
                    xây dựng đề cương
                  </strong>
                  .
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsNewCourseModalOpen(false)}
                className="h-10 px-4 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] text-[#344054] text-[13.5px] font-semibold cursor-pointer transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
              >
                <span>
                  {isEditing ? 'Lưu cập nhật' : 'Lưu nháp và soạn đề cương'}
                </span>
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
