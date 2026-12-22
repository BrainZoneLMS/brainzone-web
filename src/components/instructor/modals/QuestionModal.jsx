import React, { useEffect, useRef, useState } from 'react';

const INPUT_BASE =
  'w-full h-10 px-3.5 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] placeholder:text-[#98A2B3] transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

const SELECT_BASE =
  'w-full h-10 pl-3.5 pr-9 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] cursor-pointer transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

const TEXTAREA_BASE =
  'w-full px-3.5 py-2.5 rounded-xl border border-[#D0D5DD] bg-white text-[13.5px] text-[#101828] placeholder:text-[#98A2B3] leading-relaxed resize-y transition-colors focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12';

const makeDefaultOptions = (type = 'single') =>
  type === 'boolean'
    ? [
        { text: 'Đúng', isCorrect: true },
        { text: 'Sai', isCorrect: false }
      ]
    : [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false }
      ];

const makeEmptyDraft = (type = 'single') => ({
  key: `q-draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  content: '',
  explanation: '',
  options: makeDefaultOptions(type)
});

function SectionHeading({ number, title, rightSlot = null }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex items-center justify-center h-5 min-w-[24px] px-1.5 rounded-md bg-[#FEF3F2] text-[#B42318] text-[11px] font-bold tabular-nums leading-none shrink-0">
          {number}
        </span>
        <h4 className="text-[15px] font-bold text-[#101828] tracking-[-0.015em] truncate">
          {title}
        </h4>
      </div>
      {rightSlot}
    </div>
  );
}

export default function QuestionModal({
  isOpen,
  onClose,
  setIsQuestionModalOpen = onClose,
  editingQuestionId,
  questionForm,
  setQuestionForm,
  handleSaveQuestion,
  handleSaveQuestionBatch,
  setIsCsvUploadModalOpen,
  courseData,
  questionBanks = [],
  activeBankId = '',
  onOpenCreateBank
}) {
  const isEditing = Boolean(editingQuestionId);
  const [drafts, setDrafts] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const textareaRefs = useRef({});

  // Khởi tạo danh sách câu hỏi nháp mỗi khi mở modal ở chế độ tạo mới
  useEffect(() => {
    if (!isOpen) {
      setIsSaving(false);
      return;
    }
    if (!isEditing) {
      setDrafts([
        {
          key: 'q-draft-initial',
          content: questionForm.content || '',
          explanation: questionForm.explanation || '',
          options:
            Array.isArray(questionForm.options) && questionForm.options.length >= 2
              ? questionForm.options.map((o) => ({ text: o.text || '', isCorrect: Boolean(o.isCorrect) }))
              : makeDefaultOptions(questionForm.type || 'single')
        }
      ]);
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsQuestionModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isEditing, setIsQuestionModalOpen]);

  if (!isOpen) return null;

  const questionType = questionForm.type || 'single';

  // Trong chế độ sửa, thao tác trực tiếp trên questionForm như một mảng 1 phần tử
  const activeList = isEditing
    ? [
        {
          key: 'editing-item',
          content: questionForm.content || '',
          explanation: questionForm.explanation || '',
          options: Array.isArray(questionForm.options) ? questionForm.options : []
        }
      ]
    : drafts;

  const updateDraftAt = (index, updater) => {
    if (isEditing) {
      setQuestionForm((prev) => {
        const next = updater({
          content: prev.content || '',
          explanation: prev.explanation || '',
          options: Array.isArray(prev.options) ? prev.options : []
        });
        return {
          ...prev,
          content: next.content,
          explanation: next.explanation,
          options: next.options
        };
      });
      return;
    }
    setDrafts((prev) => prev.map((d, idx) => (idx === index ? updater(d) : d)));
  };

  const handleTypeChange = (nextType) => {
    if (isEditing) {
      const currentOptions = Array.isArray(questionForm.options) ? questionForm.options : [];
      let nextOptions = currentOptions;
      if (nextType === 'boolean') {
        nextOptions = makeDefaultOptions('boolean');
      } else if (questionType === 'boolean') {
        nextOptions = makeDefaultOptions(nextType);
      } else if (nextType === 'single') {
        const firstCorrectIdx = currentOptions.findIndex((o) => o.isCorrect);
        nextOptions = currentOptions.map((o, idx) => ({
          ...o,
          isCorrect: firstCorrectIdx >= 0 ? idx === firstCorrectIdx : idx === 0
        }));
      }
      setQuestionForm({ ...questionForm, type: nextType, options: nextOptions });
      return;
    }

    setQuestionForm({ ...questionForm, type: nextType });
    setDrafts((prev) =>
      prev.map((d) => {
        if (nextType === 'boolean') {
          return { ...d, options: makeDefaultOptions('boolean') };
        }
        if (questionType === 'boolean') {
          return { ...d, options: makeDefaultOptions(nextType) };
        }
        if (nextType === 'single') {
          const firstCorrectIdx = d.options.findIndex((o) => o.isCorrect);
          return {
            ...d,
            options: d.options.map((o, idx) => ({
              ...o,
              isCorrect: firstCorrectIdx >= 0 ? idx === firstCorrectIdx : idx === 0
            }))
          };
        }
        return d;
      })
    );
  };

  const handleAddDraft = () => {
    const newDraft = makeEmptyDraft(questionType);
    setDrafts((prev) => [...prev, newDraft]);
    requestAnimationFrame(() => {
      const el = textareaRefs.current[newDraft.key];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    });
  };

  const handleRemoveDraft = (index) => {
    setDrafts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    try {
      if (isEditing) {
        await handleSaveQuestion(e);
      } else if (handleSaveQuestionBatch) {
        await handleSaveQuestionBatch(drafts, {
          bankId: questionForm.bankId || activeBankId || '',
          type: questionForm.type || 'single',
          difficulty: questionForm.difficulty || 'medium',
          defaultPoints: questionForm.defaultPoints ?? 1.0,
          module: questionForm.module || 'Module 1'
        });
      } else {
        const first = drafts[0];
        if (first) {
          setQuestionForm((prev) => ({
            ...prev,
            content: first.content,
            explanation: first.explanation,
            options: first.options
          }));
        }
        await handleSaveQuestion(e);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const singleDraft = activeList.length === 1 ? activeList[0] : null;
  const singleCorrectCount = singleDraft
    ? singleDraft.options.filter((o) => Boolean(o.isCorrect)).length
    : 0;
  const allDraftsHaveCorrect = activeList.every((d) =>
    d.options.some((o) => Boolean(o.isCorrect))
  );

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#101828]/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 animate-pop-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-modal-title"
    >
      {/* Outer rounded shell uses overflow-hidden; only the inner body scrolls */}
      <div className="bg-white rounded-[22px] border border-[#EAECF0] shadow-[0_24px_48px_-12px_rgba(16,24,40,0.18)] w-full max-w-[900px] max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="px-6 py-5 sm:px-7 border-b border-[#EAECF0] flex items-center justify-between gap-4 shrink-0 bg-white">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FEF3F2] text-[#B42318] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">
                {isEditing ? 'edit_note' : 'quiz'}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3
                  id="question-modal-title"
                  className="text-[20px] sm:text-[22px] font-bold text-[#101828] leading-tight tracking-[-0.02em]"
                >
                  {isEditing ? 'Chỉnh sửa câu hỏi' : 'Tạo câu hỏi mới'}
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold leading-5 bg-[#F2F4F7] text-[#475467]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#667085]" aria-hidden="true" />
                  {isEditing ? `ID #${String(editingQuestionId).slice(0, 8)}` : 'Ngân hàng đề'}
                </span>
              </div>
              <p className="text-[13px] text-[#667085] mt-0.5">
                {isEditing ? (
                  'Cập nhật nội dung, đáp án đúng và phần giải thích cho câu hỏi.'
                ) : (
                  <>
                    Thiết lập cấu hình chung phía trên và soạn một hoặc nhiều câu hỏi bên dưới. Trường{' '}
                    <span className="text-[#B42318] font-semibold">*</span> là bắt buộc.
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsQuestionModalOpen(false)}
            className="w-9 h-9 rounded-xl text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Đóng hộp thoại"
            title="Đóng hộp thoại"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Form wraps scrollable middle body + sticky footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-6 py-5 sm:px-7 sm:py-6 space-y-6">
            {/* Top CSV Import Banner (chỉ khi tạo mới) */}
            {!isEditing && (
              <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#FEF3F2] text-[#A8241D] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">
                      upload_file
                    </span>
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#101828]">
                      Nhập hàng loạt bằng file CSV
                    </div>
                    <p className="text-[12.5px] text-[#667085] leading-snug">
                      Tạo nhanh nhiều câu hỏi cùng lúc theo đúng định dạng chuẩn.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsQuestionModalOpen(false);
                    setIsCsvUploadModalOpen(true);
                  }}
                  className="h-9 px-4 rounded-xl bg-white hover:bg-[#FEF3F2] border border-[#D0D5DD] hover:border-[#FECDCA] text-[#A8241D] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 self-start sm:self-auto"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    file_upload
                  </span>
                  <span>Tải lên CSV</span>
                </button>
              </div>
            )}

            {/* 01 Cấu hình câu hỏi (Horizontal full-width) */}
            <div className="rounded-2xl bg-[#F9FAFB] border border-[#EAECF0] p-4 sm:p-5 space-y-4">
              <SectionHeading number="01" title="Cấu hình câu hỏi" />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="question-bank-select"
                    className="text-[13px] font-semibold text-[#101828]"
                  >
                    Ngân hàng đề thi <span className="text-[#B42318]">*</span>
                  </label>
                  {onOpenCreateBank && (
                    <button
                      type="button"
                      onClick={onOpenCreateBank}
                      className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#A8241D] hover:text-[#881B15] cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">add</span>
                      <span>Tạo ngân hàng mới</span>
                    </button>
                  )}
                </div>
                <select
                  id="question-bank-select"
                  required
                  value={questionForm.bankId || activeBankId || ''}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, bankId: e.target.value })
                  }
                  className={SELECT_BASE}
                >
                  <option value="" disabled>
                    Chọn ngân hàng lưu trữ
                  </option>
                  {questionBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.totalQuestions || 0} câu)
                    </option>
                  ))}
                  {questionBanks.length === 0 && (
                    <option value="NEW_AUTO">Ngân hàng mặc định (Tự động tạo)</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="question-type-select"
                    className="block text-[13px] font-semibold text-[#101828]"
                  >
                    Loại câu hỏi <span className="text-[#B42318]">*</span>
                  </label>
                  <select
                    id="question-type-select"
                    value={questionType}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className={SELECT_BASE}
                  >
                    <option value="single">Một đáp án đúng</option>
                    <option value="multiple">Nhiều đáp án đúng</option>
                    <option value="boolean">Đúng / Sai</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="question-points-input"
                    className="block text-[13px] font-semibold text-[#101828]"
                  >
                    Điểm mặc định <span className="text-[#B42318]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="question-points-input"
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
                      className={`${INPUT_BASE} pr-12 tabular-nums`}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-[#667085]">
                      điểm
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="question-difficulty-select"
                    className="block text-[13px] font-semibold text-[#101828]"
                  >
                    Độ khó
                  </label>
                  <select
                    id="question-difficulty-select"
                    value={questionForm.difficulty || 'medium'}
                    onChange={(e) =>
                      setQuestionForm({
                        ...questionForm,
                        difficulty: e.target.value
                      })
                    }
                    className={SELECT_BASE}
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="question-module-select"
                    className="block text-[13px] font-semibold text-[#101828]"
                  >
                    Thuộc chương
                  </label>
                  <select
                    id="question-module-select"
                    value={questionForm.module || 'Module 1'}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, module: e.target.value })
                    }
                    className={SELECT_BASE}
                  >
                    {courseData?.modules && courseData.modules.length > 0 ? (
                      courseData.modules.map((m, idx) => (
                        <option key={m.id || idx} value={`Module ${idx + 1}`}>
                          {`Chương ${idx + 1}: ${m.title || `Module ${idx + 1}`}`}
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
            </div>

            {/* 02 Nội dung câu hỏi (Full-width below config) */}
            <div className="space-y-4">
              <SectionHeading
                number="02"
                title="Nội dung câu hỏi"
                rightSlot={
                  !isEditing ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F2F4F7] text-[#475467] text-xs font-semibold tabular-nums shrink-0">
                      {activeList.length} câu hỏi
                    </span>
                  ) : null
                }
              />

              <div className="space-y-5">
                {activeList.map((item, qIdx) => {
                  const options = item.options || [];
                  const radioGroupName = `correctOption-${item.key}`;

                  return (
                    <div
                      key={item.key}
                      className={
                        !isEditing && activeList.length > 1
                          ? 'rounded-2xl border border-[#EAECF0] bg-white p-4 sm:p-5 space-y-4'
                          : 'space-y-4'
                      }
                    >
                      {/* Question Header (only when multiple drafts exist) */}
                      {!isEditing && activeList.length > 1 && (
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F2F4F7]">
                          <span className="text-[13px] font-bold text-[#101828]">
                            Câu hỏi {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDraft(qIdx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer transition-colors"
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              delete
                            </span>
                            <span>Xóa câu này</span>
                          </button>
                        </div>
                      )}

                      {/* Question Text */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`question-content-${item.key}`}
                          className="block text-[13px] font-semibold text-[#101828]"
                        >
                          {!isEditing && activeList.length > 1
                            ? `Nội dung câu ${qIdx + 1}`
                            : 'Câu hỏi'}{' '}
                          <span className="text-[#B42318]">*</span>
                        </label>
                        <textarea
                          ref={(el) => {
                            textareaRefs.current[item.key] = el;
                          }}
                          id={`question-content-${item.key}`}
                          rows={2}
                          required
                          value={item.content}
                          onChange={(e) =>
                            updateDraftAt(qIdx, (d) => ({
                              ...d,
                              content: e.target.value
                            }))
                          }
                          placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                          className={TEXTAREA_BASE}
                        />
                      </div>

                      {/* Options */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[13px] font-semibold text-[#101828]">
                            Các phương án trả lời <span className="text-[#B42318]">*</span>
                          </label>
                          {questionType !== 'boolean' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraftAt(qIdx, (d) => ({
                                  ...d,
                                  options: [...d.options, { text: '', isCorrect: false }]
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#A8241D] hover:text-[#881B15] cursor-pointer transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                add
                              </span>
                              <span>Thêm phương án</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {options.map((opt, i) => {
                            const isCorrect = Boolean(opt.isCorrect);
                            const letter = String.fromCharCode(65 + i);

                            return (
                              <div
                                key={i}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-colors ${
                                  isCorrect
                                    ? 'bg-[#FEF3F2]/55 border-[#FECDCA]'
                                    : 'bg-white border-[#EAECF0] hover:border-[#D0D5DD]'
                                }`}
                              >
                                <input
                                  type={questionType === 'multiple' ? 'checkbox' : 'radio'}
                                  name={radioGroupName}
                                  checked={isCorrect}
                                  onChange={() =>
                                    updateDraftAt(qIdx, (d) => ({
                                      ...d,
                                      options: d.options.map((o, idx) => ({
                                        ...o,
                                        isCorrect:
                                          questionType === 'multiple'
                                            ? idx === i
                                              ? !o.isCorrect
                                              : o.isCorrect
                                            : idx === i
                                      }))
                                    }))
                                  }
                                  className="w-4 h-4 text-[#A8241D] border-[#D0D5DD] focus:ring-[#A8241D]/30 cursor-pointer shrink-0 rounded-full"
                                  style={
                                    questionType === 'multiple'
                                      ? { borderRadius: '0.25rem' }
                                      : undefined
                                  }
                                  aria-label={`Đánh dấu phương án ${letter} là đáp án đúng`}
                                  title={isCorrect ? 'Đáp án đúng' : 'Chọn làm đáp án đúng'}
                                />

                                <span
                                  className={`w-6 h-6 rounded-md text-[11.5px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${
                                    isCorrect
                                      ? 'bg-[#A8241D] text-white'
                                      : 'bg-[#F2F4F7] text-[#475467]'
                                  }`}
                                >
                                  {letter}
                                </span>

                                <input
                                  type="text"
                                  required
                                  value={opt.text}
                                  disabled={questionType === 'boolean'}
                                  onChange={(e) =>
                                    updateDraftAt(qIdx, (d) => {
                                      const nextOptions = [...d.options];
                                      nextOptions[i] = {
                                        ...nextOptions[i],
                                        text: e.target.value
                                      };
                                      return { ...d, options: nextOptions };
                                    })
                                  }
                                  placeholder={`Phương án ${letter}...`}
                                  className="flex-1 min-w-0 bg-transparent border-0 p-1 text-[13.5px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-0 disabled:text-[#344054]"
                                />

                                {options.length > 2 && questionType !== 'boolean' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateDraftAt(qIdx, (d) => ({
                                        ...d,
                                        options: d.options.filter((_, idx) => idx !== i)
                                      }))
                                    }
                                    className="w-7 h-7 rounded-lg text-[#98A2B3] hover:text-[#B42318] hover:bg-[#FEF3F2] inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
                                    aria-label={`Xóa phương án ${letter}`}
                                    title="Xóa phương án này"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      delete
                                    </span>
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-[12px] text-[#667085] leading-snug">
                          {questionType === 'single' &&
                            'Tích chọn chính xác 1 đáp án đúng.'}
                          {questionType === 'multiple' &&
                            'Tích chọn ít nhất 1 đáp án đúng và giữ tối thiểu 1 đáp án sai.'}
                          {questionType === 'boolean' &&
                            'Tích chọn Đúng hoặc Sai làm đáp án chính xác.'}
                        </p>
                      </div>

                      {/* Explanation */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`question-explanation-${item.key}`}
                          className="block text-[13px] font-semibold text-[#101828]"
                        >
                          Giải thích đáp án
                        </label>
                        <textarea
                          id={`question-explanation-${item.key}`}
                          rows={2}
                          value={item.explanation}
                          onChange={(e) =>
                            updateDraftAt(qIdx, (d) => ({
                              ...d,
                              explanation: e.target.value
                            }))
                          }
                          placeholder="Giải thích vì sao phương án được chọn là chính xác (hiển thị sau khi nộp bài)..."
                          className={TEXTAREA_BASE}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add another question button placed directly below Explanation */}
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleAddDraft}
                  className="w-full h-11 rounded-xl border border-dashed border-[#D0D5DD] hover:border-[#A8241D] bg-[#F9FAFB]/60 hover:bg-[#FEF3F2]/50 text-[#344054] hover:text-[#A8241D] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    add_circle
                  </span>
                  <span>Thêm câu hỏi mới</span>
                </button>
              )}
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 sm:px-7 border-t border-[#EAECF0] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="text-[12.5px] text-[#667085] flex items-center gap-2">
              <span
                className={`material-symbols-outlined text-[17px] shrink-0 ${
                  allDraftsHaveCorrect ? 'text-[#067647]' : 'text-[#B54708]'
                }`}
                aria-hidden="true"
              >
                {allDraftsHaveCorrect ? 'check_circle' : 'info'}
              </span>
              {singleDraft ? (
                <span className="tabular-nums">
                  {singleDraft.options.length} phương án ·{' '}
                  <strong
                    className={`font-semibold ${
                      singleCorrectCount > 0 ? 'text-[#101828]' : 'text-[#B54708]'
                    }`}
                  >
                    {singleCorrectCount} đáp án đúng
                  </strong>
                </span>
              ) : (
                <span className="tabular-nums">
                  Đang soạn{' '}
                  <strong className="font-semibold text-[#101828]">
                    {activeList.length} câu hỏi
                  </strong>
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsQuestionModalOpen(false)}
                className="h-10 px-4 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] text-[#344054] text-[13.5px] font-semibold cursor-pointer transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 px-5 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.08)] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>
                  {isSaving
                    ? 'Đang lưu...'
                    : isEditing
                    ? 'Lưu thay đổi'
                    : activeList.length > 1
                    ? `Lưu ${activeList.length} câu hỏi`
                    : 'Lưu câu hỏi'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
