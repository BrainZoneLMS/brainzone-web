import React, { useState, useEffect, useMemo } from 'react';
import assessmentService from '../../../api/assessment-service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mapBankQuestions = (rawQuestions = [], fallbackBankId = '') => {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions.map((q) => ({
    id: q.id,
    bankId: q.bankId || fallbackBankId,
    module: 'Module 1',
    type: q.questionType === 'MULTIPLE_CHOICE' ? 'multiple' : (q.questionType === 'TRUE_FALSE' ? 'boolean' : 'single'),
    difficulty: 'medium',
    defaultPoints: q.defaultPoints ?? 1.0,
    questionText: q.questionText,
    content: q.questionText,
    explanation: q.explanation || '',
    options: (q.answers || []).map((a) => ({
      id: a.id,
      text: a.answerText,
      isCorrect: Boolean(a.isCorrect)
    }))
  }));
};

export default function AssignQuestionsModal({
  isOpen,
  onClose,
  setIsAssignQuestionsModalOpen = onClose,
  courseId,
  courseData,
  courseStatus = 'draft',
  versionMode = 'draft',
  assignQuizModuleIndex,
  questionBank = [],
  questionBanks = [],
  selectedQuestionIdsForQuiz = [],
  setSelectedQuestionIdsForQuiz,
  setCourseData,
  addToast
}) {
  const currentModule = courseData?.modules?.[assignQuizModuleIndex];
  const existingQuiz = currentModule?.quiz;

  // Cấu hình tham số bài thi (UC-INS-06)
  const [quizTitle, setQuizTitle] = useState(
    existingQuiz?.title || (currentModule ? `Bài Kiểm Tra Đánh Giá: ${currentModule.title}` : 'Bài Kiểm Tra Đánh Giá')
  );
  const [quizDescription, setQuizDescription] = useState(
    existingQuiz?.description || 'Học viên cần đạt điểm tối thiểu để được xác nhận hoàn thành nội dung chương mục.'
  );
  const [durationMinutes, setDurationMinutes] = useState(existingQuiz?.duration || 15);
  const [passingScorePercent, setPassingScorePercent] = useState(existingQuiz?.passScore || 70);
  const [maxRetakes, setMaxRetakes] = useState(existingQuiz?.maxRetakes || 3);
  const [shuffleQuestions, setShuffleQuestions] = useState(
    existingQuiz?.shuffleQuestions !== undefined ? existingQuiz.shuffleQuestions : true
  );

  // Đồng bộ lại form khi mở modal hoặc chọn module khác
  useEffect(() => {
    if (isOpen && currentModule) {
      const q = currentModule.quiz;
      setQuizTitle(q?.title || (currentModule ? `Bài Kiểm Tra Đánh Giá: ${currentModule.title}` : 'Bài Kiểm Tra Đánh Giá'));
      setQuizDescription(q?.description || 'Học viên cần đạt điểm tối thiểu để được xác nhận hoàn thành nội dung chương mục.');
      setDurationMinutes(q?.duration || 15);
      setPassingScorePercent(q?.passScore || 70);
      setMaxRetakes(q?.maxRetakes !== undefined ? q.maxRetakes : 3);
      setShuffleQuestions(q?.shuffleQuestions !== undefined ? q.shuffleQuestions : true);
    }
  }, [isOpen, assignQuizModuleIndex, currentModule]);

  // Chỉ khởi tạo lại danh sách câu hỏi đã chọn khi mở modal hoặc đổi module
  useEffect(() => {
    if (isOpen && currentModule && setSelectedQuestionIdsForQuiz) {
      const q = currentModule.quiz;
      setSelectedQuestionIdsForQuiz(Array.isArray(q?.assignedQuestionIds) ? q.assignedQuestionIds : []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, assignQuizModuleIndex]);

  // Bộ lọc tìm kiếm câu hỏi & Ngân hàng đề thi
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [banksList, setBanksList] = useState(questionBanks || []);
  const [selectedBankFilter, setSelectedBankFilter] = useState('all');
  const [bankQuestionsMap, setBankQuestionsMap] = useState({});
  const [isLoadingBankQuestions, setIsLoadingBankQuestions] = useState(false);

  // Đồng bộ danh sách ngân hàng đề thi và toàn bộ câu hỏi khi mở modal
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;

    const loadBanksAndQuestions = async () => {
      setIsLoadingBankQuestions(true);
      try {
        let resolvedBanks = Array.isArray(questionBanks) && questionBanks.length > 0 ? questionBanks : [];
        if (resolvedBanks.length === 0) {
          const res = await assessmentService.getQuestionBanks();
          const pageData = res?.data || res;
          const list = pageData?.data || pageData?.content || (Array.isArray(pageData) ? pageData : []);
          resolvedBanks = Array.isArray(list) ? list : [];
        }
        if (isCancelled) return;
        setBanksList(resolvedBanks);

        const bankIds = resolvedBanks.map((b) => b?.id).filter(Boolean);
        if (bankIds.length === 0) return;

        const detailResults = await Promise.all(
          bankIds.map(async (bankId) => {
            try {
              const detailRes = await assessmentService.getQuestionBankDetail(bankId);
              const detail = detailRes?.data || detailRes;
              return { bankId, questions: mapBankQuestions(detail?.questions, bankId) };
            } catch (err) {
              console.warn(`[AssignQuestionsModal] getQuestionBankDetail(${bankId}) error:`, err?.message);
              return { bankId, questions: null };
            }
          })
        );
        if (isCancelled) return;

        setBankQuestionsMap((prev) => {
          const next = { ...prev };
          for (const item of detailResults) {
            if (item.questions !== null) {
              next[item.bankId] = item.questions;
            }
          }
          return next;
        });
      } catch (err) {
        console.warn('[AssignQuestionsModal] loadBanksAndQuestions error:', err?.message);
      } finally {
        if (!isCancelled) {
          setIsLoadingBankQuestions(false);
        }
      }
    };

    loadBanksAndQuestions();
    return () => {
      isCancelled = true;
    };
  }, [isOpen, questionBanks]);

  // Xử lý khi người dùng chọn lọc theo một ngân hàng câu hỏi cụ thể
  const handleBankFilterChange = async (bankId) => {
    setSelectedBankFilter(bankId);
    if (bankId !== 'all' && !bankQuestionsMap[bankId]) {
      setIsLoadingBankQuestions(true);
      try {
        const res = await assessmentService.getQuestionBankDetail(bankId);
        const detail = res?.data || res;
        const mapped = mapBankQuestions(detail?.questions, bankId);
        setBankQuestionsMap((prev) => ({ ...prev, [bankId]: mapped }));
      } catch (err) {
        console.warn('[AssignQuestionsModal] getQuestionBankDetail error:', err.message);
      } finally {
        setIsLoadingBankQuestions(false);
      }
    }
  };

  // Tổng hợp toàn bộ câu hỏi từ prop ban đầu và các ngân hàng đã tải
  const allAvailableQuestions = useMemo(() => {
    const map = new Map();
    (questionBank || []).forEach((q) => {
      if (q && q.id) map.set(q.id, q);
    });
    Object.values(bankQuestionsMap).forEach((qList) => {
      (qList || []).forEach((q) => {
        if (q && q.id) {
          map.set(q.id, { ...(map.get(q.id) || {}), ...q });
        }
      });
    });
    return Array.from(map.values());
  }, [questionBank, bankQuestionsMap]);

  useEffect(() => {
    if (existingQuiz) {
      if (existingQuiz.title) setQuizTitle(existingQuiz.title);
      if (existingQuiz.duration) setDurationMinutes(existingQuiz.duration);
      if (existingQuiz.passScore) setPassingScorePercent(existingQuiz.passScore);
      if (existingQuiz.maxRetakes) setMaxRetakes(existingQuiz.maxRetakes);
    }
  }, [existingQuiz]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAvailableQuestions.filter((item) => {
      const matchBank = selectedBankFilter === 'all' || item.bankId === selectedBankFilter;
      const matchDiff = difficultyFilter === 'all' || item.difficulty === difficultyFilter;
      const text = (item.questionText || item.content || '').toLowerCase();
      const id = (item.id || '').toLowerCase();
      const matchQuery = !q || id.includes(q) || text.includes(q);
      return matchBank && matchDiff && matchQuery;
    });
  }, [allAvailableQuestions, selectedBankFilter, difficultyFilter, searchQuery]);

  const handleSaveAssignments = async (e) => {
    if (e) e.preventDefault();

    // Validation theo bước 10 của UC-INS-06
    if (!quizTitle.trim()) {
      addToast('Lỗi cấu hình', 'Vui lòng nhập tiêu đề bài kiểm tra.', 'error');
      return;
    }
    if (Number(durationMinutes) <= 0) {
      addToast('Lỗi cấu hình', 'Thời gian làm bài phải lớn hơn 0 phút.', 'error');
      return;
    }
    if (Number(passingScorePercent) < 1 || Number(passingScorePercent) > 100) {
      addToast('Lỗi cấu hình', 'Ngưỡng điểm đạt phải từ 1% đến 100%.', 'error');
      return;
    }
    if (Number(maxRetakes) < 1) {
      addToast('Lỗi cấu hình', 'Số lượt làm lại tối đa phải từ 1 trở lên.', 'error');
      return;
    }
    if (selectedQuestionIdsForQuiz.length === 0) {
      addToast('Lỗi cấu hình', 'Bài kiểm tra phải có tối thiểu 01 câu hỏi trắc nghiệm.', 'warning');
      return;
    }

    let savedQuizId = null;
    let savedQuizStatus = existingQuiz?.status || 'DRAFT';
    try {
      const targetCourseId = courseId || currentModule?.courseId;
      const targetChapterId = currentModule?.chapterId || currentModule?.id;
      const isCourseUuid = targetCourseId && UUID_REGEX.test(targetCourseId);
      const isChapterUuid = targetChapterId && UUID_REGEX.test(targetChapterId);
      const validQuestionUuids = selectedQuestionIdsForQuiz.filter((qId) => qId && UUID_REGEX.test(qId));

      if (isCourseUuid && isChapterUuid && validQuestionUuids.length > 0) {
        const quizPayload = {
          courseId: targetCourseId,
          chapterId: targetChapterId,
          title: quizTitle.trim(),
          description: quizDescription.trim(),
          durationMinutes: Number(durationMinutes),
          passingScorePercent: Number(passingScorePercent),
          maxRetakes: Number(maxRetakes),
          questionAssignments: validQuestionUuids.map((qId, idx) => {
            const foundQ = allAvailableQuestions.find((item) => item.id === qId);
            return {
              questionId: qId,
              questionOrder: idx + 1,
              points: Number(foundQ?.defaultPoints || 1.0)
            };
          })
        };

        const existingQuizId = existingQuiz?.id || existingQuiz?.quizId;
        let saveRes;
        if (existingQuizId && UUID_REGEX.test(existingQuizId)) {
          try {
            saveRes = await assessmentService.updateQuiz(existingQuizId, quizPayload);
          } catch (updErr) {
            if (updErr?.response?.status === 404) {
              saveRes = await assessmentService.createQuiz(quizPayload);
            } else {
              throw updErr;
            }
          }
        } else {
          saveRes = await assessmentService.createQuiz(quizPayload);
        }

        const resData = saveRes?.data || saveRes;
        savedQuizId = resData?.id || resData?.quizId || existingQuizId;
        const shouldAutoPublish =
          String(courseStatus || '').toLowerCase() === 'published' &&
          String(versionMode || '').toLowerCase() !== 'draft';
        savedQuizStatus = resData?.status || existingQuiz?.status || 'DRAFT';

        if (savedQuizId) {
          if (shouldAutoPublish && savedQuizStatus !== 'PUBLISHED') {
            const pubRes = await assessmentService.publishQuiz(savedQuizId).catch((err) => {
              console.warn('[AssignQuestionsModal] publishQuiz notice:', err?.message);
              return null;
            });
            if (pubRes) {
              savedQuizStatus = pubRes?.data?.status || pubRes?.status || 'PUBLISHED';
            }
          }

          // Lưu mapping tham chiếu để Frontend đồng bộ với CSDL
          try {
            localStorage.setItem(`quiz_course_${targetCourseId}`, savedQuizId);
            localStorage.setItem(`quiz_chapter_${targetChapterId}`, savedQuizId);
            localStorage.setItem(
              `quiz_meta_${savedQuizId}`,
              JSON.stringify({
                id: savedQuizId,
                title: quizTitle.trim(),
                status: savedQuizStatus,
                courseId: targetCourseId,
                chapterId: targetChapterId,
                durationMinutes: Number(durationMinutes),
                passingScorePercent: Number(passingScorePercent)
              })
            );
          } catch (e) {
            console.warn('localStorage cache notice:', e);
          }
        }
      } else if (!isCourseUuid || !isChapterUuid) {
        console.info('[AssignQuestionsModal] Course/Chapter is not a saved backend UUID yet. Storing quiz locally in curriculum state.');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Không thể lưu cấu hình bài kiểm tra lên máy chủ.';
      console.error('[AssignQuestionsModal] saveQuiz error:', err);
      addToast('Lỗi lưu bài kiểm tra', msg, 'error');
      return;
    }

    setCourseData((prev) => {
      const next = [...prev.modules];
      if (next[assignQuizModuleIndex]) {
        next[assignQuizModuleIndex] = {
          ...next[assignQuizModuleIndex],
          hasDraftEdits: true,
          quiz: {
            id: savedQuizId || next[assignQuizModuleIndex].quiz?.id || `quiz-${assignQuizModuleIndex + 1}`,
            title: quizTitle.trim(),
            description: quizDescription.trim(),
            duration: Number(durationMinutes),
            passScore: Number(passingScorePercent),
            maxRetakes: Number(maxRetakes),
            shuffleQuestions: Boolean(shuffleQuestions),
            status: savedQuizId ? savedQuizStatus : 'DRAFT',
            questionCount: selectedQuestionIdsForQuiz.length,
            assignedQuestionIds: [...selectedQuestionIdsForQuiz]
          }
        };
      }
      return { ...prev, modules: next };
    });

    setIsAssignQuestionsModalOpen(false);
    addToast(
      'Thiết lập bài kiểm tra thành công (UC-INS-06)',
      `Đã lưu cấu hình và gán ${selectedQuestionIdsForQuiz.length} câu hỏi cho ${currentModule?.title || 'chương mục'}.`,
      'success'
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-pop-in">
      <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="p-5 sm:p-6 border-b border-[#EAECF0] flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0 border border-blue-100">
              <span className="material-symbols-outlined text-xl">quiz</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  UC-INS-06
                </span>
                <span className="text-xs font-mono font-bold text-blue-700">
                  {currentModule?.title || 'Chương mục'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#101828] mt-0.5">
                Thiết Lập Bài Kiểm Tra Quiz &amp; Gán Câu Hỏi
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAssignQuestionsModalOpen(false)}
            className="p-1.5 rounded-xl text-[#98A2B3] hover:text-[#101828] hover:bg-slate-100 cursor-pointer transition-colors"
            title="Đóng hộp thoại"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 space-y-6">
          
          {/* Phần 1: Thông tin cấu hình tham số bài thi (UC-INS-06 Luồng chính bước 4) */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#667085] font-mono flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
              <span>1. Cấu Hình Tham Số Bài Thi (Exam Parameters)</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#344054]">Tiêu đề bài kiểm tra *</label>
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Ví dụ: Bài Kiểm Tra Đánh Giá: Kiến Trúc Domain-Driven Design"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#344054]">Mô tả / Hướng dẫn làm bài</label>
              <textarea
                rows={2}
                value={quizDescription}
                onChange={(e) => setQuizDescription(e.target.value)}
                placeholder="Hướng dẫn học viên về nội dung thi, chuẩn bị tài liệu..."
                className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Thời gian làm bài (Phút) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full pl-3.5 pr-8 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs font-mono font-bold"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#667085]">phút</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Ngưỡng điểm đạt (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={passingScorePercent}
                    onChange={(e) => setPassingScorePercent(e.target.value)}
                    className="w-full pl-3.5 pr-8 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs font-mono font-bold"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#667085]">%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Số lượt làm lại tối đa</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={maxRetakes}
                  onChange={(e) => setMaxRetakes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs font-mono font-bold"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-100 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-blue-600 text-lg">shuffle</span>
                <div>
                  <span className="font-bold text-blue-950">Xáo trộn câu hỏi &amp; phương án (BR-QUIZ-04)</span>
                  <p className="text-[11px] text-blue-800">Tự động xáo trộn ngẫu nhiên thứ tự mỗi phiên thi để chống gian lận.</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          {/* Phần 2: Lựa chọn & Gán câu hỏi từ Ngân hàng đề thi (UC-INS-06 Luồng chính bước 5-8) */}
          <div className="space-y-4 pt-4 border-t border-[#F2F4F7]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#667085] font-mono flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>2. Chọn Câu Hỏi Từ Ngân Hàng Đề Thi ({selectedQuestionIdsForQuiz.length} Đã Chọn)</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const allIds = filteredQuestions.map((q) => q.id);
                    const merged = Array.from(new Set([...selectedQuestionIdsForQuiz, ...allIds]));
                    setSelectedQuestionIdsForQuiz(merged);
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Chọn tất cả lọc ({filteredQuestions.length})
                </button>
                <span className="text-[#98A2B3]">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedQuestionIdsForQuiz([])}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Bỏ chọn tất cả
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Dropdown Ngân hàng đề thi */}
              <div className="relative min-w-[200px] sm:max-w-[240px] shrink-0">
                <select
                  value={selectedBankFilter}
                  onChange={(e) => handleBankFilterChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs focus:outline-none focus:border-blue-600 truncate transition-colors"
                  title="Lọc câu hỏi theo Ngân hàng đề thi"
                >
                  <option value="all">Tất cả ngân hàng ({banksList.length})</option>
                  {banksList.map((bank) => (
                    <option key={bank.id} value={bank.id}>
                      {bank.name || `Ngân hàng #${bank.id.slice(0, 8)}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ô tìm kiếm nội dung câu hỏi */}
              <div className="relative flex-1">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3] text-base">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo mã ID hoặc nội dung câu hỏi..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              {/* Lọc theo độ khó */}
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs shrink-0"
              >
                <option value="all">Mọi độ khó</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>

            {/* Thông báo đang tải câu hỏi từ ngân hàng */}
            {isLoadingBankQuestions && (
              <div className="p-3 text-center text-xs text-blue-700 bg-blue-50/70 rounded-xl border border-blue-100 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                <span>Đang tải danh sách câu hỏi từ ngân hàng đề thi...</span>
              </div>
            )}

            {/* Questions list */}
            <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
              {filteredQuestions.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#667085] bg-slate-50 rounded-2xl border border-dashed border-[#EAECF0]">
                  Không tìm thấy câu hỏi phù hợp. Hãy tạo thêm câu hỏi trong tab Ngân Hàng Đề Thi hoặc chọn ngân hàng khác.
                </div>
              ) : (
                filteredQuestions.map((q) => {
                  const isSelected = selectedQuestionIdsForQuiz.includes(q.id);
                  const matchedBank = banksList.find((b) => b.id === q.bankId);
                  return (
                    <label
                      key={q.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                        isSelected
                          ? 'border-blue-300 bg-blue-50/50 shadow-2xs'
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
                        className="mt-0.5 rounded text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                      <div className="flex-1 min-w-0 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md">
                            #{q.id}
                          </span>
                          {matchedBank?.name && (
                            <span
                              className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100 font-medium max-w-[160px] truncate"
                              title={matchedBank.name}
                            >
                              {matchedBank.name}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#475467] font-medium">
                            {q.module || 'Chung'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md font-bold font-mono text-[10px] ${
                            q.difficulty === 'hard'
                              ? 'bg-rose-50 text-rose-700'
                              : q.difficulty === 'medium'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}>
                            {q.difficulty === 'hard' ? 'KHÓ' : q.difficulty === 'medium' ? 'TRUNG BÌNH' : 'DỄ'}
                          </span>
                          <span className="text-[#667085]">• {q.options?.length || 4} phương án</span>
                          {q.defaultPoints != null && (
                            <span className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                              {Number(q.defaultPoints).toFixed(2)} điểm
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-[#101828] mt-1 leading-snug line-clamp-2">
                          {q.questionText || q.content}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer Submit */}
        <div className="p-4 sm:p-5 border-t border-[#EAECF0] bg-white flex items-center justify-between shrink-0">
          <div className="text-xs text-[#475467]">
            Đã gán <strong className="text-blue-700 font-mono font-bold">{selectedQuestionIdsForQuiz.length}</strong> câu hỏi
            <span className="text-[#667085] ml-1.5">• Tiêu chuẩn điểm đạt: {passingScorePercent}%</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAssignQuestionsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveAssignments}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">save</span>
              <span>Lưu Cấu Hình &amp; Gán Đề Thi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
