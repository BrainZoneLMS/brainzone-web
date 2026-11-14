import React from 'react';

export default function InstructorQuizBankTab({
  courseData,
  questionBank,
  qBankModuleFilter,
  setQBankModuleFilter,
  qBankDiffFilter,
  setQBankDiffFilter,
  qBankSearch,
  setQBankSearch,
  setIsCsvUploadModalOpen,
  filteredQuestionBank,
  handleOpenAddQuestion,
  handleOpenEditQuestion,
  handleDeleteQuestion
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Filter Bar */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-[#101828] tracking-tight">Ngân Hàng Đề Thi - Câu Hỏi</h2>
                      <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                        Kho lưu trữ {questionBank.length} câu hỏi trắc nghiệm chuyên sâu phục vụ sát hạch kiến thức
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                      <button
                        type="button"
                        onClick={() => setIsCsvUploadModalOpen(true)}
                        className="px-4 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Tạo nhanh câu hỏi hàng loạt bằng file CSV theo đúng bộ quy tắc của backend"
                      >
                        <span className="material-symbols-outlined text-base text-[#D92D20]">upload_file</span>
                        <span>Upload File CSV</span>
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
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                      />
                    </div>

                    <select
                      value={qBankModuleFilter}
                      onChange={(e) => setQBankModuleFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
                    >
                      <option value="all">Tất cả Module</option>
                      <option value="Module 1">Module 1: DDD</option>
                      <option value="Module 3">Module 3: Saga</option>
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

                {/* Questions Table */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/70 border-b border-[#EAECF0] text-[#667085] font-semibold">
                        <tr>
                          <th className="py-3 px-4">MÃ ID</th>
                          <th className="py-3 px-4">MODULE</th>
                          <th className="py-3 px-4">LOẠI CÂU HỎI</th>
                          <th className="py-3 px-4">NỘI DUNG - ĐÁP ÁN</th>
                          <th className="py-3 px-4">ĐỘ KHÓ</th>
                          <th className="py-3 px-4 text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2F4F7]">
                        {filteredQuestionBank.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-slate-400">
                              Không tìm thấy câu hỏi nào phù hợp với bộ lọc tìm kiếm.
                            </td>
                          </tr>
                        ) : (
                          filteredQuestionBank.map((q) => (
                            <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold text-[#D92D20] whitespace-nowrap">
                                #{q.id}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-[#101828] whitespace-nowrap">
                                {q.module}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-[#344054] border border-slate-200">
                                  {q.type === 'single' ? 'Một đáp án' : q.type === 'multiple' ? 'Nhiều đáp án' : 'Đúng / Sai'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 max-w-lg">
                                <div className="font-bold text-[#101828] leading-relaxed">{q.content}</div>
                                <div className="mt-2 space-y-1">
                                  {q.options.map((opt, i) => (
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
