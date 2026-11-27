import React, { useState, useEffect, useCallback } from 'react';
import assessmentService from '../../../api/assessment-service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function QuizScoreModal({
  isOpen,
  onClose,
  setIsQuizScoreModalOpen = onClose,
  selectedQuizDetail
}) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const quizId = selectedQuizDetail?.id || selectedQuizDetail?.quizId || selectedQuizDetail?.quiz_id || null;

  const fetchAnalytics = useCallback(async () => {
    if (!quizId || !UUID_REGEX.test(String(quizId))) {
      setAnalytics(null);
      setLoading(false);
      setError('Bài kiểm tra này chưa được lưu lên máy chủ nên chưa có dữ liệu thống kê.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await assessmentService.getQuizAnalytics(quizId);
      const data = res?.data?.data || res?.data || res;
      if (data && typeof data === 'object') {
        setAnalytics(data);
      } else {
        setAnalytics({});
      }
    } catch (err) {
      console.warn('[QuizScoreModal] getQuizAnalytics error:', err?.message);
      setAnalytics(null);
      setError(err?.response?.data?.message || err?.message || 'Không thể tải báo cáo kết quả thi từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    if (!isOpen) {
      setAnalytics(null);
      setError(null);
      setLoading(false);
      return;
    }
    fetchAnalytics();
  }, [isOpen, fetchAnalytics]);

  if (!isOpen) return null;

  const averageScore = analytics?.averageScorePercent ?? analytics?.averageScore ?? 0;
  const passRate = analytics?.passRatePercent ?? 0;
  const totalAttempts = analytics?.totalAttempts ?? 0;
  const totalPassed = analytics?.totalPassed ?? 0;
  const hardestQuestions = Array.isArray(analytics?.hardestQuestions) ? analytics.hardestQuestions : [];
  const scoreDistribution = analytics?.scoreDistribution || null;

  const rawAttempts =
    analytics?.attempts ||
    analytics?.studentAttempts ||
    analytics?.recentAttempts ||
    analytics?.studentResults ||
    analytics?.results ||
    analytics?.submissions ||
    [];

  const attemptsList = (Array.isArray(rawAttempts) ? rawAttempts : []).map((att, idx) => {
    const studentName =
      att.studentName ||
      att.fullName ||
      att.userName ||
      att.username ||
      att.learnerName ||
      att.student?.fullName ||
      att.student?.name ||
      (typeof att.student === 'string' ? att.student : '') ||
      (att.studentId ? `Học viên #${String(att.studentId).slice(0, 8)}` : `Học viên #${idx + 1}`);

    const studentEmail =
      att.studentEmail ||
      att.email ||
      att.student?.email ||
      (att.studentId ? `ID: ${String(att.studentId).slice(0, 8)}` : '');

    const rawTime = att.submittedAt || att.completedAt || att.finishedAt || att.createdAt || att.startedAt || att.time;
    let formattedTime = '';
    if (rawTime) {
      const d = new Date(rawTime);
      formattedTime = !Number.isNaN(d.getTime()) ? d.toLocaleString('vi-VN') : String(rawTime);
    }

    const scorePercent =
      att.scorePercent != null
        ? Number(att.scorePercent)
        : (att.percentage != null
            ? Number(att.percentage)
            : (att.totalScore != null && att.maxScore
                ? (Number(att.totalScore) / Number(att.maxScore)) * 100
                : (att.score != null ? Number(att.score) : 0)));

    const totalScore = att.totalScore ?? att.earnedScore ?? null;
    const maxScore = att.maxScore ?? null;

    const passed =
      att.passed !== undefined
        ? Boolean(att.passed)
        : (att.isPassed !== undefined
            ? Boolean(att.isPassed)
            : (att.hasPassed !== undefined ? Boolean(att.hasPassed) : Boolean(att.pass)));

    return {
      id: att.attemptId || att.id || idx,
      studentName,
      studentEmail,
      attemptNumber: att.attemptNumber,
      formattedTime,
      scorePercent,
      totalScore,
      maxScore,
      passed
    };
  });

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsQuizScoreModalOpen(false);
      }}
      className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in"
    >
      <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3 gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#101828]">Chi Tiết Kết Quả Thi Của Học Viên</h3>
            <p className="text-xs text-[#667085] mt-0.5 truncate">
              {analytics?.title || selectedQuizDetail?.title || 'Báo cáo khảo thí'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={fetchAnalytics}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="p-1.5 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
            >
              <span className={`material-symbols-outlined text-lg ${loading ? 'animate-spin' : ''}`}>refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQuizScoreModalOpen(false)}
              className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-xs text-[#667085]">
            <span className="material-symbols-outlined text-2xl animate-spin text-blue-600">progress_activity</span>
            <span>Đang tải báo cáo kết quả thi từ máy chủ...</span>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/70 text-xs text-rose-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-lg text-rose-600 shrink-0">error</span>
              <span>{error}</span>
            </div>
            {quizId && UUID_REGEX.test(String(quizId)) && (
              <button
                type="button"
                onClick={fetchAnalytics}
                className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-800 font-bold shrink-0 cursor-pointer"
              >
                Thử lại
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                <div className="text-lg font-bold font-mono text-[#101828]">
                  {Number(averageScore).toFixed(1)}%
                </div>
                <div className="text-[11px] text-[#667085]">Điểm trung bình</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-lg font-bold font-mono text-emerald-800">
                  {Number(passRate).toFixed(1)}%
                </div>
                <div className="text-[11px] text-emerald-700">Tỷ lệ đạt ({totalPassed}/{totalAttempts})</div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-lg font-bold font-mono text-blue-800">
                  {totalAttempts}
                </div>
                <div className="text-[11px] text-blue-700">Tổng lượt thi</div>
              </div>
            </div>

            {scoreDistribution && Object.keys(scoreDistribution).length > 0 && (
              <div className="p-3.5 bg-slate-50/70 rounded-2xl border border-[#EAECF0] space-y-2">
                <div className="text-xs font-bold text-[#344054] flex items-center justify-between">
                  <span>Phổ điểm thi (Score Distribution):</span>
                  <span className="text-[10px] text-[#667085] font-mono">Đánh giá chuẩn hóa</span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {Object.entries(scoreDistribution).map(([range, count]) => (
                    <div key={range} className="p-2 rounded-xl bg-white border border-[#EAECF0]">
                      <div className="text-[10px] text-[#667085] font-medium">{range}%</div>
                      <div className="font-mono font-bold text-[#101828] mt-0.5">{count}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hardestQuestions.length > 0 && (
              <div className="space-y-2 p-3 bg-rose-50/50 rounded-2xl border border-rose-200">
                <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">warning</span>
                  <span>Phân tích câu hỏi khó (tỷ lệ làm sai cao):</span>
                </div>
                <div className="space-y-1.5 text-xs text-rose-950">
                  {hardestQuestions.slice(0, 5).map((hq, idx) => (
                    <div key={hq.questionId || idx} className="flex items-center justify-between gap-3">
                      <span className="truncate max-w-[340px]">
                        {hq.questionText || `Câu hỏi #${String(hq.questionId || idx + 1).slice(0, 8)}`}
                      </span>
                      <span className="font-mono font-bold text-rose-700 shrink-0">
                        {Number(hq.incorrectRatePercent ?? hq.wrongRatePercent ?? 0).toFixed(1)}% sai
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#344054]">Danh sách bài thi của học viên:</div>
              <div className="space-y-2">
                {attemptsList.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#667085] bg-slate-50/60 rounded-xl border border-dashed border-[#EAECF0]">
                    {totalAttempts > 0
                      ? 'Máy chủ chưa trả về chi tiết danh sách lượt thi của từng học viên.'
                      : 'Chưa có lượt nộp bài nào cho bài thi này.'}
                  </div>
                ) : (
                  attemptsList.map((att) => {
                    const metaLine = [att.studentEmail, att.formattedTime].filter(Boolean).join(' • ');
                    return (
                      <div
                        key={att.id}
                        className="p-3 rounded-xl border border-[#EAECF0] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#101828] truncate">{att.studentName}</span>
                            {att.attemptNumber != null && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[#475467] font-mono text-[10px] font-semibold shrink-0">
                                Lần {att.attemptNumber}
                              </span>
                            )}
                          </div>
                          {metaLine && (
                            <div className="text-[11px] text-[#667085] truncate mt-0.5">{metaLine}</div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className={`font-mono font-bold text-sm ${att.passed ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {Number(att.scorePercent).toFixed(1)}%
                            {att.totalScore != null && att.maxScore != null && (
                              <span className="text-[11px] font-normal text-[#667085] ml-1">
                                ({att.totalScore}/{att.maxScore})
                              </span>
                            )}
                          </div>
                          <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                            att.passed ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}>
                            {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
