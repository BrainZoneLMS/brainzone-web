
    let isPlaying = true;
    let playSpeed = 1.0;
    let isSequentialMode = true;
    let isReadingMode = false;
    let autoNextTimer = null;
    let autoNextSeconds = 5;
    let currentQaFilter = 'all';

    // Q&A Thread Dataset (UC-STU-05)
    let qaThreadsData = [
      {
        id: 'qa-pinned',
        isPinned: true,
        author: 'TS. Nguyễn Hoàng Nam',
        authorRole: 'Chủ nhiệm bộ môn & Giảng viên',
        avatarBg: 'bg-[#E5382E]',
        avatarText: 'HN',
        time: '3 ngày trước',
        title: 'Lưu ý cốt lõi khi thiết kế giao tiếp Event-Driven trong Microservices',
        body: 'Khi chuyển đổi từ Monolith sang Microservices, tuyệt đối không dùng HTTP/REST đồng bộ cho chuỗi nghiệp vụ dài (Chained Calls) để tránh rủi ro Cascading Failure. Hãy ưu tiên Publish/Subscribe qua Apache Kafka kết hợp Transactional Outbox Pattern!',
        timestamp: '03:40',
        status: 'resolved',
        isMine: false,
        replies: [
          {
            author: 'Lê Quốc Bảo (Bạn)',
            role: 'Học viên',
            time: '2 ngày trước',
            body: 'Thầy cho em hỏi khi một Microservice cần query dữ liệu kết hợp từ nhiều service khác thì nên áp dụng API Gateway Aggregation hay dựng mô hình CQRS Read Model ạ?'
          },
          {
            author: 'TS. Nguyễn Hoàng Nam',
            role: 'Giảng viên',
            time: '1 ngày trước',
            body: 'Với các màn hình Dashboard phức tạp hoặc truy vấn tần suất cao, CQRS + Kafka Consumer cập nhật View DB chuyên biệt là giải pháp tối ưu nhất để giảm tải cho các core service em nhé!'
          }
        ]
      },
      {
        id: 'qa-1',
        isPinned: false,
        author: 'Lê Quốc Bảo (Bạn)',
        authorRole: 'Học viên',
        avatarBg: 'bg-emerald-600',
        avatarText: 'LB',
        time: '2 giờ trước',
        title: 'Nếu một Microservice bị sập thì làm sao đảm bảo không ảnh hưởng toàn hệ thống?',
        body: 'Trong kiến trúc Microservices phân tán, làm sao để cô lập sự cố (Fault Isolation) khi một downstream service bị timeout hoặc crash kéo dài?',
        timestamp: '07:12',
        status: 'resolved',
        isMine: true,
        replies: [
          {
            author: 'TS. Nguyễn Hoàng Nam',
            role: 'Giảng viên',
            time: '1 giờ trước',
            body: 'Cần cấu hình Circuit Breaker (Resilience4j) với Fallback method, kết hợp Rate Limiting và Bulkhead Pattern tại API Gateway để ngắt mạch ngay khi tỷ lệ lỗi vượt ngưỡng cho phép!'
          }
        ]
      },
      {
        id: 'qa-2',
        isPinned: false,
        author: 'Trần Minh Đức',
        authorRole: 'Học viên',
        avatarBg: 'bg-blue-600',
        avatarText: 'MD',
        time: '5 giờ trước',
        title: 'Khi nào nên dùng gRPC thay thế hoàn toàn RESTful API trong Microservices?',
        body: 'gRPC hiệu năng cao nhờ HTTP/2 và Protobuf, vậy có nên chuyển toàn bộ inter-service communication sang gRPC thay cho REST không ạ?',
        timestamp: '14:20',
        status: 'unresolved',
        isMine: false,
        replies: []
      }
    ];

    function initPlayer() {
      renderQaThreads();

      const flexVideo = document.getElementById('flexibleVideoPlayer');
      if (flexVideo) {
        flexVideo.addEventListener('pause', () => {
          if (!isSequentialMode) {
            flexVideo.play().catch(() => {});
          }
        });
        flexVideo.addEventListener('ended', () => {
          if (!isSequentialMode) {
            flexVideo.currentTime = 0;
            flexVideo.play().catch(() => {});
          }
        });
      }
    }

    // Playback Controls
    function togglePlay() {
      isPlaying = !isPlaying;
      document.getElementById('playIcon').innerText = isPlaying ? 'pause' : 'play_arrow';
      showToast('Trình phát video', isPlaying ? 'Đang phát video' : 'Đã tạm dừng video', 'info');
    }

    function changeSpeed() {
      const speeds = [1.0, 1.25, 1.5, 2.0];
      let idx = speeds.indexOf(playSpeed);
      playSpeed = speeds[(idx + 1) % speeds.length];
      document.getElementById('speedLabel').innerText = playSpeed.toFixed(1) + 'x';
      showToast('Tốc độ phát', 'Đã chuyển sang ' + playSpeed + 'x', 'info');
    }

    function seekVideo(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
      document.getElementById('videoProgress').style.width = pct + '%';
      
      const totalSec = 28 * 60 + 45;
      const curSec = Math.floor((pct / 100) * totalSec);
      const m = String(Math.floor(curSec / 60)).padStart(2, '0');
      const s = String(curSec % 60).padStart(2, '0');
      document.getElementById('currentTime').innerText = `${m}:${s}`;
      document.getElementById('bookmarkHudLabel').innerText = `Ghi chú mốc ${m}:${s}`;
      document.getElementById('insertTimestampBadge').innerText = `${m}:${s}`;
      document.getElementById('redisSyncLabel').innerText = `Đã lưu mốc ${m}:${s}:00 lên Redis Cache`;
    }

    function seekTo(seconds) {
      const totalSec = 28 * 60 + 45;
      const pct = (seconds / totalSec) * 100;
      document.getElementById('videoProgress').style.width = pct + '%';
      const m = String(Math.floor(seconds / 60)).padStart(2, '0');
      const s = String(seconds % 60).padStart(2, '0');
      document.getElementById('currentTime').innerText = `${m}:${s}`;
      document.getElementById('bookmarkHudLabel').innerText = `Ghi chú mốc ${m}:${s}`;
      document.getElementById('insertTimestampBadge').innerText = `${m}:${s}`;
      document.getElementById('redisSyncLabel').innerText = `Đã lưu mốc ${m}:${s}:00 lên Redis Cache`;
      showToast('Tua video', `Đã chuyển đến mốc thời gian ${m}:${s}`, 'info');
    }

    function dismissResumeBanner() {
      document.getElementById('resumePlaybackBanner').classList.add('hidden');
    }

    // Toggle Lesson Mode: Video vs Reading (UC-STU-02)
    function toggleLessonMode() {
      isReadingMode = !isReadingMode;
      const videoEl = document.getElementById('videoViewportContainer');
      const readEl = document.getElementById('readingViewportContainer');
      const icon = document.getElementById('lessonModeIcon');
      const text = document.getElementById('lessonModeText');
      const badge = document.getElementById('headerLessonTypeBadge');

      if (isReadingMode) {
        videoEl.classList.add('hidden');
        readEl.classList.remove('hidden');
        icon.innerText = 'smart_display';
        text.innerText = 'Chuyển sang Video VOD';
        badge.innerText = 'READING GUIDE';
        badge.className = 'badge badge-blue font-mono text-[9px]';
        showToast('Chế độ bài học', 'Đã chuyển sang Bài Đọc Kỹ Thuật (Reading Guide - UC-STU-02).', 'info');
      } else {
        readEl.classList.add('hidden');
        videoEl.classList.remove('hidden');
        icon.innerText = 'article';
        text.innerText = 'Chuyển sang Bài Đọc (Reading)';
        badge.innerText = 'VIDEO VOD';
        badge.className = 'badge badge-red font-mono text-[9px]';
        showToast('Chế độ bài học', 'Đã chuyển sang Trình phát Video VOD (UC-STU-02).', 'info');
      }
    }

    function markReadingCompleted() {
      showToast('Hoàn thành bài đọc', 'Hệ thống đã ghi nhận hoàn thành bài đọc (BR-PROGRESS-01). Mở khóa bài tiếp theo!', 'success');
      unlockLesson33();
    }

    // Toggle Curriculum Lock: Sequential vs Flexible (UC-STU-04)
    function toggleCurriculumLockMode() {
      isSequentialMode = !isSequentialMode;
      const badge = document.getElementById('sidebarModeBadge');
      const lockText = document.getElementById('lockModeText');
      const item33 = document.getElementById('lessonItem33');
      const icon = item33.querySelector('.lock-icon');
      const flexVideoBox = document.getElementById('flexibleModeFloatingVideo');
      const flexVideo = document.getElementById('flexibleVideoPlayer');

      if (isSequentialMode) {
        badge.innerText = 'MỞ KHÓA TUẦN TỰ';
        badge.className = 'badge badge-navy font-mono text-[10px]';
        lockText.innerText = 'Chế độ: Học Tuần Tự (Sequential)';
        icon.innerText = 'lock';
        item33.classList.add('text-[#6E6E7A]');
        if (flexVideoBox) {
          flexVideoBox.classList.add('hidden');
        }
        if (flexVideo) {
          flexVideo.pause();
        }
        showToast('Chế độ đề cương', 'Đã chuyển sang Chế độ Học Tuần Tự (Sequential Mode - UC-STU-04).', 'info');
      } else {
        badge.innerText = 'HỌC TỰ DO (FLEXIBLE)';
        badge.className = 'badge badge-green font-mono text-[10px]';
        lockText.innerText = 'Chế độ: Học Tự Do (Flexible)';
        icon.innerText = 'lock_open';
        item33.classList.remove('text-[#6E6E7A]');
        if (flexVideoBox) {
          flexVideoBox.classList.remove('hidden');
        }
        if (flexVideo) {
          flexVideo.currentTime = 0;
          flexVideo.play().catch(e => console.log('Autoplay error:', e));
        }
        showToast('Chế độ đề cương', 'Đã chuyển sang Chế độ Học Tự Do (Mở khóa toàn bộ bài học - TH4).', 'success');
      }
    }

    function handleCurriculumLessonClick(title) {
      if (isSequentialMode) {
        // UC-STU-04 TH1: Cố tình bấm vào bài bị khóa
        document.getElementById('lockedLessonModalMsg').innerText = `Bài học "${title}" đang tạm thời bị khóa. Vui lòng hoàn thành bài học 3.2 trước đó để mở khóa lộ trình học tuần tự.`;
        openModal('lockedLessonModal');
      } else {
        selectLesson(title, 'video');
      }
    }

    function unlockLesson33() {
      const item33 = document.getElementById('lessonItem33');
      const icon = item33.querySelector('.lock-icon');
      icon.innerText = 'check_circle';
      icon.className = 'material-symbols-outlined text-emerald-600 text-xs';
      item33.className = 'flex items-center justify-between py-1 text-emerald-700 font-medium cursor-pointer';
    }

    function selectLesson(title, type) {
      document.getElementById('headerLessonTitle').innerText = title;
      showToast('Chuyển bài học', `Đang tải nội dung: ${title}`, 'info');
    }

    // Auto-Next 5-Second Countdown (UC-STU-02 Luồng 6, 7 & TH4)
    function simulateReach90Percent() {
      seekTo(26 * 60); // 90%
      document.getElementById('headerProgressBar').style.width = '70%';
      document.getElementById('headerProgressPercent').innerText = '70%';

      autoNextSeconds = 5;
      const toast = document.getElementById('autoNextCountdownToast');
      const secText = document.getElementById('countdownSecondsText');
      toast.classList.remove('hidden');
      secText.innerText = autoNextSeconds;

      if (autoNextTimer) clearInterval(autoNextTimer);
      autoNextTimer = setInterval(() => {
        autoNextSeconds--;
        secText.innerText = autoNextSeconds;
        if (autoNextSeconds <= 0) {
          clearInterval(autoNextTimer);
          executeNextLesson();
        }
      }, 1000);
    }

    function cancelAutoNext() {
      if (autoNextTimer) clearInterval(autoNextTimer);
      document.getElementById('autoNextCountdownToast').classList.add('hidden');
      showToast('Đã hủy chuyển bài', 'Hệ thống đã dừng chuyển bài tự động và giữ nguyên ở bài học hiện tại (TH4).', 'info');
    }

    function executeNextLesson() {
      if (autoNextTimer) clearInterval(autoNextTimer);
      document.getElementById('autoNextCountdownToast').classList.add('hidden');
      unlockLesson33();
      selectLesson('3.3 Event-Driven Microservices với Kafka', 'video');
      showToast('Chuyển bài thành công', 'Đã chuyển sang Bài 3.3: Event-Driven Microservices với Kafka.', 'success');
    }

    // Error & Multi-device Simulations
    function retryVideoLoad() {
      document.getElementById('videoErrorOverlay').classList.add('hidden');
      showToast('Đã tải lại luồng phát', 'Kết nối video HLS đã được làm mới thành công (UC-STU-02 TH6).', 'success');
    }

    function triggerStreamConflict() {
      openModal('streamConflictModal');
    }

    function resumeStreamHere() {
      closeModal('streamConflictModal');
      showToast('Thu hồi quyền phát thành công', 'Phiên phát ở thiết bị trước đã tạm dừng. Tiếp tục học tập tại đây (UC-STU-03 TH3).', 'success');
    }

    function triggerCourseCompleted() {
      document.getElementById('headerProgressBar').style.width = '100%';
      document.getElementById('headerProgressPercent').innerText = '100%';
      openModal('courseCompleteCelebrationModal');
    }

    // Interactive Tab Switching
    function switchPlayerTab(tab) {
      ['overview', 'qa', 'notes', 'attachments'].forEach(t => {
        document.getElementById('playerPane' + t.charAt(0).toUpperCase() + t.slice(1)).classList.add('hidden');
        document.getElementById('tabBtn' + t.charAt(0).toUpperCase() + t.slice(1)).className = 'py-4 px-5 sm:px-7 font-semibold text-sm sm:text-base text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors';
      });
      document.getElementById('playerPane' + tab.charAt(0).toUpperCase() + tab.slice(1)).classList.remove('hidden');
      document.getElementById('tabBtn' + tab.charAt(0).toUpperCase() + tab.slice(1)).className = 'py-4 px-5 sm:px-7 font-bold text-sm sm:text-base border-b-2 border-[#E5382E] text-[#E5382E] flex items-center gap-2.5 shrink-0 cursor-pointer transition-colors';
    }

    // Personal Notes Logic
    function addTimestampNote() {
      switchPlayerTab('notes');
      const timeStr = document.getElementById('currentTime').innerText;
      const container = document.getElementById('notesContainer');
      const note = document.createElement('div');
      note.className = 'p-5 sm:p-6 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] flex items-start justify-between gap-4 text-sm sm:text-base animate-pop-in';
      note.innerHTML = `
        <div class="space-y-2">
          <button onclick="seekTo(${parseSec(timeStr)})" class="badge badge-red font-mono text-xs sm:text-sm cursor-pointer px-3 py-1 font-bold">
            <span class="material-symbols-outlined text-xs sm:text-sm">play_arrow</span> ${timeStr}
          </button>
          <div class="text-[#17171C] font-semibold text-sm sm:text-base leading-relaxed">Ghi chú nhanh vừa tạo tại mốc ${timeStr}.</div>
        </div>
        <button onclick="this.parentElement.remove(); updateNotesCount();" class="text-[#A6A6B0] hover:text-rose-600 p-1.5 cursor-pointer" title="Xóa ghi chú">
          <span class="material-symbols-outlined text-lg sm:text-xl">delete</span>
        </button>
      `;
      container.prepend(note);
      updateNotesCount();
      showToast('Ghi chú bài học', `Đã lưu ghi chú tại thời điểm ${timeStr} vào sổ tay cá nhân.`, 'success');
    }

    function parseSec(timeStr) {
      const parts = timeStr.split(':').map(Number);
      return parts[0] * 60 + parts[1];
    }

    function updateNotesCount() {
      const count = document.getElementById('notesContainer').children.length;
      document.getElementById('notesCount').innerText = count;
    }

    // =========================================================================
    // UC-STU-05: HỎI ĐÁP & THẢO LUẬN DƯỚI BÀI HỌC
    // =========================================================================
    function insertCurrentTimestampIntoForm() {
      const timeStr = document.getElementById('currentTime').innerText;
      const bodyInput = document.getElementById('questionBodyInput');
      bodyInput.value = `[Mốc ${timeStr}] ` + bodyInput.value;
      showToast('Gắn mốc video', `Đã chèn liên kết thời gian ${timeStr} vào câu hỏi (UC-STU-05 TH3).`, 'info');
    }

    function handleAskQuestion(e) {
      e.preventDefault();
      const title = document.getElementById('questionTitleInput').value.trim();
      const body = document.getElementById('questionBodyInput').value.trim();
      const timeStr = document.getElementById('currentTime').innerText;

      if (!title || !body) {
        showToast('Lỗi nhập liệu', 'Vui lòng điền đầy đủ tiêu đề và nội dung câu hỏi (TH4).', 'error');
        return;
      }

      qaThreadsData.unshift({
        id: 'qa-' + Date.now(),
        isPinned: false,
        author: 'Lê Quốc Bảo (Bạn)',
        authorRole: 'Học viên',
        avatarBg: 'bg-emerald-600',
        avatarText: 'LB',
        time: 'Vừa xong',
        title: title,
        body: body,
        timestamp: timeStr,
        status: 'unresolved',
        isMine: true,
        replies: []
      });

      document.getElementById('questionTitleInput').value = '';
      document.getElementById('questionBodyInput').value = '';
      document.getElementById('qaTabCount').innerText = qaThreadsData.length;
      showToast('Gửi câu hỏi thành công', 'Câu hỏi của bạn đã được đăng lên luồng thảo luận bài học.', 'success');
      renderQaThreads();
    }

    function setQaFilter(filter) {
      currentQaFilter = filter;
      document.querySelectorAll('.qa-filter-pill').forEach(btn => {
        if (btn.getAttribute('data-filter') === filter) {
          btn.className = 'qa-filter-pill px-4 py-2 rounded-xl font-bold text-xs sm:text-sm bg-[#E5382E] text-white cursor-pointer transition-all';
        } else {
          btn.className = 'qa-filter-pill px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer transition-all';
        }
      });
      renderQaThreads();
    }

    function renderQaThreads() {
      const container = document.getElementById('qaThreadsContainer');
      const query = (document.getElementById('qaSearchInput')?.value || '').trim().toLowerCase();

      let filtered = qaThreadsData.filter(item => {
        const matchQ = item.title.toLowerCase().includes(query) || item.body.toLowerCase().includes(query);
        if (!matchQ) return false;
        if (currentQaFilter === 'resolved') return item.status === 'resolved';
        if (currentQaFilter === 'mine') return item.isMine;
        return true;
      });

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="p-8 text-center bg-[#F8FAFC] rounded-2xl border border-slate-100 space-y-2">
            <span class="material-symbols-outlined text-4xl text-slate-400">forum</span>
            <div class="font-bold text-sm sm:text-base text-[#0E1424]">Không tìm thấy thảo luận nào</div>
            <p class="text-xs sm:text-sm text-[#6E6E7A]">Hãy thử đổi từ khóa tìm kiếm hoặc đặt câu hỏi mới ở khung phía trên.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.map(t => {
        return `
          <div class="p-6 sm:p-7 rounded-2xl ${t.isPinned ? 'bg-amber-50/30 border-2 border-amber-300' : 'bg-[#F8FAFC] border border-[#ECECF1]'} space-y-4 transition-all">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3.5">
                <div class="w-11 h-11 rounded-full ${t.avatarBg} text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                  ${t.avatarText}
                </div>
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-extrabold text-sm sm:text-base text-[#0E1424]">${t.author}</span>
                    ${t.isPinned ? '<span class="badge badge-amber font-mono text-[10px] sm:text-xs font-bold px-2 py-0.5">GHIM BỞI GIẢNG VIÊN</span>' : ''}
                    ${t.status === 'resolved' ? '<span class="badge badge-green font-mono text-[10px] sm:text-xs font-bold px-2 py-0.5">ĐÃ GIẢI QUYẾT</span>' : '<span class="badge badge-navy font-mono text-[10px] sm:text-xs font-bold px-2 py-0.5">CHỜ PHẢN HỒI</span>'}
                  </div>
                  <span class="text-[#6E6E7A] text-xs block mt-0.5">${t.authorRole} &bull; ${t.time}</span>
                </div>
              </div>

              <!-- Timestamp link (UC-STU-05 TH3) -->
              <div class="flex items-center gap-2">
                <button onclick="seekTo(${parseSec(t.timestamp)})" class="badge badge-red font-mono text-xs sm:text-sm hover:bg-rose-100 cursor-pointer flex items-center gap-1 px-3 py-1 font-bold" title="Tua video tới mốc này">
                  <span class="material-symbols-outlined text-sm">play_arrow</span>
                  <span>${t.timestamp}</span>
                </button>
                ${t.isMine ? `
                  <button onclick="deleteQaThread('${t.id}')" class="text-slate-400 hover:text-rose-600 p-1 cursor-pointer" title="Xóa câu hỏi của bạn (TH1)">
                    <span class="material-symbols-outlined text-base">delete</span>
                  </button>
                ` : ''}
              </div>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-extrabold text-base sm:text-lg text-[#0E1424]">${t.title}</h4>
              <p class="text-[#3F3F49] text-sm sm:text-base leading-relaxed">${t.body}</p>
            </div>

            <!-- Threaded Nested Replies -->
            ${t.replies.length > 0 ? `
              <div class="space-y-3 pt-3 border-t border-slate-200/70 pl-4 border-l-2 border-[#E5382E]">
                ${t.replies.map(r => `
                  <div class="p-4 sm:p-4.5 rounded-xl bg-white border border-slate-100 text-sm space-y-1.5">
                    <div class="flex items-center justify-between font-bold text-[#0E1424]">
                      <span>${r.author} <span class="font-normal text-slate-400 text-xs">(${r.role})</span></span>
                      <span class="text-slate-400 font-mono text-xs">${r.time}</span>
                    </div>
                    <p class="text-[#3F3F49] leading-relaxed text-sm">${r.body}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <!-- Reply Input Toggle -->
            <div class="pt-2 flex items-center justify-between text-sm">
              <button onclick="toggleReplyInput('${t.id}')" class="text-[#E5382E] font-bold hover:underline flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-base">reply</span>
                <span>Phản hồi (${t.replies.length})</span>
              </button>
            </div>

            <!-- Hidden Reply Input Box -->
            <div id="replyBox-${t.id}" class="hidden pt-2">
              <div class="flex gap-2.5">
                <input type="text" id="replyInput-${t.id}" placeholder="Nhập câu trả lời của bạn..."
                  class="flex-1 px-4 py-2.5 sm:py-3 rounded-xl border border-[#ECECF1] text-sm bg-white focus:outline-none focus:border-[#E5382E]" />
                <button onclick="submitReply('${t.id}')" class="tactile-btn px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm cursor-pointer shadow-sm">
                  Gửi
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function toggleReplyInput(id) {
      const box = document.getElementById('replyBox-' + id);
      if (box) box.classList.toggle('hidden');
    }

    function submitReply(threadId) {
      const input = document.getElementById('replyInput-' + threadId);
      const val = (input?.value || '').trim();
      if (!val) return;

      const thread = qaThreadsData.find(t => t.id === threadId);
      if (thread) {
        thread.replies.push({
          author: 'Lê Quốc Bảo (Bạn)',
          role: 'Học viên',
          time: 'Vừa xong',
          body: val
        });
        showToast('Đã gửi phản hồi', 'Phản hồi của bạn đã được đăng thành công.', 'success');
        renderQaThreads();
      }
    }

    function deleteQaThread(id) {
      qaThreadsData = qaThreadsData.filter(t => t.id !== id);
      document.getElementById('qaTabCount').innerText = qaThreadsData.length;
      showToast('Đã xóa câu hỏi', 'Câu hỏi của bạn đã được gỡ bỏ khỏi luồng thảo luận (TH1).', 'info');
      renderQaThreads();
    }

    // Run on load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initPlayer);
    } else {
      setTimeout(initPlayer, 50);
    }
  