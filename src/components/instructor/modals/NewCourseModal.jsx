import React from 'react';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-pop-in">
      <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="p-5 sm:p-6 border-b border-[#EAECF0] flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 border ${
              isEditing ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-red-50 text-[#D92D20] border-red-100'
            }`}>
              <span className="material-symbols-outlined text-xl">
                {isEditing ? 'edit_note' : 'add_box'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {isEditing ? 'CẬP NHẬT' : 'UC-INS-01'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono border ${
                  isEditing ? 'text-blue-700 bg-blue-50 border-blue-200' : 'text-amber-700 bg-amber-50 border-amber-200/60'
                }`}>
                  {isEditing ? 'Hiệu Đính Metadata' : 'Bản Nháp (Draft)'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#101828] mt-0.5">
                {isEditing ? 'Cập Nhật Thông Tin Khóa Học' : 'Tạo Lập Thông Tin Khóa Học Mới'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsNewCourseModalOpen(false)}
            className="p-1.5 rounded-xl text-[#98A2B3] hover:text-[#101828] hover:bg-slate-100 cursor-pointer transition-colors"
            title="Đóng hộp thoại"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleCreateCourseSubmit} className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 space-y-6">
          
          {/* Section 1: Thông tin cơ bản & Định danh */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#667085] font-mono flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D92D20]"></span>
              <span>1. Thông Tin Nhận Diện &amp; Phân Loại</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#344054]">Tiêu đề khóa học *</label>
              <input
                type="text"
                required
                value={newCourseForm.title || ''}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, title: e.target.value })}
                placeholder="Ví dụ: Thiết Kế Hệ Thống Event Streaming Với Apache Kafka & Debezium"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* 1. Mã khóa học thật từ Backend */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">
                  {isEditing ? 'Mã định danh khóa học (UUID)' : 'Mã khóa học (Tự động)'}
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    isEditing
                      ? (newCourseForm.code || newCourseForm.id || '')
                      : 'Hệ thống tự động cấp phát khi lưu (Backend UUID)'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-slate-50 font-mono text-[#667085] cursor-not-allowed select-all"
                  title={isEditing ? (newCourseForm.code || newCourseForm.id) : 'Khóa học mới sẽ nhận UUID định danh từ Backend'}
                />
                {!isEditing && (
                  <p className="text-[10px] text-[#98A2B3]">
                    Backend tự động sinh UUID duy nhất khi lưu vào cơ sở dữ liệu.
                  </p>
                )}
              </div>

              {/* 2. Danh mục chủ đề thật từ Backend API (GET /api/v1/categories) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Danh mục chủ đề (Category) *</label>
                <select
                  required
                  value={newCourseForm.categoryId || ''}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const found = categories.find((c) => String(c.id || c.categoryId) === String(selectedId));
                    setNewCourseForm({
                      ...newCourseForm,
                      categoryId: selectedId,
                      category: found ? (found.name || found.title) : ''
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-medium"
                >
                  <option value="" disabled>-- Chọn danh mục từ Backend API --</option>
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
                    <option value="" disabled>Đang đồng bộ danh mục từ máy chủ...</option>
                  )}
                </select>
                {newCourseForm.categoryId && (
                  <div className="flex items-center gap-1.5 text-[10px] text-[#98A2B3] font-mono">
                    <span>UUID danh mục:</span>
                    <span className="text-slate-600 truncate">{newCourseForm.categoryId}</span>
                  </div>
                )}
              </div>

              {/* 3. Cấp độ chuyên môn theo chuẩn Enum Backend CourseLevel */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Cấp độ chuyên môn *</label>
                <select
                  value={newCourseForm.level || 'BEGINNER'}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, level: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-medium"
                >
                  <option value="BEGINNER">Cơ bản (BEGINNER)</option>
                  <option value="INTERMEDIATE">Trung cấp (INTERMEDIATE)</option>
                  <option value="ADVANCED">Chuyên sâu (ADVANCED)</option>
                  <option value="ALL_LEVELS">Mọi cấp độ (ALL_LEVELS)</option>
                </select>
                <p className="text-[10px] text-[#98A2B3]">
                  Khớp với enum CourseLevel trong Database
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              {/* 4. Chế độ học tập theo Enum Backend LearningMode */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Chế độ học tập</label>
                <select
                  value={newCourseForm.learningMode || 'FREE'}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, learningMode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-medium"
                >
                  <option value="FREE">Học tự do (FREE)</option>
                  <option value="SEQUENTIAL">Học tuần tự (SEQUENTIAL)</option>
                </select>
              </div>

              {/* 5. Giá khóa học */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Học phí (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={newCourseForm.price ?? 0}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, price: Math.max(0, Number(e.target.value)) })}
                  placeholder="0 (Miễn phí)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-mono"
                />
              </div>

              {/* 6. Thời lượng ước tính */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Thời lượng ước tính (Giờ)</label>
                <input
                  type="number"
                  min="1"
                  value={String(newCourseForm.estimatedDuration || '24').replace(/\D/g, '')}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, estimatedDuration: e.target.value })}
                  placeholder="24"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
                />
              </div>

              {/* 7. Ngôn ngữ */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Ngôn ngữ giảng dạy</label>
                <select
                  value={newCourseForm.language || 'vi'}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, language: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-medium"
                >
                  <option value="vi">Tiếng Việt (vi)</option>
                  <option value="en">English (en)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#344054]">Ảnh bìa khóa học (Thumbnail URL) *</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={newCourseForm.thumbnail || ''}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, thumbnail: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-mono"
                />
                {newCourseForm.thumbnail && (
                  <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#EAECF0] shrink-0">
                    <img src={newCourseForm.thumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#344054]">Mô tả tổng quan khóa học *</label>
              <textarea
                rows={3}
                required
                value={newCourseForm.description || ''}
                onChange={(e) => setNewCourseForm({ ...newCourseForm, description: e.target.value })}
                placeholder="Mô tả mục tiêu, giá trị cốt lõi và lộ trình mà khóa học đem lại cho học viên..."
                className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
              />
            </div>
          </div>

          {/* Section 2: Ba trường đặc tả chuyên sâu bắt buộc của UC-INS-01 */}
          <div className="space-y-4 pt-4 border-t border-[#F2F4F7]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#667085] font-mono flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>2. Ba Trường Mô Tả Chuyên Sâu (Chuẩn UC-INS-01)</span>
              </div>
              <span className="text-[10px] text-[#667085] normal-case font-sans">Hiển thị trực tiếp tại trang chi tiết khóa học</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Trường 1: Bạn sẽ học được gì */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-slate-50/70 border border-[#EAECF0]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
                  <span className="material-symbols-outlined text-base text-emerald-600">check_circle</span>
                  <span>Bạn sẽ học được gì?</span>
                </div>
                <textarea
                  rows={4}
                  value={newCourseForm.whatYouWillLearn || ''}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, whatYouWillLearn: e.target.value })}
                  placeholder="Mỗi ý một dòng:&#10;• Thiết kế Message Broker chịu tải&#10;• Xử lý Idempotency & Outbox Pattern"
                  className="w-full p-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
                />
              </div>

              {/* Trường 2: Kỹ năng đạt được */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-slate-50/70 border border-[#EAECF0]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
                  <span className="material-symbols-outlined text-base text-blue-600">psychology</span>
                  <span>Kỹ năng đạt được</span>
                </div>
                <textarea
                  rows={4}
                  value={newCourseForm.skillsAcquired || ''}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, skillsAcquired: e.target.value })}
                  placeholder="Mỗi ý một dòng:&#10;• Tư duy Kiến trúc Microservices&#10;• Tối ưu độ trễ P99 và chịu lỗi"
                  className="w-full p-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
                />
              </div>

              {/* Trường 3: Công cụ sẽ học */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-slate-50/70 border border-[#EAECF0]">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
                  <span className="material-symbols-outlined text-base text-amber-600">build</span>
                  <span>Công cụ sẽ học</span>
                </div>
                <textarea
                  rows={4}
                  value={newCourseForm.toolsLearned || ''}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, toolsLearned: e.target.value })}
                  placeholder="Mỗi ý một dòng:&#10;• Apache Kafka & Kafka Connect&#10;• Docker & Kubernetes, Redis"
                  className="w-full p-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-[#EAECF0] flex items-center justify-between">
            <div className="text-xs text-[#667085]">
              {isEditing ? (
                <span>Các thay đổi metadata sẽ được cập nhật ngay lập tức vào khóa học.</span>
              ) : (
                <span>Sau khi lưu nháp, bạn sẽ được chuyển sang giao diện <strong className="text-[#101828]">Xây dựng đề cương (UC-INS-02)</strong>.</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsNewCourseModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">save</span>
                <span>{isEditing ? 'Lưu Cập Nhật Thông Tin' : 'Lưu Bản Nháp & Soạn Đề Cương'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
