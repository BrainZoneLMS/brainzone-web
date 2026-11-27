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
      // 1. Lấy chi tiết khóa học mới nhất, thống kê đánh giá và danh sách ngân hàng câu hỏi song song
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

      // 2. Lấy danh sách câu hỏi từ tất cả ngân hàng đề thi (hoặc fallback prop questionBank)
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

      // 3. Phân giải danh sách module/chapter hiện tại
      const rawChapters = freshCourse?.chapters || freshCourse?.modules || courseData?.modules || [];
      const effectiveModules = Array.isArray(rawChapters) ? rawChapters : [];

      // Map chapterId -> quizId từ courseData state (nếu vừa load/tạo), response chapter, chapter quizzes API hoặc localStorage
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
              // Bỏ qua nếu chương chưa có quiz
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

      // 4. Gọi GET /api/v1/instructor/quizzes/{id}/analytics & GET /api/v1/instructor/quizzes/{id} cho các quiz của khóa học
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

      // 5. Tổng hợp số liệu từng module & phổ điểm tổng hợp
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

      // 6. Tổng hợp phân tích câu hỏi đúng / sai (FR-ASSESS-06)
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

        // Bổ sung các câu hỏi đã gán vào quiz nhưng chưa nằm trong hardestQuestions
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

      // Thêm các câu hỏi còn lại trong ngân hàng đề thi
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
      addToast('Khoảng thời gian không hợp lệ', 'Mốc "Từ ngày" phải nhỏ hơn hoặc bằng "Đến ngày".', 'error');
      return;
    }
    addToast('Áp dụng bộ lọc tùy chỉnh', `Thống kê từ ${customStartDate} đến ${customEndDate}`, 'info');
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
    ? `${courseMeta.estimatedDurationHours}h`
    : (courseMeta?.totalDurationSeconds
        ? `${Math.round(courseMeta.totalDurationSeconds / 3600)}h`
        : (currentCourse?.durationHours || '0h'));

  // Xuất báo cáo CSV từ dữ liệu thật (UC-INS-10)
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

      addToast('Xuất báo cáo thành công', 'Tệp CSV thống kê khóa học đã được tải về máy tính.', 'success');
    } catch {
      addToast('Lỗi xuất báo cáo', 'Không thể tạo tệp CSV lúc này. Vui lòng thử lại.', 'error');
    }
  };

  return (
    <section className="space-y-6 animate-pop-in">
      {/* Header & Course / Range Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Phân Tích &amp; Đo Lường
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isLoadingAnalytics ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              <span>
                {isLoadingAnalytics
                  ? 'Đang đồng bộ API...'
                  : lastSyncedAt
                    ? `Đồng bộ lúc ${lastSyncedAt.toLocaleTimeString('vi-VN')}`
                    : 'Dữ liệu thực tế từ hệ thống'}
              </span>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
            Báo Cáo Hiệu Năng &amp; Phổ Điểm
          </h1>
          <p className="text-sm text-[#475467] mt-1">
            Thống kê học viên ghi danh, kết quả thi từng module và phân tích câu hỏi trắc nghiệm từ máy chủ
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {instructorCourses.length > 0 && (
            <select
              value={currentCourse?.id || ''}
              onChange={(e) => handleSelectCourse?.(e.target.value)}
              className="h-9 sm:h-10 px-3 py-1.5 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#101828] cursor-pointer shadow-2xs max-w-xs truncate"
            >
              {instructorCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.statusText || c.status})
                </option>
              ))}
            </select>
          )}

          <select
            value={analyticsRange}
            onChange={(e) => {
              setAnalyticsRange?.(e.target.value);
            }}
            className="h-9 sm:h-10 px-3 py-1.5 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
          >
            <option value="7d">7 ngày qua</option>
            <option value="30d">30 ngày qua (Mặc định)</option>
            <option value="90d">Quý này (90 ngày)</option>
            <option value="custom">Tùy chọn ngày...</option>
            <option value="all">Toàn thời gian</option>
          </select>

          <button
            type="button"
            onClick={fetchRealAnalytics}
            disabled={isLoadingAnalytics}
            className="h-9 sm:h-10 px-3 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-xs font-semibold text-[#344054] shadow-2xs cursor-pointer flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Tải lại số liệu từ API"
          >
            <span className={`material-symbols-outlined text-base text-blue-600 ${isLoadingAnalytics ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 sm:h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-xs font-semibold text-[#344054] shadow-2xs cursor-pointer flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-base text-[#D92D20]">download</span>
            <span>Xuất Báo Cáo CSV</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc tùy chỉnh ngày tháng */}
      {analyticsRange === 'custom' && (
        <div className="p-4 bg-white rounded-2xl border border-[#EAECF0] shadow-xs flex flex-wrap items-center gap-3 text-xs animate-pop-in">
          <span className="font-bold text-[#344054]">Khoảng thời gian:</span>
          <div className="flex items-center gap-2">
            <span className="text-[#667085]">Từ ngày:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#667085]">Đến ngày:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828]"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyCustomDate}
            className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold text-xs cursor-pointer hover:bg-[#B42318] transition-colors"
          >
            Áp dụng
          </button>
        </div>
      )}

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-[#EAECF0] pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('overview')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'overview'
              ? 'bg-[#101828] text-white shadow-2xs'
              : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
          }`}
        >
          <span className="material-symbols-outlined text-base">dashboard</span>
          <span>Tổng Quan &amp; Kết Quả Quiz</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('question_analysis')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'question_analysis'
              ? 'bg-[#101828] text-white shadow-2xs'
              : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
          }`}
        >
          <span className="material-symbols-outlined text-base">analytics</span>
          <span>Phân Tích Câu Hỏi Đúng / Sai (FR-ASSESS-06)</span>
        </button>
      </div>

      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* 5 Real Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Metric 1: Students */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
              <span className="text-xs font-bold text-[#667085] uppercase">Học Viên Ghi Danh</span>
              <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
                {enrolledStudents.toLocaleString('vi-VN')}
              </div>
              <div className="text-xs text-[#667085] mt-1">
                {enrolledStudents > 0 ? 'Đang theo học khóa này' : 'Chưa có học viên ghi danh'}
              </div>
            </div>

            {/* Metric 2: Real Quiz Pass Rate */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
              <span className="text-xs font-bold text-[#667085] uppercase">Tỷ Lệ Đạt Quiz</span>
              <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
                {overallQuizPassRate.toFixed(1)}%
              </div>
              <div className="text-xs text-[#667085] mt-1">
                {totalQuizAttempts > 0
                  ? `${totalQuizPassed}/${totalQuizAttempts} lượt đạt • TB ${weightedAvgQuizScore.toFixed(1)}%`
                  : 'Chưa phát sinh lượt thi'}
              </div>
            </div>

            {/* Metric 3: Total Chapters, Lessons & Quizzes */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
              <span className="text-xs font-bold text-[#667085] uppercase">Quy Mô Đề Cương</span>
              <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
                {modules.length} <span className="text-xs font-normal text-[#667085]">chương</span> / {totalLessons} <span className="text-xs font-normal text-[#667085]">bài</span>
              </div>
              <div className="text-xs text-[#667085] mt-1">
                {totalQuizzes} bài quiz • Thời lượng: {durationLabel}
              </div>
            </div>

            {/* Metric 4: Real Rating Summary */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
              <span className="text-xs font-bold text-[#667085] uppercase">Đánh Giá TB</span>
              <div className="text-2xl font-bold font-mono text-[#101828] mt-2">
                {avgRating} <span className="text-xs font-normal text-[#667085]">/ 5.0</span>
              </div>
              <div className="text-xs text-amber-700 font-semibold mt-1">
                ★ {totalReviews} lượt đánh giá
              </div>
            </div>

            {/* Metric 5: Revenue */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
              <span className="text-xs font-bold text-[#667085] uppercase">Doanh Thu</span>
              <div className="text-2xl font-bold font-mono text-[#101828] mt-2 truncate">
                {coursePrice > 0
                  ? `${(coursePrice * enrolledStudents).toLocaleString('vi-VN')} đ`
                  : 'Miễn phí'}
              </div>
              <div className="text-xs text-[#667085] mt-1">
                {coursePrice > 0 ? `Đơn giá: ${coursePrice.toLocaleString('vi-VN')} đ` : '100% Free'}
              </div>
            </div>
          </div>

          {/* Performance Chart with real data from Assessment Service */}
          <InstructorPerformanceChart
            courseTitle={courseMeta?.title || currentCourse?.title}
            moduleStats={modules}
            scoreDistribution={scoreDistribution}
            loading={isLoadingAnalytics}
            enrolledStudents={enrolledStudents}
          />

          {/* Real Module & Quiz Breakdown */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
            <div className="border-b border-[#F2F4F7] pb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">
                  Thống Kê Bài Kiểm Tra Qua Từng Chương Mục Đề Cương
                </h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  Tổng hợp số lượng bài giảng, lượt thi và tỷ lệ đạt thực tế của từng module
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#667085] shrink-0">
                {modules.length} CHƯƠNG MỤC
              </span>
            </div>

            <div className="space-y-4">
              {modules.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl text-xs text-[#667085] space-y-2">
                  <span className="material-symbols-outlined text-3xl text-slate-400 block">folder_off</span>
                  <div className="font-semibold">Khóa học chưa có chương mục nào trong đề cương.</div>
                  <p>Hãy chuyển sang tab "Đề Cương Bài Giảng" để thêm chương và bài học đầu tiên.</p>
                </div>
              ) : (
                modules.map((m, idx) => {
                  const passPct = Math.max(0, Math.min(100, Number(m.passRatePercent || 0)));
                  return (
                    <div key={m.moduleId || idx} className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-semibold">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="material-symbols-outlined text-base text-[#D92D20] shrink-0">folder</span>
                          <span className="font-bold text-[#101828] truncate">{m.label || `Chương ${idx + 1}`}</span>
                          <span className="text-[#667085] font-normal shrink-0">({m.lessonsCount || 0} bài học)</span>
                          {m.hasQuiz && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 truncate max-w-[200px]">
                              {m.quizTitle}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[#344054] shrink-0">
                          {!m.hasQuiz
                            ? 'Chưa gắn bài kiểm tra'
                            : m.totalAttempts > 0
                              ? `${m.totalPassed}/${m.totalAttempts} đạt (${passPct.toFixed(1)}%) • TB ${Number(m.averageScorePercent || 0).toFixed(1)}%`
                              : 'Chưa có lượt thi'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            m.totalAttempts > 0 ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                          style={{ width: `${m.totalAttempts > 0 ? passPct : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab Phân tích câu hỏi đúng / sai (UC-INS-10 / FR-ASSESS-06) */}
      {activeSubTab === 'question_analysis' && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden space-y-4 p-5 sm:p-6 animate-pop-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#101828]">
                Thống Kê Phân Tích Tỷ Lệ Trả Lời Đúng / Sai Từng Câu Hỏi (FR-ASSESS-06)
              </h3>
              <p className="text-xs text-[#667085] mt-0.5">
                Dữ liệu tổng hợp trực tiếp từ báo cáo phân tích câu hỏi khó (`hardestQuestions`) của các bài kiểm tra thuộc khóa học.
              </p>
            </div>
            {isLoadingAnalytics && (
              <span className="text-xs text-blue-700 font-semibold flex items-center gap-1.5 shrink-0">
                <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                <span>Đang tải...</span>
              </span>
            )}
          </div>

          {questionAnalyticsRows.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 rounded-2xl border border-dashed border-[#EAECF0] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-500 flex items-center justify-center mx-auto shadow-2xs">
                <span className="material-symbols-outlined text-2xl">quiz</span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#101828]">
                  Chưa Có Câu Hỏi Trắc Nghiệm Nào Được Tạo
                </h4>
                <p className="text-xs text-[#667085] max-w-md mx-auto mt-1 leading-relaxed">
                  Hãy bổ sung câu hỏi trong Ngân Hàng Đề Thi và gán vào bài kiểm tra của từng module để theo dõi tỷ lệ làm đúng/sai thực tế.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab?.('quizbank')}
                className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer transition-all inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">post_add</span>
                <span>Soạn Câu Hỏi Trắc Nghiệm</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-[#EAECF0] text-[#667085] font-semibold">
                  <tr>
                    <th className="py-3 px-4">MÃ CÂU HỎI</th>
                    <th className="py-3 px-4">MODULE / NGÂN HÀNG</th>
                    <th className="py-3 px-4">NỘI DUNG CÂU HỎI</th>
                    <th className="py-3 px-4 text-center">LOẠI</th>
                    <th className="py-3 px-4 text-center">LƯỢT THI</th>
                    <th className="py-3 px-4 text-center">TỶ LỆ ĐÚNG</th>
                    <th className="py-3 px-4 text-center">TRẠNG THÁI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {questionAnalyticsRows.map((q, idx) => {
                    const hasStats = q.attempts > 0 && q.correctRate != null;
                    const isHard = hasStats && q.correctRate < 50;
                    const typeLabel =
                      q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'multiple'
                        ? 'Nhiều đáp án'
                        : (q.questionType === 'TRUE_FALSE' || q.questionType === 'boolean'
                            ? 'Đúng / Sai'
                            : 'Một đáp án');

                    return (
                      <tr key={q.id || idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                          {q.code}
                        </td>
                        <td className="py-3 px-4 text-[#475467] font-medium max-w-[180px] truncate" title={q.module}>
                          {q.module}
                        </td>
                        <td className="py-3 px-4 max-w-xs font-medium text-[#101828]">
                          <div className="line-clamp-2">{q.content}</div>
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 font-mono">
                            {typeLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono">
                          {q.attempts || 0}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {hasStats ? (
                            <span className={`font-mono text-xs font-bold ${isHard ? 'text-rose-700' : 'text-emerald-700'}`}>
                              {Number(q.correctRate).toFixed(1)}%
                            </span>
                          ) : (
                            <span className="font-mono text-xs text-[#667085]">Chưa có lượt thi</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {isHard ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <span>Tỷ lệ sai cao</span>
                            </span>
                          ) : hasStats ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span>Đạt chuẩn</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <span>Sẵn sàng</span>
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
