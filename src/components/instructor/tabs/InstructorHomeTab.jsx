import React from 'react';

export default function InstructorHomeTab({
  currentCourse,
  setActiveTab,
  handleSetVersionMode,
  setIsSubmitReviewModalOpen,
  handleQuickManageMedia,
  handleOpenAddModule,
  handleOpenAddQuestion,
  handleOpenCreateAnnouncement
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Welcome Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono">
                        TRỰC TUYẾN
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/60 font-mono">
                        3 VIỆC CẦN XỬ LÝ
                      </span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold text-[#101828] tracking-tight mt-1">
                      Trang Chủ Giảng Viên - Tổng Quan Ưu Tiên
                    </h1>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Theo dõi tiến độ khóa học, xử lý các phản hồi khẩn cấp và kiểm soát bản nháp song song v1.3.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('curriculum')}
                      className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <span className="material-symbols-outlined text-base">edit_note</span>
                      <span>Soạn Khóa Học</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analytics')}
                      className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#344054] border border-[#EAECF0] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-base">analytics</span>
                      <span>Xem Báo Cáo</span>
                    </button>
                  </div>
                </div>

                {/* Dual Priority Cards */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  {/* Card 1: Publishing Control */}
                  <div className="xl:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">layers</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                              TRỌNG TÂM QUẢN TRỊ
                            </span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full font-mono">
                              Bản nháp v1.3
                            </span>
                          </div>
                          <h2 className="text-base sm:text-lg font-bold text-[#101828] mt-1 tracking-tight">
                            Kiểm Soát Phiên Bản Khóa Học - Xuất Bản
                          </h2>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSetVersionMode('live')}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50 font-semibold text-xs shrink-0 cursor-pointer shadow-2xs transition-all"
                      >
                        Xem Bản Live v1.2 →
                      </button>
                    </div>

                    <p className="text-xs text-[#475467] leading-relaxed">
                      Khóa học đang hoạt động ở chế độ <strong>Bản Nháp Song Song (Shadow Draft v1.3)</strong>. Toàn bộ nội dung cập nhật, chỉnh sửa chương mục và thêm mới video được cách ly độc lập, cam kết <strong>không gây gián đoạn đến 14,820 học viên</strong> đang theo học trên bản Live v1.2.
                    </p>

                    <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#F2F4F7]">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl font-bold font-mono text-[#101828]">92%</div>
                        <div className="text-xs text-[#475467]">
                          Tiến độ hoàn thiện bản nháp<br />
                          <span className="text-emerald-700 font-bold">✓ Đã sẵn sàng gửi duyệt</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsSubmitReviewModalOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <span className="material-symbols-outlined text-base">verified</span>
                          <span>Gửi Duyệt Cập Nhật Ngay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('curriculum')}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#344054] border border-[#EAECF0] font-bold text-xs cursor-pointer shadow-2xs transition-all"
                        >
                          Soạn Bài Giảng
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Priority Tasks */}
                  <div className="xl:col-span-5 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-[#F2F4F7]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200/60">
                            <span className="material-symbols-outlined text-xl">priority_high</span>
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#101828]">Cần Giảng Viên Xử Lý Gấp</h3>
                            <span className="text-xs text-[#667085]">3 công việc ưu tiên cần phản hồi</span>
                          </div>
                        </div>
                        <span className="w-2 h-2 rounded-full bg-[#D92D20]"></span>
                      </div>

                      <div className="mt-3.5 space-y-2.5">
                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-[#D92D20] shrink-0">question_answer</span>
                            <span className="font-semibold text-[#101828] truncate">Câu hỏi #qa-3 từ Hoàng Quốc Việt</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('qa')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Trả Lời
                          </button>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-slate-600 shrink-0">videocam</span>
                            <span className="font-semibold text-[#101828] truncate">Bổ sung Video bài 3.3 (Outbox Pattern)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickManageMedia('les-3-3')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Tải Lên
                          </button>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-slate-600 shrink-0">quiz</span>
                            <span className="font-semibold text-[#101828] truncate">Duyệt câu hỏi trong Ngân hàng đề thi</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('quizbank')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Kiểm Tra
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* HUD Metric Cards (4 Cards) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Tổng Học Viên</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">group</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.students}</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +12.4% so với tháng trước</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Tỷ Lệ Hoàn Thành</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">donut_large</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.completion}</div>
                    <div className="text-xs text-[#667085] font-medium mt-1">Top 5% các khóa học LMS</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Lượt Nộp Bài Thi</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">assignment_turned_in</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.quizAttempts}</div>
                    <div className="text-xs text-[#667085] font-medium mt-1">Điểm trung bình 84.5 / 100</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Doanh Thu Ước Tính</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">payments</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.revenue}</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +18.6% tháng này</div>
                  </div>
                </div>

                {/* Quick Management Hub */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                    <div>
                      <h3 className="text-base font-bold text-[#101828]">Truy Cập Nhanh Nghiệp Vụ Studio</h3>
                      <p className="text-xs text-[#667085] mt-0.5">Các thao tác thường dùng của Giảng viên</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#98A2B3]">4 CHỨC NĂNG</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={handleOpenAddModule}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">create_new_folder</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Thêm Module Mới</div>
                      <div className="text-xs text-[#667085] mt-0.5">Mở rộng đề cương khóa học</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('media')}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">cloud_upload</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Tải Video - Tài Liệu</div>
                      <div className="text-xs text-[#667085] mt-0.5">Lưu trữ MinIO S3 - YouTube</div>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenAddQuestion}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">post_add</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Thêm Câu Hỏi Thi</div>
                      <div className="text-xs text-[#667085] mt-0.5">Soạn thảo trắc nghiệm - tự luận</div>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenCreateAnnouncement}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">send</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Phát Bản Tin Khóa Học</div>
                      <div className="text-xs text-[#667085] mt-0.5">Gửi mail - in-app notification</div>
                    </button>
                  </div>
                </div>
              </section>
  );
}
