import React from 'react';
import assessmentService from '../../../api/assessment-service';

export default function AssignQuestionsModal({
  isOpen,
  onClose,
  setIsAssignQuestionsModalOpen = onClose,
  courseId,
  courseData,
  assignQuizModuleIndex,
  questionBank,
  selectedQuestionIdsForQuiz,
  setSelectedQuestionIdsForQuiz,
  setCourseData,
  addToast
}) {
  if (!isOpen) return null;

  const handleSaveAssignments = async () => {
    try {
      const currentModule = courseData?.modules?.[assignQuizModuleIndex];
      const validUuids = selectedQuestionIdsForQuiz.filter((id) => /^[0-9a-fA-F-]{36}$/.test(id));
      if (validUuids.length > 0) {
        await assessmentService.createQuiz({
          courseId: courseId || '11111111-1111-1111-1111-111111111111',
          chapterId: currentModule?.id || '22222222-2222-2222-2222-222222222222',
          title: currentModule?.title || 'Bài thi trắc nghiệm',
          durationMinutes: 15,
          passingScorePercent: 70,
          maxRetakes: 3,
          questionAssignments: validUuids.map((qId, idx) => ({
            questionId: qId,
            questionOrder: idx + 1,
            points: 1.0
          }))
        });
      }
    } catch (err) {
      console.warn('[AssignQuestionsModal] createQuiz fallback local:', err.message);
    }

    setCourseData((prev) => {
      const next = [...prev.modules];
      if (next[assignQuizModuleIndex]?.quiz) {
        next[assignQuizModuleIndex].quiz = {
          ...next[assignQuizModuleIndex].quiz,
          questionCount: selectedQuestionIdsForQuiz.length
        };
      }
      return { ...prev, modules: next };
    });
    setIsAssignQuestionsModalOpen(false);
    addToast(
      'Gán câu hỏi thành công',
      `Đã cập nhật ${selectedQuestionIdsForQuiz.length} câu hỏi cho bài thi.`,
      'success'
    );
  };

  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Gán Câu Hỏi Vào Đề Thi</h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  Chọn câu hỏi từ Ngân hàng đề thi cho {courseData.modules[assignQuizModuleIndex]?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignQuestionsModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-2">
              {questionBank.map((q) => {
                const isSelected = selectedQuestionIdsForQuiz.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className={`p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-blue-300 bg-blue-50/50'
                        : 'border-[#EAECF0] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedQuestionIdsForQuiz((prev) => [...prev, q.id]);
                        } else {
                          setSelectedQuestionIdsForQuiz((prev) => prev.filter((id) => id !== q.id));
                        }
                      }}
                      className="mt-1 rounded text-blue-600 focus:ring-blue-600"
                    />
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700">#{q.id}</span>
                        <span className="text-[#667085]">{q.module}</span>
                      </div>
                      <div className="font-bold text-[#101828] mt-0.5">{q.content}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#EAECF0] flex items-center justify-between">
              <span className="text-xs text-[#475467] font-semibold">
                Đã chọn {selectedQuestionIdsForQuiz.length} câu hỏi
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssignQuestionsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveAssignments}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Gán Câu Hỏi
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}
