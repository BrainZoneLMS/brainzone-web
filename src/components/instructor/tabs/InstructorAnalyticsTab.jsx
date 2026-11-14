import React from 'react';
import InstructorPerformanceChart from '../charts/InstructorPerformanceChart';

export default function InstructorAnalyticsTab({
  analyticsRange,
  setAnalyticsRange,
  addToast
}) {
  return (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Range Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">Báo Cáo Hiệu Năng - Thống Kê</h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Chỉ số hoàn thành, tỷ lệ vượt qua bài thi và điểm rơi rớt qua các module
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={analyticsRange}
                      onChange={(e) => {
                        setAnalyticsRange(e.target.value);
                        addToast('Cập nhật khung thời gian', `Đang phân tích số liệu: ${e.target.value}`, 'info');
                      }}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
                    >
                      <option value="7d">7 ngày qua</option>
                      <option value="30d">30 ngày qua (Mặc định)</option>
                      <option value="90d">Quý này (90 ngày)</option>
                      <option value="all">Toàn thời gian</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => addToast('Xuất báo cáo CSV', 'File báo cáo hiệu năng học viên đang được tải về máy.', 'success')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-xs font-bold text-[#344054] shadow-2xs cursor-pointer flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-base text-[#D92D20]">download</span>
                      <span>Xuất CSV</span>
                    </button>
                  </div>
                </div>

                {/* 5 High-Impact Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Tỷ Lệ Hoàn Thành</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">78.4%</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +2.1% chu kỳ này</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Học Viên Tích Cực</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">3,840</div>
                    <div className="text-xs text-[#667085] mt-1">Học ít nhất 3 bài/tuần</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Tỷ Lệ Rời Rạc (Drop-off)</span>
                    <div className="text-2xl font-bold font-mono text-rose-600 mt-2">12.2%</div>
                    <div className="text-xs text-[#667085] mt-1">Tập trung ở Module 3</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Điểm Quiz TB</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">84.5</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">Tỷ lệ đỗ 89.2%</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Đánh Giá TB</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">4.8 / 5.0</div>
                    <div className="text-xs text-amber-600 font-semibold mt-1">★ ★ ★ ★ ★ (1,420 vote)</div>
                  </div>
                </div>

                {/* Biểu Đồ Hiệu Năng & Xu Hướng Hoàn Thành */}
                <InstructorPerformanceChart range={analyticsRange} />

                {/* Drop-off by Module Visual Progress */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                  <div className="border-b border-[#F2F4F7] pb-3">
                    <h3 className="text-base font-bold text-[#101828]">Phân Tích Tỷ Lệ Hoàn Thành Qua Từng Module</h3>
                    <p className="text-xs text-[#667085] mt-0.5">Xác định các điểm nghẽn khiến học viên chững lại</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 1: Nền Tảng Domain-Driven Design (DDD)</span>
                        <span className="font-mono text-emerald-700 font-bold">94% Hoàn thành</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '94%' }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 2: Event-Driven Architecture - Message Broker</span>
                        <span className="font-mono text-emerald-700 font-bold">82% Hoàn thành</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82%' }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 3: Distributed Transactions - Saga Pattern</span>
                        <span className="font-mono text-amber-700 font-bold">71% Hoàn thành (Cần bổ sung video bài 3.3)</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: '71%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
  );
}
