import React from 'react';

export default function InstructorQuizBankTab({
  courseData,
  questionBank = [],
  questionBanks = [],
  activeBankId = '',
  handleSelectBank,
  handleOpenCreateBank,
  qBankModuleFilter,
  setQBankModuleFilter,
  qBankDiffFilter,
  setQBankDiffFilter,
  qBankSearch,
  setQBankSearch,
  setIsCsvUploadModalOpen,
  filteredQuestionBank = [],
  handleOpenAddQuestion,
  handleOpenEditQuestion,
  handleDeleteQuestion,
  setActiveTab
}) {
  const currentBank = questionBanks.find((b) => b.id === activeBankId);

  return (
    <section className="space-y-6 animate-pop-in">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
            Ngân Hàng Đề Thi
          </h1>
          <p className="text-sm text-[#475467] mt-1">
            Tổ chức câu hỏi theo ngân hàng và tái sử dụng trong bài kiểm tra.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleOpenAddQuestion}
            className="h-9 sm:h-10 px-4 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs sm:text-sm shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Thêm Câu Hỏi</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreateBank}
            className="h-9 sm:h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-[#344054] font-medium text-xs sm:text-sm shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-base">folder</span>
            <span>Tạo Ngân Hàng</span>
          </button>
        </div>
      </div>

      {/* 2. Top Notice Banner */}
      <div className="p-3.5 bg-white border border-[#EAECF0] rounded-xl flex items-center gap-3 text-xs text-[#475467] shadow-2xs">
        <span className="material-symbols-outlined text-lg text-[#D92D20] shrink-0">info</span>
        <span>Tạo ngân hàng đầu tiên để thêm câu hỏi hoặc nhập hàng loạt từ CSV.</span>
      </div>

      {/* 3. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Ngân hàng của bạn (4 / 12) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#101828]">Ngân hàng của bạn</h2>
          </div>

          {/* Tab: Tất cả câu hỏi */}
          <button
            type="button"
            onClick={() => handleSelectBank?.('')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
              !activeBankId
                ? 'bg-red-50 text-[#D92D20]'
                : 'text-[#344054] hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-base">description</span>
              <span>Tất cả câu hỏi</span>
            </div>
            <span className="font-mono text-xs">{questionBank.length}</span>
          </button>

          {/* List of Custom Banks */}
          {questionBanks.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[#F2F4F7]">
              {questionBanks.map((b) => {
                const isSelected = activeBankId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBank?.(b.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-red-50 text-[#D92D20]'
                        : 'text-[#344054] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-base shrink-0">folder</span>
                      <span className="truncate">{b.name}</span>
                    </div>
                    <span className="font-mono text-xs text-slate-500 shrink-0">
                      {b.totalQuestions || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Empty Bank State */}
          {questionBanks.length === 0 && (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <span className="material-symbols-outlined text-2xl">folder</span>
              </div>
              <div className="font-bold text-sm text-[#101828]">Chưa có ngân hàng</div>
              <p className="text-xs text-[#667085] max-w-[200px] mx-auto leading-relaxed">
                Nhóm các câu hỏi cùng chủ đề để dễ quản lý và sử dụng lại.
              </p>
              <button
                type="button"
                onClick={handleOpenCreateBank}
                className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <span>Tạo ngân hàng</span>
                <span>+</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Tất cả câu hỏi & Bộ lọc & Bảng câu hỏi (8 / 12) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
          {/* Top Row: Title + Action buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#101828]">
                {activeBankId && currentBank ? currentBank.name : 'Tất cả câu hỏi'}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#475467] font-mono text-xs font-semibold">
                {filteredQuestionBank.length}
              </span>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <button
                type="button"
                onClick={() => setIsCsvUploadModalOpen(true)}
                className="h-8 px-3 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Nhập câu hỏi hàng loạt từ file CSV"
              >
                <span className="material-symbols-outlined text-base text-[#667085]">upload</span>
                <span>Nhập CSV</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAddQuestion}
                className="h-8 px-3.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Thêm câu hỏi mới thủ công"
              >
                <span className="material-symbols-outlined text-base">add</span>
                <span>Thêm câu hỏi</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085] text-base">
                search
              </span>
              <input
                type="text"
                value={qBankSearch}
                onChange={(e) => setQBankSearch(e.target.value)}
                placeholder="Tìm nội dung câu hỏi..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
              />
            </div>

            <select
              value={qBankModuleFilter}
              onChange={(e) => setQBankModuleFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
            >
              <option value="all">Tất cả chương</option>
              {courseData?.modules && courseData.modules.length > 0 ? (
                courseData.modules.map((m, idx) => (
                  <option key={m.id || idx} value={`Module ${idx + 1}`}>
                    {`Chương ${idx + 1}: ${m.title || `Module ${idx + 1}`}`}
                  </option>
                ))
              ) : (
                <>
                  <option value="Module 1">Chương 1</option>
                  <option value="Module 2">Chương 2</option>
                  <option value="Module 3">Chương 3</option>
                </>
              )}
            </select>

            <select
              value={qBankDiffFilter}
              onChange={(e) => setQBankDiffFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
            >
              <option value="all">Mọi độ khó</option>
              <option value="easy">Dễ</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó</option>
            </select>
          </div>

          {/* Table Header Strip */}
          <div className="bg-slate-50/70 border-y border-[#EAECF0] py-2 px-4 flex items-center justify-between text-xs font-semibold text-[#667085]">
            <div>Nội dung câu hỏi</div>
            <div className="flex items-center gap-8">
              <span>Chương</span>
              <span>Độ khó</span>
              <span>Thao tác</span>
            </div>
          </div>

          {/* Questions Content */}
          {filteredQuestionBank.length === 0 ? (
            /* Empty State as in Mockup */
            <div className="py-14 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#D92D20] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-2xl">description</span>
              </div>
              <div className="text-base font-bold text-[#101828]">Xây dựng bộ câu hỏi đầu tiên</div>
              <p className="text-xs text-[#667085] max-w-sm mx-auto leading-relaxed">
                Tạo một ngân hàng để thêm câu hỏi thủ công hoặc nhập nhiều câu hỏi cùng lúc từ CSV.
              </p>
              <button
                type="button"
                onClick={questionBanks.length === 0 ? handleOpenCreateBank : handleOpenAddQuestion}
                className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer inline-flex items-center gap-1 mt-1"
              >
                <span>{questionBanks.length === 0 ? 'Tạo ngân hàng đầu tiên' : 'Thêm câu hỏi ngay'}</span>
                <span>→</span>
              </button>
            </div>
          ) : (
            /* Questions List */
            <div className="divide-y divide-[#F2F4F7]">
              {filteredQuestionBank.map((q) => (
                <div
                  key={q.id}
                  className="py-4 px-2 hover:bg-slate-50/70 rounded-xl transition-colors flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#D92D20]">
                        #{String(q.id).slice(0, 8)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-[#344054]">
                        {q.type === 'single' || q.questionType === 'SINGLE_CHOICE'
                          ? 'Một đáp án'
                          : q.type === 'multiple' || q.questionType === 'MULTIPLE_CHOICE'
                          ? 'Nhiều đáp án'
                          : 'Đúng / Sai'}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {q.defaultPoints ?? 1.0} điểm
                      </span>
                    </div>

                    <div className="font-bold text-xs sm:text-sm text-[#101828] leading-snug">
                      {q.content}
                    </div>

                    {/* Options list */}
                    {q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {q.options.map((opt, i) => (
                          <div
                            key={i}
                            className={`text-xs px-2.5 py-1 rounded-lg flex items-center gap-1.5 ${
                              opt.isCorrect
                                ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                                : 'text-[#475467] bg-slate-50/60'
                            }`}
                          >
                            <span>{opt.isCorrect ? '✓' : '•'}</span>
                            <span className="truncate">{opt.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-6 shrink-0 pt-1">
                    <span className="text-xs font-medium text-[#344054] min-w-[70px]">
                      {q.module || 'Chương 1'}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] min-w-[50px] text-center ${
                        q.difficulty === 'easy'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : q.difficulty === 'medium'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {q.difficulty === 'easy' ? 'DỄ' : q.difficulty === 'medium' ? 'TRUNG BÌNH' : 'KHÓ'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditQuestion(q)}
                        className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] cursor-pointer shadow-2xs"
                        title="Sửa câu hỏi"
                      >
                        <span className="material-symbols-outlined text-base">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                        title="Xóa câu hỏi"
                      >
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom 3-Step Guide (Từ câu hỏi đến bài kiểm tra) */}
      <div className="pt-2 space-y-3">
        <h3 className="text-sm font-bold text-[#101828]">Từ câu hỏi đến bài kiểm tra</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1 */}
          <div
            onClick={handleOpenCreateBank}
            className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex items-center gap-3.5 shadow-2xs hover:border-slate-300 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-red-50 border border-red-100 text-[#D92D20] font-bold text-xs flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <div className="text-xs font-bold text-[#101828]">Tạo ngân hàng</div>
              <div className="text-[11px] text-[#667085] mt-0.5">Phân loại câu hỏi theo chủ đề</div>
            </div>
          </div>

          {/* Card 2 */}
          <div
            onClick={handleOpenAddQuestion}
            className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex items-center gap-3.5 shadow-2xs hover:border-slate-300 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 text-[#667085] font-bold text-xs flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <div className="text-xs font-bold text-[#101828]">Thêm câu hỏi</div>
              <div className="text-[11px] text-[#667085] mt-0.5">Soạn trực tiếp hoặc nhập CSV</div>
            </div>
          </div>

          {/* Card 3 */}
          <div
            onClick={() => setActiveTab?.('curriculum')}
            className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex items-center gap-3.5 shadow-2xs hover:border-slate-300 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 text-[#667085] font-bold text-xs flex items-center justify-center shrink-0">
              3
            </div>
            <div>
              <div className="text-xs font-bold text-[#101828]">Gán vào bài kiểm tra</div>
              <div className="text-[11px] text-[#667085] mt-0.5">Sử dụng trong đề cương khóa học</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
