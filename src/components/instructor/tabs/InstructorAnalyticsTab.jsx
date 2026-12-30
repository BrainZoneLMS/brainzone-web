import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import InstructorPerformanceChart from '../charts/InstructorPerformanceChart';
import courseService from '../../../api/course-service';
import assessmentService from '../../../api/assessment-service';
import communityService from '../../../api/community-service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function InstructorAnalyticsTab({
  currentCourse,
  courseData,
  instructorCourses = [],
  handleSelectCourse,
  questionBank = [],
  analyticsRange = '30d',
  setAnalyticsRange,
  setActiveTab,
  addToast
}) {
  const [customStartDate, setCustomStartDate] = useState('2026-10-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-20');
  const [activeSubTab, setActiveSubTab] = useState('overview'); // 'overview' | 'question_analysis'
  const [questionFilter, setQuestionFilter] = useState('all'); // 'all' | 'hard' | 'passed' | 'idle'
  const [questionSearch, setQuestionSearch] = useState('');

  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [courseMeta, setCourseMeta] = useState(null);
  const [reviewsSummary, setReviewsSummary] = useState(null);
  const [moduleStats, setModuleStats] = useState([]);
  const [scoreDistribution, setScoreDistribution] = useState(null);
  const [questionAnalyticsRows, setQuestionAnalyticsRows] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const requestSeqRef = useRef(0);
  const courseId = currentCourse?.id && currentCourse.id !== 'NONE' ? currentCourse.id : null;

  const fetchRealAnalytics = useCallback(async () => {
    if (!courseId || !UUID_REGEX.test(String(courseId))) {
      setCourseMeta(null);
      setReviewsSummary(null);
      setModuleStats([]);
      setScoreDistribution(null);
      setQuestionAnalyticsRows([]);
      return;
    }

    const reqId = ++requestSeqRef.current;
    setIsLoadingAnalytics(true);

    try {
      const [courseDetailRes, reviewsRes, banksRes] = await Promise.all([
        courseService.getInstructorCourseById(courseId).catch(() =>
          courseService.getCourseById(courseId).catch(() => null)
        ),
        communityService.getCourseReviewsSummary(courseId).catch(() => null),
        assessmentService.getQuestionBanks().catch(() => null)
      ]);

      if (reqId !== requestSeqRef.current) return;

      const freshCourse = courseDetailRes?.data || courseDetailRes || null;
      setCourseMeta(freshCourse);

      const revData = reviewsRes?.data || reviewsRes || null;
      setReviewsSummary(revData);

      const bankPage = banksRes?.data || banksRes;
      const banksList = bankPage?.data || bankPage?.content || (Array.isArray(bankPage) ? bankPage : []);
      const bankQuestionsById = new Map();

      if (Array.isArray(banksList) && banksList.length > 0) {
        const bankDetails = await Promise.all(
          banksList
            .filter((b) => b?.id && UUID_REGEX.test(String(b.id)))
            .map((b) =>
              assessmentService.getQuestionBankDetail(b.id)
                .then((dRes) => ({ bank: b, detail: dRes?.data || dRes }))
                .catch(() => null)
            )
        );
        if (reqId !== requestSeqRef.current) return;

        bankDetails.forEach((entry) => {
          if (!entry?.detail?.questions) return;
          entry.detail.questions.forEach((q) => {
            if (!q?.id) return;
            bankQuestionsById.set(q.id, {
              id: q.id,
              code: `Q-${String(q.id).slice(0, 6).toUpperCase()}`,
              bankName: entry.bank?.name || 'Ngân hàng đề thi',
              content: q.questionText || q.content || 'Câu hỏi trắc nghiệm',
              questionType: q.questionType || 'SINGLE_CHOICE',
              defaultPoints: q.defaultPoints ?? 1.0
            });
          });
        });
      }

      (questionBank || []).forEach((q) => {
        if (q?.id && !bankQuestionsById.has(q.id)) {
          bankQuestionsById.set(q.id, {
            id: q.id,
            code: q.code || `Q-${String(q.id).slice(0, 6).toUpperCase()}`,
            bankName: q.module || 'Ngân hàng đề thi',
            content: q.content || q.questionText || q.text || 'Câu hỏi trắc nghiệm',
            questionType: q.type || q.questionType || 'SINGLE_CHOICE',
            defaultPoints: q.defaultPoints ?? 1.0
          });
        }
      });

      const rawChapters = freshCourse?.chapters || freshCourse?.modules || courseData?.modules || [];
      const effectiveModules = Array.isArray(rawChapters) ? rawChapters : [];

      const stateModulesByChapterId = new Map();
      (courseData?.modules || []).forEach((m) => {
        const chId = m.chapterId || m.id;
        if (chId) stateModulesByChapterId.set(chId, m);
      });

      const resolvedModules = await Promise.all(
        effectiveModules.map(async (m, idx) => {
          const chId = m.chapterId || m.id || `mod-${idx + 1}`;
          const stateMod = stateModulesByChapterId.get(chId);
          const lessonsCount = Array.isArray(m.lessons)
            ? m.lessons.length
            : (Array.isArray(stateMod?.lessons) ? stateMod.lessons.length : 0);

          let quizId =
            stateMod?.quiz?.id ||
            stateMod?.quiz?.quizId ||
            m.quiz?.id ||
            m.quiz?.quizId ||
            m.quizId ||
            (Array.isArray(m.quizzes) && (m.quizzes[0]?.id || m.quizzes[0]?.quizId)) ||
            null;

          let quizTitle =
            stateMod?.quiz?.title ||
            m.quiz?.title ||
            (Array.isArray(m.quizzes) && m.quizzes[0]?.title) ||
            null;

          if ((!quizId || !UUID_REGEX.test(String(quizId))) && UUID_REGEX.test(String(chId))) {
            try {
              const qRes = await courseService.getChapterQuizzes(chId);
              const qList = Array.isArray(qRes) ? qRes : (qRes?.quizzes || qRes?.data || []);
              if (Array.isArray(qList) && qList.length > 0) {
                const chosen = qList[0];
                quizId = chosen?.id || chosen?.quizId || chosen?.quiz_id || chosen?.quizz_id || null;
                quizTitle = quizTitle || chosen?.title || null;
              }
            } catch {
              // ignore if chapter has no quiz
            }
          }

          if ((!quizId || !UUID_REGEX.test(String(quizId))) && UUID_REGEX.test(String(chId))) {
            try {
              const cached = localStorage.getItem(`quiz_chapter_${chId}`);
              if (cached && UUID_REGEX.test(cached)) {
                quizId = cached;
              }
            } catch {
              // ignore
            }
          }

          const validQuizId = quizId && UUID_REGEX.test(String(quizId)) ? String(quizId) : null;

          return {
            moduleId: chId,
            title: m.title || stateMod?.title || `Chương ${idx + 1}`,
            lessonsCount,
            quizId: validQuizId,
            quizTitle
          };
        })
      );

      if (reqId !== requestSeqRef.current) return;

      const uniqueQuizIds = Array.from(
        new Set(resolvedModules.map((m) => m.quizId).filter(Boolean))
      );

      const quizAnalyticsMap = new Map();
      const quizQuestionsMap = new Map();

      await Promise.all(
        uniqueQuizIds.map(async (qId) => {
          const [anRes, detailRes] = await Promise.all([
            assessmentService.getQuizAnalytics(qId).catch(() => null),
            assessmentService.getInstructorQuizDetail(qId).catch(() => null)
          ]);

          const anData = anRes?.data?.data || anRes?.data || anRes;
          if (anData && typeof anData === 'object') {
            quizAnalyticsMap.set(qId, anData);
          }

          const detailData = detailRes?.data?.data || detailRes?.data || detailRes;
          if (detailData && typeof detailData === 'object') {
            quizQuestionsMap.set(qId, detailData);
            if (Array.isArray(detailData.questions)) {
              detailData.questions.forEach((dq) => {
                const qKey = dq.questionId || dq.id;
                if (qKey && !bankQuestionsById.has(qKey)) {
                  bankQuestionsById.set(qKey, {
                    id: qKey,
                    code: `Q-${String(qKey).slice(0, 6).toUpperCase()}`,
                    bankName: detailData.title || 'Bài kiểm tra',
                    content: dq.questionText || 'Câu hỏi trắc nghiệm',
                    questionType: dq.questionType || 'SINGLE_CHOICE',
                    defaultPoints: dq.points ?? 1.0
                  });
                }
              });
            }
          }
        })
      );

      if (reqId !== requestSeqRef.current) return;

      const aggregatedDistribution = {};
      const perModuleRows = resolvedModules.map((mod) => {
        const an = mod.quizId ? quizAnalyticsMap.get(mod.quizId) : null;
        const detail = mod.quizId ? quizQuestionsMap.get(mod.quizId) : null;

        if (an?.scoreDistribution && typeof an.scoreDistribution === 'object') {
          Object.entries(an.scoreDistribution).forEach(([bucket, cnt]) => {
            aggregatedDistribution[bucket] = (aggregatedDistribution[bucket] || 0) + Number(cnt || 0);
          });
        }

        const totalAttempts = Number(an?.totalAttempts ?? 0);
        const totalPassed = Number(an?.totalPassed ?? 0);
        const passRatePercent =
          an?.passRatePercent != null
            ? Number(an.passRatePercent)
            : (totalAttempts > 0 ? (totalPassed / totalAttempts) * 100 : 0);
        const averageScorePercent = Number(an?.averageScorePercent ?? an?.averageScore ?? 0);

        return {
          moduleId: mod.moduleId,
          label: mod.title,
          lessonsCount: mod.lessonsCount,
          hasQuiz: Boolean(mod.quizId),
          quizId: mod.quizId,
          quizTitle: an?.title || detail?.title || mod.quizTitle || 'Bài kiểm tra đánh giá',
          totalAttempts,
          totalPassed,
          passRatePercent,
          averageScorePercent
        };
      });

      setModuleStats(perModuleRows);
      setScoreDistribution(
        Object.keys(aggregatedDistribution).length > 0 ? aggregatedDistribution : null
      );

      const questionStatMap = new Map();

      resolvedModules.forEach((mod) => {
        if (!mod.quizId) return;
        const an = quizAnalyticsMap.get(mod.quizId);
        const detail = quizQuestionsMap.get(mod.quizId);
        const quizTotalAttempts = Number(an?.totalAttempts ?? 0);

        if (Array.isArray(an?.hardestQuestions)) {
          an.hardestQuestions.forEach((hq) => {
            const qId = hq.questionId || hq.id;
            if (!qId) return;
            const incorrectRate = Number(hq.incorrectRatePercent ?? hq.wrongRatePercent ?? 0);
            const attemptsForQ = Number(hq.totalAttempts ?? quizTotalAttempts);
            const correctRate = Math.max(0, Math.min(100, 100 - incorrectRate));
            const bankInfo = bankQuestionsById.get(qId);

            const existing = questionStatMap.get(qId);
            if (!existing || attemptsForQ >= existing.attempts) {
              questionStatMap.set(qId, {
                id: qId,
                code: bankInfo?.code || `Q-${String(qId).slice(0, 6).toUpperCase()}`,
                module: mod.title,
                quizTitle: an?.title || detail?.title || mod.quizTitle || 'Bài kiểm tra',
                content: hq.questionText || bankInfo?.content || `Câu hỏi #${String(qId).slice(0, 8)}`,
                questionType: bankInfo?.questionType || 'SINGLE_CHOICE',
                attempts: attemptsForQ,
                incorrectRatePercent: incorrectRate,
                correctRate
              });
            }
          });
        }

        if (Array.isArray(detail?.questions)) {
          detail.questions.forEach((dq) => {
            const qId = dq.questionId || dq.id;
            if (!qId || questionStatMap.has(qId)) return;
            const bankInfo = bankQuestionsById.get(qId);
            questionStatMap.set(qId, {
              id: qId,
              code: bankInfo?.code || `Q-${String(qId).slice(0, 6).toUpperCase()}`,
              module: mod.title,
              quizTitle: detail?.title || mod.quizTitle || 'Bài kiểm tra',
              content: dq.questionText || bankInfo?.content || 'Câu hỏi trắc nghiệm',
              questionType: dq.questionType || bankInfo?.questionType || 'SINGLE_CHOICE',
              attempts: quizTotalAttempts,
              incorrectRatePercent: null,
              correctRate: null
            });
          });
        }
      });

      bankQuestionsById.forEach((bq, qId) => {
        if (!questionStatMap.has(qId)) {
          questionStatMap.set(qId, {
            id: qId,
            code: bq.code,
            module: bq.bankName || 'Ngân hàng đề thi',
            quizTitle: null,
            content: bq.content,
            questionType: bq.questionType,
            attempts: 0,
            incorrectRatePercent: null,
            correctRate: null
          });
        }
      });

      const mergedQuestionRows = Array.from(questionStatMap.values()).sort((a, b) => {
        if (a.attempts !== b.attempts) return b.attempts - a.attempts;
        return (b.incorrectRatePercent ?? -1) - (a.incorrectRatePercent ?? -1);
      });

      setQuestionAnalyticsRows(mergedQuestionRows);
      setLastSyncedAt(new Date());
    } catch (err) {
      console.warn('[InstructorAnalyticsTab] fetchRealAnalytics error:', err?.message);
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoadingAnalytics(false);
      }
    }
  }, [courseId, courseData?.modules, questionBank]);

  useEffect(() => {
    fetchRealAnalytics();
  }, [fetchRealAnalytics]);

  const handleApplyCustomDate = () => {
    if (new Date(customStartDate) > new Date(customEndDate)) {
      addToast?.('Khoảng thời gian không hợp lệ', 'Mốc "Từ ngày" phải nhỏ hơn hoặc bằng "Đến ngày".', 'error');
      return;
    }
    addToast?.('Áp dụng bộ lọc tùy chỉnh', `Thống kê từ ${customStartDate} đến ${customEndDate}`, 'info');
  };

  const modules = moduleStats.length > 0
    ? moduleStats
    : (courseData?.modules || []).map((m, idx) => ({
        moduleId: m.chapterId || m.id || `mod-${idx + 1}`,
        label: m.title || `Chương ${idx + 1}`,
        lessonsCount: m.lessons?.length || 0,
        hasQuiz: Boolean(m.quiz),
        quizTitle: m.quiz?.title || null,
        totalAttempts: 0,
        totalPassed: 0,
        passRatePercent: 0,
        averageScorePercent: 0
      }));

  const totalLessons = useMemo(() => {
    if (courseMeta?.totalLessons != null && modules.length === 0) {
      return Number(courseMeta.totalLessons);
    }
    return modules.reduce((sum, m) => sum + (m.lessonsCount || 0), 0);
  }, [modules, courseMeta]);

  const totalQuizzes = useMemo(
    () => modules.filter((m) => m.hasQuiz).length,
    [modules]
  );

  const enrolledStudents = Number(
    courseMeta?.enrolledCount ?? currentCourse?.studentsCount ?? 0
  );

  const totalQuizAttempts = useMemo(
    () => modules.reduce((sum, m) => sum + (m.totalAttempts || 0), 0),
    [modules]
  );
  const totalQuizPassed = useMemo(
    () => modules.reduce((sum, m) => sum + (m.totalPassed || 0), 0),
    [modules]
  );
  const overallQuizPassRate = useMemo(() => {
    if (totalQuizAttempts <= 0) return 0;
    return (totalQuizPassed / totalQuizAttempts) * 100;
  }, [totalQuizAttempts, totalQuizPassed]);

  const weightedAvgQuizScore = useMemo(() => {
    if (totalQuizAttempts <= 0) return 0;
    const weightedSum = modules.reduce(
      (sum, m) => sum + (m.averageScorePercent || 0) * (m.totalAttempts || 0),
      0
    );
    return weightedSum / totalQuizAttempts;
  }, [modules, totalQuizAttempts]);

  const totalReviews = Number(
    reviewsSummary?.totalReviews ?? courseMeta?.ratingCount ?? currentCourse?.reviewCount ?? 0
  );
  const avgRating = totalReviews > 0
    ? Number(reviewsSummary?.averageRating ?? courseMeta?.ratingAvg ?? currentCourse?.rating ?? 0).toFixed(1)
    : '0.0';

  const coursePrice = Number(courseMeta?.price ?? currentCourse?.price ?? 0);
  const durationLabel = courseMeta?.estimatedDurationHours
    ? `${courseMeta.estimatedDurationHours} giờ`
    : (courseMeta?.totalDurationSeconds
        ? `${Math.round(courseMeta.totalDurationSeconds / 3600)} giờ`
        : (currentCourse?.durationHours || '0 giờ'));

  // Question analysis filter counts
  const questionCounts = useMemo(() => {
    let hard = 0;
    let passed = 0;
    let idle = 0;
    questionAnalyticsRows.forEach((q) => {
      const hasStats = q.attempts > 0 && q.correctRate != null;
      if (!hasStats) idle += 1;
      else if (q.correctRate < 50) hard += 1;
      else passed += 1;
    });
    return { all: questionAnalyticsRows.length, hard, passed, idle };
  }, [questionAnalyticsRows]);

  const filteredQuestions = useMemo(() => {
    const q = questionSearch.trim().toLowerCase();
    return questionAnalyticsRows.filter((row) => {
      const hasStats = row.attempts > 0 && row.correctRate != null;
      const isHard = hasStats && row.correctRate < 50;
      const matchFilter =
        questionFilter === 'all' ||
        (questionFilter === 'hard' && isHard) ||
        (questionFilter === 'passed' && hasStats && !isHard) ||
        (questionFilter === 'idle' && !hasStats);
      const matchQuery =
        !q ||
        String(row.content || '').toLowerCase().includes(q) ||
        String(row.code || '').toLowerCase().includes(q) ||
        String(row.module || '').toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [questionAnalyticsRows, questionFilter, questionSearch]);

  const handleExportCsv = () => {
    try {
      const rows = [
        ['BÁO CÁO THỐNG KÊ KHÓA HỌC', courseMeta?.title || currentCourse?.title || ''],
        ['Mã khóa học', currentCourse?.code || courseId || ''],
        ['Trạng thái', currentCourse?.statusText || currentCourse?.status || ''],
        ['Học viên ghi danh', enrolledStudents],
        ['Tổng chương mục', modules.length],
        ['Tổng bài giảng', totalLessons],
        ['Tổng bài kiểm tra Quiz', totalQuizzes],
        ['Tổng lượt thi Quiz', totalQuizAttempts],
        ['Tỷ lệ đạt Quiz (%)', `${overallQuizPassRate.toFixed(1)}%`],
        ['Điểm trung bình Quiz (%)', `${weightedAvgQuizScore.toFixed(1)}%`],
        ['Đánh giá trung bình', `${avgRating} (${totalReviews} lượt)`],
        ['Doanh thu ước tính (VND)', coursePrice > 0 ? coursePrice * enrolledStudents : 0],
        [''],
        ['CHI TIẾT CHƯƠNG MỤC & KẾT QUẢ QUIZ'],
        ['STT', 'Tiêu đề chương', 'Số bài học', 'Bài kiểm tra', 'Lượt thi', 'Số lượt đạt', 'Tỷ lệ đạt (%)', 'Điểm TB (%)']
      ];

      modules.forEach((m, idx) => {
        rows.push([
          idx + 1,
          `"${String(m.label || `Chương ${idx + 1}`).replace(/"/g, '""')}"`,
          m.lessonsCount || 0,
          m.hasQuiz ? `"${String(m.quizTitle || '').replace(/"/g, '""')}"` : 'Chưa có',
          m.totalAttempts || 0,
          m.totalPassed || 0,
          `${Number(m.passRatePercent || 0).toFixed(1)}%`,
          `${Number(m.averageScorePercent || 0).toFixed(1)}%`
        ]);
      });

      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + rows.map((e) => e.join(',')).join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Bao_Cao_${currentCourse?.code || 'KhoaHoc'}_${analyticsRange}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      addToast?.('Xuất báo cáo thành công', 'Tệp CSV thống kê khóa học đã được tải về máy tính.', 'success');
    } catch {
      addToast?.('Lỗi xuất báo cáo', 'Không thể tạo tệp CSV lúc này. Vui lòng thử lại.', 'error');
    }
  };

  const kpiCards = [
    {
      id: 'kpi-students',
      icon: 'group',
      iconClass: 'bg-[#FEF3F2] text-[#A8241D]',
      label: 'Học viên ghi danh',
      value: enrolledStudents.toLocaleString('vi-VN'),
      sub: enrolledStudents > 0 ? 'Đang theo học khóa này' : 'Chưa có học viên ghi danh'
    },
    {
      id: 'kpi-pass-rate',
      icon: 'verified',
      iconClass: 'bg-[#ECFDF3] text-[#067647]',
      label: 'Tỷ lệ đạt quiz',
      value: `${overallQuizPassRate.toFixed(1)}%`,
      sub:
        totalQuizAttempts > 0
          ? `${totalQuizPassed}/${totalQuizAttempts} lượt đạt · TB ${weightedAvgQuizScore.toFixed(1)}%`
          : 'Chưa phát sinh lượt thi'
    },
    {
      id: 'kpi-rating',
      icon: 'star',
      iconClass: 'bg-[#FEF8E7] text-[#B54708]',
      label: 'Đánh giá trung bình',
      value: `${avgRating} / 5.0`,
      sub: `${totalReviews.toLocaleString('vi-VN')} lượt đánh giá`
    },
    {
      id: 'kpi-revenue',
      icon: 'payments',
      iconClass: 'bg-[#EFF8FF] text-[#175CD3]',
      label: 'Doanh thu ước tính',
      value:
        coursePrice > 0
          ? `${(coursePrice * enrolledStudents).toLocaleString('vi-VN')} đ`
          : 'Miễn phí',
      sub:
        coursePrice > 0
          ? `Đơn giá ${coursePrice.toLocaleString('vi-VN')} đ`
          : 'Khóa học miễn phí'
    }
  ];

  return (
    <section className="space-y-5 sm:space-y-6 animate-pop-in">
      {/* 1. Clean Page Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#101828] tracking-[-0.025em] leading-tight">
            Báo cáo &amp; thống kê
          </h1>
          <p className="text-[13.5px] text-[#667085] mt-1">
            Theo dõi lượt ghi danh, kết quả kiểm tra và chất lượng câu hỏi theo thời gian thực.
            {lastSyncedAt && !isLoadingAnalytics && (
              <span className="text-[#98A2B3] ml-2 tabular-nums">
                · Cập nhật {lastSyncedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={fetchRealAnalytics}
            disabled={isLoadingAnalytics}
            className="h-10 px-3.5 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#D0D5DD] text-[#344054] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            title="Tải lại số liệu mới nhất"
          >
            <span
              className={`material-symbols-outlined text-[18px] text-[#667085] ${
                isLoadingAnalytics ? 'animate-spin' : ''
              }`}
            >
              refresh
            </span>
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-10 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      {/* 2. Unified Control Bar (Sub-tabs + Course & Time Range Filter) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Segmented Sub-tabs */}
        <div
          className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#ECEEF2] self-start"
          role="tablist"
          aria-label="Chế độ báo cáo"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'overview'}
            onClick={() => setActiveSubTab('overview')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeSubTab === 'overview'
                ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                : 'text-[#667085] font-medium hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">monitoring</span>
            <span>Tổng quan &amp; kết quả</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'question_analysis'}
            onClick={() => setActiveSubTab('question_analysis')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeSubTab === 'question_analysis'
                ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                : 'text-[#667085] font-medium hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">quiz</span>
            <span>Phân tích câu hỏi</span>
            {questionAnalyticsRows.length > 0 && (
              <span
                className={`text-[11px] tabular-nums ${
                  activeSubTab === 'question_analysis'
                    ? 'text-[#A8241D] font-semibold'
                    : 'text-[#98A2B3]'
                }`}
              >
                {questionAnalyticsRows.length}
              </span>
            )}
          </button>
        </div>

        {/* Course & Range Selectors */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {instructorCourses.length > 0 && (
            <select
              value={currentCourse?.id || ''}
              onChange={(e) => handleSelectCourse?.(e.target.value)}
              aria-label="Chọn khóa học xem báo cáo"
              className="h-9 py-0 pl-3 pr-8 rounded-xl border border-[#D0D5DD] bg-white text-[13px] leading-normal font-medium text-[#101828] cursor-pointer max-w-[280px] truncate focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12"
            >
              {instructorCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}

          <select
            value={analyticsRange}
            onChange={(e) => setAnalyticsRange?.(e.target.value)}
            aria-label="Chọn khoảng thời gian"
            className="h-9 py-0 pl-3 pr-8 rounded-xl border border-[#D0D5DD] bg-white text-[13px] leading-normal font-medium text-[#344054] cursor-pointer focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12"
          >
            <option value="7d">7 ngày qua</option>
            <option value="30d">30 ngày qua</option>
            <option value="90d">90 ngày qua</option>
            <option value="custom">Tùy chọn ngày...</option>
            <option value="all">Toàn thời gian</option>
          </select>
        </div>
      </div>

      {/* Custom Date Range Panel */}
      {analyticsRange === 'custom' && (
        <div className="studio-card px-5 py-3.5 flex flex-wrap items-center gap-3 text-[13px] animate-pop-in">
          <span className="font-semibold text-[#101828]">Khoảng thời gian:</span>
          <label className="inline-flex items-center gap-2 text-[#667085]">
            <span>Từ</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-[#D0D5DD] text-[12.5px] bg-white text-[#101828] focus:outline-none focus:border-[#A8241D]"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-[#667085]">
            <span>Đến</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-[#D0D5DD] text-[12.5px] bg-white text-[#101828] focus:outline-none focus:border-[#A8241D]"
            />
          </label>
          <button
            type="button"
            onClick={handleApplyCustomDate}
            className="h-8 px-3.5 rounded-lg bg-[#A8241D] hover:bg-[#881B15] text-white text-[12.5px] font-semibold cursor-pointer transition-colors"
          >
            Áp dụng
          </button>
        </div>
      )}

      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeSubTab === 'overview' && (
        <div className="space-y-5">
          {/* 4 Balanced KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpiCards.map((kpi) => (
              <div key={kpi.id} className="studio-card p-5">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconClass}`}
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      {kpi.icon}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-[#475467]">
                    {kpi.label}
                  </span>
                </div>
                <div className="mt-3.5 text-[26px] font-bold text-[#101828] leading-none tabular-nums tracking-[-0.025em] truncate">
                  {kpi.value}
                </div>
                <div className="mt-1.5 text-[12.5px] text-[#667085] truncate">
                  {kpi.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Performance Chart */}
          <InstructorPerformanceChart
            courseTitle={courseMeta?.title || currentCourse?.title}
            moduleStats={modules}
            scoreDistribution={scoreDistribution}
            loading={isLoadingAnalytics}
            enrolledStudents={enrolledStudents}
          />

          {/* Flat Divider-Separated Module Breakdown */}
          <div className="studio-card overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F2F4F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#101828] tracking-[-0.02em]">
                  Kết quả kiểm tra theo chương
                </h2>
                <p className="text-[12.5px] text-[#667085] mt-0.5 tabular-nums">
                  {modules.length} chương · {totalLessons} bài học · {totalQuizzes} bài kiểm tra · {durationLabel}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F2F4F7] text-[#475467] text-xs font-semibold tabular-nums self-start sm:self-auto shrink-0">
                {modules.length} chương mục
              </span>
            </div>

            {modules.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2.5">
                <span className="w-11 h-11 rounded-2xl bg-[#F2F4F7] text-[#667085] inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">folder_off</span>
                </span>
                <div className="text-[14px] font-bold text-[#101828]">
                  Chưa có chương mục nào trong đề cương
                </div>
                <p className="text-[13px] text-[#667085]">
                  Thêm chương và bài học ở mục Đề cương &amp; bài học để bắt đầu theo dõi.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#F2F4F7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#667085]">
                      <th className="py-3 pl-6 pr-4">Chương</th>
                      <th className="py-3 px-4 w-[240px]">Bài kiểm tra</th>
                      <th className="py-3 px-4 w-[95px] text-right">Lượt thi</th>
                      <th className="py-3 px-4 w-[95px] text-right">Lượt đạt</th>
                      <th className="py-3 px-4 w-[170px]">Tỉ lệ đạt</th>
                      <th className="py-3 pl-4 pr-6 w-[135px] text-right">Điểm trung bình</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {modules.map((m, idx) => {
                      const hasAttempts = m.hasQuiz && m.totalAttempts > 0;
                      const passPct = Math.max(0, Math.min(100, Number(m.passRatePercent || 0)));
                      const avgScore = Number(m.averageScorePercent || 0);
                      const barColor = !hasAttempts
                        ? 'bg-[#EAECF0]'
                        : passPct >= 70
                        ? 'bg-[#067647]'
                        : passPct >= 50
                        ? 'bg-[#D97706]'
                        : 'bg-[#A8241D]';
                      const pctTextColor = !hasAttempts
                        ? 'text-[#98A2B3]'
                        : passPct >= 70
                        ? 'text-[#067647]'
                        : passPct >= 50
                        ? 'text-[#B54708]'
                        : 'text-[#B42318]';

                      return (
                        <tr
                          key={m.moduleId || idx}
                          className="hover:bg-[#FAFBFD] transition-colors"
                        >
                          {/* Chương */}
                          <td className="py-3.5 pl-6 pr-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-[#FEF3F2] text-[#A8241D] text-[12px] font-bold inline-flex items-center justify-center tabular-nums shrink-0">
                                {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-semibold text-[#101828] truncate max-w-[260px]" title={m.label}>
                                  {m.label || `Chương ${idx + 1}`}
                                </div>
                                <div className="text-[12px] text-[#667085] tabular-nums">
                                  {m.lessonsCount || 0} bài học
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Bài kiểm tra */}
                          <td className="py-3.5 px-4 max-w-[240px]">
                            {m.hasQuiz ? (
                              <span
                                className="text-[13px] font-medium text-[#344054] line-clamp-1"
                                title={m.quizTitle}
                              >
                                {m.quizTitle}
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F2F4F7] text-[#667085]">
                                Chưa gắn
                              </span>
                            )}
                          </td>

                          {/* Lượt thi */}
                          <td className="py-3.5 px-4 text-right text-[13px] font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                            {m.hasQuiz ? (m.totalAttempts || 0).toLocaleString('vi-VN') : <span className="text-[#98A2B3] font-normal">—</span>}
                          </td>

                          {/* Lượt đạt */}
                          <td className="py-3.5 px-4 text-right text-[13px] font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                            {m.hasQuiz ? (m.totalPassed || 0).toLocaleString('vi-VN') : <span className="text-[#98A2B3] font-normal">—</span>}
                          </td>

                          {/* Tỉ lệ đạt */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {hasAttempts ? (
                              <div className="flex items-center gap-2.5">
                                <div className="flex-1 h-1.5 rounded-full bg-[#F2F4F7] overflow-hidden min-w-[64px]">
                                  <div
                                    className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                                    style={{ width: `${passPct}%` }}
                                  />
                                </div>
                                <span className={`text-[12.5px] font-semibold tabular-nums w-[46px] text-right ${pctTextColor}`}>
                                  {passPct.toFixed(1)}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-[12.5px] text-[#98A2B3]">
                                {m.hasQuiz ? 'Chưa thi' : '—'}
                              </span>
                            )}
                          </td>

                          {/* Điểm trung bình */}
                          <td className="py-3.5 pl-4 pr-6 text-right text-[13px] font-semibold tabular-nums whitespace-nowrap">
                            {hasAttempts ? (
                              <span className="text-[#101828]">{avgScore.toFixed(1)}%</span>
                            ) : (
                              <span className="text-[#98A2B3] font-normal">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAFBFD] border-t border-[#EAECF0] text-[13px]">
                      <td className="py-3 pl-6 pr-4 font-bold text-[#101828]">
                        Tổng cộng ({modules.length} chương)
                      </td>
                      <td className="py-3 px-4 font-medium text-[#475467] tabular-nums">
                        {totalQuizzes} bài kiểm tra
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#101828] tabular-nums">
                        {totalQuizAttempts.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#101828] tabular-nums">
                        {totalQuizPassed.toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[12.5px] font-bold text-[#101828] tabular-nums">
                          {totalQuizAttempts > 0 ? `${overallQuizPassRate.toFixed(1)}%` : '—'}
                        </span>
                      </td>
                      <td className="py-3 pl-4 pr-6 text-right font-bold text-[#101828] tabular-nums">
                        {totalQuizAttempts > 0 ? `${weightedAvgQuizScore.toFixed(1)}%` : '—'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: QUESTION ANALYSIS ==================== */}
      {activeSubTab === 'question_analysis' && (
        <div className="studio-card overflow-hidden animate-pop-in">
          {/* Header & Filters */}
          <div className="px-5 py-4 border-b border-[#F2F4F7] space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#101828] tracking-[-0.02em]">
                  Phân tích tỷ lệ đúng / sai từng câu hỏi
                </h2>
                <p className="text-[12.5px] text-[#667085] mt-0.5">
                  Nhận diện nhanh các câu hỏi có tỷ lệ trả lời sai cao để rà soát nội dung giảng dạy.
                </p>
              </div>
              {isLoadingAnalytics && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#667085] shrink-0">
                  <span className="material-symbols-outlined text-[16px] animate-spin text-[#A8241D]">
                    progress_activity
                  </span>
                  <span>Đang tải...</span>
                </span>
              )}
            </div>

            {questionAnalyticsRows.length > 0 && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#F2F4F7] overflow-x-auto max-w-full">
                  {[
                    { id: 'all', label: 'Tất cả', count: questionCounts.all },
                    { id: 'hard', label: 'Sai nhiều', count: questionCounts.hard },
                    { id: 'passed', label: 'Đạt chuẩn', count: questionCounts.passed },
                    { id: 'idle', label: 'Chưa thi', count: questionCounts.idle }
                  ].map((f) => {
                    const isActive = questionFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setQuestionFilter(f.id)}
                        className={`px-3 py-1 rounded-lg text-[12px] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                          isActive
                            ? 'bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                            : 'text-[#667085] font-medium hover:text-[#101828]'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            isActive ? 'text-[#A8241D] font-semibold' : 'text-[#98A2B3]'
                          }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full lg:w-[260px]">
                  <span
                    className="material-symbols-outlined text-[17px] text-[#98A2B3] pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="text"
                    value={questionSearch}
                    onChange={(e) => setQuestionSearch(e.target.value)}
                    placeholder="Tìm nội dung hoặc mã..."
                    className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#D0D5DD] bg-white text-[13px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#A8241D] focus:ring-2 focus:ring-[#A8241D]/12"
                  />
                  {questionSearch && (
                    <button
                      type="button"
                      onClick={() => setQuestionSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#475467] cursor-pointer"
                      aria-label="Xóa từ khóa"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {questionAnalyticsRows.length === 0 ? (
            <div className="px-6 py-14 text-center space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#F2F4F7] text-[#667085] inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">quiz</span>
              </span>
              <div className="space-y-1">
                <h4 className="text-[15px] font-bold text-[#101828]">
                  Chưa có câu hỏi nào được tạo
                </h4>
                <p className="text-[13px] text-[#667085] max-w-md mx-auto leading-relaxed">
                  Hãy bổ sung câu hỏi trong Ngân hàng đề thi và gán vào bài kiểm tra để theo dõi tỷ lệ trả lời đúng / sai.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab?.('quizbank')}
                className="h-9 px-4 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]">add</span>
                <span>Soạn câu hỏi trắc nghiệm</span>
              </button>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2.5">
              <div className="text-[14px] font-semibold text-[#101828]">
                Không có câu hỏi khớp bộ lọc
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuestionFilter('all');
                  setQuestionSearch('');
                }}
                className="h-8 px-3.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[12.5px] font-semibold text-[#344054] cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#F2F4F7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#667085]">
                    <th className="py-3 pl-5 pr-3 w-[105px]">Mã</th>
                    <th className="py-3 px-3">Câu hỏi</th>
                    <th className="py-3 px-3 w-[170px]">Chương / Ngân hàng</th>
                    <th className="py-3 px-3 w-[115px] text-center">Loại</th>
                    <th className="py-3 px-3 w-[85px] text-right">Lượt thi</th>
                    <th className="py-3 px-3 w-[150px]">Tỷ lệ đúng</th>
                    <th className="py-3 pl-3 pr-5 w-[130px] text-right">Đánh giá</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {filteredQuestions.map((q, idx) => {
                    const hasStats = q.attempts > 0 && q.correctRate != null;
                    const isHard = hasStats && q.correctRate < 50;
                    const rate = hasStats ? Math.max(0, Math.min(100, Number(q.correctRate))) : 0;
                    const typeLabel =
                      q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'multiple'
                        ? 'Nhiều đáp án'
                        : q.questionType === 'TRUE_FALSE' || q.questionType === 'boolean'
                        ? 'Đúng / Sai'
                        : 'Một đáp án';

                    return (
                      <tr key={q.id || idx} className="hover:bg-[#FAFBFD] transition-colors">
                        <td className="py-3.5 pl-5 pr-3 text-[12.5px] font-mono font-medium text-[#667085] whitespace-nowrap">
                          {q.code}
                        </td>
                        <td className="py-3.5 px-3 max-w-[340px]">
                          <div className="text-[13.5px] font-medium text-[#101828] line-clamp-2 leading-snug">
                            {q.content}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-[12.5px] text-[#475467] max-w-[170px] truncate" title={q.module}>
                          {q.module}
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F2F4F7] text-[#475467]">
                            {typeLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right text-[13px] font-semibold text-[#101828] tabular-nums">
                          {q.attempts || 0}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {hasStats ? (
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-[#F2F4F7] overflow-hidden min-w-[56px]">
                                <div
                                  className={`h-full rounded-full ${
                                    isHard ? 'bg-[#A8241D]' : 'bg-[#067647]'
                                  }`}
                                  style={{ width: `${rate}%` }}
                                />
                              </div>
                              <span
                                className={`text-[12.5px] font-semibold tabular-nums w-[44px] text-right ${
                                  isHard ? 'text-[#B42318]' : 'text-[#067647]'
                                }`}
                              >
                                {rate.toFixed(1)}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-[12.5px] text-[#98A2B3]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          {isHard ? (
                            <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FEF3F2] text-[#B42318]">
                              Tỷ lệ sai cao
                            </span>
                          ) : hasStats ? (
                            <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ECFDF3] text-[#067647]">
                              Đạt chuẩn
                            </span>
                          ) : (
                            <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F2F4F7] text-[#475467]">
                              Sẵn sàng
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
