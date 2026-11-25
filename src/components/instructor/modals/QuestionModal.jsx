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
  courseData,
  questionBanks = [],
  activeBankId = '',
  onOpenCreateBank
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-[#D92D20]">
              <span className="material-symbols-outlined text-base">quiz</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#101828]">
                {editingQuestionId ? `Chỉnh Sửa Câu Hỏi #${editingQuestionId}` : 'Tạo Câu Hỏi Mới'}
              </h3>
              <p className="text-xs text-[#667085]">
                {editingQuestionId ? 'Cập nhật nội dung và phương án đáp án' : 'Soạn câu hỏi trắc nghiệm mới vào ngân hàng đề thi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsQuestionModalOpen(false)}
            className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* CSV Upload Shortcut (chỉ khi tạo mới) */}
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
          {/* 1. Ngân hàng câu hỏi (bankId - Bắt buộc theo DTO CreateQuestionRequest) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#344054]">
                Thuộc Ngân Hàng Đề Thi * <span className="font-mono text-[10px] text-[#667085]">(bankId)</span>
              </label>
              {onOpenCreateBank && (
                <button
                  type="button"
                  onClick={onOpenCreateBank}
                  className="text-[11px] font-semibold text-[#D92D20] hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">add</span>
                  <span>Tạo ngân hàng mới</span>
                </button>
              )}
            </div>
            <select
              required
              value={questionForm.bankId || activeBankId || ''}
              onChange={(e) => setQuestionForm({ ...questionForm, bankId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:outline-none shadow-2xs font-medium"
            >
              <option value="" disabled>-- Chọn ngân hàng lưu trữ câu hỏi --</option>
              {questionBanks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.totalQuestions || 0} câu) - #{String(b.id).slice(0, 8)}
                </option>
              ))}
              {questionBanks.length === 0 && (
                <option value="NEW_AUTO">Ngân Hàng Đề Thi Chính (Tự động tạo)</option>
              )}
            </select>
          </div>

          {/* 2. Loại câu hỏi, Điểm mặc định, Độ khó, Module */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#344054]">Loại câu hỏi *</label>
              <select
                value={questionForm.type || 'single'}
                onChange={(e) => {
                  const nextType = e.target.value;
                  let nextOptions = [...questionForm.options];
                  if (nextType === 'boolean') {
                    nextOptions = [
                      { text: 'Đúng', isCorrect: true },
                      { text: 'Sai', isCorrect: false }
                    ];
                  }
                  setQuestionForm({ ...questionForm, type: nextType, options: nextOptions });
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054] font-medium"
              >
                <option value="single">Một đáp án đúng</option>
                <option value="multiple">Nhiều đáp án đúng</option>
                <option value="boolean">Đúng / Sai</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#344054]">
                Điểm mặc định *
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                required
                value={questionForm.defaultPoints ?? 1.0}
                onChange={(e) =>
                  setQuestionForm({
                    ...questionForm,
                    defaultPoints: parseFloat(e.target.value) || 0.25
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#344054]">Độ khó</label>
              <select
                value={questionForm.difficulty || 'medium'}
                onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054] font-medium"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#344054]">Thuộc Module</label>
              <select
                value={questionForm.module || 'Module 1'}
                onChange={(e) => setQuestionForm({ ...questionForm, module: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054] font-medium"
              >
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
            </div>
          </div>

          {/* 3. Nội dung câu hỏi (questionText) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#344054]">
              Nội dung câu hỏi * <span className="font-mono text-[10px] text-[#667085]">(questionText)</span>
            </label>
            <textarea
              rows={3}
              required
              value={questionForm.content}
              onChange={(e) => setQuestionForm({ ...questionForm, content: e.target.value })}
              placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
              className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:outline-none shadow-2xs font-medium"
            />
          </div>

          {/* 4. Các phương án trả lời (answers) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#344054]">
                Các phương án trả lời * (Tích chọn đáp án đúng):
              </label>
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
                    checked={Boolean(opt.isCorrect)}
                    onChange={() => {
                      const nextOptions = questionForm.options.map((o, idx) => ({
                        ...o,
                        isCorrect: questionForm.type === 'multiple'
                          ? (idx === i ? !o.isCorrect : o.isCorrect)
                          : idx === i
                      }));
                      setQuestionForm({ ...questionForm, options: nextOptions });
                    }}
                    className="w-4 h-4 rounded text-[#D92D20] focus:ring-[#D92D20] cursor-pointer"
                    title={opt.isCorrect ? 'Đáp án đúng' : 'Đánh dấu là đáp án đúng'}
                  />
                  <input
                    type="text"
                    required
                    value={opt.text}
                    disabled={questionForm.type === 'boolean'}
                    onChange={(e) => {
                      const nextOptions = [...questionForm.options];
                      nextOptions[i] = { ...nextOptions[i], text: e.target.value };
                      setQuestionForm({ ...questionForm, options: nextOptions });
                    }}
                    placeholder={`Phương án ${String.fromCharCode(65 + i)}`}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] font-medium"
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
                      title="Xóa phương án này"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
            {questionForm.type === 'single' && (
              <p className="text-[11px] text-[#667085]">
                • Chọn chính xác 01 phương án đúng cho câu hỏi Một đáp án.
              </p>
            )}
            {questionForm.type === 'multiple' && (
              <p className="text-[11px] text-[#667085]">
                • Chọn ít nhất 01 phương án đúng và 01 phương án sai cho câu hỏi Nhiều đáp án.
              </p>
            )}
          </div>

          {/* 5. Giải thích chi tiết (explanation) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#344054]">
              Giải thích chi tiết <span className="font-mono text-[10px] text-[#667085]">(explanation - hiển thị sau khi nộp bài)</span>
            </label>
            <textarea
              rows={2}
              value={questionForm.explanation}
              onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
              placeholder="Giải thích vì sao phương án được chọn là chính xác..."
              className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
            />
          </div>

          {/* Buttons */}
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
              className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">check</span>
              <span>Lưu Câu Hỏi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
