import React from 'react';
import { MOCK_STUDENT_ATTEMPTS } from '../instructorMockData';

export default function QuizScoreModal({
  isOpen,
  onClose,
  setIsQuizScoreModalOpen = onClose,
  selectedQuizDetail
}) {
  if (!isOpen) return null;
  return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Chi Tiết Kết Quả Thi Của Học Viên</h3>
                <p className="text-xs text-[#667085] mt-0.5">{selectedQuizDetail.title}</p>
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
                <div className="text-lg font-bold font-mono text-[#101828]">87.0</div>
                <div className="text-[11px] text-[#667085]">Điểm trung bình</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-lg font-bold font-mono text-emerald-800">80.0%</div>
                <div className="text-[11px] text-emerald-700">Tỷ lệ đạt chuẩn</div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-lg font-bold font-mono text-blue-800">5</div>
                <div className="text-[11px] text-blue-700">Lượt thi gần nhất</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#344054]">Danh sách bài thi vừa nộp:</div>
              <div className="space-y-2">
                {MOCK_STUDENT_ATTEMPTS.map((att, i) => (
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
                ))}
              </div>
            </div>
          </div>
        </div>
  );
}
