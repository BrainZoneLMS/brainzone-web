import React, { useState, useEffect } from 'react';
import assessmentService from '../../../api/assessment-service';

export default function QuizScoreModal({
  isOpen,
  onClose,
  setIsQuizScoreModalOpen = onClose,
  selectedQuizDetail
}) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !selectedQuizDetail?.id) return;
    let isMounted = true;
    setLoading(true);

    assessmentService.getQuizAnalytics(selectedQuizDetail.id)
      .then((res) => {
        const data = res?.data || res;
        if (isMounted && data) {
          setAnalytics(data);
        }
      })
      .catch((err) => {
        console.warn('[QuizScoreModal] getQuizAnalytics fallback sang mock data:', err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedQuizDetail]);

  if (!isOpen) return null;

  const averageScore = analytics?.averageScorePercent ?? analytics?.averageScore ?? 0;
  const passRate = analytics?.passRatePercent ?? 0;
  const totalAttempts = analytics?.totalAttempts ?? 0;
  const totalPassed = analytics?.totalPassed ?? 0;
  const hardestQuestions = analytics?.hardestQuestions || [];
  const scoreDistribution = analytics?.scoreDistribution || null;
  const attemptsList = analytics?.attempts || [];

  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Chi Tiết Kết Quả Thi Của Học Viên</h3>
                <p className="text-xs text-[#667085] mt-0.5">{selectedQuizDetail?.title || 'Báo cáo khảo thí'}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsQuizScoreModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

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
                      <span className="truncate max-w-[340px]">{hq.questionText || `Câu hỏi #${hq.questionId}`}</span>
                      <span className="font-mono font-bold text-rose-700 shrink-0">
                        {Number(hq.incorrectRatePercent ?? hq.wrongRatePercent ?? 0).toFixed(1)}% sai
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#344054]">Danh sách bài thi vừa nộp:</div>
              <div className="space-y-2">
                {attemptsList.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#667085] bg-slate-50/60 rounded-xl border border-dashed border-[#EAECF0]">
                    Chưa có lượt nộp bài nào cho bài thi này.
                  </div>
                ) : (
                  attemptsList.map((att, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border border-[#EAECF0] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#101828]">{att.student}</div>
                        <div className="text-[11px] text-[#667085]">{att.email} • {att.time}</div>
                      </div>
                      <div className="text-right">
                        <div className={`font-mono font-bold text-sm ${att.pass ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {att.score} / 100
                        </div>
                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                          att.pass ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}>
                          {att.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
  );
}
