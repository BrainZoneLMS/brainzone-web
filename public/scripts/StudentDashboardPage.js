
    // In-memory Course Data (Chỉ nạp dữ liệu mẫu khi là tài khoản Demo)
    const isDemo = (() => {
      try {
        const u = JSON.parse(localStorage.getItem('currentUser') || localStorage.getItem('user_profile') || '{}');
        return Boolean(u.isDemo);
      } catch (e) {
        return false;
      }
    })();

    const allCoursesData = isDemo ? [
      {
        id: 'c1',
        title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
        instructor: 'TS. Nguyễn Hoàng Nam',
        status: 'in_progress',
        progress: 65,
        hoursStudied: '31h / 48h',
        nextLesson: '3.2 Saga Choreography vs Orchestration',
        lastActive: '2 giờ trước',
        category: 'Architecture',
        badge: 'ĐANG HỌC DỞ'
      },
      {
        id: 'c2',
        title: 'Distributed Tracing & Observability với OpenTelemetry & Grafana',
        instructor: 'ThS. Đặng Tuấn Kiệt',
        status: 'completed',
        progress: 100,
        hoursStudied: '32h / 32h',
        nextLesson: 'Đã hoàn thành toàn bộ khóa học',
        lastActive: '5 ngày trước',
        category: 'Observability',
        badge: 'ĐÃ HOÀN THÀNH',
        certCode: 'LMS-CERT-2026-8821'
      },
      {
        id: 'c3',
        title: 'Thiết Kế Hệ Thống Event-Driven Với Apache Kafka Chuyên Sâu',
        instructor: 'Kỹ sư Vũ Hải Đăng',
        status: 'in_progress',
        progress: 30,
        hoursStudied: '12h / 40h',
        nextLesson: '2.1 Kafka Partitioning & Producer Idempotence',
        lastActive: '1 ngày trước',
        category: 'Event-Driven',
        badge: 'ĐANG HỌC DỞ'
      },
      {
        id: 'c4',
        title: 'Tối Ưu Hiệu Năng CSDL PostgreSQL Cho Hệ Thống Triệu Bản Ghi',
        instructor: 'TS. Nguyễn Hoàng Nam',
        status: 'in_progress',
        progress: 10,
        hoursStudied: '4h / 36h',
        nextLesson: '1.3 Deep Dive B-Tree Index & EXPLAIN ANALYZE',
        lastActive: '3 ngày trước',
        category: 'Database',
        badge: 'MỚI BẮT ĐẦU'
      }
    ] : [];

    let currentFilterStatus = 'all';
    let currentPage = 1;
    const itemsPerPage = 4;

    function initDashboard() {
      filterAndRenderCourses();
      switchDashTab(location.hash.slice(1));
    }

    function switchDashTab(tab) {
      const titles = { courses: 'Khóa Học Của Tôi', certs: 'Kho Chứng Chỉ Số', notes: 'Ghi Chú Tổng Hợp' };
      if (!titles[tab]) tab = 'courses';
      ['courses', 'certs', 'notes'].forEach(t => {
        const cap = t.charAt(0).toUpperCase() + t.slice(1);
        const pane = document.getElementById('pane' + cap);
        const nav = document.getElementById('nav-' + t);
        if (pane) pane.classList.toggle('hidden', t !== tab);
        if (nav) nav.classList.toggle('is-active', t === tab);
      });
      const heading = document.getElementById('paneHeading');
      if (heading) heading.innerText = titles[tab];
      if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebarBackdrop');
      if (sb) sb.classList.remove('is-open');
      if (bd) bd.classList.add('hidden');
    }

    function toggleSidebar() {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebarBackdrop');
      if (sb) {
        sb.classList.toggle('is-open');
        if (bd) bd.classList.toggle('hidden', !sb.classList.contains('is-open'));
      }
    }

    window.addEventListener('hashchange', () => switchDashTab(location.hash.slice(1)));

    function setCourseStatusFilter(status) {
      currentFilterStatus = status;
      currentPage = 1;
      
      document.querySelectorAll('.course-filter-pill').forEach(btn => {
        if (btn.getAttribute('data-status') === status) {
          btn.className = 'course-filter-pill px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E5382E] text-white shadow-xs cursor-pointer transition-all';
        } else {
          btn.className = 'course-filter-pill px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all';
        }
      });

      filterAndRenderCourses();
    }

    function filterAndRenderCourses() {
      const query = (document.getElementById('courseSearchInput')?.value || '').trim().toLowerCase();
      const sortVal = document.getElementById('courseSortSelect')?.value || 'recent';
      const grid = document.getElementById('courseListGrid');
      const emptyView = document.getElementById('emptyEnrolledView');
      const controls = document.getElementById('courseControlsBar');
      const pagination = document.getElementById('coursePaginationBar');

      if (!grid || !emptyView) return;

      if (allCoursesData.length === 0) {
        grid.innerHTML = '';
        grid.classList.add('hidden');
        if (controls) controls.classList.add('hidden');
        if (pagination) pagination.classList.add('hidden');
        emptyView.classList.remove('hidden');
        return;
      }

      emptyView.classList.add('hidden');
      grid.classList.remove('hidden');
      if (controls) controls.classList.remove('hidden');
      if (pagination) pagination.classList.remove('hidden');

      let filtered = allCoursesData.filter(item => {
        const matchQuery = item.title.toLowerCase().includes(query) || item.instructor.toLowerCase().includes(query);
        const matchStatus = currentFilterStatus === 'all' || item.status === currentFilterStatus;
        return matchQuery && matchStatus;
      });

      // Sorting
      if (sortVal === 'progress_desc') {
        filtered.sort((a, b) => b.progress - a.progress);
      } else if (sortVal === 'progress_asc') {
        filtered.sort((a, b) => a.progress - b.progress);
      } else if (sortVal === 'title_asc') {
        filtered.sort((a, b) => a.title.localeCompare(b.title));
      }

      const totalItems = filtered.length;
      const startIndex = (currentPage - 1) * itemsPerPage;
      const paginatedItems = filtered.slice(startIndex, startIndex + itemsPerPage);

      const pageRangeEl = document.getElementById('pageRangeText');
      const totalCoursesEl = document.getElementById('totalCoursesText');
      if (pageRangeEl) pageRangeEl.innerText = totalItems > 0 ? `${startIndex + 1} - ${Math.min(startIndex + itemsPerPage, totalItems)}` : '0';
      if (totalCoursesEl) totalCoursesEl.innerText = totalItems;

      grid.innerHTML = paginatedItems.map(course => {
        const isCompleted = course.status === 'completed';
        const badgeColor = isCompleted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200';
        
        return `
          <div class="bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${badgeColor}">
                  ${course.badge}
                </span>
                <span class="text-xs font-semibold text-[#6E6E7A] flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">schedule</span>
                  <span>${course.lastActive}</span>
                </span>
              </div>

              <div>
                <span class="text-[11px] font-mono text-[#E5382E] font-bold uppercase tracking-wider">${course.category}</span>
                <h3 class="text-base font-bold text-[#0E1424] leading-snug hover:text-[#E5382E] transition-colors mt-0.5">
                  <a href="/learn-player">${course.title}</a>
                </h3>
                <p class="text-xs text-[#6E6E7A] mt-1 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-sm text-[#A6A6B0]">person</span>
                  <span>Giảng viên: <strong class="text-[#17171C]">${course.instructor}</strong></span>
                </p>
              </div>

              <div class="space-y-1.5 pt-1">
                <div class="flex items-center justify-between text-xs font-semibold">
                  <span class="text-[#6E6E7A]">Tiến độ học tập</span>
                  <span class="font-mono ${isCompleted ? 'text-emerald-600 font-bold' : 'text-[#E5382E]'}">${course.progress}% (${course.hoursStudied})</span>
                </div>
                <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-[#E5382E]'}" style="width: ${course.progress}%"></div>
                </div>
              </div>

              <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-xs text-[#6E6E7A] flex items-start gap-2">
                <span class="material-symbols-outlined text-sm text-[#E5382E] shrink-0 mt-0.5">bookmark</span>
                <div class="min-w-0">
                  <span class="text-[10px] font-bold text-[#A6A6B0] uppercase block">Bài học tiếp theo:</span>
                  <span class="font-medium text-[#17171C] truncate block">${course.nextLesson}</span>
                </div>
              </div>
            </div>

            <div class="pt-3 border-t border-[#ECECF1] flex items-center justify-between">
              <button onclick="openCourseProgressModal('${course.title}', ${course.progress})" class="text-xs font-semibold text-[#6E6E7A] hover:text-[#17171C] flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">history_edu</span>
                <span>Chi tiết tiến độ</span>
              </button>

              ${isCompleted ? `
                <div class="flex items-center gap-2">
                  <a href="/certificate-verify?cert=${course.certCode}" class="tactile-btn px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-bold text-xs hover:bg-emerald-50 cursor-pointer">
                    Xem Bằng
                  </a>
                  <button onclick="showToast('Tải PDF', 'Đang tải về bản chứng chỉ hoàn thành...', 'success')" class="tactile-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer">
                    Tải PDF
                  </button>
                </div>
              ` : `
                <a href="/learn-player" class="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">play_arrow</span>
                  <span>Tiếp Tục Học</span>
                </a>
              `}
            </div>
          </div>
        `;
      }).join('');

      renderPaginationControls(Math.ceil(totalItems / itemsPerPage));
    }

    function renderPaginationControls(totalPages) {
      const container = document.getElementById('paginationControls');
      if (!container) return;
      if (totalPages <= 1) {
        container.innerHTML = '';
        return;
      }

      let html = `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled class="p-1.5 rounded-lg border border-[#ECECF1] text-slate-300 cursor-not-allowed"' : 'class="p-1.5 rounded-lg border border-[#ECECF1] text-[#17171C] hover:bg-slate-50 cursor-pointer"'}>
          <span class="material-symbols-outlined text-sm">chevron_left</span>
        </button>
      `;

      for (let p = 1; p <= totalPages; p++) {
        if (p === currentPage) {
          html += `<button class="w-7 h-7 rounded-lg bg-[#E5382E] text-white font-bold text-xs">${p}</button>`;
        } else {
          html += `<button onclick="changePage(${p})" class="w-7 h-7 rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] font-semibold text-xs cursor-pointer">${p}</button>`;
        }
      }

      html += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled class="p-1.5 rounded-lg border border-[#ECECF1] text-slate-300 cursor-not-allowed"' : 'class="p-1.5 rounded-lg border border-[#ECECF1] text-[#17171C] hover:bg-slate-50 cursor-pointer"'}>
          <span class="material-symbols-outlined text-sm">chevron_right</span>
        </button>
      `;

      container.innerHTML = html;
    }

    function changePage(p) {
      currentPage = p;
      filterAndRenderCourses();
    }

    function openCourseProgressModal(title, progress) {
      const titleEl = document.getElementById('modalCourseTitle');
      if (titleEl) titleEl.innerText = title;
      if (typeof openModal === 'function') openModal('courseProgressModal');
    }

    function openCertIncompleteModal() {
      if (typeof openModal === 'function') openModal('certIncompleteModal');
    }

    function openCertPreviewModal(code, title) {
      const codeEl = document.getElementById('previewCertCode');
      const titleEl = document.getElementById('previewCertTitle');
      if (codeEl) codeEl.innerText = code;
      if (titleEl) titleEl.innerText = title;
      if (typeof openModal === 'function') openModal('certPreviewModal');
    }

    // Expose functions to window for React JSX inline handlers
    window.initDashboard = initDashboard;
    window.switchDashTab = switchDashTab;
    window.toggleSidebar = toggleSidebar;
    window.setCourseStatusFilter = setCourseStatusFilter;
    window.filterAndRenderCourses = filterAndRenderCourses;
    window.changePage = changePage;
    window.openCourseProgressModal = openCourseProgressModal;
    window.openCertIncompleteModal = openCertIncompleteModal;
    window.openCertPreviewModal = openCertPreviewModal;

    // Run on load or immediately if DOM is already ready in React SPA
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDashboard);
    } else {
      setTimeout(initDashboard, 50);
    }
