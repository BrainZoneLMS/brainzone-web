import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/quiz-room.css';
import { useAssessment } from '../../hooks';
import courseService from '../../api/course-service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mapping ID đề thi chuẩn hóa đã lưu trữ trong Assessment DB theo khóa học
const KNOWN_COURSE_QUIZZES = {
  'eee1af67-4db6-4f68-8571-e72da396fdf7': '1abecf1c-a51b-4644-9283-0806617f5353'
};

export default function QuizRoomPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawQuizId = searchParams.get('quizId');
  const courseId = searchParams.get('courseId') || searchParams.get('id') || '';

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

  // 1. Phân giải quizId thật: Nếu URL chưa có quizId mà có courseId, tự động tra cứu để tìm quizId thật từ khóa học
  useEffect(() => {
    let isMounted = true;
    if (rawQuizId && UUID_REGEX.test(rawQuizId)) {
      setResolvedQuizId(rawQuizId);
      return;
    }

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
          if (Array.isArray(chapters)) {
            const allQuizzes = chapters.flatMap((ch) => ch.quizzes || []);
            if (allQuizzes.length > 0) {
              foundQuiz = allQuizzes[0];
            }
          }

          let qId = foundQuiz?.id || foundQuiz?.quizId;
          if (!qId) {
            try {
              qId = localStorage.getItem(`quiz_course_${courseId}`);
              if (!qId && Array.isArray(chapters)) {
                for (const ch of chapters) {
                  const chId = ch.id || ch.chapterId;
                  const cached = localStorage.getItem(`quiz_chapter_${chId}`);
                  if (cached) {
                    qId = cached;
                    break;
                  }
                }
              }
            } catch (e) {}
          }
          if (!qId && KNOWN_COURSE_QUIZZES[courseId]) {
            qId = KNOWN_COURSE_QUIZZES[courseId];
          }

          if (isMounted) {
            if (qId) {
              setResolvedQuizId(qId);
              setSearchParams({ quizId: qId, courseId }, { replace: true });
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

    if (!rawQuizId && !courseId) {
      setQuizError('Không tìm thấy thông tin bài thi hoặc khóa học hợp lệ. Vui lòng quay lại đề cương khóa học để chọn bài thi.');
      setIsLoadingQuiz(false);
    }
  }, [rawQuizId, courseId, setSearchParams]);

  // 2. Tải thông tin tổng quan bài thi (overview) - CHƯA BẮT ĐẦU LÀM BÀI
  useEffect(() => {
    if (!resolvedQuizId) return;
    let isMounted = true;
    setIsLoadingQuiz(true);
    setQuizError(null);

    // API 1: GET /api/v1/quizzes/{id}/overview (UC-STU-07)
    fetchQuiz(resolvedQuizId)
      .then((overviewRes) => {
        if (!isMounted) return;
        const overview = overviewRes?.data || overviewRes;
        if (overview) {
          setQuizMeta({
            quizId: overview.quizId || resolvedQuizId,
            title: overview.title || 'Bài Kiểm Tra Khảo Thí',
            description: overview.description || '',
            passingScorePercent: Number(overview.passingScorePercent ?? 80),
            durationMinutes: Number(overview.durationMinutes ?? 20),
            totalQuestions: Number(overview.totalQuestions ?? 0),
            maxScore: Number(overview.maxScore ?? 0),
            maxRetakes: Number(overview.maxRetakes ?? 1),
            attemptsUsed: Number(overview.attemptsUsed ?? 0),
            remainingRetakes: Number(overview.remainingRetakes ?? 1),
            bestScore: Number(overview.bestScore ?? 0),
            hasPassed: Boolean(overview.hasPassed),
            canStart: overview.canStart !== false,
            activeAttemptId: overview.activeAttemptId || null
          });
          setTotalSecondsLeft(Number(overview.durationMinutes ?? 20) * 60);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('[QuizRoom] fetchQuiz overview error:', err);
          const msg = err.response?.data?.message || err.message || 'Không thể tải thông tin bài thi từ máy chủ Assessment Service.';
          setQuizError(msg);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingQuiz(false);
      });

    return () => {
      isMounted = false;
    };
  }, [resolvedQuizId, fetchQuiz]);

  // 3. Học viên chủ động bấm nút "Bắt Đầu Làm Bài" -> Gọi POST /api/v1/quizzes/{id}/start (UC-STU-07)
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
      const msg = err.response?.data?.message || err.message || 'Không thể bắt đầu phiên thi.';
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể bắt đầu', msg, 'error');
      }
    } finally {
      setIsStartingExam(false);
    }
  };

  // Load Attempt History khi mở Drawer (API: GET /api/v1/quizzes/{id}/attempts - UC-STU-08)
  useEffect(() => {
    if (!isHistoryDrawerOpen || !resolvedQuizId) return;
    let isMounted = true;
    setIsLoadingHistory(true);
    fetchAttemptsHistory(resolvedQuizId, { page: 0, size: 20 })
      .then((res) => {
        const payload = res?.data || res;
        const list = payload?.attempts || payload?.data?.attempts || (Array.isArray(payload) ? payload : []);
        if (isMounted && Array.isArray(list)) {
          setAttemptsHistory(list);
          const metaSource = payload?.data || payload;
          if (metaSource?.bestScore != null) {
            setQuizMeta((prev) => ({
              ...prev,
              bestScore: Number(metaSource.bestScore ?? prev.bestScore),
              hasPassed: Boolean(metaSource.hasPassed ?? prev.hasPassed),
              remainingRetakes: Number(metaSource.remainingRetakes ?? prev.remainingRetakes)
            }));
          }
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingHistory(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isHistoryDrawerOpen, resolvedQuizId, fetchAttemptsHistory]);

  // Đồng hồ đếm ngược & Tự động thu bài khi hết giờ (POST /api/v1/quizzes/attempts/{attemptId}/auto-submit)
  useEffect(() => {
    if (!isExamStarted || isSubmitted || isReviewMode) return;
    const timer = setInterval(() => {
      setTotalSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isExamStarted, isSubmitted, isReviewMode]);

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

      // Làm mới lịch sử các lần thi
      fetchAttemptsHistory(resolvedQuizId).catch(() => {});
      setIsVerdictModalOpen(true);
    } catch (err) {
      console.error('[QuizRoom] submitQuiz error:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi nộp bài', err.response?.data?.message || err.message, 'error');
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
    fetchAttemptsHistory
  ]);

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
        const revMap = {};
        const restoredAnswers = {};

        payload.reviewDetails.forEach((rev) => {
          const sq = serverQuestions.find((q) => q.id === rev.questionId);
          let correctKeys = [];
          let selectedKeys = [];

          if (sq) {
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
          maxScore: Number(payload.maxScore ?? totalQuestions),
          accuracy: Number(payload.scorePercent ?? 0),
          passed: Boolean(payload.passed),
          timeSpent: 'Đã hoàn thành',
          attemptNumber: payload.attemptNumber
        });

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

  // ================= TRẠNG THÁI TẢI & LỖI =================
  if (isLoadingQuiz) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-white border border-[#ECECF1] shadow-md flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-3xl text-[#E5382E] animate-spin">progress_activity</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#0E1424]">Đang Tải Thông Tin Bài Thi</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1.5 max-w-md">
          Đang kết nối hệ thống Assessment Service để nạp dữ liệu khảo thí...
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
        {/* Top Header */}
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs">
          <div className="wrap min-h-20 py-3 flex items-center justify-between gap-5">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <Link
                to={courseId ? `/learn-player?courseId=${courseId}` : '/learn-player'}
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#F8FAFC] hover:bg-slate-200 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0 border border-[#ECECF1] shadow-xs"
                title="Quay lại lớp học"
              >
                <span className="material-symbols-outlined text-xl sm:text-2xl">arrow_back</span>
              </Link>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="badge badge-red font-mono text-[11px] sm:text-xs px-2.5 py-0.5">BÀI THI CHÍNH THỨC</span>
                  <span className="badge badge-navy font-mono text-[11px] sm:text-xs px-2.5 py-0.5">TIÊU CHUẨN ĐỖ: ≥ {quizMeta.passingScorePercent}%</span>
                  <span className="badge badge-green font-mono text-[11px] sm:text-xs px-2.5 py-0.5 hidden sm:inline">LƯỢT LÀM {quizMeta.attemptsUsed}/{quizMeta.maxRetakes}</span>
                </div>
                <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-[#0E1424] truncate tracking-tight">
                  {quizMeta.title || 'Bài Kiểm Tra Khảo Thí'}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsHistoryDrawerOpen(true)}
              className="px-4 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#0E1424] flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-base text-slate-500">history</span>
              <span className="hidden sm:inline">Lịch Sử Thi</span>
            </button>
          </div>
        </header>

        {/* Main Content: Overview Card */}
        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12 w-full flex flex-col justify-center">
          <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-12 shadow-sm space-y-8 animate-pop-in">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center shrink-0 border border-[#FBD8D6]">
                <span className="material-symbols-outlined text-3xl sm:text-4xl">quiz</span>
              </div>
              <div className="space-y-2 min-w-0">
                <span className="badge badge-red font-mono text-xs px-3 py-1">
                  ĐÁNH GIÁ NĂNG LỰC HỌC VIÊN
                </span>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#0E1424] leading-tight">
                  {quizMeta.title || 'Bài Kiểm Tra Khảo Thí'}
                </h2>
                <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
                  {quizMeta.description || 'Bài kiểm tra trắc nghiệm chuẩn hóa nhằm đánh giá mức độ tiếp thu và năng lực vận dụng kiến thức khóa học.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 sm:p-6 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] font-mono text-center">
              <div className="p-3 bg-white rounded-xl border border-[#ECECF1] shadow-2xs">
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">THỜI GIAN</div>
                <div className="text-xl sm:text-2xl font-black text-[#0E1424] mt-1">
                  {quizMeta.durationMinutes} <span className="text-xs font-normal">phút</span>
                </div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ECECF1] shadow-2xs">
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">SỐ CÂU HỎI</div>
                <div className="text-xl sm:text-2xl font-black text-[#0E1424] mt-1">
                  {quizMeta.totalQuestions} <span className="text-xs font-normal">câu</span>
                </div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ECECF1] shadow-2xs">
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">CHUẨN ĐẠT</div>
                <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                  ≥ {quizMeta.passingScorePercent}%
                </div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ECECF1] shadow-2xs">
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">LƯỢT CÒN LẠI</div>
                <div className="text-xl sm:text-2xl font-black text-[#E5382E] mt-1">
                  {quizMeta.remainingRetakes} / {quizMeta.maxRetakes}
                </div>
              </div>
            </div>

            {quizMeta.attemptsUsed > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 text-blue-950 flex items-center justify-between flex-wrap gap-3 text-xs sm:text-sm font-medium">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-2xl text-blue-700">stars</span>
                  <div>
                    <span>Bạn đã thi <strong>{quizMeta.attemptsUsed}</strong> lần • Điểm cao nhất ghi nhận: <strong>{quizMeta.bestScore} điểm</strong> </span>
                    <span className={`font-bold ml-1 ${quizMeta.hasPassed ? 'text-emerald-700' : 'text-amber-800'}`}>
                      ({quizMeta.hasPassed ? 'ĐÃ ĐẠT TIÊU CHUẨN' : 'CHƯA ĐẠT'})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHistoryDrawerOpen(true)}
                  className="font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  Xem chi tiết lịch sử →
                </button>
              </div>
            )}

            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border border-amber-200 text-amber-950 space-y-2 text-xs sm:text-sm">
              <div className="font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-700 text-lg">info</span>
                <span>Lưu ý quan trọng trước khi bắt đầu:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs leading-relaxed">
                <li>Bộ đề thi được xáo trộn ngẫu nhiên bằng thuật toán Fisher-Yates theo từng phiên thi.</li>
                <li>Hệ thống lưu nháp đáp án của bạn theo thời gian thực (Real-time Draft Saving).</li>
                <li>Đồng hồ đếm ngược server-side sẽ tự động thu bài khi hết giờ (Auto-submit).</li>
                <li>Kết quả cuối cùng sẽ lấy điểm số cao nhất giữa các lần thi để cấp chứng chỉ.</li>
              </ul>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
              <Link
                to={courseId ? `/learn-player?courseId=${courseId}` : '/learn-player'}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-bold text-[#6E6E7A] hover:bg-slate-50 text-center cursor-pointer"
              >
                Quay Lại Lớp Học
              </Link>
              <button
                type="button"
                onClick={handleStartExam}
                disabled={isStartingExam || (!quizMeta.canStart && !quizMeta.activeAttemptId && quizMeta.remainingRetakes <= 0)}
                className={`tactile-btn flex-1 w-full py-4 rounded-2xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  !quizMeta.canStart && !quizMeta.activeAttemptId && quizMeta.remainingRetakes <= 0
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-[#E5382E] hover:bg-[#CC2E25] text-white'
                }`}
              >
                {isStartingExam ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                    <span>Đang Khởi Tạo Đề Thi...</span>
                  </>
                ) : quizMeta.activeAttemptId ? (
                  <>
                    <span className="material-symbols-outlined text-xl">play_arrow</span>
                    <span>Tiếp Tục Bài Thi Đang Làm</span>
                  </>
                ) : !quizMeta.canStart && quizMeta.remainingRetakes <= 0 ? (
                  <span>Đã Hết Lượt Làm Bài</span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-xl">play_arrow</span>
                    <span>Bắt Đầu Làm Bài Ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </main>

        {/* History Drawer */}
        {isHistoryDrawerOpen && (
          <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl p-8 sm:p-10 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
              <div className="flex items-start justify-between pb-5 border-b border-[#ECECF1]">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] text-[#0E1424] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl">history</span>
                  </div>
                  <div>
                    <h2 className="font-extrabold text-lg sm:text-xl text-[#0E1424]">Lịch Sử Các Lần Làm Bài</h2>
                    <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">
                      Kết quả công nhận theo lần điểm cao nhất • Chuẩn đạt ≥ {quizMeta.passingScorePercent || 80}%
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHistoryDrawerOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-2 rounded-xl cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl sm:text-2xl">close</span>
                </button>
              </div>

              <div className="space-y-4">
                {isLoadingHistory ? (
                  <div className="py-8 text-center text-xs text-[#6E6E7A] flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined animate-spin text-lg text-[#E5382E]">progress_activity</span>
                    <span>Đang tải lịch sử các lần thi...</span>
                  </div>
                ) : attemptsHistory.length > 0 ? (
                  attemptsHistory.map((att, idx) => {
                    const isPassed = att.passed ?? (att.scorePercent >= (quizMeta.passingScorePercent || 80));
                    const isTimedOut = att.status === 'TIMED_OUT';
                    return (
                      <div
                        key={att.attemptId || idx}
                        className={`rounded-2xl border p-5 sm:p-6 space-y-3 transition-colors ${
                          isPassed ? 'border-emerald-200 bg-emerald-50/20' : 'border-[#ECECF1] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-[#0E1424]">
                              Lần làm bài {String(att.attemptNumber || idx + 1).padStart(2, '0')}
                            </span>
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {isPassed ? 'Đạt yêu cầu' : 'Chưa đạt'}
                            </span>
                            {isTimedOut && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Hết giờ
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono text-slate-500">
                            {att.submittedAt ? new Date(att.submittedAt).toLocaleString('vi-VN') : 'Gần đây'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className={`font-mono text-2xl font-black ${isPassed ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {att.totalScore ?? att.score ?? 0} / {att.maxScore ?? quizMeta.maxScore ?? 10} ({att.scorePercent ?? 0}%)
                          </div>
                          <button
                            type="button"
                            onClick={() => handleViewAttemptReview(att.attemptId)}
                            className="tactile-btn px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-sm">visibility</span>
                            <span>Xem Lời Giải</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center text-[#6E6E7A] space-y-2">
                    <span className="material-symbols-outlined text-4xl text-slate-300">history_toggle_off</span>
                    <div className="font-semibold text-sm text-[#0E1424]">Chưa có lịch sử làm bài</div>
                    <p className="text-xs text-[#6E6E7A]">Bạn chưa hoàn thành lượt thi nào cho bài kiểm tra này.</p>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4 border-t border-[#ECECF1]">
                <button
                  type="button"
                  onClick={() => setIsHistoryDrawerOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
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
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs">
        <div className="wrap min-h-20 py-3 flex items-center justify-between gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <Link
              to={courseId ? `/learn-player?courseId=${courseId}` : '/learn-player'}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#F8FAFC] hover:bg-slate-200 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0 border border-[#ECECF1] shadow-xs"
              title="Thoát bài thi"
            >
              <span className="material-symbols-outlined text-xl sm:text-2xl">arrow_back</span>
            </Link>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-red font-mono text-[11px] sm:text-xs px-2.5 py-0.5">BÀI THI CHÍNH THỨC</span>
                <span className="badge badge-navy font-mono text-[11px] sm:text-xs px-2.5 py-0.5">TIÊU CHUẨN ĐỖ: ≥ {quizMeta.passingScorePercent}%</span>
                <span className="badge badge-green font-mono text-[11px] sm:text-xs px-2.5 py-0.5 hidden sm:inline">LƯỢT LÀM {quizMeta.attemptsUsed}/{quizMeta.maxRetakes}</span>
              </div>
              <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-[#0E1424] truncate tracking-tight">
                {quizMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
            <div className="bg-[#FDECEB] border border-[#FBD8D6] px-4 sm:px-5 py-2.5 rounded-2xl flex items-center gap-2 sm:gap-2.5 shadow-xs">
              <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E]">timer</span>
              <span className="text-xs font-semibold text-[#6E6E7A] hidden md:inline">Thời gian:</span>
              <span className="font-mono text-sm sm:text-base font-black text-[#E5382E] tracking-tight">
                {formatTimer(totalSecondsLeft)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryDrawerOpen(true)}
              className="tactile-btn px-3.5 sm:px-4 py-2.5 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-base sm:text-lg text-blue-600">history</span>
              <span className="hidden sm:inline">Lịch Sử</span>
            </button>

            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setIsSubmitConfirmOpen(true)}
                className="tactile-btn px-5 sm:px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all"
              >
                Nộp Bài Thi
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1640px] mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-10 w-full flex flex-col gap-6">
        {/* Review Mode Banner */}
        {isReviewMode && (
          <div className="p-4 sm:p-5 bg-blue-50 border border-blue-200 rounded-2xl text-xs sm:text-sm text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-blue-200 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-blue-600 text-2xl">fact_check</span>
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
                className="tactile-btn px-4 py-2.5 bg-white rounded-xl border border-blue-200 font-bold text-xs sm:text-sm text-blue-700 hover:bg-blue-100/60 cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-base">fact_check</span>
                <span>Xem Bảng Điểm</span>
              </button>
              <Link
                to="/student-dashboard"
                className="tactile-btn px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-base">dashboard</span>
                <span>Về Dashboard</span>
              </Link>
            </div>
          </div>
        )}

        <div className="w-full flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
          {/* Left Column: Question & Options (65%) */}
          <div className="w-full lg:w-2/3">
            <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-sm space-y-8">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#E5382E] bg-[#FDECEB] px-3.5 py-1.5 rounded-xl border border-[#FBD8D6]">
                    CÂU HỎI {String(currentQuestionIdx).padStart(2, '0')} / {totalQuestions}
                  </span>
                  {currentQ.questionType && (
                    <span className="text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-[#475467] border border-slate-200">
                      {currentQ.questionType === 'MULTIPLE_CHOICE'
                        ? 'NHIỀU ĐÁP ÁN (Chọn tất cả đáp án đúng)'
                        : currentQ.questionType === 'TRUE_FALSE'
                        ? 'ĐÚNG / SAI'
                        : 'MỘT ĐÁP ÁN'}
                    </span>
                  )}
                  {currentQ.points != null && (
                    <span className="text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                      {Number(currentQ.points).toFixed(2)} điểm
                    </span>
                  )}
                  {isReviewMode && currentQ.scoreEarned != null && (
                    <span className={`text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg border ${
                      currentQ.isCorrect
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                      {currentQ.isCorrect ? `+${Number(currentQ.scoreEarned).toFixed(2)} ĐIỂM (CHÍNH XÁC)` : `0 / ${Number(currentQ.points).toFixed(2)} ĐIỂM (SAI)`}
                    </span>
                  )}
                </div>

                {!isReviewMode && (
                  <label className="flex items-center gap-2 text-xs sm:text-sm text-[#6E6E7A] hover:text-[#17171C] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={flaggedQuestions.has(currentQuestionIdx)}
                      onChange={handleToggleFlag}
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="font-semibold">Đánh dấu cắm cờ xem lại</span>
                  </label>
                )}
              </div>

              <div className="space-y-4">
                <h2 className="text-base sm:text-lg lg:text-xl font-bold text-[#0E1424] leading-relaxed">
                  {currentQ.title}
                </h2>

                {currentQ.code && (
                  <div className="p-4 sm:p-5 bg-[#0E1424] text-slate-200 rounded-2xl font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto shadow-inner">
                    <pre className="font-mono">{currentQ.code}</pre>
                  </div>
                )}
              </div>

              {/* Options */}
              <div className="space-y-3.5 text-xs sm:text-sm font-medium">
                {currentQ.options.map((opt) => {
                  const isMultiple = currentQ.questionType === 'MULTIPLE_CHOICE';
                  const isSelected = isMultiple
                    ? Array.isArray(userAnswers[currentQuestionIdx]) && userAnswers[currentQuestionIdx].includes(opt.key)
                    : userAnswers[currentQuestionIdx] === opt.key;

                  const isCorrect = currentQ.correctKeys && currentQ.correctKeys.length > 0
                    ? currentQ.correctKeys.includes(opt.key)
                    : opt.key === currentQ.correct;

                  let optionClass = 'bg-[#F8FAFC] border-[#ECECF1] hover:border-slate-300 text-[#17171C]';

                  if (isReviewMode) {
                    if (isCorrect) {
                      optionClass = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-bold';
                    } else if (isSelected && !isCorrect) {
                      optionClass = 'bg-rose-50 border-2 border-rose-500 text-rose-950 line-through';
                    }
                  } else if (isSelected) {
                    optionClass = 'bg-[#FDECEB] border-2 border-[#E5382E] text-[#E5382E] font-bold shadow-xs';
                  }

                  return (
                    <div
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${optionClass}`}
                    >
                      <span className={`w-8 h-8 ${isMultiple ? 'rounded-lg' : 'rounded-xl'} font-mono font-bold flex items-center justify-center shrink-0 border border-current`}>
                        {opt.key}
                      </span>
                      <span className="flex-1 leading-relaxed">{opt.text}</span>
                      {isReviewMode && isCorrect && (
                        <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                      )}
                      {isReviewMode && isSelected && !isCorrect && (
                        <span className="material-symbols-outlined text-rose-500 text-xl">cancel</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Explanation in Review Mode */}
              {isReviewMode && (
                <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs sm:text-sm text-emerald-950 space-y-2.5 animate-pop-in">
                  <div className="font-bold text-sm sm:text-base flex items-center gap-2 text-emerald-800">
                    <span className="material-symbols-outlined text-lg sm:text-xl">lightbulb</span>
                    <span>Giải Thích Đáp Án Chi Tiết</span>
                  </div>
                  <p className="leading-relaxed text-[#3F3F49] text-xs sm:text-sm">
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
                  className="tactile-btn px-5 py-2.5 rounded-2xl border border-[#ECECF1] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-base sm:text-lg">arrow_back</span>
                  <span>Câu Trước</span>
                </button>
                <button
                  type="button"
                  disabled={currentQuestionIdx === totalQuestions}
                  onClick={() => setCurrentQuestionIdx(prev => Math.min(totalQuestions, prev + 1))}
                  className="tactile-btn px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] disabled:opacity-40 text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Câu Kế Tiếp</span>
                  <span className="material-symbols-outlined text-base sm:text-lg">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Question Jump Matrix & Filter (35%) */}
          <div className="w-full lg:w-1/3 lg:sticky lg:top-24 self-start">
            <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-sm space-y-5 max-h-[calc(100vh-7.5rem)] overflow-y-auto custom-scrollbar">
              <div className="bg-[#FDECEB] border border-[#FBD8D6] p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-xl sm:text-2xl">timer</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0E1424]">Thời Gian Còn Lại</div>
                    <div className="text-[11px] text-[#6E6E7A]">Tự động nộp khi hết giờ</div>
                  </div>
                </div>
                <span className="font-mono text-xl sm:text-2xl font-black text-[#E5382E] tracking-tight">
                  {formatTimer(totalSecondsLeft)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-[#0E1424]">
                  Ma Trận Câu Hỏi ({totalQuestions} Câu)
                </h3>
                <span className="font-mono text-[11px] sm:text-xs text-[#E5382E] font-bold px-2.5 py-1 bg-[#FDECEB] rounded-lg">
                  {answeredCount} / {totalQuestions} ĐÃ LÀM
                </span>
              </div>

              {/* Filter pills */}
              <div className="flex items-center gap-2 pt-1 overflow-x-auto text-xs">
                <button
                  type="button"
                  onClick={() => setMatrixFilter('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
                    matrixFilter === 'all' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Tất cả ({totalQuestions})
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('unanswered')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                    matrixFilter === 'unanswered' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Chưa làm ({unansweredCount})
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('flagged')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                    matrixFilter === 'flagged' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Cắm cờ ({flaggedCount})
                </button>
              </div>

              {/* Jump Buttons Grid */}
              <div className="grid grid-cols-5 gap-2.5 pt-2">
                {matrixQuestions.map((qNum) => {
                  const isCurrent = currentQuestionIdx === qNum;
                  const targetQ = serverQuestions[qNum - 1];
                  const qReview = targetQ ? reviewDetailsMap[targetQ.id] : null;
                  const isAnswered = Array.isArray(userAnswers[qNum]) ? userAnswers[qNum].length > 0 : Boolean(userAnswers[qNum]);
                  const isFlagged = flaggedQuestions.has(qNum);
                  const isCorrect = qReview ? qReview.isCorrect : false;

                  let btnClass = 'bg-[#F8FAFC] border-[#ECECF1] text-[#6E6E7A] hover:bg-slate-100';

                  if (isReviewMode) {
                    btnClass = isCorrect
                      ? (isCurrent ? 'bg-emerald-600 text-white ring-2 ring-emerald-300 font-bold' : 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold')
                      : (isCurrent ? 'bg-rose-600 text-white ring-2 ring-rose-300 font-bold' : 'bg-rose-50 text-rose-800 border-rose-300 font-bold');
                  } else if (isCurrent) {
                    btnClass = 'bg-[#FDECEB] border-2 border-[#E5382E] text-[#E5382E] font-bold';
                  } else if (isFlagged) {
                    btnClass = 'bg-amber-400 text-white font-bold';
                  } else if (isAnswered) {
                    btnClass = 'bg-[#E5382E] text-white font-bold';
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setCurrentQuestionIdx(qNum)}
                      className={`h-11 rounded-xl font-mono text-xs font-bold border transition-all cursor-pointer flex items-center justify-center ${btnClass}`}
                    >
                      {String(qNum).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* Submit Button in Matrix Panel */}
              {!isSubmitted && (
                <div className="pt-3 border-t border-[#ECECF1]">
                  <button
                    type="button"
                    onClick={() => setIsSubmitConfirmOpen(true)}
                    className="tactile-btn w-full py-3.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all"
                  >
                    Nộp Bài Khảo Thí
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ================= MODAL: SUBMIT CONFIRMATION ================= */}
      {isSubmitConfirmOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-6 animate-pop-in text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto shadow-xs">
              <span className="material-symbols-outlined text-3xl">send</span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-extrabold text-[#0E1424]">Xác Nhận Nộp Bài Thi Sát Hạch?</h3>
              <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
                Sau khi nộp bài, hệ thống sẽ chấm điểm tự động và khóa bài làm. Bạn có thể xem lại lời giải chi tiết ngay sau đó.
              </p>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 font-mono text-xs">
              <div>
                <div className="text-[11px] text-[#6E6E7A]">ĐÃ TRẢ LỜI</div>
                <div className="text-base font-bold text-[#E5382E] mt-0.5">{answeredCount} Câu</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">CHƯA LÀM</div>
                <div className="text-base font-bold text-[#0E1424] mt-0.5">{unansweredCount} Câu</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">CẮM CỜ</div>
                <div className="text-base font-bold text-amber-600 mt-0.5">{flaggedCount} Câu</div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSubmitConfirmOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-bold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
              >
                Quay Lại Làm Tiếp
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="tactile-btn flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer"
              >
                Xác Nhận Nộp Bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: INSTANT GRADING VERDICT ================= */}
      {isVerdictModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className={`bg-white rounded-3xl border-2 ${verdictStats.passed ? 'border-emerald-400' : 'border-rose-400'} shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-5 animate-pop-in text-center relative`}>
            <button
              type="button"
              onClick={() => setIsVerdictModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${verdictStats.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'}`}>
              <span className="material-symbols-outlined text-4xl">
                {verdictStats.passed ? 'verified' : 'cancel'}
              </span>
            </div>

            <div className="space-y-1.5">
              <span className={`badge font-mono text-[11px] px-3 py-0.5 ${verdictStats.passed ? 'badge-green' : 'badge-red'}`}>
                KẾT QUẢ: {verdictStats.passed ? `ĐẠT YÊU CẦU (PASS ≥ ${quizMeta.passingScorePercent || 80}%)` : `CHƯA ĐẠT (FAIL < ${quizMeta.passingScorePercent || 80}%)`}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">
                {verdictStats.passed ? 'Chúc Mừng Bạn Đã Vượt Qua Kỳ Thi!' : 'Rất Tiếc, Bạn Chưa Đạt Chuẩn!'}
              </h2>
              {verdictStats.isAutoSubmitted && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 font-medium">
                  ⚠️ <strong>Hết giờ làm bài:</strong> Hệ thống đã tự động thu bài và tính điểm cho các câu bạn đã trả lời.
                </div>
              )}
              <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
                Hệ thống đã chấm điểm tự động tức thì theo tiêu chuẩn khảo thí BrainZone LMS.
              </p>
            </div>

            <div className="p-5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 font-mono">
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">ĐIỂM SỐ</div>
                <div className="text-xl sm:text-2xl font-black text-[#E5382E] mt-1.5">
                  {verdictStats.score} / {verdictStats.maxScore || totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">TỶ LỆ ĐÚNG</div>
                <div className={`text-xl sm:text-2xl font-black mt-1.5 ${verdictStats.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {verdictStats.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">LẦN THI</div>
                <div className="text-xl sm:text-2xl font-black text-[#0E1424] mt-1.5">
                  #{verdictStats.attemptNumber || 1}
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200 text-xs text-amber-950 font-medium text-left leading-relaxed">
              💡 <strong>Điểm số cao nhất được lưu:</strong> {verdictStats.bestScore !== undefined ? verdictStats.bestScore : verdictStats.score} / {verdictStats.maxScore || totalQuestions}
              {verdictStats.isBestScoreUpdated ? ' (Kỷ lục mới! 🌟)' : ''} • Lượt thi còn lại: {quizMeta.remainingRetakes} lượt.
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleRetakeExam}
                disabled={quizMeta.remainingRetakes <= 0 && !quizMeta.canStart}
                className={`w-full sm:flex-1 py-3 rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-bold ${
                  quizMeta.remainingRetakes <= 0 && !quizMeta.canStart
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-white hover:bg-slate-50 text-[#0E1424] cursor-pointer'
                }`}
              >
                Làm Lại Bài Thi {quizMeta.remainingRetakes > 0 ? `(${quizMeta.remainingRetakes} lượt)` : '(Hết lượt)'}
              </button>
              {verdictStats.passed ? (
                <Link
                  to={verdictStats.certificateUuid ? `/certificate-verify?cert=${encodeURIComponent(verdictStats.certificateUuid)}` : `/student-dashboard`}
                  className="tactile-btn w-full sm:flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">workspace_premium</span>
                  <span>{verdictStats.certificateUuid ? 'Nhận Chứng Chỉ' : 'Về Trang Học Viên'}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsVerdictModalOpen(false);
                    setIsReviewMode(true);
                  }}
                  className="tactile-btn w-full sm:flex-1 py-3 rounded-2xl bg-[#0E1424] hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">fact_check</span>
                  <span>Xem Chi Tiết Bài Làm</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-[#ECECF1]/70">
              <button
                type="button"
                onClick={() => {
                  setIsVerdictModalOpen(false);
                  setIsReviewMode(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#E5382E] hover:underline cursor-pointer"
              >
                <span>Xem chi tiết đáp án &amp; lời giải</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DRAWER: ATTEMPT HISTORY ================= */}
      {isHistoryDrawerOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl p-8 sm:p-10 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-start justify-between pb-5 border-b border-[#ECECF1]">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] text-[#0E1424] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">history</span>
                </div>
                <div>
                  <h2 className="font-extrabold text-lg sm:text-xl text-[#0E1424]">Lịch Sử Các Lần Làm Bài</h2>
                  <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">
                    Kết quả công nhận theo lần điểm cao nhất • Chuẩn đạt ≥ {quizMeta.passingScorePercent || 80}%
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-xl cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl sm:text-2xl">close</span>
              </button>
            </div>

            <div className="space-y-4">
              {isLoadingHistory ? (
                <div className="py-8 text-center text-xs text-[#6E6E7A] flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined animate-spin text-lg text-[#E5382E]">progress_activity</span>
                  <span>Đang tải lịch sử các lần thi...</span>
                </div>
              ) : attemptsHistory.length > 0 ? (
                attemptsHistory.map((att, idx) => {
                  const isPassed = att.passed ?? (att.scorePercent >= (quizMeta.passingScorePercent || 80));
                  const isTimedOut = att.status === 'TIMED_OUT';
                  return (
                    <div
                      key={att.attemptId || idx}
                      className={`rounded-2xl border p-5 sm:p-6 space-y-3 transition-colors ${
                        isPassed ? 'border-emerald-200 bg-emerald-50/20' : 'border-[#ECECF1] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base text-[#0E1424]">
                            Lần làm bài {String(att.attemptNumber || idx + 1).padStart(2, '0')}
                          </span>
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {isPassed ? 'Đạt yêu cầu' : 'Chưa đạt'}
                          </span>
                          {isTimedOut && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                              Hết giờ
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono text-slate-500">
                          {att.submittedAt ? new Date(att.submittedAt).toLocaleString('vi-VN') : 'Gần đây'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className={`font-mono text-2xl font-black ${isPassed ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {att.totalScore ?? att.score ?? 0} / {att.maxScore ?? totalQuestions} ({att.scorePercent ?? 0}%)
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewAttemptReview(att.attemptId)}
                          className="tactile-btn px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-sm">visibility</span>
                          <span>Xem Lời Giải</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-[#6E6E7A] space-y-2">
                  <span className="material-symbols-outlined text-4xl text-slate-300">history_toggle_off</span>
                  <div className="font-semibold text-sm text-[#0E1424]">Chưa có lịch sử làm bài</div>
                  <p className="text-xs text-[#6E6E7A]">Bạn chưa hoàn thành lượt thi nào cho bài kiểm tra này.</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-[#ECECF1]">
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
