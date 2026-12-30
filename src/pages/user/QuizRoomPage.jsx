import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/quiz-room.css';
import { useAssessment } from '../../hooks';
import courseService from '../../api/course-service';
import assessmentService from '../../api/assessment-service';
import { getFriendlyErrorMessage } from '../../utils/errorMessages';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;



export default function QuizRoomPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawQuizId =
    searchParams.get('quizId') ||
    searchParams.get('quiz_id') ||
    searchParams.get('quizz_id') ||
    searchParams.get('quizzId') ||
    (searchParams.get('id') && UUID_REGEX.test(searchParams.get('id')) && searchParams.get('id') !== searchParams.get('courseId')
      ? searchParams.get('id')
      : null);
  const courseId = searchParams.get('courseId') || '';
  const rawChapterId =
    searchParams.get('chapterId') ||
    searchParams.get('chapter_id') ||
    searchParams.get('chapter') ||
    '';

  const [resolvedQuizId, setResolvedQuizId] = useState(() => {
    return (rawQuizId && UUID_REGEX.test(rawQuizId)) ? rawQuizId : null;
  });

  const [isLoadingQuiz, setIsLoadingQuiz] = useState(true);
  const [isStartingExam, setIsStartingExam] = useState(false);
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [quizError, setQuizError] = useState(null);

  const {
    fetchQuiz,
    startQuiz,
    saveDraftAnswer,
    submitQuiz,
    autoSubmitQuiz,
    fetchAttemptsHistory,
    fetchAttemptDetail
  } = useAssessment();

  // Quiz Metadata from Assessment Service (GET /api/v1/quizzes/{id}/overview - UC-STU-07)
  const [quizMeta, setQuizMeta] = useState({
    title: '',
    description: '',
    passingScorePercent: 80,
    durationMinutes: 20,
    totalQuestions: 0,
    maxScore: 0,
    maxRetakes: 1,
    remainingRetakes: 1,
    attemptsUsed: 0,
    bestScore: 0,
    hasPassed: false,
    canStart: true,
    activeAttemptId: null
  });

  // Active attempt & dynamic questions from backend (POST /api/v1/quizzes/{id}/start - UC-STU-07)
  const [activeAttemptId, setActiveAttemptId] = useState(null);
  const [serverQuestions, setServerQuestions] = useState([]);
  const [reviewDetailsMap, setReviewDetailsMap] = useState({});
  const [attemptsHistory, setAttemptsHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(1);
  const [userAnswers, setUserAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [totalSecondsLeft, setTotalSecondsLeft] = useState(20 * 60);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [matrixFilter, setMatrixFilter] = useState('all'); // 'all' | 'unanswered' | 'flagged'

  // Modals
  const [isSubmitConfirmOpen, setIsSubmitConfirmOpen] = useState(false);
  const [isVerdictModalOpen, setIsVerdictModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

  // Verdict Stats
  const [verdictStats, setVerdictStats] = useState({
    score: 0,
    maxScore: 0,
    accuracy: 0,
    timeSpent: '00:00',
    passed: false,
    bestScore: 0,
    isBestScoreUpdated: false,
    isAutoSubmitted: false,
    certificateUuid: null,
    attemptNumber: 1
  });

  const totalQuestions = serverQuestions.length;

  // 1. Phân giải quizId thật: Nếu URL chưa có quizId, tìm theo chapterId hoặc courseId
  useEffect(() => {
    let isMounted = true;
    if (rawQuizId && UUID_REGEX.test(rawQuizId)) {
      setResolvedQuizId(rawQuizId);
      return;
    }

    // Nếu có chapterId: Gọi trực tiếp GET /api/v1/courses/chapters/{chapterId}/quizzes
    if (rawChapterId && UUID_REGEX.test(rawChapterId)) {
      setIsLoadingQuiz(true);
      setQuizError(null);
      (async () => {
        try {
          const qRes = await courseService.getChapterQuizzes(rawChapterId);
          const qList = Array.isArray(qRes) ? qRes : qRes?.quizzes || qRes?.data || [];
          if (Array.isArray(qList) && qList.length > 0) {
            const savedCourseQuizId = courseId ? localStorage.getItem(`quiz_course_${courseId}`) : null;
            const matched = savedCourseQuizId ? qList.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === savedCourseQuizId) : null;
            const chosen = matched || qList[0];
            const qId = chosen?.id || chosen?.quizId || chosen?.quiz_id || chosen?.quizz_id;
            if (isMounted && qId) {
              setResolvedQuizId(qId);
              setSearchParams({ quizId: qId, quiz_id: qId, quizz_id: qId, courseId, chapterId: rawChapterId }, { replace: true });
              return;
            }
          }
        } catch (e) {}
      })();
      return;
    }

    // Nếu có courseId: Tra cứu danh sách chương mục và quiz của khóa học
    if (courseId && UUID_REGEX.test(courseId)) {
      setIsLoadingQuiz(true);
      setQuizError(null);
      (async () => {
        try {
          const courseRes = await courseService.getCourseById(courseId).catch(() => null);
          const cData = courseRes?.data || courseRes;
          let chapters = cData?.chapters || cData?.modules;
          if (!Array.isArray(chapters) || chapters.length === 0) {
            const curRes = await courseService.getCurriculum(courseId).catch(() => null);
            const curData = curRes?.data || curRes;
            chapters = Array.isArray(curData) ? curData : curData?.chapters || curData?.modules || [];
          }

          let foundQuiz = null;
          const savedCourseQuizId = localStorage.getItem(`quiz_course_${courseId}`);

          if (Array.isArray(chapters)) {
            const allQuizzes = [];
            chapters.forEach((ch) => {
              if (Array.isArray(ch.quizzes) && ch.quizzes.length > 0) {
                ch.quizzes.forEach((q) => allQuizzes.push(q));
              } else if (ch.quiz && (ch.quiz.id || ch.quiz.quizId || ch.quiz.quiz_id || ch.quiz.quizz_id)) {
                allQuizzes.push(ch.quiz);
              }
            });

            if (allQuizzes.length > 0) {
              const matched = allQuizzes.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === savedCourseQuizId);
              foundQuiz = matched || allQuizzes[0];
            }
          }

          let qId = foundQuiz?.id || foundQuiz?.quizId || foundQuiz?.quiz_id || foundQuiz?.quizz_id;
          if (!qId && Array.isArray(chapters)) {
            for (const ch of chapters) {
              const chId = ch.id || ch.chapterId || ch.chapter_id;
              if (chId && UUID_REGEX.test(chId)) {
                try {
                  const qRes = await courseService.getChapterQuizzes(chId);
                  const qList = Array.isArray(qRes) ? qRes : qRes?.quizzes || qRes?.data || [];
                  if (Array.isArray(qList) && qList.length > 0) {
                    const matched = qList.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === savedCourseQuizId);
                    const chosen = matched || qList[0];
                    qId = chosen?.id || chosen?.quizId || chosen?.quiz_id || chosen?.quizz_id;
                    break;
                  }
                } catch (e) {}
              }
            }
          }
          if (!qId) {
            try {
              qId = savedCourseQuizId;
              if (!qId && Array.isArray(chapters)) {
                for (const ch of chapters) {
                  const chId = ch.id || ch.chapterId || ch.chapter_id;
                  const cached = localStorage.getItem(`quiz_chapter_${chId}`);
                  if (cached && UUID_REGEX.test(cached)) {
                    qId = cached;
                    break;
                  }
                }
              }
            } catch (e) {}
          }

          if (isMounted) {
            if (qId) {
              setResolvedQuizId(qId);
              setSearchParams({ quizId: qId, quiz_id: qId, quizz_id: qId, courseId }, { replace: true });
            } else {
              setQuizError('Khóa học này hiện chưa có bài thi khảo thí nào được công bố.');
              setIsLoadingQuiz(false);
            }
          }
        } catch (err) {
          if (isMounted) {
            setQuizError('Không thể tìm thấy bài thi trắc nghiệm của khóa học này.');
            setIsLoadingQuiz(false);
          }
        }
      })();
      return;
    }

    if (!rawQuizId && !courseId && !rawChapterId) {
      setQuizError('Không tìm thấy thông tin bài thi hoặc khóa học hợp lệ. Vui lòng quay lại đề cương khóa học để chọn bài thi.');
      setIsLoadingQuiz(false);
    }
  }, [rawQuizId, rawChapterId, courseId, setSearchParams]);

  // 2. Tải danh sách lịch sử các lần thi của học viên (GET /api/v1/quizzes/{id}/attempts - UC-STU-08)
  const loadAttemptsHistory = useCallback(async (quizId) => {
    const targetQuizId = quizId || resolvedQuizId;
    if (!targetQuizId) return [];
    setIsLoadingHistory(true);
    try {
      const res = await assessmentService.getQuizAttemptsHistory(targetQuizId, { page: 0, size: 20 });
      const rawPayload = res?.data || res;
      const historyData = rawPayload?.data || rawPayload;
      const list = Array.isArray(historyData?.attempts)
        ? historyData.attempts
        : (Array.isArray(rawPayload?.attempts)
            ? rawPayload.attempts
            : (Array.isArray(rawPayload) ? rawPayload : []));

      setAttemptsHistory(list);

      if (historyData) {
        setQuizMeta((prev) => ({
          ...prev,
          bestScore: historyData.bestScore != null ? Number(historyData.bestScore) : prev.bestScore,
          hasPassed: historyData.hasPassed != null ? Boolean(historyData.hasPassed) : prev.hasPassed,
          remainingRetakes: historyData.remainingRetakes != null ? Number(historyData.remainingRetakes) : prev.remainingRetakes,
          attemptsUsed: list.length > 0 ? list.length : (historyData.attemptsUsed != null ? Number(historyData.attemptsUsed) : prev.attemptsUsed)
        }));
      }
      return list;
    } catch (err) {
      console.warn('[QuizRoom] loadAttemptsHistory error:', err?.message);
      return [];
    } finally {
      setIsLoadingHistory(false);
    }
  }, [resolvedQuizId]);

  // 3. Tải thông tin tổng quan bài thi (overview) VÀ lịch sử làm bài (attempts)
  useEffect(() => {
    if (!resolvedQuizId) return;
    let isMounted = true;
    setIsLoadingQuiz(true);
    setQuizError(null);

    // Gọi đồng thời:
    // API 1: GET /api/v1/quizzes/{id}/overview (UC-STU-07)
    // API 5: GET /api/v1/quizzes/{id}/attempts (UC-STU-08)
    Promise.all([
      fetchQuiz(resolvedQuizId),
      loadAttemptsHistory(resolvedQuizId)
    ])
      .then(([overviewRes]) => {
        if (!isMounted) return;
        const overview = overviewRes?.data || overviewRes;
        if (overview) {
          setQuizMeta((prev) => ({
            ...prev,
            quizId: overview.quizId || resolvedQuizId,
            title: overview.title || 'Bài Kiểm Tra Khảo Thí',
            description: overview.description || '',
            passingScorePercent: Number(overview.passingScorePercent ?? 80),
            durationMinutes: Number(overview.durationMinutes ?? 20),
            totalQuestions: Number(overview.totalQuestions ?? 0),
            maxScore: Number(overview.maxScore ?? 0),
            maxRetakes: Number(overview.maxRetakes ?? prev.maxRetakes ?? 1),
            attemptsUsed: Number(overview.attemptsUsed ?? prev.attemptsUsed ?? 0),
            remainingRetakes: Number(overview.remainingRetakes ?? prev.remainingRetakes ?? 1),
            bestScore: Number(overview.bestScore ?? prev.bestScore ?? 0),
            hasPassed: Boolean(overview.hasPassed ?? prev.hasPassed),
            canStart: overview.canStart !== false,
            activeAttemptId: overview.activeAttemptId || null
          }));
          setTotalSecondsLeft(Number(overview.durationMinutes ?? 20) * 60);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('[QuizRoom] fetchQuiz overview error:', err);
          const msg = getFriendlyErrorMessage(err, 'Không thể tải thông tin bài kiểm tra lúc này. Vui lòng thử lại.');
          setQuizError(msg);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingQuiz(false);
      });

    return () => {
      isMounted = false;
    };
  }, [resolvedQuizId, fetchQuiz, loadAttemptsHistory]);

  // 4. Học viên chủ động bấm nút "Bắt Đầu Làm Bài" -> Gọi POST /api/v1/quizzes/{id}/start (UC-STU-07)
  const handleStartExam = async () => {
    if (!quizMeta.canStart && !quizMeta.activeAttemptId && quizMeta.remainingRetakes <= 0) {
      if (typeof window.showToast === 'function') {
        window.showToast('Hết lượt thi', 'Bạn đã sử dụng hết số lượt làm bài cho phép.', 'warning');
      }
      return;
    }

    setIsStartingExam(true);
    try {
      // API 2: POST /api/v1/quizzes/{id}/start (UC-STU-07)
      const res = await startQuiz(resolvedQuizId);
      const payload = res?.data || res;
      if (payload) {
        setActiveAttemptId(payload.attemptId || payload.id);
        if (payload.remainingSeconds != null) {
          setTotalSecondsLeft(payload.remainingSeconds);
        } else if (payload.durationMinutes != null) {
          setTotalSecondsLeft(payload.durationMinutes * 60);
        }

        const qList = payload.questions || (Array.isArray(payload) ? payload : []);
        if (qList && qList.length > 0) {
          const mapped = qList.map((q, idx) => ({
            id: q.questionId || q.id,
            qNum: q.displayOrder || idx + 1,
            title: q.questionText || q.title || q.content,
            questionType: q.questionType || 'SINGLE_CHOICE',
            points: Number(q.points ?? 1.0),
            options: (q.answers || q.options || []).map((ans, aIdx) => ({
              key: ['A', 'B', 'C', 'D', 'E', 'F'][aIdx] || String(aIdx + 1),
              text: ans.answerText || ans.text || ans.content,
              answerId: ans.answerId || ans.id,
              displayOrder: ans.displayOrder || aIdx + 1
            }))
          }));
          setServerQuestions(mapped);
          setUserAnswers({});
          setFlaggedQuestions(new Set());
          setIsSubmitted(false);
          setIsReviewMode(false);
          setCurrentQuestionIdx(1);
          setIsExamStarted(true);
        } else {
          if (typeof window.showToast === 'function') {
            window.showToast('Lỗi đề thi', 'Bài thi chưa được gán câu hỏi từ ngân hàng đề thi.', 'warning');
          }
        }
      }
    } catch (err) {
      console.error('[QuizRoom] startQuiz error:', err);
      const msg = getFriendlyErrorMessage(err, 'Không thể bắt đầu làm bài lúc này. Vui lòng thử lại.');
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể bắt đầu', msg, 'error');
      }
    } finally {
      setIsStartingExam(false);
    }
  };

  // Load Attempt History khi mở Drawer (API: GET /api/v1/quizzes/{id}/attempts - UC-STU-08)
  useEffect(() => {
    if (isHistoryDrawerOpen && resolvedQuizId) {
      loadAttemptsHistory(resolvedQuizId);
    }
  }, [isHistoryDrawerOpen, resolvedQuizId, loadAttemptsHistory]);

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = useMemo(() => {
    if (serverQuestions.length > 0 && serverQuestions[currentQuestionIdx - 1]) {
      const q = serverQuestions[currentQuestionIdx - 1];
      const review = reviewDetailsMap[q.id];

      let correctKeys = [];
      if (review?.correctAnswerIds && Array.isArray(review.correctAnswerIds)) {
        correctKeys = q.options
          .filter((o) => review.correctAnswerIds.includes(o.answerId))
          .map((o) => o.key);
      }

      return {
        id: q.id,
        title: q.title,
        code: q.code || null,
        questionType: q.questionType,
        points: q.points,
        options: q.options || [],
        correct: correctKeys[0] || 'A',
        correctKeys,
        isCorrect: review?.isCorrect,
        scoreEarned: review?.scoreEarned,
        explanation: review?.explanation || q.explanation || 'Đáp án và phân tích được xác thực bởi hệ thống khảo thí BrainZone LMS.'
      };
    }
    return null;
  }, [currentQuestionIdx, serverQuestions, reviewDetailsMap]);

  const answeredCount = Object.values(userAnswers).filter((ans) => {
    if (Array.isArray(ans)) return ans.length > 0;
    return Boolean(ans);
  }).length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const flaggedCount = flaggedQuestions.size;

  const handleSelectOption = (key) => {
    if (isReviewMode) return;
    const currentQItem = serverQuestions[currentQuestionIdx - 1];
    const isMultiple = currentQItem?.questionType === 'MULTIPLE_CHOICE';

    let nextAnswer;
    if (isMultiple) {
      const prevList = Array.isArray(userAnswers[currentQuestionIdx])
        ? [...userAnswers[currentQuestionIdx]]
        : (userAnswers[currentQuestionIdx] ? [userAnswers[currentQuestionIdx]] : []);
      if (prevList.includes(key)) {
        nextAnswer = prevList.filter((k) => k !== key);
      } else {
        nextAnswer = [...prevList, key];
      }
    } else {
      nextAnswer = key;
    }

    setUserAnswers((prev) => ({ ...prev, [currentQuestionIdx]: nextAnswer }));

    // Tự động lưu đáp án tạm theo thời gian thực (PUT /api/v1/quizzes/attempts/{attemptId}/answers)
    if (activeAttemptId && currentQItem && currentQItem.id) {
      let selectedAnswerIds = [];
      if (isMultiple) {
        selectedAnswerIds = nextAnswer
          .map((k) => currentQItem.options?.find((o) => o.key === k)?.answerId)
          .filter(Boolean);
      } else {
        const opt = currentQItem.options?.find((o) => o.key === nextAnswer);
        if (opt && opt.answerId) {
          selectedAnswerIds = [opt.answerId];
        }
      }
      saveDraftAnswer(activeAttemptId, currentQItem.id, selectedAnswerIds).catch(() => {});
    }
  };

  const handleToggleFlag = () => {
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestionIdx)) {
        next.delete(currentQuestionIdx);
      } else {
        next.add(currentQuestionIdx);
      }
      return next;
    });
  };

  const handleFinalSubmit = useCallback(async (isAuto = false) => {
    setIsSubmitConfirmOpen(false);
    setIsSubmitted(true);

    const timeSpentSec = (quizMeta.durationMinutes * 60) - totalSecondsLeft;
    const timeSpentFormatted = formatTimer(Math.max(1, timeSpentSec));

    try {
      // 1. Chuẩn hóa payload theo đúng SubmitQuizRequest: { answers: [{ questionId, selectedAnswerIds }] }
      const answersPayload = serverQuestions.map((q, idx) => {
        const selected = userAnswers[idx + 1];
        let selectedAnswerIds = [];
        if (Array.isArray(selected)) {
          selectedAnswerIds = selected
            .map((k) => q.options?.find((o) => o.key === k)?.answerId)
            .filter(Boolean);
        } else if (selected) {
          const matchedOpt = q.options?.find((o) => o.key === selected);
          if (matchedOpt?.answerId) {
            selectedAnswerIds = [matchedOpt.answerId];
          }
        }
        return {
          questionId: q.id,
          selectedAnswerIds
        };
      });

      const attemptTargetId = activeAttemptId || resolvedQuizId;
      let res;
      if (isAuto) {
        // API 4: POST /api/v1/quizzes/attempts/{attemptId}/auto-submit
        res = await autoSubmitQuiz(attemptTargetId, answersPayload);
        // AutoSubmitQuizResponse không kèm reviewDetails, gọi API 6 để lấy chi tiết lời giải
        const detailRes = await fetchAttemptDetail(attemptTargetId).catch(() => null);
        const detailData = detailRes?.data || detailRes;
        if (detailData?.reviewDetails) {
          res.reviewDetails = detailData.reviewDetails;
        }
      } else {
        // API 3: POST /api/v1/quizzes/attempts/{attemptId}/submit
        res = await submitQuiz(attemptTargetId, answersPayload);
      }

      const payload = res?.data || res;

      if (payload) {
        const scoreVal = Number(payload.totalScore ?? payload.score ?? 0);
        const maxScoreVal = Number(payload.maxScore ?? totalQuestions);
        const accuracyVal = Number(payload.scorePercent ?? 0);
        const isPassedVal = Boolean(payload.passed);
        const bestScoreVal = Number(payload.bestScore ?? scoreVal);

        setVerdictStats({
          score: scoreVal,
          maxScore: maxScoreVal,
          accuracy: accuracyVal,
          timeSpent: timeSpentFormatted,
          passed: isPassedVal,
          bestScore: bestScoreVal,
          isBestScoreUpdated: Boolean(payload.isBestScoreUpdated),
          isAutoSubmitted: Boolean(payload.isAutoSubmitted || isAuto),
          certificateUuid: payload?.certificateUuid || payload?.certificateId || null,
          attemptNumber: payload?.attemptNumber || 1
        });

        // Cập nhật quizMeta từ kết quả vừa nộp
        setQuizMeta((prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore || 0, bestScoreVal),
          hasPassed: prev.hasPassed || isPassedVal,
          remainingRetakes: Math.max(0, (prev.remainingRetakes || 1) - 1)
        }));

        // Lưu review details
        if (payload.reviewDetails && Array.isArray(payload.reviewDetails)) {
          const revMap = {};
          payload.reviewDetails.forEach((rev) => {
            const sq = serverQuestions.find((q) => q.id === rev.questionId);
            let correctKeys = [];
            if (sq && rev.correctAnswerIds && rev.correctAnswerIds.length > 0) {
              correctKeys = sq.options
                .filter((o) => rev.correctAnswerIds.includes(o.answerId))
                .map((o) => o.key);
            }
            revMap[rev.questionId] = {
              isCorrect: rev.isCorrect,
              points: rev.points,
              scoreEarned: rev.scoreEarned,
              explanation: rev.explanation,
              correctAnswerKey: correctKeys[0] || 'A',
              correctKeys,
              correctAnswerIds: rev.correctAnswerIds,
              selectedAnswerIds: rev.selectedAnswerIds
            };
          });
          setReviewDetailsMap(revMap);
        }
      }

      // Làm mới lịch sử các lần thi (API 5: GET /api/v1/quizzes/{id}/attempts)
      loadAttemptsHistory(resolvedQuizId).catch(() => {});
      setIsVerdictModalOpen(true);
    } catch (err) {
      console.error('[QuizRoom] submitQuiz error:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi nộp bài', getFriendlyErrorMessage(err, 'Không thể nộp bài lúc này. Vui lòng thử lại.'), 'error');
      }
      setIsSubmitted(false);
    }
  }, [
    userAnswers,
    totalSecondsLeft,
    totalQuestions,
    serverQuestions,
    activeAttemptId,
    resolvedQuizId,
    quizMeta,
    submitQuiz,
    autoSubmitQuiz,
    fetchAttemptDetail,
    loadAttemptsHistory
  ]);

  const handleFinalSubmitRef = useRef(null);
  useEffect(() => {
    handleFinalSubmitRef.current = handleFinalSubmit;
  }, [handleFinalSubmit]);

  // Đồng hồ đếm ngược & Tự động thu bài khi hết giờ (POST /api/v1/quizzes/attempts/{attemptId}/auto-submit)
  useEffect(() => {
    if (!isExamStarted || isSubmitted || isReviewMode) return;
    const timer = setInterval(() => {
      setTotalSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isExamStarted, isSubmitted, isReviewMode]);

  useEffect(() => {
    if (isExamStarted && !isSubmitted && !isReviewMode && totalSecondsLeft === 0) {
      handleFinalSubmitRef.current?.(true);
    }
  }, [totalSecondsLeft, isExamStarted, isSubmitted, isReviewMode]);

  const handleRetakeExam = async () => {
    setIsVerdictModalOpen(false);
    setIsReviewMode(false);
    await handleStartExam();
  };

  const handleViewAttemptReview = async (attId) => {
    setIsHistoryDrawerOpen(false);
    try {
      // API 6: GET /api/v1/quizzes/attempts/{attemptId}
      const detail = await fetchAttemptDetail(attId);
      const payload = detail?.data || detail;
      if (payload && payload.reviewDetails) {
        let questionsToUse = serverQuestions;
        if (!questionsToUse || questionsToUse.length === 0) {
          questionsToUse = payload.reviewDetails.map((rev, idx) => ({
            id: rev.questionId,
            qNum: idx + 1,
            title: rev.questionText || `Câu hỏi số ${idx + 1}`,
            questionType: rev.questionType || 'SINGLE_CHOICE',
            points: Number(rev.points ?? 1.0),
            options: (rev.correctAnswerIds || []).concat(rev.selectedAnswerIds || []).map((ansId, aIdx) => ({
              key: ['A', 'B', 'C', 'D', 'E', 'F'][aIdx] || String(aIdx + 1),
              text: `Đáp án ${['A', 'B', 'C', 'D', 'E', 'F'][aIdx] || aIdx + 1}`,
              answerId: ansId,
              displayOrder: aIdx + 1
            }))
          }));
          setServerQuestions(questionsToUse);
        }

        const revMap = {};
        const restoredAnswers = {};

        payload.reviewDetails.forEach((rev, rIdx) => {
          const sq = questionsToUse.find((q) => q.id === rev.questionId) || questionsToUse[rIdx];
          let correctKeys = [];
          let selectedKeys = [];

          if (sq && Array.isArray(sq.options) && sq.options.length > 0) {
            if (rev.correctAnswerIds && rev.correctAnswerIds.length > 0) {
              correctKeys = sq.options
                .filter((o) => rev.correctAnswerIds.includes(o.answerId))
                .map((o) => o.key);
            }
            if (rev.selectedAnswerIds && rev.selectedAnswerIds.length > 0) {
              selectedKeys = sq.options
                .filter((o) => rev.selectedAnswerIds.includes(o.answerId))
                .map((o) => o.key);

              restoredAnswers[sq.qNum] = sq.questionType === 'MULTIPLE_CHOICE'
                ? selectedKeys
                : selectedKeys[0];
            }
          }

          revMap[rev.questionId] = {
            isCorrect: rev.isCorrect,
            points: rev.points,
            scoreEarned: rev.scoreEarned,
            explanation: rev.explanation,
            correctAnswerIds: rev.correctAnswerIds,
            selectedAnswerIds: rev.selectedAnswerIds,
            correctAnswerKey: correctKeys[0] || 'A',
            correctKeys
          };
        });

        setReviewDetailsMap(revMap);
        if (Object.keys(restoredAnswers).length > 0) {
          setUserAnswers(restoredAnswers);
        }

        // Hiển thị verdictStats tương ứng với lần làm bài được xem
        setVerdictStats({
          score: Number(payload.totalScore ?? 0),
          maxScore: Number(payload.maxScore ?? (questionsToUse.length || totalQuestions)),
          accuracy: Number(payload.scorePercent ?? 0),
          passed: Boolean(payload.passed),
          timeSpent: 'Đã hoàn thành',
          attemptNumber: payload.attemptNumber
        });

        setCurrentQuestionIdx(1);
        setIsReviewMode(true);
        setIsExamStarted(true);
      }
    } catch (err) {
      console.warn('[handleViewAttemptReview] error:', err.message);
    }
  };

  // Matrix Filtered Questions
  const matrixQuestions = useMemo(() => {
    const list = [];
    for (let i = 1; i <= totalQuestions; i++) {
      if (matrixFilter === 'unanswered' && userAnswers[i]) continue;
      if (matrixFilter === 'flagged' && !flaggedQuestions.has(i)) continue;
      list.push(i);
    }
    return list;
  }, [matrixFilter, userAnswers, flaggedQuestions, totalQuestions]);

  // ================= MODAL RENDERERS =================

  // 1. Modal Kết Quả Làm Bài (Verdict Modal)
  const renderVerdictModal = () => {
    if (!isVerdictModalOpen) return null;

    const passingPercent = quizMeta.passingScorePercent || 80;
    const isPassed = Boolean(verdictStats.passed);
    const scoreVal = verdictStats.score ?? 0;
    const maxScoreVal = verdictStats.maxScore || totalQuestions || 10;
    const accuracyVal = verdictStats.accuracy ?? (maxScoreVal > 0 ? Math.round((scoreVal / maxScoreVal) * 100) : 0);
    const bestScoreVal = verdictStats.bestScore !== undefined ? verdictStats.bestScore : scoreVal;

    return (
      <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
        <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-6 sm:p-8 space-y-6 animate-pop-in relative">
          {/* Nút đóng */}
          <button
            type="button"
            onClick={() => setIsVerdictModalOpen(false)}
            className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>

          {/* Biểu tượng trạng thái & Tiêu đề */}
          <div className="text-center space-y-3 pt-2">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border shadow-2xs ${
                isPassed
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                  : 'bg-rose-50 text-rose-600 border-rose-100'
              }`}
            >
              <span className="material-symbols-outlined text-3xl">
                {isPassed ? 'check_circle' : 'cancel'}
              </span>
            </div>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isPassed
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                    : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                }`}
              >
                <span>{isPassed ? '✓ Đạt yêu cầu' : 'Chưa đạt chuẩn'}</span>
                <span className="text-slate-400 font-normal">•</span>
                <span className="font-normal">Mức đạt ≥ {passingPercent}%</span>
              </span>

              <h2 className="text-xl sm:text-2xl font-bold text-[#0E1424] tracking-tight mt-2.5">
                {isPassed ? 'Hoàn thành bài kiểm tra' : 'Kết quả bài kiểm tra'}
              </h2>

              <p className="text-xs sm:text-sm text-[#6E6E7A] max-w-sm mx-auto mt-1 leading-relaxed">
                {isPassed
                  ? 'Chúc mừng bạn đã hoàn thành bài kiểm tra đạt chuẩn. Kết quả đã được ghi nhận vào hồ sơ học tập.'
                  : 'Bạn chưa đạt mức điểm yêu cầu. Hãy xem lại phần giải thích chi tiết và ôn tập thêm nhé.'}
              </p>
            </div>

            {verdictStats.isAutoSubmitted && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                <span className="material-symbols-outlined text-base">timer</span>
                <span>Hệ thống đã tự động nộp bài do hết thời gian làm bài.</span>
              </div>
            )}
          </div>

          {/* Thẻ hiển thị điểm số & Chỉ số */}
          <div className="bg-[#F8FAFC] border border-[#ECECF1] rounded-2xl p-5 space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-medium text-[#6E6E7A]">Điểm số đạt được</div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className={`text-3xl sm:text-4xl font-bold tracking-tight ${isPassed ? 'text-emerald-600' : 'text-[#E5382E]'}`}>
                    {scoreVal}
                  </span>
                  <span className="text-sm font-medium text-[#94A3B8]">/ {maxScoreVal} điểm</span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-medium text-[#6E6E7A]">Tỷ lệ chính xác</div>
                <div className="text-xl sm:text-2xl font-bold text-[#0E1424] mt-1 font-mono">
                  {accuracyVal}%
                </div>
              </div>
            </div>

            {/* Thanh tiến trình với vạch chuẩn đạt */}
            <div className="space-y-1.5">
              <div className="relative w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isPassed ? 'bg-emerald-500' : 'bg-[#E5382E]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, accuracyVal))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span>0%</span>
                <span className="font-medium text-slate-500">Chuẩn đạt: {passingPercent}%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Thông số phụ */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#ECECF1] text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#ECECF1]">
                <span className="text-[#6E6E7A]">Lần làm bài</span>
                <span className="font-semibold text-[#0E1424] font-mono">#{verdictStats.attemptNumber || 1}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#ECECF1]">
                <span className="text-[#6E6E7A]">Điểm cao nhất</span>
                <span className="font-semibold text-[#0E1424] font-mono">
                  {bestScoreVal > maxScoreVal ? `${bestScoreVal}%` : `${bestScoreVal} / ${maxScoreVal}`}
                  {verdictStats.isBestScoreUpdated && (
                    <span className="ml-1 text-[10px] text-emerald-600 font-bold font-sans">(Mới)</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Các nút hành động */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleRetakeExam}
                disabled={quizMeta.remainingRetakes <= 0 && !quizMeta.canStart}
                className={`w-full sm:flex-1 py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  quizMeta.remainingRetakes <= 0 && !quizMeta.canStart
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424]'
                }`}
              >
                <span className="material-symbols-outlined text-base">replay</span>
                <span>Làm lại {quizMeta.remainingRetakes > 0 ? `(còn ${quizMeta.remainingRetakes} lượt)` : '(hết lượt)'}</span>
              </button>

              {isPassed && verdictStats.certificateUuid ? (
                <Link
                  to={`/certificate-verify?cert=${encodeURIComponent(verdictStats.certificateUuid)}`}
                  className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs sm:text-sm font-medium shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span className="material-symbols-outlined text-base">workspace_premium</span>
                  <span>Nhận chứng chỉ</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsVerdictModalOpen(false);
                    setIsReviewMode(true);
                  }}
                  className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-[#0E1424] hover:bg-slate-800 text-white text-xs sm:text-sm font-medium shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span className="material-symbols-outlined text-base">fact_check</span>
                  <span>Xem lời giải chi tiết</span>
                </button>
              )}
            </div>

            {isPassed && verdictStats.certificateUuid && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsVerdictModalOpen(false);
                    setIsReviewMode(true);
                  }}
                  className="text-xs text-[#6E6E7A] hover:text-[#0E1424] font-medium transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Xem lại chi tiết bài làm &amp; đáp án</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 2. Modal Lịch Sử Các Lần Làm Bài (Attempt History Modal)
  const renderHistoryModal = () => {
    if (!isHistoryDrawerOpen) return null;

    const passingPercent = quizMeta.passingScorePercent || 80;
    const maxScoreAcrossAttempts = attemptsHistory.length > 0
      ? Math.max(...attemptsHistory.map(a => Number(a.totalScore ?? a.score ?? 0)))
      : 0;

    return (
      <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
        <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl p-6 sm:p-8 space-y-5 animate-pop-in max-h-[88vh] flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-[#ECECF1]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">history</span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0E1424] tracking-tight">
                  Lịch sử các lần làm bài
                </h2>
                <p className="text-xs text-[#6E6E7A] mt-0.5">
                  Chuẩn đạt ≥ {passingPercent}% • Công nhận kết quả lần có điểm cao nhất
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => loadAttemptsHistory(resolvedQuizId)}
                disabled={isLoadingHistory}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                title="Làm mới lịch sử"
              >
                <span className={`material-symbols-outlined text-lg ${isLoadingHistory ? 'animate-spin text-[#E5382E]' : ''}`}>
                  refresh
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
          </div>

          {/* Quick Summary Pill */}
          {attemptsHistory.length > 0 && (
            <div className="bg-[#F8FAFC] border border-[#ECECF1] rounded-xl px-4 py-3 flex items-center justify-between text-xs">
              <div className="text-[#6E6E7A]">
                Tổng số lượt thi: <span className="font-semibold text-[#0E1424]">{attemptsHistory.length} lần</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[#6E6E7A]">Điểm cao nhất:</span>
                <span className="font-bold text-[#0E1424]">
                  {quizMeta.bestScore || maxScoreAcrossAttempts} điểm
                </span>
                {quizMeta.hasPassed && (
                  <span className="text-emerald-600 font-medium ml-1">✓ Đã đạt</span>
                )}
              </div>
            </div>
          )}

          {/* List of Attempts */}
          <div className="space-y-2.5 overflow-y-auto custom-scrollbar flex-1 -mr-1 pr-1">
            {isLoadingHistory ? (
              <div className="py-12 text-center text-xs text-[#6E6E7A] flex items-center justify-center gap-2">
                <span className="material-symbols-outlined animate-spin text-lg text-[#E5382E]">progress_activity</span>
                <span>Đang tải lịch sử các lần thi...</span>
              </div>
            ) : attemptsHistory.length > 0 ? (
              attemptsHistory.map((att, idx) => {
                const score = att.totalScore ?? att.score ?? 0;
                const max = att.maxScore ?? quizMeta.maxScore ?? (totalQuestions || 10);
                const percent = att.scorePercent ?? (max > 0 ? Math.round((score / max) * 100) : 0);
                const isPassed = att.passed ?? (percent >= passingPercent);
                const isTimedOut = att.status === 'TIMED_OUT';
                const isBest = score === maxScoreAcrossAttempts && maxScoreAcrossAttempts > 0;

                return (
                  <div
                    key={att.attemptId || idx}
                    className="bg-white hover:bg-slate-50/70 rounded-xl border border-[#ECECF1] p-3.5 sm:p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {/* Left: Attempt number & status & date */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#0E1424]">
                          Lần làm bài #{att.attemptNumber || idx + 1}
                        </span>

                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md inline-flex items-center gap-1 ${
                            isPassed
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                              : 'bg-rose-50 text-rose-700 border border-rose-200/50'
                          }`}
                        >
                          {isPassed ? '✓ Đạt yêu cầu' : 'Chưa đạt'}
                        </span>

                        {isTimedOut && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/50">
                            Hết giờ
                          </span>
                        )}

                        {isBest && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#0E1424] text-white">
                            Điểm cao nhất
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-[#94A3B8] flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">schedule</span>
                        <span>{att.submittedAt ? new Date(att.submittedAt).toLocaleString('vi-VN') : 'Gần đây'}</span>
                      </div>
                    </div>

                    {/* Right: Score & View Review button */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#ECECF1]/60">
                      <div className="text-left sm:text-right">
                        <div className="text-base sm:text-lg font-bold text-[#0E1424] font-mono">
                          {score} <span className="text-xs font-normal text-slate-400 font-sans">/ {max}</span>
                          <span className="text-xs text-[#6E6E7A] font-sans font-medium ml-1.5">({percent}%)</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleViewAttemptReview(att.attemptId)}
                        className="px-3 py-1.5 rounded-lg border border-[#ECECF1] hover:border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0E1424] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                        <span>Xem lời giải</span>
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-[#6E6E7A] space-y-2">
                <span className="material-symbols-outlined text-3xl text-slate-300">history_toggle_off</span>
                <div className="font-semibold text-sm text-[#0E1424]">Chưa có lịch sử làm bài</div>
                <p className="text-xs text-[#6E6E7A] max-w-xs mx-auto">
                  Bạn chưa hoàn thành lượt thi nào cho bài kiểm tra này.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-[#ECECF1] text-xs text-[#94A3B8]">
            <span>Lưu ý: Chứng chỉ xét theo lượt thi có điểm cao nhất.</span>
            <button
              type="button"
              onClick={() => setIsHistoryDrawerOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0E1424] font-medium text-xs transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  };

  // 3. Modal Xác Nhận Nộp Bài (Submit Confirmation Modal)
  const renderSubmitConfirmModal = () => {
    if (!isSubmitConfirmOpen) return null;
    return (
      <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
        <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 sm:p-7 space-y-5 animate-pop-in text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#E5382E] border border-red-100 flex items-center justify-center mx-auto shadow-2xs">
            <span className="material-symbols-outlined text-2xl">send</span>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#0E1424] tracking-tight">Xác nhận nộp bài thi?</h3>
            <p className="text-xs text-[#6E6E7A] leading-relaxed max-w-xs mx-auto">
              Sau khi nộp bài, hệ thống sẽ tự động chấm điểm và bạn có thể xem lại lời giải chi tiết ngay sau đó.
            </p>
          </div>

          <div className="p-3.5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-2 text-xs">
            <div className="p-2 bg-white rounded-xl border border-[#ECECF1]">
              <div className="text-[11px] text-[#6E6E7A]">Đã làm</div>
              <div className="text-sm font-bold text-emerald-600 mt-0.5">{answeredCount} câu</div>
            </div>
            <div className="p-2 bg-white rounded-xl border border-[#ECECF1]">
              <div className="text-[11px] text-[#6E6E7A]">Chưa làm</div>
              <div className="text-sm font-bold text-[#0E1424] mt-0.5">{unansweredCount} câu</div>
            </div>
            <div className="p-2 bg-white rounded-xl border border-[#ECECF1]">
              <div className="text-[11px] text-[#6E6E7A]">Đánh dấu</div>
              <div className="text-sm font-bold text-amber-600 mt-0.5">{flaggedCount} câu</div>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setIsSubmitConfirmOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-[#ECECF1] hover:bg-slate-50 text-xs font-medium text-[#0E1424] cursor-pointer transition-colors"
            >
              Làm tiếp
            </button>
            <button
              type="button"
              onClick={() => handleFinalSubmit(false)}
              className="flex-1 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs font-medium shadow-xs cursor-pointer transition-all"
            >
              Nộp bài thi
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ================= TRẠNG THÁI TẢI & LỖI =================
  if (isLoadingQuiz) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-white border border-[#ECECF1] shadow-md flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-3xl text-[#E5382E] animate-spin">progress_activity</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#0E1424]">Đang Tải Thông Tin Bài Thi</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1.5 max-w-md">
          Đang tải bài kiểm tra của bạn, vui lòng chờ trong giây lát...
        </p>
      </div>
    );
  }

  if (quizError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-3xl">error</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#0E1424]">Không Thể Tải Đề Thi</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1.5 max-w-md leading-relaxed">
          {quizError}
        </p>
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs text-[#0E1424] cursor-pointer"
          >
            Quay Lại
          </button>
          {courseId && (
            <Link
              to={`/learn-player?courseId=${courseId}`}
              className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-sm cursor-pointer"
            >
              Vào Lớp Học
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ================= MÀN HÌNH TỔNG QUAN (CHƯA BẮT ĐẦU LÀM BÀI) =================
  if (!isExamStarted && !isReviewMode) {
    return (
      <div className="quizroompage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex-1 flex flex-col">
          {/* Top Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs sm:text-sm text-[#6E6E7A] mb-8">
            <Link
              to={courseId ? `/learn-player?courseId=${courseId}` : '/learn-player'}
              className="hover:text-[#0E1424] transition-colors font-medium flex items-center gap-1"
            >
              Lớp học
            </Link>
            <span className="text-slate-400">›</span>
            <span className="font-semibold text-[#0E1424]">Bài kiểm tra</span>
          </nav>

          {/* Heading Section */}
          <div className="space-y-1.5 mb-8">
            <div className="text-[#E5382E] font-bold text-xs tracking-wider uppercase">
              ĐÁNH GIÁ NĂNG LỰC
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1424] tracking-tight">
              Sẵn sàng chinh phục bài kiểm tra?
            </h1>
            <p className="text-xs sm:text-sm text-[#6E6E7A]">
              Kiểm tra kiến thức đã học và tiến gần hơn đến chứng chỉ của bạn.
            </p>
          </div>

          {/* 4 Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
            {/* Card 1: Thời gian làm bài */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">schedule</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6E6E7A]">Thời gian làm bài</div>
                <div className="text-xl sm:text-2xl font-bold text-[#0E1424] mt-0.5">
                  {quizMeta.durationMinutes || 20} <span className="text-xs sm:text-sm font-normal text-[#6E6E7A]">phút</span>
                </div>
              </div>
            </div>

            {/* Card 2: Tổng số câu hỏi */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">assignment</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6E6E7A]">Tổng số câu hỏi</div>
                <div className="text-xl sm:text-2xl font-bold text-[#0E1424] mt-0.5">
                  {quizMeta.totalQuestions || serverQuestions.length || 20} <span className="text-xs sm:text-sm font-normal text-[#6E6E7A]">câu hỏi</span>
                </div>
              </div>
            </div>

            {/* Card 3: Điểm đạt yêu cầu */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">track_changes</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6E6E7A]">Điểm đạt yêu cầu</div>
                <div className="text-xl sm:text-2xl font-bold text-[#0E1424] mt-0.5">
                  {quizMeta.passingScorePercent || 80} <span className="text-xs sm:text-sm font-normal text-[#6E6E7A]">%</span>
                </div>
              </div>
            </div>

            {/* Card 4: Lượt làm còn lại */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">replay</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6E6E7A]">Lượt làm còn lại</div>
                <div className="text-xl sm:text-2xl font-bold text-[#0E1424] mt-0.5">
                  {quizMeta.remainingRetakes ?? 1} / {quizMeta.maxRetakes ?? 1} <span className="text-xs sm:text-sm font-normal text-[#6E6E7A]">lượt</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start mb-12">
            {/* Left Column (8 / 12) */}
            <div className="lg:col-span-8 space-y-6">
              {/* Card 1: Một vài điều cần lưu ý */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-2xs space-y-6">
                <h2 className="text-base sm:text-lg font-bold text-[#0E1424]">Một vài điều cần lưu ý</h2>

                <div className="space-y-5">
                  {/* Item 1 */}
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-xl">description</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0E1424]">Mỗi lượt thi là một thử thách mới</div>
                      <div className="text-xs text-[#6E6E7A] mt-0.5 leading-relaxed">
                        Câu hỏi và đáp án được xáo trộn ngẫu nhiên cho từng lượt.
                      </div>
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-xl">verified_user</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0E1424]">Đáp án của bạn luôn được lưu</div>
                      <div className="text-xs text-[#6E6E7A] mt-0.5 leading-relaxed">
                        Hệ thống tự động lưu đáp án trong quá trình làm bài.
                      </div>
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-xl">schedule</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0E1424]">Chủ động theo dõi thời gian</div>
                      <div className="text-xs text-[#6E6E7A] mt-0.5 leading-relaxed">
                        Bài thi sẽ được tự động nộp khi đồng hồ đếm ngược kết thúc.
                      </div>
                    </div>
                  </div>

                  {/* Item 4 */}
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-xl">military_tech</span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0E1424]">Ghi nhận kết quả tốt nhất</div>
                      <div className="text-xs text-[#6E6E7A] mt-0.5 leading-relaxed">
                        Điểm cao nhất trong các lượt thi được dùng để cấp chứng chỉ.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Lịch sử làm bài */}
              <div className="bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-2xs flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-slate-500 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">history</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#0E1424]">Lịch sử làm bài</div>
                    <div className="text-xs text-[#6E6E7A] mt-0.5 truncate">
                      {attemptsHistory.length > 0 ? (
                        <span>Đã hoàn thành {attemptsHistory.length} lần thi • Điểm cao nhất: <strong>{quizMeta.bestScore} điểm</strong></span>
                      ) : (
                        'Bạn chưa có lượt làm bài nào.'
                      )}
                    </div>
                  </div>
                </div>
                <div className="shrink-0">
                  {attemptsHistory.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsHistoryDrawerOpen(true);
                        loadAttemptsHistory(resolvedQuizId);
                      }}
                      className="text-xs font-bold text-[#E5382E] hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Xem chi tiết</span>
                      <span>→</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[#94A3B8]">Chưa có kết quả</span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column (4 / 12) */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-2xs space-y-6">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-md bg-orange-50 text-orange-600 font-bold text-[11px] tracking-wide uppercase">
                    BÀI THI CHÍNH THỨC
                  </span>
                  <h2 className="text-xl font-extrabold text-[#0E1424] mt-3 leading-snug">
                    {quizMeta.title || 'Bài kiểm tra khảo thí'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6E6E7A] mt-2 leading-relaxed">
                    {quizMeta.description || 'Đánh giá mức độ tiếp thu và khả năng vận dụng kiến thức khóa học.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#ECECF1] space-y-4">
                  <div className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check</span>
                    <span>Hãy đảm bảo kết nối mạng ổn định.</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartExam}
                    disabled={isStartingExam || (!quizMeta.canStart && !quizMeta.activeAttemptId && quizMeta.remainingRetakes <= 0)}
                    className={`w-full py-3.5 px-5 rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      !quizMeta.canStart && !quizMeta.activeAttemptId && quizMeta.remainingRetakes <= 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#E5382E] hover:bg-[#CC2E25] text-white shadow-xs'
                    }`}
                  >
                    {isStartingExam ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                        <span>Đang khởi tạo bài thi...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        <span>{quizMeta.activeAttemptId ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài'}</span>
                      </>
                    )}
                  </button>

                  <div className="text-[11px] text-[#94A3B8] text-center">
                    Thời gian tính từ khi bạn bắt đầu.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="mt-auto py-8 text-xs text-[#94A3B8] flex items-center justify-between border-t border-[#ECECF1]">
            <div>BrainZone LMS</div>
            <div>Học vững kiến thức. Tự tin bứt phá.</div>
          </footer>
        </div>

        {/* Modals */}
        {renderHistoryModal()}
        {renderVerdictModal()}
      </div>
    );
  }

  // ================= MÀN HÌNH BÀI THI CHƯA CÓ CÂU HỎI =================
  if (!currentQ || serverQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-3xl">quiz</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#0E1424]">Bài Thi Chưa Có Câu Hỏi</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1.5 max-w-md leading-relaxed">
          Đề thi này hiện chưa được cấu hình câu hỏi từ ngân hàng đề thi. Vui lòng liên hệ giảng viên hoặc quay lại sau.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsExamStarted(false);
          }}
          className="mt-6 px-5 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-xs cursor-pointer"
        >
          Quay Lại Thông Tin Bài Thi
        </button>
      </div>
    );
  }

  return (
    <div className="quizroompage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
        {/* Review Mode Banner */}
        {isReviewMode && (
          <div className="p-4 sm:p-5 mb-6 bg-blue-50 border border-blue-200 rounded-2xl text-xs sm:text-sm text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-blue-600 text-xl">fact_check</span>
              </div>
              <div>
                <div className="font-bold text-[#0E1424] text-xs sm:text-sm">Chế Độ Xem Lời Giải &amp; Phân Tích Đáp Án (Đã Nộp Bài)</div>
                <div className="text-[11px] sm:text-xs text-slate-600">Hiển thị đáp án đã chọn, đáp án chuẩn và phân tích của giảng viên.</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsVerdictModalOpen(true)}
                className="px-4 py-2 bg-white rounded-xl border border-blue-200 font-bold text-xs text-blue-700 hover:bg-blue-100/60 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <span className="material-symbols-outlined text-base">fact_check</span>
                <span>Xem Bảng Điểm</span>
              </button>
              <Link
                to={courseId ? `/learn-player?courseId=${courseId}` : '/student-dashboard'}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <span className="material-symbols-outlined text-base">arrow_back</span>
                <span>Quay Lại Lớp Học</span>
              </Link>
            </div>
          </div>
        )}

        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#ECECF1]">
          <div>
            <div className="flex items-center gap-3">
              <Link
                to={courseId ? `/learn-player?courseId=${courseId}` : '/learn-player'}
                className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 text-[#0E1424] transition-colors flex items-center justify-center border border-[#ECECF1] shrink-0"
                title="Quay lại"
              >
                <span className="material-symbols-outlined text-lg">arrow_back</span>
              </Link>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0E1424] tracking-tight">
                Tập trung từng câu. Vững vàng từng bước.
              </h1>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium mt-1.5 sm:ml-12">
              <span className="material-symbols-outlined text-base">check_circle</span>
              <span>Đã lưu tất cả đáp án</span>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#6E6E7A]">Tiến độ làm bài</span>
              <span className="font-bold text-[#0E1424] font-mono">{answeredCount} / {totalQuestions} câu</span>
            </div>
            <div className="w-48 sm:w-56 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E5382E] rounded-full transition-all duration-300"
                style={{ width: `${totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Grid: Cột trái (Câu hỏi) & Cột phải (Timer & Ma trận) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mt-6 items-start">
          {/* Cột trái: Câu hỏi & Đáp án (8 / 12) */}
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#ECECF1] p-6 sm:p-10 shadow-2xs space-y-6">
              {/* Question metadata row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md bg-red-50 text-[#E5382E] font-bold text-xs font-mono">
                    CÂU HỎI {String(currentQuestionIdx).padStart(2, '0')} / {String(totalQuestions).padStart(2, '0')}
                  </span>
                  <span className="text-xs text-[#6E6E7A]">
                    {currentQ.questionType === 'MULTIPLE_CHOICE'
                      ? 'Nhiều đáp án'
                      : currentQ.questionType === 'TRUE_FALSE'
                      ? 'Đúng / Sai'
                      : 'Một đáp án'} • {currentQ.points || 1} điểm
                  </span>
                </div>

                {!isReviewMode && (
                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`flex items-center gap-1.5 text-xs cursor-pointer select-none transition-colors ${
                      flaggedQuestions.has(currentQuestionIdx) ? 'text-amber-600 font-bold' : 'text-[#6E6E7A] hover:text-[#0E1424]'
                    }`}
                  >
                    <span className={`material-symbols-outlined text-base ${flaggedQuestions.has(currentQuestionIdx) ? 'fill-current' : ''}`}>
                      flag
                    </span>
                    <span>{flaggedQuestions.has(currentQuestionIdx) ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
                  </button>
                )}
              </div>

              {/* Question text & code */}
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg lg:text-xl font-bold text-[#0E1424] leading-snug">
                  {currentQ.title}
                </h2>
                {currentQ.code && (
                  <div className="p-4 bg-[#0E1424] text-slate-200 rounded-xl font-mono text-xs overflow-x-auto shadow-inner">
                    <pre className="font-mono">{currentQ.code}</pre>
                  </div>
                )}
                <p className="text-xs text-[#94A3B8]">
                  {currentQ.questionType === 'MULTIPLE_CHOICE' ? 'Chọn tất cả các đáp án đúng bên dưới.' : 'Chọn một đáp án đúng bên dưới.'}
                </p>
              </div>

              {/* Options list */}
              <div className="space-y-3">
                {currentQ.options.map((opt) => {
                  const isMultiple = currentQ.questionType === 'MULTIPLE_CHOICE';
                  const isSelected = isMultiple
                    ? Array.isArray(userAnswers[currentQuestionIdx]) && userAnswers[currentQuestionIdx].includes(opt.key)
                    : userAnswers[currentQuestionIdx] === opt.key;

                  const isCorrect = currentQ.correctKeys && currentQ.correctKeys.length > 0
                    ? currentQ.correctKeys.includes(opt.key)
                    : opt.key === currentQ.correct;

                  let borderBg = 'border-[#ECECF1] bg-white hover:border-slate-300';
                  let keyBox = 'bg-[#F8FAFC] text-[#6E6E7A] border-[#ECECF1]';
                  let textColor = 'text-[#1E293B]';

                  if (isReviewMode) {
                    if (isCorrect) {
                      borderBg = 'border-emerald-500 bg-emerald-50/40';
                      keyBox = 'bg-emerald-600 text-white border-emerald-600';
                      textColor = 'text-emerald-950 font-bold';
                    } else if (isSelected && !isCorrect) {
                      borderBg = 'border-rose-400 bg-rose-50/40';
                      keyBox = 'bg-rose-500 text-white border-rose-500';
                      textColor = 'text-rose-950 line-through';
                    }
                  } else if (isSelected) {
                    borderBg = 'border-[#E5382E] bg-white ring-1 ring-[#E5382E]/30';
                    keyBox = 'bg-[#E5382E] text-white border-[#E5382E]';
                    textColor = 'text-[#E5382E] font-semibold';
                  }

                  return (
                    <div
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3.5 ${borderBg}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className={`w-8 h-8 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${keyBox}`}>
                          {opt.key}
                        </span>
                        <span className={`text-xs sm:text-sm leading-relaxed ${textColor}`}>
                          {opt.text}
                        </span>
                      </div>

                      {/* Right Radio Indicator */}
                      <div className="shrink-0 flex items-center">
                        {isReviewMode ? (
                          isCorrect ? (
                            <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                          ) : isSelected ? (
                            <span className="material-symbols-outlined text-rose-500 text-xl">cancel</span>
                          ) : (
                            <div className="w-4.5 h-4.5 rounded-full border border-slate-300" />
                          )
                        ) : isSelected ? (
                          <div className="w-4.5 h-4.5 rounded-full border-2 border-[#E5382E] flex items-center justify-center">
                            <div className="w-2.5 h-2.5 rounded-full bg-[#E5382E]" />
                          </div>
                        ) : (
                          <div className="w-4.5 h-4.5 rounded-full border border-slate-300" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation in Review Mode */}
              {isReviewMode && currentQ.explanation && (
                <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-emerald-950 space-y-1.5 animate-pop-in">
                  <div className="font-bold flex items-center gap-2 text-emerald-800">
                    <span className="material-symbols-outlined text-lg">lightbulb</span>
                    <span>Giải thích đáp án chi tiết</span>
                  </div>
                  <p className="leading-relaxed text-[#3F3F49] text-xs">
                    {currentQ.explanation}
                  </p>
                </div>
              )}

              {/* Question Navigation */}
              <div className="flex items-center justify-between pt-6 border-t border-[#ECECF1] gap-4">
                <button
                  type="button"
                  disabled={currentQuestionIdx === 1}
                  onClick={() => setCurrentQuestionIdx(prev => Math.max(1, prev - 1))}
                  className="px-5 py-2.5 rounded-xl border border-[#ECECF1] hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-[#0E1424] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  <span>Câu trước</span>
                </button>

                <div className="font-mono text-xs text-[#94A3B8]">
                  {String(currentQuestionIdx).padStart(2, '0')} / {String(totalQuestions).padStart(2, '0')}
                </div>

                {currentQuestionIdx === totalQuestions ? (
                  !isSubmitted && (
                    <button
                      type="button"
                      onClick={() => setIsSubmitConfirmOpen(true)}
                      className="px-6 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <span>Nộp bài thi</span>
                      <span className="material-symbols-outlined text-base">send</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentQuestionIdx(prev => Math.min(totalQuestions, prev + 1))}
                    className="px-6 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <span>Câu tiếp theo</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </button>
                )}
              </div>
            </div>

            {/* Footnote below card */}
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] pl-2 pt-1">
              <span className="material-symbols-outlined text-sm">flag</span>
              <span>Chưa chắc chắn? Đánh dấu câu hỏi để xem lại trước khi nộp bài.</span>
            </div>
          </div>

          {/* Cột phải: Control Panel (Timer & Matrix) (4 / 12) */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-8">
            {/* Card 1: Thời gian còn lại (Dark Box) */}
            <div className="bg-[#1E2538] text-white rounded-2xl p-6 shadow-md space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="material-symbols-outlined text-base">schedule</span>
                <span>Thời gian còn lại</span>
              </div>

              <div className="font-mono text-4xl sm:text-5xl font-black text-white tracking-tight">
                {formatTimer(totalSecondsLeft)}
              </div>

              {/* Progress bar thời gian */}
              <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-400 rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(100, (1 - totalSecondsLeft / ((quizMeta.durationMinutes || 20) * 60)) * 100)}%`
                  }}
                />
              </div>

              <div className="text-[11px] text-slate-400">
                Bài thi tự động nộp khi hết giờ.
              </div>
            </div>

            {/* Card 2: Danh sách câu hỏi */}
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#0E1424]">Danh sách câu hỏi</h3>
                <span className="text-xs text-[#6E6E7A] font-mono">{totalQuestions} câu</span>
              </div>

              {/* Segmented Filter Control */}
              <div className="bg-[#F1F5F9] p-1 rounded-xl grid grid-cols-3 gap-1 text-xs text-center font-medium">
                <button
                  type="button"
                  onClick={() => setMatrixFilter('all')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                    matrixFilter === 'all' ? 'bg-white text-[#0E1424] font-bold shadow-2xs' : 'text-[#64748B] hover:text-slate-900'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('unanswered')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                    matrixFilter === 'unanswered' ? 'bg-white text-[#0E1424] font-bold shadow-2xs' : 'text-[#64748B] hover:text-slate-900'
                  }`}
                >
                  Chưa làm
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('flagged')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                    matrixFilter === 'flagged' ? 'bg-white text-[#0E1424] font-bold shadow-2xs' : 'text-[#64748B] hover:text-slate-900'
                  }`}
                >
                  Đánh dấu
                </button>
              </div>

              {/* Matrix Grid (5 cột) */}
              <div className="grid grid-cols-5 gap-2">
                {matrixQuestions.map((qNum) => {
                  const isCurrent = currentQuestionIdx === qNum;
                  const targetQ = serverQuestions[qNum - 1];
                  const qReview = targetQ ? reviewDetailsMap[targetQ.id] : null;
                  const isAnswered = Array.isArray(userAnswers[qNum]) ? userAnswers[qNum].length > 0 : Boolean(userAnswers[qNum]);
                  const isFlagged = flaggedQuestions.has(qNum);
                  const isCorrect = qReview ? qReview.isCorrect : false;

                  let btnClass = 'bg-[#F8FAFC] text-[#64748B] hover:bg-slate-100';

                  if (isReviewMode) {
                    btnClass = isCorrect
                      ? (isCurrent ? 'bg-emerald-600 text-white font-bold shadow-2xs' : 'bg-[#ECFDF5] text-[#059669] font-bold')
                      : (isCurrent ? 'bg-rose-600 text-white font-bold shadow-2xs' : 'bg-rose-50 text-rose-700 font-bold');
                  } else if (isCurrent) {
                    btnClass = 'bg-[#E5382E] text-white font-bold shadow-2xs';
                  } else if (isFlagged) {
                    btnClass = 'bg-[#FFFBEB] text-[#D97706] border border-amber-300 font-bold';
                  } else if (isAnswered) {
                    btnClass = 'bg-[#ECFDF5] text-[#059669] font-bold';
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setCurrentQuestionIdx(qNum)}
                      className={`h-9 rounded-lg font-mono text-xs transition-all cursor-pointer flex items-center justify-center ${btnClass}`}
                    >
                      {String(qNum).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="space-y-2 text-xs text-[#64748B] pt-4 border-t border-[#ECECF1]">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded bg-[#ECFDF5] border border-emerald-300 shrink-0" />
                  <span>Đã trả lời: {answeredCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded bg-[#F8FAFC] border border-[#ECECF1] shrink-0" />
                  <span>Chưa trả lời: {unansweredCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded bg-[#FFFBEB] border border-amber-300 shrink-0" />
                  <span>Đã đánh dấu: {flaggedCount}</span>
                </div>
                <div className="text-[11px] text-[#94A3B8] text-center pt-2">
                  Chọn số câu để chuyển nhanh.
                </div>
              </div>

              {/* Nộp bài thi button in sidebar */}
              {!isSubmitted && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsSubmitConfirmOpen(true)}
                    className="w-full py-3 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 font-bold text-xs text-[#0E1424] cursor-pointer transition-colors shadow-2xs"
                  >
                    Nộp bài thi ngay
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-auto py-8 text-xs text-[#94A3B8] flex items-center justify-between border-t border-[#ECECF1] mt-12">
          <div>BrainZone LMS</div>
          <div>Hệ thống khảo thí trực tuyến</div>
        </footer>
      </div>

      {/* ================= MODALS ================= */}
      {renderSubmitConfirmModal()}
      {renderVerdictModal()}
      {renderHistoryModal()}
    </div>
  );
}
