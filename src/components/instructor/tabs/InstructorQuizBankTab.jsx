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
  handleDeleteQuestion
}) {
  const currentBank = questionBanks.find((b) => b.id === activeBankId) || questionBanks[0];

  return (
    <section className="space-y-6 animate-pop-in">
      {/* 1. Header & Bank Selector */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#101828] tracking-tight">Ngân Hàng Đề Thi &amp; Câu Hỏi Khảo Thí</h2>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Kho lưu trữ {questionBank.length} câu hỏi trắc nghiệm chuyên sâu phục vụ sát hạch và bài thi kết thúc chương
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={handleOpenCreateBank}
              className="px-3.5 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Khởi tạo danh mục ngân hàng đề thi mới"
            >
              <span className="material-symbols-outlined text-base text-[#D92D20]">folder_special</span>
              <span>Tạo Ngân Hàng Mới</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCsvUploadModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Tạo nhanh câu hỏi hàng loạt bằng file CSV theo đúng bộ quy tắc của backend"
            >
              <span className="material-symbols-outlined text-base text-[#D92D20]">upload_file</span>
              <span>Upload CSV</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAddQuestion}
              className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Tạo Câu Hỏi Mới</span>
            </button>
          </div>
        </div>

        {/* 2. Bank Selector Dropdown & Info Strip */}
        <div className="bg-slate-50/70 p-3.5 rounded-xl border border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <label className="text-xs font-bold text-[#344054] shrink-0 flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-[#D92D20]">account_balance_wallet</span>
              <span>Ngân Hàng Hiện Tại:</span>
            </label>
            <select
              value={activeBankId || (currentBank?.id || '')}
              onChange={(e) => handleSelectBank?.(e.target.value)}
              className="flex-1 max-w-md px-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs font-semibold bg-white text-[#101828] focus:border-[#D92D20] focus:outline-none shadow-2xs cursor-pointer"
            >
              {questionBanks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.totalQuestions || 0} câu) - #{String(b.id).slice(0, 8)}
                </option>
              ))}
              {questionBanks.length === 0 && (
                <option value="">Chưa có ngân hàng đề thi</option>
              )}
            </select>
          </div>

          {currentBank && (
            <div className="flex items-center gap-2 text-xs text-[#475467] font-mono shrink-0">
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#EAECF0] text-[11px]">
                Mã: <strong className="text-[#101828]">{String(currentBank.id).slice(0, 8)}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                {questionBank.length} câu hỏi
              </span>
            </div>
          )}
        </div>

        {/* 3. Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-[#F2F4F7]">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085] text-base">
              search
            </span>
            <input
              type="text"
              value={qBankSearch}
              onChange={(e) => setQBankSearch(e.target.value)}
              placeholder="Tìm kiếm nội dung câu hỏi, mã ID hoặc phương án..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs font-medium"
            />
          </div>

          <select
            value={qBankModuleFilter}
            onChange={(e) => setQBankModuleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
          >
            <option value="all">Tất cả Module</option>
            {courseData?.modules && courseData.modules.length > 0 ? (
              courseData.modules.map((m, idx) => (
                <option key={m.id || idx} value={`Module ${idx + 1}`}>
                  {`Module ${idx + 1}: ${m.title || `Chương ${idx + 1}`}`}
                </option>
              ))
            ) : (
              <>
                <option value="Module 1">Module 1</option>
                <option value="Module 2">Module 2</option>
                <option value="Module 3">Module 3</option>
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
      </div>

      {/* 4. Questions Table */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-[#EAECF0] text-[#667085] font-semibold">
              <tr>
                <th className="py-3 px-4">MÃ ID</th>
                <th className="py-3 px-4">MODULE</th>
                <th className="py-3 px-4">LOẠI CÂU HỎI</th>
                <th className="py-3 px-4">NỘI DUNG - PHƯƠNG ÁN</th>
                <th className="py-3 px-4 text-center">ĐIỂM</th>
                <th className="py-3 px-4">ĐỘ KHÓ</th>
                <th className="py-3 px-4 text-right">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7]">
              {filteredQuestionBank.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="max-w-sm mx-auto space-y-2">
                      <span className="material-symbols-outlined text-4xl text-slate-300">quiz</span>
                      <p className="font-semibold text-sm text-[#344054]">Chưa có câu hỏi nào trong ngân hàng này</p>
                      <p className="text-xs text-[#667085]">
                        Nhấn nút <strong>Tạo Câu Hỏi Mới</strong> hoặc <strong>Upload CSV</strong> để thêm câu hỏi vào ngân hàng.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredQuestionBank.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#D92D20] whitespace-nowrap">
                      #{String(q.id).slice(0, 8)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#101828] whitespace-nowrap">
                      {q.module || 'Module 1'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-[#344054] border border-slate-200">
                        {q.type === 'single' || q.questionType === 'SINGLE_CHOICE'
                          ? 'Một đáp án'
                          : q.type === 'multiple' || q.questionType === 'MULTIPLE_CHOICE'
                          ? 'Nhiều đáp án'
                          : 'Đúng / Sai'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-lg">
                      <div className="font-bold text-[#101828] leading-relaxed">{q.content}</div>
                      <div className="mt-2 space-y-1">
                        {(q.options || []).map((opt, i) => (
                          <div
                            key={i}
                            className={`text-xs px-2 py-1 rounded-md flex items-center gap-1.5 ${
                              opt.isCorrect
                                ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                                : 'text-[#475467]'
                            }`}
                          >
                            <span>{opt.isCorrect ? '✓' : '•'}</span>
                            <span>{opt.text}</span>
                          </div>
                        ))}
                      </div>
                      {q.explanation && (
                        <div className="mt-1.5 text-xs text-[#667085] italic">
                          Giải thích: {q.explanation}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="font-mono font-bold text-[#101828]">
                        {q.defaultPoints ?? 1.0}
                      </span>
                      <span className="text-[10px] text-[#667085] ml-0.5">đ</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          q.difficulty === 'easy'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : q.difficulty === 'medium'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {q.difficulty === 'easy' ? 'DỄ' : q.difficulty === 'medium' ? 'TRUNG BÌNH' : 'KHÓ'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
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
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
