import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/quiz-room.css';
import { useAssessment } from '../../hooks';

export default function QuizRoomPage() {
  const navigate = useNavigate();

  // Hook tích hợp Assessment Service (bài kiểm tra trắc nghiệm, tính giờ và nộp bài)
  const { quiz, fetchQuiz } = useAssessment();
  // TODO: Gọi assessmentService.submitQuizAttempt(quizId, answers) khi nộp bài thi

  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/QuizRoomPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

  return (
    <div className="quizroompage-wrapper">


  
{/* ================= TOP FIXED TELEMETRY HEADER ================= */}

  
<header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs">
    <div className="wrap min-h-20 py-3 flex items-center justify-between gap-5">
      
      {/* Exam Info */}
      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
        <a href="learn-player.html" className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#F8FAFC] hover:bg-slate-200 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0 border border-[#ECECF1] shadow-xs" title="Thoát bài thi">
          <span className="material-symbols-outlined text-xl sm:text-2xl">arrow_back</span>
        </a>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge badge-red font-mono text-[11px] sm:text-xs px-2.5 py-0.5">BÀI THI CHÍNH THỨC</span>
            <span className="badge badge-navy font-mono text-[11px] sm:text-xs px-2.5 py-0.5">TIÊU CHUẨN ĐỖ: ≥ 80%</span>
            <span className="badge badge-green font-mono text-[11px] sm:text-xs px-2.5 py-0.5 hidden sm:inline" id="headerAttemptBadge">LƯỢT LÀM 2/3</span>
          </div>
          <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-[#0E1424] truncate tracking-tight">
            Đánh Giá Cuối Khóa: Kiến Trúc Microservices Chịu Tải Cao
          </h1>
        </div>
      </div>

      {/* Telemetry: Countdown Timer, Attempt History & Submit CTA */}
      <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
        
        {/* Countdown Timer HUD (UC-STU-07) */}
        <div id="countdownTimerContainer" className="bg-[#FDECEB] border border-[#FBD8D6] px-4 sm:px-5 py-2.5 rounded-2xl flex items-center gap-2 sm:gap-2.5 transition-all shadow-xs">
          <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E] animate-pulse">timer</span>
          <span className="text-xs font-semibold text-[#6E6E7A] hidden md:inline">Thời gian:</span>
          <span id="countdownTimer" className="font-mono text-sm sm:text-base font-black text-[#E5382E] tracking-tight">24:35</span>
        </div>

        {/* History Button (UC-STU-08 TH1) */}
        <button onClick={(e) => { try { (new Function('event', 'e', "openHistoryDrawer()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-3.5 sm:px-4 py-2.5 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs">
          <span className="material-symbols-outlined text-base sm:text-lg text-blue-600">history</span>
          <span className="hidden sm:inline">Lịch Sử</span>
        </button>

        {/* Submit CTA (UC-STU-07 Luồng 6, 7) */}
        <button id="btnHeaderSubmit" onClick={(e) => { try { (new Function('event', 'e', "openSubmitConfirmModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 sm:px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all">
          Nộp Bài Thi
        </button>
      </div>

    </div>
  </header>



  
{/* ================= STATE 1: PRE-EXAM INTRO CARD (UC-STU-07 Luồng chính bước 2, 3) ================= */}

  
<div id="preExamIntroView" className="hidden flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 w-full space-y-7 animate-pop-in">
    <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-sm space-y-7 text-center">
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto shadow-inner">
        <span className="material-symbols-outlined text-3xl sm:text-4xl">quiz</span>
      </div>

      <div className="space-y-2.5 max-w-2xl mx-auto">
        <span className="badge badge-red font-mono text-[11px] sm:text-xs px-3 py-0.5">ĐỀ THI TỔNG HỢP CUỐI KHÓA</span>
        <h2 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#0E1424]">Kiểm Tra Đánh Giá Kiến Trúc Microservices</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
          Bài kiểm tra trắc nghiệm chuẩn hóa nhằm thẩm định kiến thức chuyên môn trước khi cấp Giấy chứng nhận số Ed25519.
        </p>
      </div>

      {/* Specs Matrix */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono">
        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1]">
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">SỐ LƯỢNG</div>
          <div className="text-sm sm:text-base font-extrabold text-[#0E1424] mt-1">20 Câu hỏi</div>
        </div>
        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1]">
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">THỜI GIAN</div>
          <div className="text-sm sm:text-base font-extrabold text-[#0E1424] mt-1">25 Phút</div>
        </div>
        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1]">
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">ĐIỂM ĐỖ</div>
          <div className="text-sm sm:text-base font-extrabold text-emerald-600 mt-1">≥ 80% (16/20)</div>
        </div>
        <div className="p-3.5 sm:p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1]">
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">LƯỢT LÀM LẠI</div>
          <div className="text-sm sm:text-base font-extrabold text-[#E5382E] mt-1">Lần 2 / 3</div>
        </div>
      </div>

      {/* Policy Note (BR-QUIZ-03 & BR-QUIZ-04) */}
      <div className="p-4 sm:p-5 bg-amber-50/70 border border-amber-200 rounded-2xl text-left text-xs sm:text-sm text-amber-950 space-y-2">
        <div className="font-bold text-xs sm:text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-base text-amber-700">info</span>
          <span>Quy chế khảo thí &amp; Ghi nhận điểm số:</span>
        </div>
        <ul className="list-disc pl-5 space-y-1 text-xs text-amber-900 leading-relaxed">
          <li><strong>Xáo trộn ngẫu nhiên:</strong> Thứ tự câu hỏi và các phương án lựa chọn được xáo trộn tự động cho mỗi lần làm bài (BR-QUIZ-04).</li>
          <li><strong>Ghi nhận điểm cao nhất:</strong> Điểm số chính thức của bạn sẽ là điểm số cao nhất trong tất cả các lần thi (BR-QUIZ-03).</li>
          <li><strong>Thu bài tự động:</strong> Khi đồng hồ đếm ngược về 00:00, bài thi sẽ được tự động nộp ngay lập tức (BR-QUIZ-01).</li>
        </ul>
      </div>

      <div className="pt-1">
        <button onClick={(e) => { try { (new Function('event', 'e', "startExamSession()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-7 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer">
          Bắt Đầu Làm Bài Thi Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= STATE 2: ACTIVE EXAM LAYOUT (65/35 SPLIT) ================= */}

  
<main id="activeExamWorkspace" className="flex-1 max-w-[1640px] mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-10 w-full flex flex-col gap-6">
    
    {/* Review Mode Notice Banner (When in Review Mode) */}
    <div id="reviewModeBanner" className="hidden p-4 sm:p-5 bg-blue-50 border border-blue-200 rounded-2xl text-xs sm:text-sm text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in shadow-xs">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white border border-blue-200 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
          <img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-completed.png" alt="Hoàn thành" className="w-9 h-9 sm:w-10 sm:h-10 object-contain select-none" />
        </div>
        <div>
          <div className="font-bold text-[#0E1424] text-xs sm:text-sm">Chế Độ Xem Lời Giải &amp; Phân Tích Đáp Án (Đã Nộp Bài)</div>
          <div className="text-[11px] sm:text-xs text-slate-600">Đang hiển thị đáp án của bạn, đáp án chuẩn và phân tích chuyên sâu của giảng viên.</div>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <button onClick={(e) => { try { (new Function('event', 'e', "openVerdictModalAgain()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-4 py-2.5 bg-white rounded-xl border border-blue-200 font-bold text-xs sm:text-sm text-blue-700 hover:bg-blue-100/60 cursor-pointer flex items-center gap-1.5 shadow-xs">
          <span className="material-symbols-outlined text-base">fact_check</span>
          <span>Xem Bảng Điểm</span>
        </button>
        <a href="student-dashboard.html" className="tactile-btn px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5 shadow-xs">
          <span className="material-symbols-outlined text-base">dashboard</span>
          <span>Về Dashboard</span>
        </a>
      </div>
    </div>

    {/* 2 Columns Workspace (65/35 Split) - Aligned to exact same top */}
    <div className="w-full flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
      
      {/* Left Column: Question Content & Options (65%) */}
      <div className="w-full lg:w-2/3">
        
        {/* Question Card */}
        <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-sm space-y-8">
        
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <span className="font-mono text-xs sm:text-sm font-bold text-[#E5382E] bg-[#FDECEB] px-3.5 py-1.5 rounded-xl border border-[#FBD8D6]" id="questionBadge">
            CÂU HỎI 03 / 20
          </span>
          <label id="markReviewWrapper" className="flex items-center gap-2 text-xs sm:text-sm text-[#6E6E7A] hover:text-[#17171C] cursor-pointer select-none">
            <input type="checkbox" id="markReviewCheck" onChange={(e) => { try { (new Function('event', 'e', "toggleReviewFlag()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-4 h-4 sm:w-5 sm:h-5 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer" />
            <span className="font-semibold">Đánh dấu cắm cờ xem lại</span>
          </label>
        </div>

        <div className="space-y-4">
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-[#0E1424] leading-relaxed" id="questionTitle">
            Trong mô hình Saga Pattern dạng Orchestration, khi một bước trung gian (Sub-transaction) của Inventory Service bị lỗi Out-of-Stock, Orchestrator sẽ thực hiện hành động nào sau đây để bảo đảm tính toàn vẹn dữ liệu?
          </h2>

          {/* Technical Code Reference Box */}
          <div id="questionCodeBox" className="p-4 sm:p-5 bg-[#0E1424] text-slate-200 rounded-2xl font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto shadow-inner">
            <span className="text-slate-400">// Orchestrator Compensation Dispatcher</span><br />
            <span className="text-purple-400">if</span> (event.status == <span className="text-rose-400">FAILED</span>) &#123;<br />
              sagaCoordinator.dispatchCompensation(<span className="text-emerald-400">"PaymentService.Refund"</span>);<br />
            &#125;
          </div>
        </div>

        {/* Answer Options */}
        <div className="space-y-3.5 text-xs sm:text-sm font-medium" id="answerOptionsContainer">
          {/* Rendered via JS */}
        </div>

        {/* Detailed Explanation Box (Only shown in Review Mode after submission) */}
        <div id="explanationContainer" className="hidden p-5 sm:p-6 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs sm:text-sm text-emerald-950 space-y-2.5 animate-pop-in">
          <div className="font-bold text-sm sm:text-base flex items-center gap-2 text-emerald-800">
            <span className="material-symbols-outlined text-lg sm:text-xl">lightbulb</span>
            <span>Giải Thích Đáp Án Chi Tiết (TS. Nguyễn Hoàng Nam)</span>
          </div>
          <p id="explanationText" className="leading-relaxed text-[#3F3F49] text-xs sm:text-sm">
            <strong>Đáp án chính xác: B.</strong> Trong kiến trúc phân tán microservices, do cơ sở dữ liệu bị phân tách, chúng ta không thể sử dụng giao dịch phân tán 2PC truyền thống vì gây nghẽn và giữ lock kéo dài. Orchestrator phải gửi các Compensating Transaction ngược chiều theo thứ tự đảo ngược để đưa hệ thống về trạng thái nhất quán cuối cùng (Eventual Consistency).
          </p>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-[#ECECF1] gap-4">
          <button onClick={(e) => { try { (new Function('event', 'e', "prevQuestion()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnPrevQuestion" className="tactile-btn px-5 py-2.5 rounded-2xl border border-[#ECECF1] bg-white hover:bg-[#F8FAFC] text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs">
            <span className="material-symbols-outlined text-base sm:text-lg">arrow_back</span>
            <span>Câu Trước</span>
          </button>
          <button onClick={(e) => { try { (new Function('event', 'e', "nextQuestion()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} id="btnNextQuestion" className="tactile-btn px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer">
            <span>Câu Kế Tiếp</span>
            <span className="material-symbols-outlined text-base sm:text-lg">arrow_forward</span>
          </button>
        </div>

      </div>

    </div>

    {/* Right Column: Question Jump Matrix & Filter (35%) */}
    <div className="w-full lg:w-1/3 lg:sticky lg:top-24 self-start">
      <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-sm space-y-5 max-h-[calc(100vh-7.5rem)] overflow-y-auto custom-scrollbar">
        
        {/* Countdown Timer HUD in Question Matrix */}
        <div id="matrixTimerBox" className="bg-[#FDECEB] border border-[#FBD8D6] p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-xs transition-all">
          <div className="flex items-center gap-3">
            <div id="matrixTimerIconWrap" className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-xs">
              <span id="matrixTimerIcon" className="material-symbols-outlined text-xl sm:text-2xl animate-pulse">timer</span>
            </div>
            <div>
              <div id="matrixTimerTitle" className="text-xs font-bold text-[#0E1424]">Thời Gian Còn Lại</div>
              <div id="matrixTimerSub" className="text-[11px] text-[#6E6E7A]">Tự động nộp khi hết giờ</div>
            </div>
          </div>
          <span id="matrixCountdownTimer" className="font-mono text-xl sm:text-2xl font-black text-[#E5382E] tracking-tight">24:35</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <h3 className="font-extrabold text-sm sm:text-base text-[#0E1424]" id="matrixHeadingTitle">Ma Trận Câu Hỏi (20 Câu)</h3>
          <span className="font-mono text-[11px] sm:text-xs text-[#E5382E] font-bold px-2.5 py-1 bg-[#FDECEB] rounded-lg" id="matrixProgressCount">14 / 20 ĐÃ LÀM</span>
        </div>

        {/* 4 State Legend (Taking Exam) */}
        <div id="matrixLegendTaking" className="grid grid-cols-2 gap-2.5 text-xs text-[#6E6E7A] pt-3 border-t border-[#ECECF1]">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-[#E5382E] shrink-0"></span>
            <span>Đã trả lời (14)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded border-2 border-[#E5382E] bg-[#FDECEB] shrink-0"></span>
            <span>Đang chọn</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-[#F8FAFC] border border-[#ECECF1] shrink-0"></span>
            <span>Chưa làm (6)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-amber-400 shrink-0"></span>
            <span>Đã cắm cờ (1)</span>
          </div>
        </div>

        {/* Review Mode Legend (After Submission) */}
        <div id="matrixLegendReview" className="hidden grid grid-cols-2 gap-2.5 text-xs text-[#6E6E7A] pt-3 border-t border-[#ECECF1]">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500 shrink-0"></span>
            <span>Trả lời đúng (18)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-rose-500 shrink-0"></span>
            <span>Trả lời sai (2)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded border-2 border-[#0E1424] bg-slate-100 shrink-0"></span>
            <span>Đang xem</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-[#F8FAFC] border border-[#ECECF1] shrink-0"></span>
            <span>Bỏ trống</span>
          </div>
        </div>

        {/* Matrix Filter Pills (UX-FIRST) */}
        <div id="matrixFilterBar" className="flex items-center gap-2 pt-1 overflow-x-auto text-xs">
          <button onClick={(e) => { try { (new Function('event', 'e', "setMatrixFilter('all')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-mfilter="all" className="matrix-filter-pill px-3 py-1.5 rounded-xl font-bold bg-[#E5382E] text-white cursor-pointer shadow-xs">Tất cả (20)</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "setMatrixFilter('unanswered')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-mfilter="unanswered" className="matrix-filter-pill px-3 py-1.5 rounded-xl font-semibold bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer">Chưa làm (6)</button>
          <button onClick={(e) => { try { (new Function('event', 'e', "setMatrixFilter('flagged')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} data-mfilter="flagged" className="matrix-filter-pill px-3 py-1.5 rounded-xl font-semibold bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer">Cắm cờ (1)</button>
        </div>

        {/* Matrix Grid (20 buttons) */}
        <div className="grid grid-cols-5 gap-2 font-mono text-xs sm:text-sm pt-2" id="questionMatrixGrid">
          {/* Rendered via JS */}
        </div>

        <button id="btnMatrixSubmit" onClick={(e) => { try { (new Function('event', 'e', "openSubmitConfirmModal()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn w-full py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all">
          Nộp Bài
        </button>

        {/* Link xem chi tiết đáp án dưới cùng ma trận sau khi nộp */}
        <div id="matrixReviewLinkWrap" className="hidden text-center pt-1.5">
          <a href="javascript:void(0)" onClick={(e) => { try { (new Function('event', 'e', "toggleReviewMode(true)")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#E5382E] hover:text-[#CC2E25] hover:underline cursor-pointer transition-all group">
            <span>Xem chi tiết đáp án</span>
            <span className="font-extrabold group-hover:translate-x-1 transition-transform">→</span>
          </a>
        </div>

      </div>
    </div>

    </div>

  </main>


  
{/* ================= SUBMIT CONFIRMATION MODAL (UC-STU-07 Luồng 7, 8 & TH3) ================= */}

  
<div id="submitConfirmModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-5 animate-pop-in text-center">
      
      <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-xs">
        <span className="material-symbols-outlined text-3xl sm:text-4xl">assignment_late</span>
      </div>

      <div className="space-y-2">
        <h3 className="text-lg sm:text-xl font-bold text-[#0E1424]">Xác Nhận Nộp Bài Kiểm Tra?</h3>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed" id="submitConfirmSummaryText">
          Bạn đã hoàn thành <strong className="text-[#0E1424]">14 / 20 câu</strong>. Vẫn còn <strong className="text-[#E5382E]">6 câu chưa trả lời</strong> (các câu bỏ trống sẽ được tính là câu sai).
        </p>
      </div>

      <div className="p-3.5 sm:p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-mono text-[#6E6E7A] flex items-center justify-between">
        <span className="font-sans font-medium">Thời gian còn lại:</span>
        <span className="font-extrabold text-base sm:text-lg text-[#E5382E]" id="modalRemainingTimer">24:35</span>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('submitConfirmModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="flex-1 py-3 rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-bold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">
          Quay Lại Làm Tiếp
        </button>
        <button onClick={(e) => { try { (new Function('event', 'e', "executeFinalSubmit()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer">
          Vẫn Nộp Bài Ngay
        </button>
      </div>
    </div>
  </div>


  
{/* ================= INSTANT GRADING VERDICT MODAL (UC-STU-07 Luồng 9, 10 & TH4) ================= */}

  
<div id="verdictModal" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border-2 shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-5 animate-pop-in text-center relative" id="verdictCardBorder">
      
      {/* Close button on top right of modal */}
      <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('verdictModal')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer" title="Đóng">
        <span className="material-symbols-outlined text-xl sm:text-2xl">close</span>
      </button>

      {/* Mascot Completed Sticker (Hiển thị khi nộp bài) */}
      <div id="verdictStickerContainer" className="flex justify-center -mt-1 mb-1">
        <img id="verdictStickerImg" src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-completed.png" alt="Hoàn thành bài thi!" className="w-32 h-32 sm:w-40 sm:h-40 object-contain animate-pop-in drop-shadow-md select-none" />
      </div>

      <div className="w-18 h-18 rounded-full hidden items-center justify-center mx-auto shadow-xs" id="verdictIconContainer">
        <span className="material-symbols-outlined text-3xl sm:text-4xl" id="verdictIcon">verified</span>
      </div>

      <div className="space-y-1.5">
        <span className="badge font-mono text-[11px] sm:text-xs px-3 py-0.5" id="verdictBadge">KẾT QUẢ: ĐẠT YÊU CẦU (PASS ≥ 80%)</span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]" id="verdictTitle">Chúc Mừng Bạn Đã Hoàn Thành Bài Thi!</h2>
        <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed" id="verdictDesc">Hệ thống đã ghi nhận và chấm điểm tự động tức thì theo tiêu chuẩn BR-QUIZ-02.</p>
      </div>

      {/* Score Ring Summary */}
      <div className="p-5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 font-mono">
        <div>
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">ĐIỂM SỐ</div>
          <div className="text-xl sm:text-2xl font-black text-[#E5382E] mt-1.5" id="verdictScore">18 / 20</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">TỶ LỆ ĐÚNG</div>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1.5" id="verdictAccuracy">90%</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase tracking-wider">THỜI GIAN LÀM</div>
          <div className="text-xl sm:text-2xl font-black text-[#0E1424] mt-1.5" id="verdictTimeSpent">20:25</div>
        </div>
      </div>

      {/* Highest Score & Retake Policy Callout (BR-QUIZ-03) */}
      <div className="p-3.5 sm:p-4 bg-amber-50/60 rounded-2xl border border-amber-200 text-xs text-amber-950 font-medium text-left leading-relaxed">
        💡 <strong>Điểm số cao nhất được lưu:</strong> <span id="highestScoreRecordedText" className="font-bold">18/20 (90%)</span> • Số lượt làm lại còn lại: <strong id="retakesLeftText">1 lượt</strong>.
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
        <button id="btnRetakeAction" onClick={(e) => { try { (new Function('event', 'e', "retakeExam()")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="w-full sm:flex-1 py-3 rounded-2xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#0E1424] cursor-pointer transition-all">
          Làm Lại Bài Thi
        </button>
        <a id="btnGetCertAction" href="student-dashboard.html" className="tactile-btn w-full sm:flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all">
          <span className="material-symbols-outlined text-base sm:text-lg">workspace_premium</span>
          <span>Nhận Bằng</span>
        </a>
      </div>

      {/* Link xem chi tiết đáp án ở dưới cùng với dấu -> */}
      <div className="pt-2.5 border-t border-[#ECECF1]/70">
        <a href="javascript:void(0)" onClick={(e) => { try { (new Function('event', 'e', "closeModal('verdictModal'); toggleReviewMode(true);")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#E5382E] hover:text-[#CC2E25] hover:underline cursor-pointer transition-all group">
          <span>Xem chi tiết đáp án</span>
          <span className="font-extrabold group-hover:translate-x-1 transition-transform">→</span>
        </a>
      </div>

    </div>
  </div>


  
{/* ================= ATTEMPT HISTORY DRAWER ================= */}

  
<div id="historyDrawer" className="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl p-8 sm:p-10 space-y-6 sm:space-y-7 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
      
      {/* Drawer Header */}
      <div className="flex items-start justify-between pb-5 border-b border-[#ECECF1]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] text-[#0E1424] flex items-center justify-center shrink-0 shadow-2xs">
            <span className="material-symbols-outlined text-2xl">history</span>
          </div>
          <div>
            <h2 className="font-extrabold text-lg sm:text-xl text-[#0E1424]">Lịch Sử Các Lần Làm Bài</h2>
            <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Kết quả công nhận theo lần điểm cao nhất • Chuẩn đạt ≥ 80%</p>
          </div>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('historyDrawer')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer" title="Đóng">
          <span className="material-symbols-outlined text-xl sm:text-2xl">close</span>
        </button>
      </div>

      {/* Quick Summary (3 minimalist cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Stat 1: Điểm Cao Nhất */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] flex flex-col justify-between">
          <span className="text-[11px] font-bold text-[#6E6E7A] uppercase tracking-wider">Điểm Cao Nhất</span>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-[#0E1424] font-mono">18<span className="text-base text-[#6E6E7A] font-medium">/20</span></span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md">90% • Đạt</span>
          </div>
          <span className="text-xs text-[#6E6E7A]">Vượt chuẩn đỗ (+10%)</span>
        </div>

        {/* Stat 2: Số Lần Đã Thi */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] flex flex-col justify-between">
          <span className="text-[11px] font-bold text-[#6E6E7A] uppercase tracking-wider">Số Lần Đã Làm</span>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-[#0E1424] font-mono">2<span className="text-base text-[#6E6E7A] font-medium">/3</span></span>
            <span className="text-xs font-semibold text-[#6E6E7A]">lượt thi</span>
          </div>
          <span className="text-xs text-blue-600 font-medium">Còn lại 1 lượt làm lại</span>
        </div>

        {/* Stat 3: Thời Gian Nhanh Nhất */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] flex flex-col justify-between">
          <span className="text-[11px] font-bold text-[#6E6E7A] uppercase tracking-wider">Thời Gian Nhanh Nhất</span>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-[#0E1424] font-mono">20:25</span>
            <span className="text-xs font-semibold text-[#6E6E7A]">phút</span>
          </div>
          <span className="text-xs text-[#6E6E7A]">Thời lượng đề: 25:00</span>
        </div>
      </div>

      {/* Attempt Cards List */}
      <div className="space-y-3.5">

        {/* Attempt #2 (Passed - Best Score) */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-5 sm:p-6 transition-all hover:border-emerald-300 hover:shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-base text-[#0E1424]">Lần làm bài 02</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                Điểm cao nhất • Đạt
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6E7A] font-mono">
              <span className="material-symbols-outlined text-sm text-slate-400">calendar_today</span>
              <span>18/09/2026 • 20:30</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Điểm số</div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-700 font-mono mt-0.5">
                  18<span className="text-base text-[#6E6E7A] font-medium">/20</span>
                  <span className="text-xs font-bold text-emerald-600 font-sans ml-1.5">(90%)</span>
                </div>
              </div>
              <div className="h-8 w-px bg-[#ECECF1] hidden sm:block"></div>
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Chi tiết câu</div>
                <div className="text-sm font-semibold text-[#0E1424] mt-1">
                  <span className="text-emerald-700 font-bold">18 đúng</span> • <span className="text-rose-600 font-bold">2 sai</span>
                </div>
              </div>
              <div className="h-8 w-px bg-[#ECECF1] hidden sm:block"></div>
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Thời gian</div>
                <div className="text-sm font-semibold text-[#0E1424] mt-1">20 phút 25 giây</div>
              </div>
            </div>

            <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('historyDrawer'); toggleReviewMode(true);")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-base">fact_check</span>
              <span>Xem Lời Giải</span>
            </button>
          </div>
        </div>

        {/* Attempt #1 (Failed) */}
        <div className="rounded-2xl border border-[#ECECF1] bg-white p-5 sm:p-6 transition-all hover:border-slate-300 hover:shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-base text-[#0E1424]">Lần làm bài 01</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-[#6E6E7A]">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                Chưa đạt
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6E7A] font-mono">
              <span className="material-symbols-outlined text-sm text-slate-400">calendar_today</span>
              <span>14/09/2026 • 14:15</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Điểm số</div>
                <div className="text-2xl sm:text-3xl font-black text-rose-600 font-mono mt-0.5">
                  13<span className="text-base text-[#6E6E7A] font-medium">/20</span>
                  <span className="text-xs font-bold text-rose-600 font-sans ml-1.5">(65%)</span>
                </div>
              </div>
              <div className="h-8 w-px bg-[#ECECF1] hidden sm:block"></div>
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Chi tiết câu</div>
                <div className="text-sm font-semibold text-[#0E1424] mt-1">
                  <span className="text-emerald-700 font-bold">13 đúng</span> • <span className="text-rose-600 font-bold">7 sai</span>
                </div>
              </div>
              <div className="h-8 w-px bg-[#ECECF1] hidden sm:block"></div>
              <div>
                <div className="text-[11px] font-semibold text-[#6E6E7A] uppercase tracking-wider">Thời gian</div>
                <div className="text-sm font-semibold text-[#0E1424] mt-1">24 phút 10 giây</div>
              </div>
            </div>

            <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('historyDrawer'); toggleReviewMode(true);")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-5 py-2.5 bg-[#F8FAFC] hover:bg-slate-100 text-[#0E1424] border border-[#ECECF1] rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0">
              <span className="material-symbols-outlined text-base">visibility</span>
              <span>Xem Lại</span>
            </button>
          </div>
        </div>

      </div>

      {/* Footer Note & Close */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#ECECF1]">
        <div className="flex items-center gap-2 text-xs text-[#6E6E7A]">
          <span className="material-symbols-outlined text-base text-[#0E1424]">info</span>
          <span>Bạn vẫn còn <strong>1 lượt làm bài</strong> nếu muốn cải thiện kết quả.</span>
        </div>
        <button onClick={(e) => { try { (new Function('event', 'e', "closeModal('historyDrawer')")).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }} className="tactile-btn px-6 py-2.5 rounded-xl bg-[#0E1424] hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer shadow-xs transition-all">
          Đóng
        </button>
      </div>
    </div>
  </div>


  
{/* Shared Global Modals & JS Components */}

  



  
{/* Quiz Room Controller (UC-STU-07 & UC-STU-08) */}

  





    </div>
  );
}
