import React from 'react';

export default function QuestionModal({
  isOpen,
  onClose,
  setIsQuestionModalOpen = onClose,
  editingQuestionId,
  questionForm,
  setQuestionForm,
  handleSaveQuestion,
  setIsCsvUploadModalOpen,
  courseData
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingQuestionId ? `Chỉnh Sửa Câu Hỏi #${editingQuestionId}` : 'Tạo Câu Hỏi Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsQuestionModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {!editingQuestionId && (
              <div className="bg-slate-50 border border-dashed border-[#EAECF0] rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-[#D92D20] shrink-0">
                    <span className="material-symbols-outlined text-base">upload_file</span>
                  </div>
                  <div className="text-xs text-[#475467] leading-tight">
                    <div className="font-semibold text-[#101828]">Nhập hàng loạt bằng file CSV</div>
                    <div>Tạo nhanh nhiều câu hỏi theo đúng bộ quy tắc của backend</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsQuestionModalOpen(false);
                    setIsCsvUploadModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-100 text-[#D92D20] font-bold text-xs shrink-0 cursor-pointer shadow-2xs transition-colors self-start sm:self-auto"
                >
                  Tải Lên CSV
                </button>
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Loại câu hỏi</label>
                  <select
                    value={questionForm.type}
                    onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="single">Một đáp án</option>
                    <option value="multiple">Nhiều đáp án</option>
                    <option value="boolean">Đúng / Sai</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Độ khó</label>
                  <select
                    value={questionForm.difficulty}
                    onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Thuộc Module</label>
                  <select
                    value={questionForm.module}
                    onChange={(e) => setQuestionForm({ ...questionForm, module: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="Module 1">Module 1</option>
                    <option value="Module 2">Module 2</option>
                    <option value="Module 3">Module 3</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Nội dung câu hỏi *</label>
                <textarea
                  rows={3}
                  required
                  value={questionForm.content}
                  onChange={(e) => setQuestionForm({ ...questionForm, content: e.target.value })}
                  placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                  className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#344054]">Các phương án (Tích chọn đáp án đúng):</label>
                  {questionForm.type !== 'boolean' && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionForm({
                          ...questionForm,
                          options: [...questionForm.options, { text: '', isCorrect: false }]
                        })
                      }
                      className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
                    >
                      + Thêm phương án
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {questionForm.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type={questionForm.type === 'multiple' ? 'checkbox' : 'radio'}
                        name="correctOption"
                        checked={opt.isCorrect}
                        onChange={() => {
                          const nextOptions = questionForm.options.map((o, idx) => ({
                            ...o,
                            isCorrect: questionForm.type === 'multiple' ? (idx === i ? !o.isCorrect : o.isCorrect) : idx === i
                          }));
                          setQuestionForm({ ...questionForm, options: nextOptions });
                        }}
                        className="rounded text-[#D92D20] focus:ring-[#D92D20] cursor-pointer"
                      />
                      <input
                        type="text"
                        required
                        value={opt.text}
                        onChange={(e) => {
                          const nextOptions = [...questionForm.options];
                          nextOptions[i] = { ...nextOptions[i], text: e.target.value };
                          setQuestionForm({ ...questionForm, options: nextOptions });
                        }}
                        placeholder={`Phương án ${i + 1}`}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828]"
                      />
                      {questionForm.options.length > 2 && questionForm.type !== 'boolean' && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuestionForm({
                              ...questionForm,
                              options: questionForm.options.filter((_, idx) => idx !== i)
                            });
                          }}
                          className="p-1 text-[#98A2B3] hover:text-rose-600 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Giải thích chi tiết (Hiển thị sau khi thi)</label>
                <textarea
                  rows={2}
                  value={questionForm.explanation}
                  onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  placeholder="Giải thích vì sao phương án được chọn là chính xác..."
                  className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EAECF0]">
                <button
                  type="button"
                  onClick={() => setIsQuestionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Câu Hỏi
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
