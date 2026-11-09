
    // =========================================================================
    // LOCAL STATE & DATA STORE (100% Comprehensive Mock Data)
    // =========================================================================
    let currentVersionMode = 'draft'; // 'live' | 'draft'
    let currentCourseStatus = 'published'; // 'draft' | 'pending_review' | 'published' | 'pending_update' | 'rejected'
    let hasRejectedFeedback = false;
    let pendingConfirmCallback = null;

    // Course Data Mock
    let courseData = {
      id: 'CRS-8821',
      title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
      status: 'published',
      modules: [
        {
          id: 'mod-1',
          title: 'Module 1: Nền Tảng Domain-Driven Design (DDD)',
          isLive: true,
          lessons: [
            {
              id: 'les-1-1',
              title: '1.1 Strategic Design: Bounded Contexts',
              type: 'video',
              duration: '15:00',
              freePreview: true,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: [
                { id: 'att-1', name: 'Slide-Bai-01-DDD-Strategic.pptx', size: '14.2 MB', ext: 'pptx' },
                { id: 'att-2', name: 'Giao-Trinh-DDD-Tom-Tat.pdf', size: '3.8 MB', ext: 'pdf' }
              ]
            },
            {
              id: 'les-1-2',
              title: '1.2 Aggregate Roots & Consistency Boundaries',
              type: 'video',
              duration: '22:00',
              freePreview: false,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: [
                { id: 'att-3', name: 'SourceCode-AggregateRoot-Pattern.zip', size: '8.4 MB', ext: 'zip' }
              ]
            },
            {
              id: 'les-1-3',
              title: '1.3 Hướng dẫn thiết lập môi trường Docker cụm',
              type: 'reading',
              duration: '10 phút đọc',
              freePreview: false,
              isNewInDraft: false,
              attachments: []
            }
          ],
          quiz: {
            id: 'quiz-1',
            title: 'Bài Kiểm Tra Nền Tảng Domain-Driven Design',
            duration: 30,
            passScore: 80,
            questionCount: 10
          }
        },
        {
          id: 'mod-2',
          title: 'Module 2: Event-Driven Architecture & Message Broker',
          isLive: true,
          lessons: [
            {
              id: 'les-2-1',
              title: '2.1 Apache Kafka Architecture & Partitioning Strategy',
              type: 'video',
              duration: '25:30',
              freePreview: false,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: [
                { id: 'att-4', name: 'Kafka-Cluster-Topology.png', size: '2.1 MB', ext: 'png' }
              ]
            },
            {
              id: 'les-2-2',
              title: '2.2 Consumer Groups, Rebalance Protocol & Offset Commit',
              type: 'video',
              duration: '30:15',
              freePreview: false,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: []
            }
          ],
          quiz: null
        },
        {
          id: 'mod-3',
          title: 'Module 3: Distributed Transactions & Saga Pattern',
          isLive: true,
          hasDraftEdits: true,
          lessons: [
            {
              id: 'les-3-1',
              title: '3.1 Dual Write Problem & Cơ Chế 2-Phase Commit (2PC)',
              type: 'video',
              duration: '18:40',
              freePreview: false,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: []
            },
            {
              id: 'les-3-2',
              title: '3.2 Saga Choreography vs Orchestration',
              type: 'video',
              duration: '28:45',
              freePreview: false,
              isNewInDraft: false,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: [
                { id: 'att-5', name: 'Saga-State-Machine-Sample.zip', size: '12.5 MB', ext: 'zip' }
              ]
            },
            // Draft-only lesson (UC-INS-11)
            {
              id: 'les-3-3',
              title: '3.3 Transactional Outbox Pattern với Debezium CDC',
              type: 'video',
              duration: '32:10',
              freePreview: false,
              isNewInDraft: true,
              videoSource: 'minio',
              videoStatus: 'ready',
              attachments: [
                { id: 'att-6', name: 'docker-compose-debezium-postgres.yml', size: '15.4 KB', ext: 'zip' }
              ]
            }
          ],
          quiz: {
            id: 'quiz-3',
            title: 'Bài Kiểm Tra Chuyên Sâu: Saga & Distributed Transactions',
            duration: 45,
            passScore: 80,
            questionCount: 10
          }
        }
      ]
    };

    // Question Bank Data Store (UC-INS-05)
    let questionBank = [
      {
        id: 'Q-DDD-01',
        module: 'Module 1',
        type: 'single',
        difficulty: 'medium',
        content: 'Aggregate Root trong kiến trúc Domain-Driven Design (DDD) giữ vai trò chính là gì?',
        options: [
          { text: 'Là điểm truy cập duy nhất để bảo đảm các bất biến (invariants) bên trong Aggregate', isCorrect: true },
          { text: 'Là lớp trung gian chịu trách nhiệm kết nối trực tiếp CSDL qua ORM', isCorrect: false },
          { text: 'Là thành phần tự động phát sự kiện tới toàn bộ người dùng', isCorrect: false },
          { text: 'Là nơi xử lý xác thực bảo mật và phân quyền vai trò người dùng', isCorrect: false }
        ],
        explanation: 'Aggregate Root là điểm kiểm soát ranh giới duy nhất bảo vệ tính toàn vẹn của dữ liệu và các quy tắc nghiệp vụ bất biến.'
      },
      {
        id: 'Q-DDD-02',
        module: 'Module 1',
        type: 'boolean',
        difficulty: 'easy',
        content: 'Hai Bounded Contexts khác nhau hoàn toàn có thể sử dụng cùng một thuật ngữ (ví dụ: "User") với ý nghĩa và mô hình dữ liệu hoàn toàn khác nhau.',
        options: [
          { text: 'Đúng (Chính xác theo chuẩn thiết kế chiến lược DDD)', isCorrect: true },
          { text: 'Sai (Mỗi khái niệm trong hệ thống bắt buộc phải đồng nhất một Schema)', isCorrect: false }
        ],
        explanation: 'Trong DDD, mỗi Bounded Context có ngôn ngữ chung (Ubiquitous Language) riêng biệt phù hợp với phạm vi ngữ cảnh cụ thể.'
      },
      {
        id: 'Q-SAGA-01',
        module: 'Module 3',
        type: 'multiple',
        difficulty: 'hard',
        content: 'Những hạn chế lớn nhất của phương pháp Saga Choreography (dựa trên Event phân tán) khi hệ thống phát triển là gì? (Chọn các phương án đúng)',
        options: [
          { text: 'Nguy cơ phụ thuộc vòng lặp (Cyclic Dependencies) giữa các Microservices', isCorrect: true },
          { text: 'Khó khăn trong việc theo dõi và gỡ lỗi toàn bộ quy trình nghiệp vụ tổng thể', isCorrect: true },
          { text: 'Tất cả các dịch vụ đều phải dùng chung một cơ sở dữ liệu vật lý duy nhất', isCorrect: false },
          { text: 'Độ phức tạp khi kiểm thử tích hợp tăng cao theo cấp số nhân', isCorrect: true }
        ],
        explanation: 'Saga Choreography thiếu một bộ điều phối trung tâm nên khi quy trình có trên 4-5 bước sẽ rất dễ phát sinh vòng lặp và mù mờ về bức tranh tổng thể.'
      },
      {
        id: 'Q-SAGA-02',
        module: 'Module 3',
        type: 'single',
        difficulty: 'hard',
        content: 'Khi dùng Saga Orchestration, nếu Orchestrator bị crash giữa chừng thì cơ chế nào đảm bảo tính toàn vẹn trạng thái?',
        options: [
          { text: 'Orchestrator lưu trạng thái từng bước vào State Machine Store bền vững trước khi gửi lệnh', isCorrect: true },
          { text: 'Tự động kích hoạt giao thức 2-Phase Commit trên toàn bộ CSDL', isCorrect: false },
          { text: 'Hệ thống tự động hủy đơn hàng và xóa trắng dữ liệu của phiên', isCorrect: false },
          { text: 'Thử lại vô hạn lần cho đến khi thành công', isCorrect: false }
        ],
        explanation: 'Saga Orchestrator duy trì bản ghi trạng thái (Saga Log/State Store) để khi phục hồi sau crash có thể tiếp tục bước tiếp theo hoặc chạy các giao dịch bù trừ.'
      }
    ];

    // Q&A Mock Data (UC-INS-08)
    let qaThreads = [
      {
        id: 'qa-1',
        studentName: 'Trần Minh Đức',
        studentEmail: 'duc.tran@vng.com.vn',
        lessonContext: 'Bài 3.2: Saga Choreography vs Orchestration',
        time: '2 giờ trước',
        isPinned: true,
        isResolved: false,
        content: 'Thầy cho em hỏi: nếu Orchestrator bị crash giữa chừng lúc đang gửi lệnh giao dịch bù trừ (Compensating Transaction) thì có nguy cơ bị trừ tiền 2 lần không ạ?',
        replies: [
          {
            id: 'rep-1',
            author: 'TS. Nguyễn Hoàng Nam (Giảng viên)',
            time: '1 giờ trước',
            content: 'Chào Đức! Câu hỏi rất thực chiến. Để chống trừ tiền 2 lần, dịch vụ thanh toán bắt buộc phải hỗ trợ tính lũy đẳng (Idempotency Key). Khi Orchestrator tỉnh lại và gửi lại lệnh bù trừ với cùng transaction_id, dịch vụ thanh toán sẽ nhận diện và không thực thi lặp lại.',
            isInstructor: true
          }
        ]
      },
      {
        id: 'qa-2',
        studentName: 'Phạm Hồng Ánh',
        studentEmail: 'anh.pham@tech.vn',
        lessonContext: 'Bài 1.1: Strategic Design: Bounded Contexts',
        time: '5 giờ trước',
        isPinned: false,
        isResolved: true,
        content: 'Chào giảng viên, tài liệu tham khảo sách Domain-Driven Design Distilled của Vaughn Vernon có phiên bản dịch tiếng Việt không ạ?',
        replies: [
          {
            id: 'rep-2',
            author: 'TS. Nguyễn Hoàng Nam (Giảng viên)',
            time: '4 giờ trước',
            content: 'Chào Ánh, hiện cuốn Distilled chỉ có bản tiếng Anh gốc. Tuy nhiên trong mục Tài liệu đính kèm của bài 1.1 mình đã tổng hợp bản tóm tắt 20 trang bằng tiếng Việt để các bạn tiện ôn tập nhé.',
            isInstructor: true
          }
        ]
      },
      {
        id: 'qa-3',
        studentName: 'Hoàng Quốc Việt',
        studentEmail: 'viet.hq@fintech.io',
        lessonContext: 'Bài 3.3: Transactional Outbox Pattern với Debezium',
        time: '1 ngày trước',
        isPinned: false,
        isResolved: false,
        content: 'Em chạy docker-compose nhưng Debezium Connector báo lỗi không tìm thấy plugin logical decoding `pgoutput`. Có cần đổi cấu hình Postgres không ạ?',
        replies: []
      }
    ];

    // Announcements Mock Data (UC-INS-09)
    let announcementsData = [
      {
        id: 'anc-1',
        title: 'Cập nhật bài giảng 3.3 & Mẫu Docker Compose Debezium CDC',
        time: 'Hôm qua lúc 15:30',
        content: 'Chào toàn thể các kỹ sư, mình vừa bổ sung video thực hành chi tiết bài 3.3 về Transactional Outbox Pattern kết hợp Debezium CDC. Các bạn có thể tải file compose mẫu trong tab Tài liệu đính kèm.',
        inAppSent: 14820,
        emailSent: 12450,
        isEdited: false
      },
      {
        id: 'anc-2',
        title: 'Lịch giải đáp trực tiếp (Office Hour) chuyên đề Phân rã Microservices',
        time: '5 ngày trước',
        content: 'Buổi Office Hour trực tuyến tháng này sẽ diễn ra vào tối thứ Năm (20:00). Các bạn hãy chuẩn bị trước các câu hỏi về Bounded Contexts trong mục Hỏi đáp nhé!',
        inAppSent: 14820,
        emailSent: 12100,
        isEdited: true
      }
    ];

    // =========================================================================
    // INITIALIZATION & TAB CONTROLLER
    // =========================================================================
    function initInstructorStudioApp() {
      renderCurriculum();
      renderQuestionBank();
      renderQaThreads();
      renderAnnouncements();
      updateMetricsHUD();
      renderLatestDropdownItems();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initInstructorStudioApp);
    } else {
      setTimeout(initInstructorStudioApp, 50);
    }

    
    // =========================================================================
    // INSTRUCTOR ALL COURSES DATASET & DROPDOWN CONTROLLER
    // =========================================================================
    const instructorCoursesList = [
      {
        id: 'CRS-8821',
        title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
        status: 'live',
        statusText: 'ĐÃ XUẤT BẢN',
        badgeClass: 'badge-green',
        students: '14,820',
        modules: 3,
        videos: 6,
        completion: '78.4%',
        quizAttempts: '4,210',
        revenue: '148,200,000 đ',
        updatedAt: 'Vừa chỉnh sửa'
      },
      {
        id: 'CRS-2048',
        title: 'Lập Trình Go & Distributed Systems Core',
        status: 'draft',
        statusText: 'BẢN NHÁP v0.4',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 4,
        videos: 8,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '2 giờ trước'
      },
      {
        id: 'CRS-1002',
        title: 'Hướng Dẫn Docker & K8s Từ Cơ Bản Đến Nâng Cao',
        status: 'live',
        statusText: 'ĐÃ XUẤT BẢN',
        badgeClass: 'badge-green',
        students: '8,920',
        modules: 5,
        videos: 12,
        completion: '84.2%',
        quizAttempts: '2,680',
        revenue: '89,200,000 đ',
        updatedAt: 'Hôm qua'
      },
      {
        id: 'CRS-3101',
        title: 'Xây Dựng Hệ Thống Event Streaming với Kafka & Debezium',
        status: 'review',
        statusText: 'CHỜ DUYỆT',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 3,
        videos: 7,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '3 ngày trước'
      },
      {
        id: 'CRS-4090',
        title: 'Triển Khai CI/CD & GitOps Với ArgoCD & Kubernetes',
        status: 'live',
        statusText: 'ĐÃ XUẤT BẢN',
        badgeClass: 'badge-green',
        students: '6,410',
        modules: 6,
        videos: 14,
        completion: '72.1%',
        quizAttempts: '1,950',
        revenue: '64,100,000 đ',
        updatedAt: '5 ngày trước'
      },
      {
        id: 'CRS-5512',
        title: 'Domain-Driven Design (DDD) Trong Dự Án Doanh Nghiệp',
        status: 'draft',
        statusText: 'BẢN NHÁP v0.2',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 2,
        videos: 3,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '1 tuần trước'
      },
      {
        id: 'CRS-6190',
        title: 'Tối Ưu Hiệu Năng Cơ Sở Dữ Liệu PostgreSQL High-Load',
        status: 'live',
        statusText: 'ĐÃ XUẤT BẢN',
        badgeClass: 'badge-green',
        students: '11,200',
        modules: 4,
        videos: 10,
        completion: '81.5%',
        quizAttempts: '3,400',
        revenue: '112,000,000 đ',
        updatedAt: '2 tuần trước'
      },
      {
        id: 'CRS-7011',
        title: 'Bảo Mật API Gateway & Zero-Trust Architecture',
        status: 'review',
        statusText: 'CHỜ DUYỆT',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 3,
        videos: 5,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '2 tuần trước'
      },
      {
        id: 'CRS-8204',
        title: 'Clean Architecture & Microservices với Spring Boot 3',
        status: 'live',
        statusText: 'ĐÃ XUẤT BẢN',
        badgeClass: 'badge-green',
        students: '19,500',
        modules: 7,
        videos: 18,
        completion: '86.0%',
        quizAttempts: '6,100',
        revenue: '195,000,000 đ',
        updatedAt: '3 tuần trước'
      },
      {
        id: 'CRS-9040',
        title: 'Distributed Tracing & Monitoring Với OpenTelemetry',
        status: 'draft',
        statusText: 'BẢN NHÁP v0.1',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 2,
        videos: 2,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '1 tháng trước'
      },
      {
        id: 'CRS-9345',
        title: 'Luyện Thi Chứng Chỉ CKA - Kubernetes Administrator',
        status: 'review',
        statusText: 'CHỜ DUYỆT',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 5,
        videos: 15,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: '1 tháng trước'
      },
      {
        id: 'CRS-NEW',
        title: 'Khóa Học Mới Tạo (Chưa Có Học Viên)',
        status: 'draft',
        statusText: 'BẢN NHÁP v0.1',
        badgeClass: 'badge-amber',
        students: '0',
        modules: 0,
        videos: 0,
        completion: '0%',
        quizAttempts: '0',
        revenue: '0 đ',
        updatedAt: 'Vừa tạo'
      }
    ];

    let currentSelectedCourseId = 'CRS-8821';
    let currentCourseFilterStatus = 'all';

    function toggleCourseDropdown() {
      const menu = document.getElementById('courseDropdownMenu');
      const arrow = document.getElementById('courseDropdownArrow');
      if (!menu) return;
      const isHidden = menu.classList.contains('hidden');
      if (isHidden) {
        menu.classList.remove('hidden');
        if (arrow) arrow.classList.add('rotate-180');
      } else {
        menu.classList.add('hidden');
        if (arrow) arrow.classList.remove('rotate-180');
      }
    }

    function closeCourseDropdown() {
      const menu = document.getElementById('courseDropdownMenu');
      const arrow = document.getElementById('courseDropdownArrow');
      if (menu && !menu.classList.contains('hidden')) {
        menu.classList.add('hidden');
        if (arrow) arrow.classList.remove('rotate-180');
      }
    }

    document.addEventListener('click', function (e) {
      const container = document.getElementById('courseDropdownContainer');
      if (container && !container.contains(e.target)) {
        closeCourseDropdown();
      }
    });

    function selectCourseFromDropdown(courseId) {
      closeCourseDropdown();
      closeModal('allCoursesModal');
      handleCourseChange(courseId);
    }

    function openAllCoursesModal() {
      closeCourseDropdown();
      renderAllCoursesModalGrid();
      openModal('allCoursesModal');
    }

    function renderLatestDropdownItems() {
      const container = document.getElementById('latestCoursesList');
      if (!container) return;
      const latest3 = instructorCoursesList.slice(0, 3);
      container.innerHTML = latest3.map(c => {
        const isActive = c.id === currentSelectedCourseId;
        return `
          <button onclick="selectCourseFromDropdown('${c.id}')"
            class="w-full text-left p-3 rounded-none ${isActive ? 'bg-[#FDECEB]/70 border border-[#FBD8D6]' : 'bg-white border border-transparent hover:border-[#ECECF1] hover:bg-slate-50'} transition-all cursor-pointer flex items-center justify-between gap-3 group">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-[10px] font-mono font-bold ${isActive ? 'text-[#E5382E]' : 'text-[#6E6E7A]'}">#${c.id}</span>
                <span class="badge ${c.badgeClass} font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-none">${c.status === 'live' ? 'LIVE' : (c.status === 'draft' ? 'NHÁP' : 'CHỜ DUYỆT')}</span>
                <span class="text-[10px] text-[#6E6E7A] font-medium">${c.updatedAt}</span>
              </div>
              <div class="text-xs font-bold text-[#0E1424] truncate mt-0.5 group-hover:text-[#E5382E]">
                ${c.title}
              </div>
            </div>
            ${isActive ? `
              <span class="material-symbols-outlined text-base text-[#E5382E] shrink-0">check_circle</span>
            ` : `
              <span class="material-symbols-outlined text-base text-[#A6A6B0] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            `}
          </button>
        `;
      }).join('');
    }

    function filterAllCoursesStatus(status, btn) {
      currentCourseFilterStatus = status;
      const container = document.getElementById('allCoursesStatusFilters');
      if (container) {
        Array.from(container.children).forEach(b => {
          b.className = 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#ECECF1] text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer transition-all';
        });
        if (btn) btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E5382E] text-white cursor-pointer transition-all';
      }
      filterAllCoursesGrid();
    }

    function filterAllCoursesGrid() {
      const q = (document.getElementById('allCoursesSearchInput')?.value || '').toLowerCase().trim();
      const grid = document.getElementById('allCoursesGrid');
      if (!grid) return;

      const filtered = instructorCoursesList.filter(c => {
        const matchStatus = currentCourseFilterStatus === 'all' || c.status === currentCourseFilterStatus;
        const matchQuery = !q || c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
        return matchStatus && matchQuery;
      });

      const countEl = document.getElementById('allCoursesCountDisplay');
      if (countEl) countEl.textContent = `Hiển thị ${filtered.length} / ${instructorCoursesList.length} khóa học`;

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full py-12 text-center text-slate-400">
            <span class="material-symbols-outlined text-4xl mb-2">search_off</span>
            <p class="text-xs font-semibold">Không tìm thấy khóa học nào phù hợp với bộ lọc.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(c => {
        const isActive = c.id === currentSelectedCourseId;
        return `
          <div class="p-4 rounded-2xl border ${isActive ? 'border-[#E5382E] bg-[#FDECEB]/30 shadow-xs' : 'border-[#ECECF1] bg-white hover:border-slate-300'} transition-all flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-mono font-bold ${isActive ? 'text-[#E5382E]' : 'text-[#6E6E7A]'}">#${c.id}</span>
                <span class="badge ${c.badgeClass} font-mono text-[10px] font-bold px-2 py-0.5">${c.statusText}</span>
              </div>
              <h4 class="font-bold text-sm text-[#0E1424] mt-1.5 leading-snug line-clamp-2">${c.title}</h4>
              <div class="flex items-center gap-3 text-[11px] text-[#6E6E7A] mt-2 font-mono">
                <span><strong class="text-[#0E1424]">${c.modules}</strong> chương</span>
                <span>&bull;</span>
                <span><strong class="text-[#0E1424]">${c.videos}</strong> videos</span>
                <span>&bull;</span>
                <span><strong class="text-[#0E1424]">${c.students}</strong> học viên</span>
              </div>
            </div>
            <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <span class="text-[10px] text-[#A6A6B0]">${c.updatedAt}</span>
              ${isActive ? `
                <span class="inline-flex items-center gap-1 text-xs font-bold text-[#E5382E] px-3 py-1.5 rounded-xl bg-[#FDECEB]">
                  <span class="material-symbols-outlined text-sm">check_circle</span>
                  <span>Đang chọn</span>
                </span>
              ` : `
                <button onclick="selectCourseFromDropdown('${c.id}')" class="tactile-btn px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-[#E5382E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span>Chọn khóa này</span>
                  <span class="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              `}
            </div>
          </div>
        `;
      }).join('');
    }

    function renderAllCoursesModalGrid() {
      filterAllCoursesGrid();
    }
    // =========================================================================
    // INSTRUCTOR PROFILE MODAL CONTROLLER
    // =========================================================================
    function openInstructorProfileModal(tab = 'info') {
      if (typeof window.openProfileModal === 'function') {
        window.openProfileModal(tab);
      } else if (typeof openModal === 'function') {
        openModal('profileModal');
      }

      // Populate instructor specifics into the profile modal
      setTimeout(() => {
        const nameEl = document.getElementById('profileFullName');
        const phoneEl = document.getElementById('profilePhone');
        const initialEl = document.getElementById('profileAvatarInitial');
        const titleEl = document.querySelector('#profilePaneInfo input[value*="Senior Backend Engineer"]');
        const emailEl = document.querySelector('#profilePaneInfo input[type="email"]');
        const bioEl = document.querySelector('#profilePaneInfo textarea');

        if (nameEl) nameEl.value = 'TS. Nguyễn Nam';
        if (phoneEl) phoneEl.value = '0988 776 655';
        if (initialEl) initialEl.textContent = 'NN';
        if (emailEl) emailEl.value = 'nam.nguyen@lms.edu.vn';
        if (titleEl) titleEl.value = 'Lead Architect & Giảng viên cao cấp';
        if (bioEl) bioEl.value = 'Chuyên gia kiến trúc hệ thống phân tán, Microservices chịu tải cao và Event-driven architecture.';
      }, 50);
    }

function toggleMobileSidebar() {
      const sidebar = document.getElementById('studioSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      if (!sidebar) return;
      const isHidden = sidebar.classList.contains('hidden');
      if (isHidden) {
        sidebar.classList.remove('hidden');
        sidebar.classList.add('fixed', 'inset-y-0', 'left-0', 'z-[70]', 'flex', 'shadow-2xl');
        if (backdrop) backdrop.classList.remove('hidden');
      } else {
        sidebar.classList.add('hidden');
        sidebar.classList.remove('fixed', 'inset-y-0', 'left-0', 'z-[70]', 'shadow-2xl');
        if (backdrop) backdrop.classList.add('hidden');
      }
    }

    function switchStudioTab(tab) {
      const tabs = ['home', 'curriculum', 'media', 'quizbank', 'qa', 'announcements', 'analytics'];
      tabs.forEach(t => {
        const pane = document.getElementById('pane' + t.charAt(0).toUpperCase() + t.slice(1));
        const btn = document.getElementById('tabNav' + t.charAt(0).toUpperCase() + t.slice(1));
        if (pane) {
          pane.classList.add('hidden');
          pane.hidden = true;
        }
        if (btn) {
          btn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 cursor-pointer relative';
        }
      });

      const activePane = document.getElementById('pane' + tab.charAt(0).toUpperCase() + tab.slice(1));
      const activeBtn = document.getElementById('tabNav' + tab.charAt(0).toUpperCase() + tab.slice(1));
      if (activePane) {
        activePane.classList.remove('hidden');
        activePane.hidden = false;
      }
      if (activeBtn) {
        activeBtn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-bold rounded-xl text-white bg-[#A8241D] border border-[#A8241D] transition-all flex items-center gap-2.5 cursor-pointer shadow-2xs relative';
      }

      // Auto close mobile drawer if open
      if (window.innerWidth < 1024) {
        const sb = document.getElementById('studioSidebar');
        if (sb && !sb.classList.contains('hidden')) {
          toggleMobileSidebar();
        }
      }
    }

    // =========================================================================
    // VERSION MODE & SHADOW DRAFT HUD (UC-INS-11)
    // =========================================================================
    function setVersionMode(mode) {
      currentVersionMode = mode;
      const btnLive = document.getElementById('btnVersionLive');
      const btnDraft = document.getElementById('btnVersionDraft');
      const infoBanner = document.getElementById('shadowDraftInfoBanner');
      const curVersionBadge = document.getElementById('curriculumVersionBadge');
      const btnSubmit = document.getElementById('btnSubmitReviewText');
      const btnDiscard = document.getElementById('btnDiscardDraft');
      const sideBadge = document.getElementById('courseStatusBadgeSidebar');

      if (mode === 'live') {
        if (btnLive) btnLive.className = 'px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-950 font-bold border border-emerald-300 transition-all flex items-center gap-1 cursor-pointer shadow-2xs';
        if (btnDraft) btnDraft.className = 'px-3 py-1.5 rounded-xl text-[#6E6E7A] hover:text-[#17171C] font-semibold transition-all flex items-center gap-1 cursor-pointer';
        if (infoBanner) infoBanner.classList.add('hidden');
        if (curVersionBadge) {
          curVersionBadge.className = 'badge badge-green text-[10px] font-mono font-bold px-2.5 py-0.5';
          curVersionBadge.textContent = 'BẢN TRỰC TIẾP v1.2';
        }
        if (btnSubmit) btnSubmit.textContent = 'Nộp Duyệt Xuất Bản Mới';
        if (btnDiscard) btnDiscard.classList.add('hidden');
        if (sideBadge) {
          sideBadge.className = 'badge badge-green font-mono text-[10px] font-bold px-2 py-0.5';
          sideBadge.textContent = 'LIVE';
        }
        showToast('Chế độ xem trực tiếp', 'Đang xem cấu trúc đề cương v1.2 đang phục vụ học viên (Chỉ đọc).', 'info');
      } else {
        if (btnLive) btnLive.className = 'px-3 py-1.5 rounded-xl text-[#6E6E7A] hover:text-[#17171C] font-semibold transition-all flex items-center gap-1 cursor-pointer';
        if (btnDraft) btnDraft.className = 'px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 font-bold border border-amber-300 transition-all flex items-center gap-1 cursor-pointer shadow-2xs';
        if (infoBanner) infoBanner.classList.remove('hidden');
        if (curVersionBadge) {
          curVersionBadge.className = 'badge badge-amber text-[10px] font-mono font-bold px-2.5 py-0.5';
          curVersionBadge.textContent = 'BẢN NHÁP v1.3';
        }
        if (btnSubmit) btnSubmit.textContent = 'Gửi Duyệt';
        if (btnDiscard) btnDiscard.classList.remove('hidden');
        if (sideBadge) {
          sideBadge.className = 'badge badge-amber font-mono text-[10px] font-bold px-2 py-0.5';
          sideBadge.textContent = 'DRAFT';
        }
        showToast('Bản nháp song song', 'Bạn đang ở không gian soạn thảo bản nháp song song (Shadow Draft v1.3).', 'info');
      }

      renderCurriculum();
    }

    function dismissRejectionBanner() {
      document.getElementById('rejectionFeedbackBanner').classList.add('hidden');
      showToast('Tiếp tục chỉnh sửa', 'Bạn có thể tiếp tục bổ sung nội dung theo góp ý và nộp duyệt lại bất kỳ lúc nào.', 'info');
    }

    function openDiscardDraftModal() {
      pendingConfirmCallback = () => {
        // Discard draft edits
        const mod3 = courseData.modules.find(m => m.id === 'mod-3');
        if (mod3) {
          mod3.lessons = mod3.lessons.filter(l => !l.isNewInDraft);
          mod3.hasDraftEdits = false;
        }
        setVersionMode('live');
        showToast('Đã hủy bản nháp song song', 'Toàn bộ thay đổi nháp đã được hủy và khôi phục nguyên trạng theo bản trực tiếp v1.2.', 'success');
      };
      document.getElementById('confirmModalTitle').textContent = 'Hủy Bản Nháp Song Song?';
      document.getElementById('confirmModalMessage').textContent = 'Toàn bộ các bài học mới và chỉnh sửa trên bản nháp v1.3 sẽ bị xóa vĩnh viễn. Khóa học sẽ quay về phiên bản v1.2 đang chạy.';
      openModal('generalConfirmModal');
    }

    // =========================================================================
    // TAB 1: CURRICULUM LOGIC (UC-INS-02 & UC-INS-11)
    // =========================================================================
    function renderCurriculum() {
      const container = document.getElementById('curriculumModulesList');
      if (!container) return;

      let totalModules = 0;
      let totalVideos = 0;
      let totalReadings = 0;
      let totalQuizzes = 0;

      container.innerHTML = courseData.modules.map((module, modIdx) => {
        totalModules++;
        if (module.quiz) totalQuizzes++;

        // Filter lessons depending on Live vs Draft mode
        const visibleLessons = module.lessons.filter(les => {
          if (currentVersionMode === 'live') {
            return !les.isNewInDraft;
          }
          return true;
        });

        visibleLessons.forEach(l => {
          if (l.type === 'video') totalVideos++;
          else totalReadings++;
        });

        const isDraftModule = currentVersionMode === 'draft' && module.hasDraftEdits;

        return `
          <div class="bg-white rounded-3xl border ${isDraftModule ? 'border-amber-400 shadow-md ring-2 ring-amber-100' : 'border-[#ECECF1] shadow-xs'} overflow-hidden transition-all">
            <!-- Module Card Header -->
            <div class="${isDraftModule ? 'bg-amber-50/80 border-b border-amber-200' : 'bg-white border-b border-[#ECECF1]'} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-2xl ${isDraftModule ? 'bg-amber-100 text-amber-800' : 'bg-red-50 text-[#E5382E]'} flex items-center justify-center font-bold shrink-0">
                  <span class="material-symbols-outlined text-2xl">folder</span>
                </div>
                <div>
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <span class="font-bold text-sm sm:text-base text-[#0E1424]">${module.title}</span>
                    ${isDraftModule ? '<span class="badge badge-amber font-mono text-[10px] font-bold px-2.5 py-0.5">CÓ THAY ĐỔI NHÁP</span>' : '<span class="badge badge-green font-mono text-[10px] font-bold px-2.5 py-0.5">ĐÃ XUẤT BẢN</span>'}
                  </div>
                  <div class="text-xs text-[#6E6E7A] mt-0.5 font-normal">
                    ${visibleLessons.length} bài học &bull; ${module.quiz ? '1 bài kiểm tra cuối chương' : 'Chưa gắn bài kiểm tra'}
                  </div>
                </div>
              </div>

              <!-- Module Actions -->
              <div class="flex items-center gap-2 flex-wrap">
                <button onclick="moveModuleUp(${modIdx})" title="Di chuyển lên" class="p-2 rounded-xl hover:bg-slate-200/70 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">arrow_upward</span>
                </button>
                <button onclick="moveModuleDown(${modIdx})" title="Di chuyển xuống" class="p-2 rounded-xl hover:bg-slate-200/70 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">arrow_downward</span>
                </button>
                <button onclick="openEditModuleModal(${modIdx})" title="Đổi tên chương" class="p-2 rounded-xl hover:bg-slate-200/70 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">edit</span>
                </button>
                <button onclick="confirmDeleteModule(${modIdx})" title="Xóa chương mục" class="p-2 rounded-xl hover:bg-rose-100 text-[#6E6E7A] hover:text-rose-600 cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">delete</span>
                </button>
                <span class="text-slate-300">|</span>
                <button onclick="openAddLessonModal(${modIdx})" class="tactile-btn px-3 py-1.5 rounded-xl bg-white border border-[#ECECF1] text-[#0E1424] hover:bg-slate-50 font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-base text-[#E5382E]">add</span>
                  <span>Bài Học</span>
                </button>
                ${!module.quiz ? `
                  <button onclick="attachQuizToModule(${modIdx})" class="tactile-btn px-3 py-1.5 rounded-xl bg-white border-2 border-purple-200 text-purple-700 hover:bg-purple-50 font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-base text-purple-600">quiz</span>
                    <span>+ Gắn Quiz</span>
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Lessons Sub-List -->
            <div class="divide-y-2 divide-[#ECECF1]">
              ${visibleLessons.map((lesson, lesIdx) => `
                <div class="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors ${lesson.isNewInDraft ? 'bg-amber-50/40' : ''}">
                  <div class="flex items-center gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${lesson.type === 'video' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'} flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-xl">
                        ${lesson.type === 'video' ? 'movie' : 'menu_book'}
                      </span>
                    </div>
                    <div>
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-bold text-xs sm:text-sm text-[#0E1424]">${lesson.title}</span>
                        ${lesson.isNewInDraft ? '<span class="badge badge-amber text-[10px] font-bold px-2 py-0.5">[MỚI TRONG BẢN NHÁP]</span>' : ''}
                        ${lesson.freePreview ? '<span class="badge badge-green text-[10px] font-bold px-2 py-0.5">HỌC THỬ MIỄN PHÍ</span>' : ''}
                      </div>
                      <div class="text-[11px] text-[#6E6E7A] font-mono mt-0.5 flex items-center gap-2">
                        <span>${lesson.type === 'video' ? 'Video HLS 1080p' : 'Bài đọc lý thuyết'} &bull; ${lesson.duration}</span>
                        ${lesson.attachments && lesson.attachments.length > 0 ? `<span class="text-blue-600 font-sans font-semibold">&bull; ${lesson.attachments.length} tài liệu đính kèm</span>` : ''}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <button onclick="quickManageMedia('${lesson.id}')" title="Quản lý video & tài liệu" class="tactile-btn px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-white text-xs font-semibold text-[#0E1424] hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer shadow-2xs">
                      <span class="material-symbols-outlined text-sm text-[#E5382E]">video_settings</span>
                      <span>Quản Lý Nguồn</span>
                    </button>
                    <button onclick="confirmDeleteLesson(${modIdx}, ${lesIdx})" title="Xóa bài học" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors">
                      <span class="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              `).join('')}

              <!-- Attached Module Quiz (if present) -->
              ${module.quiz ? `
                <div class="p-4 sm:p-5 bg-purple-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div class="flex items-center gap-3.5">
                    <div class="w-9 h-9 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold shrink-0">
                      <span class="material-symbols-outlined text-xl">quiz</span>
                    </div>
                    <div>
                      <div class="flex items-center gap-2.5">
                        <span class="font-bold text-xs sm:text-sm text-purple-950">${module.quiz.title}</span>
                        <span class="badge badge-blue text-[10px] font-bold px-2 py-0.5">BÀI THI CUỐI CHƯƠNG</span>
                      </div>
                      <div class="text-[11px] text-purple-700 font-mono mt-0.5">
                        Thời gian: ${module.quiz.duration} phút &bull; Điểm đạt: ${module.quiz.passScore}% &bull; ${module.quiz.questionCount} câu hỏi
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <button onclick="switchStudioTab('quizbank')" class="text-xs font-bold text-purple-700 hover:underline cursor-pointer flex items-center gap-1">
                      <span>Cấu hình đề thi</span> &rarr;
                    </button>
                    <button onclick="confirmRemoveQuiz(${modIdx})" title="Gỡ bài kiểm tra khỏi chương" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors">
                      <span class="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');

      // Update stat counters
      document.getElementById('statModuleCount').textContent = totalModules + ' Chương';
      document.getElementById('statVideoCount').textContent = totalVideos + ' Video (HLS)';
      document.getElementById('statReadingCount').textContent = totalReadings + ' Bài đọc';
      document.getElementById('statQuizCount').textContent = totalQuizzes + ' Bài Quiz';
    }

    function openAddModuleModal() {
      document.getElementById('moduleModalTitle').textContent = 'Thêm Chương Mục Mới';
      document.getElementById('editModuleIndex').value = '-1';
      document.getElementById('moduleTitleInput').value = '';
      document.getElementById('moduleModalErrorBox').classList.add('hidden');
      openModal('addModuleModal');
    }

    function openEditModuleModal(index) {
      document.getElementById('moduleModalTitle').textContent = 'Chỉnh Sửa Tiêu Đề Chương Mục';
      document.getElementById('editModuleIndex').value = index;
      document.getElementById('moduleTitleInput').value = courseData.modules[index].title;
      document.getElementById('moduleModalErrorBox').classList.add('hidden');
      openModal('addModuleModal');
    }

    function handleSaveModule(e) {
      e.preventDefault();
      const title = document.getElementById('moduleTitleInput').value.trim();
      const editIdx = parseInt(document.getElementById('editModuleIndex').value, 10);
      const errorBox = document.getElementById('moduleModalErrorBox');

      // Validation (TH2: Trùng lặp hoặc để trống)
      if (!title) {
        errorBox.textContent = 'Tiêu đề chương mục không được để trống.';
        errorBox.classList.remove('hidden');
        return;
      }

      const duplicate = courseData.modules.some((m, idx) => m.title.toLowerCase() === title.toLowerCase() && idx !== editIdx);
      if (duplicate) {
        errorBox.textContent = 'Tiêu đề chương mục này đã tồn tại trong đề cương. Vui lòng đặt tên khác.';
        errorBox.classList.remove('hidden');
        return;
      }

      if (editIdx >= 0) {
        courseData.modules[editIdx].title = title;
        showToast('Cập nhật chương mục', 'Đã cập nhật tiêu đề chương mục thành công.', 'success');
      } else {
        const newMod = {
          id: 'mod-' + (courseData.modules.length + 1),
          title: title,
          isLive: false,
          hasDraftEdits: true,
          lessons: [],
          quiz: null
        };
        courseData.modules.push(newMod);
        showToast('Tạo chương mục thành công', 'Đã thêm chương mục mới vào cây đề cương phân cấp.', 'success');
      }

      closeModal('addModuleModal');
      renderCurriculum();
    }

    function moveModuleUp(idx) {
      if (idx > 0) {
        const temp = courseData.modules[idx];
        courseData.modules[idx] = courseData.modules[idx - 1];
        courseData.modules[idx - 1] = temp;
        renderCurriculum();
        showToast('Sắp xếp đề cương', 'Đã di chuyển chương mục lên vị trí mới.', 'info');
      }
    }

    function moveModuleDown(idx) {
      if (idx < courseData.modules.length - 1) {
        const temp = courseData.modules[idx];
        courseData.modules[idx] = courseData.modules[idx + 1];
        courseData.modules[idx + 1] = temp;
        renderCurriculum();
        showToast('Sắp xếp đề cương', 'Đã di chuyển chương mục xuống vị trí mới.', 'info');
      }
    }

    function confirmDeleteModule(idx) {
      const mod = courseData.modules[idx];
      pendingConfirmCallback = () => {
        courseData.modules.splice(idx, 1);
        renderCurriculum();
        showToast('Đã xóa chương mục', `Đã xóa "${mod.title}" cùng toàn bộ bài học và video liên quan.`, 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Xác Nhận Xóa Chương Mục?';
      document.getElementById('confirmModalMessage').innerHTML = `Chương <strong>"${mod.title}"</strong> đang chứa <strong>${mod.lessons.length} bài học</strong> và tài liệu. Hành động này sẽ xóa vĩnh viễn toàn bộ dữ liệu bên trong. Bạn có chắc chắn muốn xóa?`;
      openModal('generalConfirmModal');
    }

    function openAddLessonModal(modIdx) {
      document.getElementById('targetModuleIndexForLesson').value = modIdx;
      document.getElementById('newLessonTitleInput').value = '';
      document.getElementById('lessonModalErrorBox').classList.add('hidden');
      openModal('addLessonModal');
    }

    function handleSaveLesson(e) {
      e.preventDefault();
      const modIdx = parseInt(document.getElementById('targetModuleIndexForLesson').value, 10);
      const title = document.getElementById('newLessonTitleInput').value.trim();
      const type = document.querySelector('input[name="lessonTypeRadio"]:checked')?.value || 'video';
      const duration = document.getElementById('newLessonDurationInput').value.trim() || '15:00';
      const freePreview = document.getElementById('newLessonFreePreview').checked;
      const errorBox = document.getElementById('lessonModalErrorBox');

      if (!title) {
        errorBox.textContent = 'Tiêu đề bài học không được để trống.';
        errorBox.classList.remove('hidden');
        return;
      }

      const newLesson = {
        id: 'les-' + (modIdx + 1) + '-' + (courseData.modules[modIdx].lessons.length + 1),
        title: title,
        type: type,
        duration: duration,
        freePreview: freePreview,
        isNewInDraft: (currentVersionMode === 'draft'),
        videoSource: 'minio',
        videoStatus: 'ready',
        attachments: []
      };

      courseData.modules[modIdx].lessons.push(newLesson);
      courseData.modules[modIdx].hasDraftEdits = true;
      closeModal('addLessonModal');
      renderCurriculum();
      showToast('Thêm bài học thành công', `Đã thêm "${title}" vào chương mục.`, 'success');
    }

    function confirmDeleteLesson(modIdx, lesIdx) {
      const les = courseData.modules[modIdx].lessons[lesIdx];
      pendingConfirmCallback = () => {
        courseData.modules[modIdx].lessons.splice(lesIdx, 1);
        renderCurriculum();
        showToast('Đã xóa bài học', `Bài học "${les.title}" đã được gỡ bỏ khỏi đề cương.`, 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Xóa Bài Học Khỏi Đề Cương?';
      document.getElementById('confirmModalMessage').textContent = `Toàn bộ video và tài liệu đính kèm của bài học "${les.title}" sẽ bị gỡ bỏ khỏi khóa học.`;
      openModal('generalConfirmModal');
    }

    function attachQuizToModule(modIdx) {
      courseData.modules[modIdx].quiz = {
        id: 'quiz-' + (modIdx + 1),
        title: 'Bài Kiểm Tra Đánh Giá: ' + courseData.modules[modIdx].title,
        duration: 30,
        passScore: 80,
        questionCount: 10
      };
      renderCurriculum();
      showToast('Gắn bài kiểm tra thành công', 'Đã gắn bài Quiz vào chương mục. Bạn có thể sang tab Ngân Hàng Câu Hỏi để cấu hình chi tiết.', 'success');
    }

    function confirmRemoveQuiz(modIdx) {
      pendingConfirmCallback = () => {
        courseData.modules[modIdx].quiz = null;
        renderCurriculum();
        showToast('Đã gỡ bài kiểm tra', 'Đã gỡ bài Quiz khỏi chương mục.', 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Gỡ Bài Kiểm Tra Khỏi Chương?';
      document.getElementById('confirmModalMessage').textContent = 'Bài kiểm tra này sẽ bị gỡ khỏi đề cương học của học viên. Dữ liệu điểm số lịch sử của học viên đã thi trước đó vẫn được bảo lưu an toàn.';
      openModal('generalConfirmModal');
    }

    function quickManageMedia(lessonId) {
      switchStudioTab('media');
      const select = document.getElementById('mediaTargetLessonSelect');
      if (select) {
        select.value = lessonId;
        handleMediaTargetChange(lessonId);
      }
    }

    // =========================================================================
    // TAB 2: MEDIA & ATTACHMENTS (UC-INS-03 & UC-INS-04)
    // =========================================================================
    let activeMediaLessonId = 'les-1-1';
    let uploadInterval = null;

    function handleMediaTargetChange(lessonId) {
      activeMediaLessonId = lessonId;
      renderAttachmentsForLesson(lessonId);
      showToast('Chọn bài học', 'Đã chuyển sang quản lý video & tài liệu cho bài học vừa chọn.', 'info');
    }

    function toggleLessonFreePreview(isChecked) {
      showToast(
        isChecked ? 'Bật xem thử Free Preview' : 'Tắt xem thử Free Preview',
        `Bài học đã được cập nhật chế độ ${isChecked ? 'cho phép học thử miễn phí.' : 'chỉ dành cho học viên ghi danh.'}`,
        'success'
      );
      renderCurriculum();
    }

    function switchVideoSourceTab(tab) {
      const paneMinio = document.getElementById('videoSourcePaneMinio');
      const paneYoutube = document.getElementById('videoSourcePaneYoutube');
      const btnMinio = document.getElementById('btnSourceTabMinio');
      const btnYoutube = document.getElementById('btnSourceTabYoutube');

      if (tab === 'minio') {
        paneMinio.classList.remove('hidden');
        paneYoutube.classList.add('hidden');
        btnMinio.className = 'flex-1 py-2 font-bold border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-1.5 cursor-pointer';
        btnYoutube.className = 'flex-1 py-2 font-medium text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-1.5 cursor-pointer';
      } else {
        paneMinio.classList.add('hidden');
        paneYoutube.classList.remove('hidden');
        btnYoutube.className = 'flex-1 py-2 font-bold border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-1.5 cursor-pointer';
        btnMinio.className = 'flex-1 py-2 font-medium text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-1.5 cursor-pointer';
      }
    }

    function simulateVideoUpload() {
      const box = document.getElementById('videoUploadProgressBox');
      const bar = document.getElementById('uploadProgressBar');
      const pct = document.getElementById('uploadPercentLabel');
      const status = document.getElementById('uploadStatusLabel');
      const action = document.getElementById('btnUploadAction');

      box.classList.remove('hidden');
      bar.style.width = '0%';
      pct.textContent = '0%';
      status.textContent = 'Đang tải lên MinIO...';
      action.textContent = 'Hủy';

      let progress = 0;
      if (uploadInterval) clearInterval(uploadInterval);

      uploadInterval = setInterval(() => {
        progress += 15;
        if (progress > 100) progress = 100;
        bar.style.width = progress + '%';
        pct.textContent = progress + '%';

        if (progress === 60) {
          status.textContent = 'Đang chuyển mã phân đoạn HLS (1080p, 720p, 480p)...';
        }

        if (progress >= 100) {
          clearInterval(uploadInterval);
          status.textContent = 'Hoàn tất! Video đã sẵn sàng phát.';
          action.textContent = 'Tải lại';
          showToast('Tải video thành công', 'Video bài giảng đã được lưu vào MinIO và chuyển mã HLS thành công.', 'success');
        }
      }, 400);
    }

    function cancelOrRetryUpload() {
      if (uploadInterval) clearInterval(uploadInterval);
      const box = document.getElementById('videoUploadProgressBox');
      box.classList.add('hidden');
      showToast('Đã dừng tiến trình', 'Tiến trình tải lên video đã được hủy.', 'info');
    }

    function handleSaveYoutubeLink() {
      const url = document.getElementById('youtubeUrlInput').value.trim();
      if (!url || (!url.includes('youtube.com') && !url.includes('youtu.be'))) {
        showToast('Lỗi đường dẫn', 'Vui lòng nhập đúng định dạng liên kết video YouTube hợp lệ (ví dụ: https://www.youtube.com/watch?v=...).', 'error');
        return;
      }
      showToast('Gắn video YouTube thành công', 'Đã xác thực video ID và lưu nguồn video YouTube cho bài học.', 'success');
    }

    // Attachment Helpers
    function renderAttachmentsForLesson(lessonId) {
      const container = document.getElementById('attachmentsListContainer');
      if (!container) return;

      let targetLesson = null;
      courseData.modules.forEach(m => {
        const found = m.lessons.find(l => l.id === lessonId);
        if (found) targetLesson = found;
      });

      if (!targetLesson || !targetLesson.attachments || targetLesson.attachments.length === 0) {
        container.innerHTML = `
          <div class="p-4 text-center text-xs text-[#6E6E7A] bg-[#F8FAFC] rounded-xl border border-dashed border-[#ECECF1]">
            Chưa có tài liệu đính kèm nào cho bài học này.
          </div>
        `;
        return;
      }

      container.innerHTML = targetLesson.attachments.map((att, idx) => `
        <div class="p-2.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-white transition-all flex items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="material-symbols-outlined text-[#E5382E] text-base shrink-0">
              ${att.ext === 'pdf' ? 'picture_as_pdf' : att.ext === 'zip' ? 'folder_zip' : 'description'}
            </span>
            <div class="truncate">
              <div class="font-bold text-[#0E1424] truncate">${att.name}</div>
              <div class="text-[10px] text-[#6E6E7A] font-mono">${att.size} &bull; Định dạng .${att.ext}</div>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="downloadAttachmentDemo('${att.name}')" title="Tải về" class="p-1 rounded text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer">
              <span class="material-symbols-outlined text-sm">download</span>
            </button>
            <button onclick="deleteAttachmentFromLesson('${targetLesson.id}', ${idx})" title="Xóa tài liệu" class="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer">
              <span class="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>
        </div>
      `).join('');
    }

    function triggerAddAttachment() {
      document.getElementById('attDisplayName').focus();
    }

    function handleSaveAttachment() {
      const name = document.getElementById('attDisplayName').value.trim();
      const fileInput = document.getElementById('attFileInput');

      if (!name) {
        showToast('Thiếu thông tin', 'Vui lòng nhập tên hiển thị cho tài liệu đính kèm.', 'warning');
        return;
      }

      let ext = 'pdf';
      let size = '5.2 MB';
      if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        const fileNameParts = file.name.split('.');
        ext = fileNameParts[fileNameParts.length - 1].toLowerCase();
        size = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
      }

      let targetLesson = null;
      courseData.modules.forEach(m => {
        const found = m.lessons.find(l => l.id === activeMediaLessonId);
        if (found) targetLesson = found;
      });

      if (targetLesson) {
        if (!targetLesson.attachments) targetLesson.attachments = [];
        targetLesson.attachments.push({
          id: 'att-' + Date.now(),
          name: name + '.' + ext,
          size: size,
          ext: ext
        });
        document.getElementById('attDisplayName').value = '';
        renderAttachmentsForLesson(activeMediaLessonId);
        renderCurriculum();
        showToast('Đính kèm tài liệu thành công', `Đã lưu file "${name}.${ext}" vào bài học.`, 'success');
      }
    }

    function deleteAttachmentFromLesson(lessonId, attIdx) {
      pendingConfirmCallback = () => {
        courseData.modules.forEach(m => {
          const found = m.lessons.find(l => l.id === lessonId);
          if (found && found.attachments) {
            found.attachments.splice(attIdx, 1);
          }
        });
        renderAttachmentsForLesson(lessonId);
        renderCurriculum();
        showToast('Đã xóa tài liệu', 'Tệp đính kèm đã được gỡ khỏi bài học.', 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Xác Nhận Xóa Tài Liệu?';
      document.getElementById('confirmModalMessage').textContent = 'Tài liệu này sẽ không còn hiển thị cho học viên tải về. Bạn có chắc chắn muốn xóa?';
      openModal('generalConfirmModal');
    }

    function downloadAttachmentDemo(name) {
      showToast('Đang tải tệp', `Đang tải xuống tệp đính kèm "${name}" từ kho lưu trữ...`, 'info');
    }

    function saveReadingLessonContent() {
      const title = document.getElementById('readingLessonTitleInput').value.trim();
      showToast('Đã lưu bài đọc', `Nội dung bài đọc "${title}" đã được cập nhật thành công.`, 'success');
    }

    // =========================================================================
    // TAB 3: QUESTION BANK & EXAMS (UC-INS-05 & UC-INS-06)
    // =========================================================================
    function renderQuestionBank() {
      const container = document.getElementById('questionBankCardsContainer');
      if (!container) return;

      const qSearch = document.getElementById('qSearchInput')?.value.toLowerCase() || '';
      const qMod = document.getElementById('qModuleFilter')?.value || 'all';
      const qType = document.getElementById('qTypeFilter')?.value || 'all';
      const qDiff = document.getElementById('qDiffFilter')?.value || 'all';

      const filtered = questionBank.filter(q => {
        if (qSearch && !q.content.toLowerCase().includes(qSearch) && !q.id.toLowerCase().includes(qSearch)) return false;
        if (qMod !== 'all' && q.module !== qMod) return false;
        if (qType !== 'all' && q.type !== qType) return false;
        if (qDiff !== 'all' && q.difficulty !== qDiff) return false;
        return true;
      });

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="p-8 text-center bg-white rounded-2xl border border-[#ECECF1] text-xs text-[#6E6E7A] space-y-2">
            <span class="material-symbols-outlined text-3xl text-slate-300">search_off</span>
            <div class="font-bold text-[#0E1424]">Không tìm thấy câu hỏi nào phù hợp</div>
            <div>Hãy thử thay đổi từ khóa hoặc bộ lọc tiêu chí.</div>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.map(q => {
        let typeBadge = '<span class="badge badge-navy text-[10px] font-bold px-2 py-0.5">1 ĐÁP ÁN</span>';
        if (q.type === 'multiple') typeBadge = '<span class="badge badge-amber text-[10px] font-bold px-2 py-0.5">NHIỀU ĐÁP ÁN</span>';
        else if (q.type === 'boolean') typeBadge = '<span class="badge badge-blue text-[10px] font-bold px-2 py-0.5">ĐÚNG / SAI</span>';

        let diffBadge = '<span class="badge badge-green text-[10px] font-bold px-2 py-0.5">DỄ</span>';
        if (q.difficulty === 'medium') diffBadge = '<span class="badge badge-amber text-[10px] font-bold px-2 py-0.5">TRUNG BÌNH</span>';
        else if (q.difficulty === 'hard') diffBadge = '<span class="badge badge-red text-[10px] font-bold px-2 py-0.5">KHÓ</span>';

        return `
          <div class="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-4 hover:border-slate-300 transition-all text-xs">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2.5 flex-wrap">
                <span class="font-mono font-bold text-xs text-[#E5382E]">${q.id}</span>
                <span class="badge badge-navy text-[10px] font-bold px-2.5 py-0.5">${q.module}</span>
                ${typeBadge}
                ${diffBadge}
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button onclick="editQuestionById('${q.id}')" title="Chỉnh sửa câu hỏi" class="p-2 rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-100 cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">edit</span>
                </button>
                <button onclick="confirmDeleteQuestion('${q.id}')" title="Xóa câu hỏi" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors">
                  <span class="material-symbols-outlined text-base">delete</span>
                </button>
              </div>
            </div>

            <!-- Question Content -->
            <h4 class="font-bold text-xs sm:text-sm text-[#0E1424] leading-snug">${q.content}</h4>

            <!-- Options Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs pt-1">
              ${q.options.map(opt => `
                <div class="p-3.5 rounded-xl border ${opt.isCorrect ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold' : 'bg-[#F8FAFC] border-[#ECECF1] text-[#3F3F49]'} flex items-start gap-2.5">
                  <span class="material-symbols-outlined text-base shrink-0 mt-0.5 ${opt.isCorrect ? 'text-emerald-600' : 'text-slate-400'}">
                    ${opt.isCorrect ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  <span class="font-sans text-xs leading-relaxed">${opt.text}</span>
                </div>
              `).join('')}
            </div>

            <!-- Explanation Box -->
            <div class="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-[#6E6E7A] flex items-start gap-3">
              <span class="material-symbols-outlined text-base text-emerald-600 shrink-0 mt-0.5">help_outline</span>
              <div>
                <strong class="text-[#0E1424] font-bold">Giải thích chi tiết: </strong>
                <span>${q.explanation}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function filterQuestionBank() {
      renderQuestionBank();
    }

    function openQuestionModal() {
      document.getElementById('questionModalTitle').textContent = 'Tạo Câu Hỏi Trắc Nghiệm Mới';
      document.getElementById('editQuestionId').value = '';
      document.getElementById('modalQuestionContent').value = '';
      document.getElementById('modalQuestionExplanation').value = '';
      document.getElementById('questionModalErrorBox').classList.add('hidden');
      resetOptionFields();
      openModal('questionModal');
    }

    function resetOptionFields(existingOptions = null, type = 'single') {
      const container = document.getElementById('optionsContainer');
      container.innerHTML = '';

      const inputType = (type === 'multiple') ? 'checkbox' : 'radio';

      if (existingOptions && existingOptions.length > 0) {
        existingOptions.forEach((opt, idx) => {
          renderOptionRow(container, opt.text, opt.isCorrect, inputType);
        });
      } else {
        // Default 4 options A, B, C, D
        renderOptionRow(container, 'Phương án A', true, inputType);
        renderOptionRow(container, 'Phương án B', false, inputType);
        renderOptionRow(container, 'Phương án C', false, inputType);
        renderOptionRow(container, 'Phương án D', false, inputType);
      }
    }

    function renderOptionRow(container, text, isCorrect, inputType) {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 opt-row';
      row.innerHTML = `
        <label class="flex items-center gap-1.5 shrink-0 cursor-pointer" title="Đánh dấu đáp án đúng">
          <input type="${inputType}" name="optCorrectRadio" ${isCorrect ? 'checked' : ''} class="rounded text-[#E5382E] focus:ring-[#E5382E]" />
          <span class="text-[10px] text-[#6E6E7A] font-bold">Đúng</span>
        </label>
        <input type="text" value="${text}" required class="flex-1 px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] text-xs opt-text" />
        <button type="button" onclick="this.parentElement.remove()" title="Xóa phương án này" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
          <span class="material-symbols-outlined text-sm">remove_circle_outline</span>
        </button>
      `;
      container.appendChild(row);
    }

    function addOptionField() {
      const container = document.getElementById('optionsContainer');
      const type = document.getElementById('modalQuestionType').value;
      const inputType = (type === 'multiple') ? 'checkbox' : 'radio';
      renderOptionRow(container, '', false, inputType);
    }

    function handleQuestionTypeChange(type) {
      const rows = document.querySelectorAll('#optionsContainer .opt-row');
      const inputType = (type === 'multiple') ? 'checkbox' : 'radio';
      rows.forEach(r => {
        const inp = r.querySelector('input[name="optCorrectRadio"]');
        if (inp) inp.type = inputType;
      });
    }

    function handleSaveQuestionSubmit(e) {
      e.preventDefault();
      const id = document.getElementById('editQuestionId').value;
      const content = document.getElementById('modalQuestionContent').value.trim();
      const type = document.getElementById('modalQuestionType').value;
      const difficulty = document.getElementById('modalQuestionDifficulty').value;
      const moduleVal = document.getElementById('modalQuestionModule').value;
      const explanation = document.getElementById('modalQuestionExplanation').value.trim();
      const errorBox = document.getElementById('questionModalErrorBox');

      // Extract options
      const optRows = document.querySelectorAll('#optionsContainer .opt-row');
      if (optRows.length < 2) {
        errorBox.textContent = 'Câu hỏi bắt buộc phải có tối thiểu 2 phương án lựa chọn.';
        errorBox.classList.remove('hidden');
        return;
      }

      const options = [];
      let correctCount = 0;
      optRows.forEach(r => {
        const text = r.querySelector('.opt-text')?.value.trim() || '';
        const isCorrect = r.querySelector('input[name="optCorrectRadio"]')?.checked || false;
        if (isCorrect) correctCount++;
        options.push({ text: text, isCorrect: isCorrect });
      });

      if (correctCount === 0) {
        errorBox.textContent = 'Vui lòng tích chọn ít nhất một đáp án là đáp án đúng.';
        errorBox.classList.remove('hidden');
        return;
      }

      if (type === 'single' && correctCount > 1) {
        errorBox.textContent = 'Dạng câu hỏi "1 Đáp án đúng" chỉ cho phép chọn duy nhất 1 phương án đúng.';
        errorBox.classList.remove('hidden');
        return;
      }

      if (id) {
        // Edit existing
        const item = questionBank.find(q => q.id === id);
        if (item) {
          item.content = content;
          item.type = type;
          item.difficulty = difficulty;
          item.module = moduleVal;
          item.options = options;
          item.explanation = explanation;
        }
        showToast('Cập nhật câu hỏi thành công', `Đã lưu phiên bản mới của câu hỏi ${id}. Bảng điểm lịch sử của học viên trước đó được bảo lưu an toàn.`, 'success');
      } else {
        // Create new
        const newId = 'Q-CRS-' + (questionBank.length + 1).toString().padStart(2, '0');
        questionBank.unshift({
          id: newId,
          module: moduleVal,
          type: type,
          difficulty: difficulty,
          content: content,
          options: options,
          explanation: explanation
        });
        showToast('Tạo câu hỏi thành công', `Câu hỏi ${newId} đã được thêm vào Ngân hàng câu hỏi cá nhân.`, 'success');
      }

      closeModal('questionModal');
      renderQuestionBank();
    }

    function editQuestionById(qId) {
      const q = questionBank.find(item => item.id === qId);
      if (!q) return;

      document.getElementById('questionModalTitle').textContent = 'Chỉnh Sửa Câu Hỏi: ' + q.id;
      document.getElementById('editQuestionId').value = q.id;
      document.getElementById('modalQuestionContent').value = q.content;
      document.getElementById('modalQuestionType').value = q.type;
      document.getElementById('modalQuestionDifficulty').value = q.difficulty;
      document.getElementById('modalQuestionModule').value = q.module;
      document.getElementById('modalQuestionExplanation').value = q.explanation;
      document.getElementById('questionModalErrorBox').classList.add('hidden');

      resetOptionFields(q.options, q.type);
      openModal('questionModal');
    }

    function cancelQuestionModal() {
      closeModal('questionModal');
    }

    function confirmDeleteQuestion(qId) {
      pendingConfirmCallback = () => {
        questionBank = questionBank.filter(q => q.id !== qId);
        renderQuestionBank();
        showToast('Đã xóa câu hỏi', `Đã xóa câu hỏi ${qId} khỏi ngân hàng. Bảng điểm và bản chụp đề thi cũ của học viên vẫn được giữ nguyên vẹn.`, 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Xóa Câu Hỏi Khỏi Ngân Hàng?';
      document.getElementById('confirmModalMessage').textContent = `Bạn có chắc chắn muốn xóa câu hỏi ${qId}? Bảng điểm và lịch sử bài làm cũ của học viên vẫn được bảo lưu an toàn (Exam Snapshot).`;
      openModal('generalConfirmModal');
    }

    // Exam Assigner Modal (UC-INS-06)
    function openAssignQuestionsModal() {
      const container = document.getElementById('assignQuestionsList');
      container.innerHTML = questionBank.map((q, idx) => `
        <div class="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1] flex items-start gap-3 text-xs">
          <input type="checkbox" checked value="${q.id}" class="chk-assign-question mt-0.5 rounded text-[#E5382E] focus:ring-[#E5382E]" />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-mono font-bold text-[#E5382E]">${q.id}</span>
              <span class="badge badge-navy text-[9px]">${q.module}</span>
              <span class="text-[10px] text-[#6E6E7A] font-semibold">${q.type === 'single' ? '1 Đáp án' : q.type === 'multiple' ? 'Nhiều đáp án' : 'Đúng/Sai'}</span>
            </div>
            <div class="text-[#0E1424] font-medium mt-1 line-clamp-2">${q.content}</div>
          </div>
        </div>
      `).join('');
      openModal('assignQuestionsModal');
    }

    function toggleSelectAllQuizQuestions(checked) {
      document.querySelectorAll('.chk-assign-question').forEach(chk => chk.checked = checked);
      updateAssignSelectedCount();
    }

    function updateAssignSelectedCount() {
      const count = document.querySelectorAll('.chk-assign-question:checked').length;
      document.getElementById('assignCountSelectedDisplay').textContent = `Đang chọn: ${count} câu hỏi`;
    }

    function saveAssignedQuestionsToQuiz() {
      const count = document.querySelectorAll('.chk-assign-question:checked').length;
      if (count === 0) {
        showToast('Thiếu câu hỏi', 'Bài kiểm tra phải có tối thiểu 01 câu hỏi trắc nghiệm.', 'warning');
        return;
      }
      document.getElementById('assignedQuestionCountDisplay').textContent = `${count} câu hỏi`;
      closeModal('assignQuestionsModal');
      showToast('Gán câu hỏi thành công', `Đã nạp ${count} câu hỏi từ ngân hàng vào cấu hình bài thi.`, 'success');
    }

    function saveQuizConfig() {
      const duration = document.getElementById('quizDurationInput').value;
      const passScore = document.getElementById('quizPassScoreInput').value;
      showToast('Lưu cấu hình bài thi', `Đã lưu thời gian làm bài: ${duration} phút, Điểm đạt: ${passScore}%.`, 'success');
    }

    // =========================================================================
    // TAB 4: Q&A MODERATION (UC-INS-08)
    // =========================================================================
    let qaActiveFilter = 'all';

    function renderQaThreads() {
      const container = document.getElementById('qaThreadsContainer');
      if (!container) return;

      const filtered = qaThreads.filter(q => {
        if (qaActiveFilter === 'unanswered') return q.replies.length === 0;
        if (qaActiveFilter === 'pinned') return q.isPinned;
        if (qaActiveFilter === 'resolved') return q.isResolved;
        return true;
      });

      // Sort: Pinned first, then unresolved, then resolved
      filtered.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        if (!a.isResolved && b.isResolved) return -1;
        if (a.isResolved && !b.isResolved) return 1;
        return 0;
      });

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="p-8 text-center bg-white rounded-2xl border border-[#ECECF1] text-xs text-[#6E6E7A] space-y-2">
            <span class="material-symbols-outlined text-3xl text-slate-300">forum</span>
            <div class="font-bold text-[#0E1424]">Không có câu hỏi nào trong mục này</div>
            <div>Tất cả các thắc mắc của học viên đã được giải quyết trọn vẹn.</div>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.map(t => `
        <div class="bg-white rounded-3xl border ${t.isPinned ? 'border-amber-400 shadow-sm ring-2 ring-amber-100' : 'border-[#ECECF1] shadow-xs'} p-6 sm:p-7 space-y-4 text-xs">
          
          <!-- Header -->
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-2xl bg-[#0E1424] text-white flex items-center justify-center font-bold text-xs shrink-0">
                ${t.studentName.charAt(0)}
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-sm text-[#0E1424]">${t.studentName}</span>
                  <span class="badge badge-navy text-[10px] font-bold px-2 py-0.5 font-mono">${t.lessonContext}</span>
                  ${t.isPinned ? '<span class="badge badge-amber text-[8px] font-bold px-2 py-1 leading-normal whitespace-nowrap">ĐÃ GHIM</span>' : ''}
                  ${t.isResolved ? '<span class="badge badge-green text-[8px] font-bold px-2 py-1 leading-normal whitespace-nowrap">ĐÃ GIẢI QUYẾT</span>' : '<span class="badge badge-red text-[8px] font-bold px-2 py-1 leading-normal whitespace-nowrap">CHỜ PHẢN HỒI</span>'}
                </div>
                <div class="text-[11px] text-[#6E6E7A] font-mono mt-0.5">${t.studentEmail} &bull; ${t.time}</div>
              </div>
            </div>

            <!-- Action Buttons: Pin, Resolve, Hide -->
            <div class="flex items-center gap-1.5 shrink-0">
              <button onclick="togglePinQa('${t.id}')" title="${t.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}" class="p-2 rounded-xl border border-[#ECECF1] hover:bg-slate-100 text-[#6E6E7A] cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base ${t.isPinned ? 'text-amber-600' : ''}">${t.isPinned ? 'keep_off' : 'keep'}</span>
              </button>
              <button onclick="toggleResolveQa('${t.id}')" title="${t.isResolved ? 'Mở lại câu hỏi' : 'Đánh dấu đã giải quyết'}" class="p-2 rounded-xl border border-[#ECECF1] hover:bg-slate-100 text-[#6E6E7A] cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base ${t.isResolved ? 'text-emerald-600' : ''}">check_circle</span>
              </button>
              <button onclick="reportSpamQa('${t.id}')" title="Ẩn câu hỏi spam / vi phạm" class="p-2 rounded-xl border border-[#ECECF1] hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base">flag</span>
              </button>
            </div>
          </div>

          <!-- Question Body -->
          <p class="text-xs sm:text-sm text-[#17171C] font-normal leading-relaxed bg-slate-50/70 p-3.5 rounded-2xl border border-[#ECECF1]">
            "${t.content}"
          </p>

          <!-- Threaded Replies Section -->
          ${t.replies.length > 0 ? `
            <div class="space-y-2.5 pl-4 sm:pl-5 border-l-4 border-[#E5382E]">
              ${t.replies.map(r => `
                <div class="p-3.5 bg-[#FDECEB]/40 rounded-2xl border border-[#FBD8D6] space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-bold text-[#E5382E]">${r.author}</span>
                    <span class="text-[#6E6E7A] font-mono text-[10px]">${r.time}</span>
                  </div>
                  <p class="text-xs text-[#3F3F49] leading-relaxed">${r.content}</p>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- Reply Input Form -->
          <div class="flex gap-2.5 pt-1">
            <input type="text" id="replyInput-${t.id}" placeholder="Nhập câu trả lời của Giảng viên..." class="flex-1 px-3.5 py-2 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] text-xs focus:bg-white focus:outline-none focus:border-[#E5382E]" />
            <button onclick="submitQaReply('${t.id}')" class="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
              Gửi Phản Hồi
            </button>
          </div>

        </div>
      `).join('');
    }

    function filterQaList(filter) {
      qaActiveFilter = filter;
      ['all', 'unanswered', 'pinned', 'resolved'].forEach(f => {
        const btn = document.getElementById('qaFilterBtn-' + f);
        if (btn) {
          if (f === filter) {
            btn.className = 'px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold cursor-pointer transition-colors shadow-2xs';
          } else {
            btn.className = 'px-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] text-[#6E6E7A] hover:text-[#17171C] font-bold cursor-pointer transition-colors';
          }
        }
      });
      renderQaThreads();
    }

    function togglePinQa(id) {
      const q = qaThreads.find(t => t.id === id);
      if (q) {
        q.isPinned = !q.isPinned;
        renderQaThreads();
        showToast(
          q.isPinned ? 'Đã ghim câu hỏi' : 'Đã bỏ ghim câu hỏi',
          `Câu hỏi của học viên ${q.studentName} đã được ${q.isPinned ? 'ghim lên đầu danh sách.' : 'chuyển về thứ tự mặc định.'}`,
          'info'
        );
      }
    }

    function toggleResolveQa(id) {
      const q = qaThreads.find(t => t.id === id);
      if (q) {
        q.isResolved = !q.isResolved;
        renderQaThreads();
        showToast(
          q.isResolved ? 'Đã đánh dấu giải quyết' : 'Đã mở lại câu hỏi',
          `Câu hỏi đã được chuyển sang trạng thái ${q.isResolved ? 'Đã giải quyết thỏa đáng.' : 'Chờ phản hồi.'}`,
          'success'
        );
      }
    }

    function reportSpamQa(id) {
      pendingConfirmCallback = () => {
        qaThreads = qaThreads.filter(t => t.id !== id);
        renderQaThreads();
        showToast('Đã ẩn câu hỏi', 'Câu hỏi đã bị ẩn khỏi luồng thảo luận công khai của khóa học.', 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Ẩn Câu Hỏi Khỏi Luồng Thảo Luận?';
      document.getElementById('confirmModalMessage').textContent = 'Câu hỏi này có nội dung không phù hợp hoặc spam và sẽ được ẩn khỏi toàn bộ học viên.';
      openModal('generalConfirmModal');
    }

    function submitQaReply(id) {
      const input = document.getElementById('replyInput-' + id);
      const text = input?.value.trim();
      if (!text) {
        showToast('Thiếu nội dung', 'Vui lòng nhập nội dung câu trả lời trước khi gửi.', 'warning');
        return;
      }

      const q = qaThreads.find(t => t.id === id);
      if (q) {
        q.replies.push({
          id: 'rep-' + Date.now(),
          author: 'TS. Nguyễn Hoàng Nam (Giảng viên)',
          time: 'Vừa xong',
          content: text,
          isInstructor: true
        });
        q.isResolved = true; // Auto mark resolved upon answer
        input.value = '';
        renderQaThreads();
        showToast('Đã gửi câu trả lời', `Phản hồi của bạn đã được gửi tới học viên ${q.studentName} kèm thông báo tự động.`, 'success');
      }
    }

    // =========================================================================
    // TAB 5: COURSE ANNOUNCEMENTS (UC-INS-09)
    // =========================================================================
    function renderAnnouncements() {
      const container = document.getElementById('announcementsListContainer');
      if (!container) return;

      if (announcementsData.length === 0) {
        container.innerHTML = `
          <div class="p-8 text-center bg-white rounded-2xl border border-[#ECECF1] text-xs text-[#6E6E7A] space-y-2">
            <span class="material-symbols-outlined text-3xl text-slate-300">campaign</span>
            <div class="font-bold text-[#0E1424]">Chưa có bản tin thông báo nào</div>
            <div>Bấm "Đăng Bản Tin Mới" để phát đi thông báo tới toàn bộ học viên đã ghi danh.</div>
          </div>
        `;
        return;
      }

      container.innerHTML = announcementsData.map((anc, idx) => `
        <div class="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-xs space-y-4 text-xs hover:border-slate-300 transition-all">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-bold text-sm sm:text-base text-[#0E1424]">${anc.title}</h3>
                ${anc.isEdited ? '<span class="badge badge-amber text-[10px] font-bold px-2 py-0.5">ĐÃ CHỈNH SỬA</span>' : ''}
              </div>
              <div class="text-[11px] text-[#6E6E7A] font-mono mt-0.5">
                Đăng ngày: ${anc.time} &bull; Đã gửi: ${anc.inAppSent.toLocaleString('vi-VN')} thông báo ứng dụng &bull; ${anc.emailSent.toLocaleString('vi-VN')} email
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button onclick="editAnnouncement(${idx})" title="Sửa bản tin" class="p-2 rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-100 cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base">edit</span>
              </button>
              <button onclick="confirmDeleteAnnouncement(${idx})" title="Xóa bản tin" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base">delete</span>
              </button>
            </div>
          </div>
          <p class="text-xs text-[#3F3F49] leading-relaxed bg-slate-50/70 p-3.5 rounded-2xl border border-[#ECECF1]">
            ${anc.content}
          </p>
        </div>
      `).join('');
    }

    function openCreateAnnouncementModal() {
      document.getElementById('announcementTitleInput').value = '';
      document.getElementById('announcementContentInput').value = '';
      document.getElementById('announcementErrorBox').classList.add('hidden');
      openModal('createAnnouncementModal');
    }

    function handlePublishAnnouncement(e) {
      e.preventDefault();
      const title = document.getElementById('announcementTitleInput').value.trim();
      const content = document.getElementById('announcementContentInput').value.trim();
      const errorBox = document.getElementById('announcementErrorBox');

      if (!title || !content) {
        errorBox.textContent = 'Tiêu đề và nội dung thông báo không được để trống.';
        errorBox.classList.remove('hidden');
        return;
      }

      announcementsData.unshift({
        id: 'anc-' + Date.now(),
        title: title,
        time: 'Vừa xong',
        content: content,
        inAppSent: 14820,
        emailSent: 12450,
        isEdited: false
      });

      closeModal('createAnnouncementModal');
      renderAnnouncements();
      showToast('Đăng thông báo thành công', 'Bản tin đã được lưu và gửi tới 14,820 học viên ghi danh.', 'success');
    }

    function editAnnouncement(idx) {
      const anc = announcementsData[idx];
      const newContent = prompt('Chỉnh sửa nội dung bản tin:', anc.content);
      if (newContent !== null && newContent.trim().length > 0) {
        anc.content = newContent.trim();
        anc.isEdited = true;
        renderAnnouncements();
        showToast('Cập nhật bản tin', 'Nội dung bản tin đã được cập nhật kèm nhãn "Đã chỉnh sửa".', 'success');
      }
    }

    function confirmDeleteAnnouncement(idx) {
      pendingConfirmCallback = () => {
        announcementsData.splice(idx, 1);
        renderAnnouncements();
        showToast('Đã xóa thông báo', 'Bản tin thông báo đã được gỡ bỏ khỏi khóa học.', 'info');
      };
      document.getElementById('confirmModalTitle').textContent = 'Xóa Bản Tin Thông Báo?';
      document.getElementById('confirmModalMessage').textContent = 'Bản tin này sẽ bị gỡ khỏi mục thông báo của học viên. Bạn có chắc chắn muốn xóa?';
      openModal('generalConfirmModal');
    }

    // =========================================================================
    // TAB 6: ANALYTICS & REPORTING (UC-INS-10)
    // =========================================================================
    function handleAnalyticsDateChange(val) {
      const customBox = document.getElementById('customDateRangeBox');
      if (val === 'custom') {
        customBox.classList.remove('hidden');
        customBox.classList.add('flex');
      } else {
        customBox.classList.add('hidden');
        customBox.classList.remove('flex');
        showToast('Cập nhật bộ lọc', `Đã tải lại chỉ số thống kê theo khoảng thời gian "${val === '7d' ? '7 ngày qua' : val === '30d' ? '30 ngày qua' : 'Quý này'}".`, 'info');
      }
    }

    function applyCustomDateRange() {
      const start = document.getElementById('dateRangeStart').value;
      const end = document.getElementById('dateRangeEnd').value;
      if (start > end) {
        showToast('Khoảng ngày không hợp lệ', 'Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'error');
        return;
      }
      showToast('Áp dụng bộ lọc', `Đã truy vấn dữ liệu từ ngày ${start} đến ngày ${end}.`, 'success');
    }

    function exportAnalyticsReport() {
      // Create CSV mock download
      const csvContent = "data:text/csv;charset=utf-8," 
        + "Mã Khóa,Tên Khóa,Tổng Học Viên,Tỷ Lệ Hoàn Thành,Lượt Thi Quiz,Điểm TB,Doanh Thu\n"
        + "CRS-8821,Thiết Kế Kiến Trúc Microservices Chịu Tải Cao,14820,78.4%,4210,84.6,148200000";
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "Bao_Cao_Thong_Ke_Khoa_Hoc_CRS8821.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('Xuất báo cáo thành công', 'Tệp tổng hợp dữ liệu thống kê (CSV) đã được tải về máy của bạn.', 'success');
    }

    function openQuizScoreDetailModal(quizId) {
      openModal('quizScoreDetailModal');
    }

    // =========================================================================
    // COURSE ACTIONS: CREATE, SUBMIT REVIEW (UC-INS-01, 07, 11)
    // =========================================================================
    function openNewCourseModal() {
      document.getElementById('newCourseTitle').value = '';
      document.getElementById('newCourseCategory').value = '';
      document.getElementById('newCourseDescription').value = '';
      document.getElementById('newCourseWhatLearn').value = '';
      document.getElementById('newCourseSkills').value = '';
      document.getElementById('newCourseTools').value = '';
      document.getElementById('newCourseErrorBox').classList.add('hidden');
      openModal('newCourseModal');
    }

    function cancelCreateCourse() {
      const title = document.getElementById('newCourseTitle').value.trim();
      if (title) {
        if (!confirm('Bạn đã nhập thông tin khởi tạo khóa học. Bạn có chắc chắn muốn hủy bỏ? Dữ liệu chưa lưu sẽ bị mất.')) {
          return;
        }
      }
      closeModal('newCourseModal');
    }

    function previewCourseThumbnail(event) {
      const input = event.target;
      if (input.files && input.files[0]) {
        const file = input.files[0];
        if (file.size > 5 * 1024 * 1024) {
          showToast('Kích thước vượt giới hạn', 'Ảnh thumbnail không được vượt quá 5MB.', 'error');
          input.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = function (e) {
          document.getElementById('newCourseThumbPreview').src = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    }

    function handleCreateCourseSubmit(e) {
      e.preventDefault();
      const title = document.getElementById('newCourseTitle').value.trim();
      const category = document.getElementById('newCourseCategory').value;
      const errorBox = document.getElementById('newCourseErrorBox');

      if (!title) {
        errorBox.textContent = 'Tiêu đề khóa học không được để trống.';
        errorBox.classList.remove('hidden');
        return;
      }
      if (!category) {
        errorBox.textContent = 'Vui lòng chọn danh mục đào tạo cho khóa học.';
        errorBox.classList.remove('hidden');
        return;
      }

      closeModal('newCourseModal');
      
      // Update UI to this new course
      document.getElementById('currentCourseTitleDisplay').textContent = title;
      currentCourseStatus = 'draft';
      document.getElementById('courseStatusBadge').className = 'badge badge-amber font-mono text-[10px]';
      document.getElementById('courseStatusBadge').textContent = 'BẢN NHÁP DRAFT';

      showToast('Khởi tạo khóa học thành công', `Bản nháp khóa học "${title}" đã được tạo. Bạn đang ở bước xây dựng đề cương phân cấp.`, 'success');
      switchStudioTab('curriculum');
    }

    function handleSubmitReviewClick() {
      if (currentVersionMode === 'draft') {
        // Submit update review for Shadow Draft (UC-INS-11)
        document.getElementById('changeLogInput').value = '';
        document.getElementById('changeLogErrorBox').classList.add('hidden');
        openModal('changeLogModal');
      } else {
        // Submit publication review for Course Draft (UC-INS-07)
        openModal('submitReviewModal');
      }
    }

    function handleConfirmChangeLog(e) {
      e.preventDefault();
      const log = document.getElementById('changeLogInput').value.trim();
      const errorBox = document.getElementById('changeLogErrorBox');

      if (!log) {
        errorBox.textContent = 'Vui lòng nhập tóm tắt nội dung thay đổi (Change Log) để Quản trị viên đối chiếu.';
        errorBox.classList.remove('hidden');
        return;
      }

      closeModal('changeLogModal');
      currentCourseStatus = 'pending_update';
      document.getElementById('frozenReviewBanner').classList.remove('hidden');
      document.getElementById('shadowDraftInfoBanner').classList.add('hidden');
      document.getElementById('courseStatusBadge').className = 'badge badge-blue font-mono text-[10px]';
      document.getElementById('courseStatusBadge').textContent = 'CHỜ DUYỆT CẬP NHẬT';

      showToast('Gửi duyệt cập nhật thành công', 'Bản nháp song song v1.3 kèm Change Log đã được chuyển tới hàng đợi Quản trị viên. Tạm thời khóa chỉnh sửa trên bản nháp.', 'success');
    }

    function confirmSubmitForReview() {
      closeModal('submitReviewModal');
      currentCourseStatus = 'pending_review';
      document.getElementById('frozenReviewBanner').classList.remove('hidden');
      document.getElementById('courseStatusBadge').className = 'badge badge-blue font-mono text-[10px]';
      document.getElementById('courseStatusBadge').textContent = 'CHỜ KIỂM DUYỆT';

      showToast('Nộp duyệt xuất bản thành công', 'Hồ sơ khóa học đã được gửi tới Quản trị viên thẩm định. Hệ thống đã đóng băng chỉnh sửa theo quy định.', 'success');
    }

    function executePendingConfirmAction() {
      if (typeof pendingConfirmCallback === 'function') {
        pendingConfirmCallback();
        pendingConfirmCallback = null;
      }
      closeModal('generalConfirmModal');
    }

    // =========================================================================
    // QUICK TEST SCENARIO HANDLERS
    // =========================================================================
    function testScenario(scenario) {
      if (scenario === 'emptyCourse') {
        if (document.getElementById('courseSelector')) document.getElementById('courseSelector').value = 'CRS-NEW';
        handleCourseChange('CRS-NEW');
      } else if (scenario === 'rejectedDraft') {
        document.getElementById('rejectionFeedbackBanner').classList.remove('hidden');
        document.getElementById('rejectionReasonText').textContent = 'Quản trị viên từ chối: Vui lòng bổ sung video bài giảng cho bài 3.3 và cập nhật tài liệu thực hành lab-14-debezium.zip.';
        setVersionMode('draft');
        showToast('Kịch bản từ chối', 'Đã nạp lại bản nháp bị Quản trị viên từ chối kèm lý do phản hồi chi tiết.', 'warning');
      } else if (scenario === 'missingPrereq') {
        const checklist = document.getElementById('submitChecklistContainer');
        checklist.innerHTML = `
          <div class="p-3 bg-rose-50 rounded-xl border border-rose-200 flex items-center gap-2.5 text-rose-950">
            <span class="material-symbols-outlined text-[#E5382E] text-base">cancel</span>
            <span>Chưa có video bài giảng nào được tải lên trong chương mục.</span>
          </div>
          <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center gap-2.5 text-emerald-950">
            <span class="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
            <span>Đã có 3 Chương mục phân cấp đầy đủ.</span>
          </div>
        `;
        openModal('submitReviewModal');
        showToast('Cảnh báo điều kiện nộp', 'Hệ thống phát hiện khóa học chưa đáp ứng điều kiện tối thiểu (thiếu video bài giảng).', 'error');
      } else if (scenario === 'networkRollback') {
        showToast('Lỗi kết nối máy chủ', 'Không thể lưu thứ tự chương mục mới do gián đoạn kết nối. Hệ thống đã tự động khôi phục lại thứ tự trước đó.', 'error');
        renderCurriculum();
      }
    }

    function handleCourseChange(val) {
      currentSelectedCourseId = val;
      const course = instructorCoursesList.find(c => c.id === val) || instructorCoursesList[0];

      const headerTitle = document.getElementById('currentCourseTitleDisplay');
      const headerCode = document.getElementById('headerCourseCode');
      const headerBadge = document.getElementById('courseStatusBadge');
      const mEnrolled = document.getElementById('metricEnrolledCount');
      const mComp = document.getElementById('metricCompletionRate');
      const mQuiz = document.getElementById('metricQuizAttempts');
      const mRev = document.getElementById('metricRevenue');

      if (headerTitle) headerTitle.textContent = course.title;
      if (headerCode) headerCode.textContent = '#' + course.id;
      if (headerBadge) {
        headerBadge.className = 'badge ' + course.badgeClass + ' font-mono text-[10px] font-bold px-2 py-0.5';
        headerBadge.textContent = course.statusText;
      }
      if (mEnrolled) mEnrolled.textContent = course.students;
      if (mComp) mComp.textContent = course.completion;
      if (mQuiz) mQuiz.textContent = course.quizAttempts;
      if (mRev) mRev.textContent = course.revenue;

      // Update dropdown list styling
      renderLatestDropdownItems();

      showToast('Đã chuyển khóa học', `Đang làm việc với #${course.id} — ${course.title}.`, 'info');
    }

    function updateMetricsHUD() {
      // Sync badge counters if needed
    }
  


    (() => {
      const adjustedElements = new WeakSet();
      const protectedRegions = 'body > header, #studioSidebar';

      function getFontOffset(element) {
        if (element.closest('#btnComposeCourse, #btnViewReports')) return 0;
        if (element.closest('#instructorWelcomeSummary')) return -1;
        if (element.closest('#shadowDraftInfoBanner, #draftPublishingCard')) return 0;
        return 2;
      }

      function hasFontSizeUtility(element) {
        return [...element.classList].some(className => {
          const utility = className.split(':').pop();
          return /^text-(xs|sm|base|lg|xl|[0-9]+xl|\[)/.test(utility);
        });
      }

      function adjustElements(root, includeInherited = false) {
        const elements = root === document.body
          ? [...root.querySelectorAll('*')]
          : [root, ...root.querySelectorAll('*')];
        const updates = elements
          .filter(element => !adjustedElements.has(element) && !element.closest(protectedRegions))
          .map(element => {
            const fontSize = parseFloat(getComputedStyle(element).fontSize);
            const parentFontSize = element.parentElement
              ? parseFloat(getComputedStyle(element.parentElement).fontSize)
              : NaN;
            const hasExplicitSize = element.style.getPropertyValue('font-size') ||
              hasFontSizeUtility(element) || fontSize !== parentFontSize;
            return { element, fontSize, hasExplicitSize };
          });

        for (const { element, fontSize, hasExplicitSize } of updates) {
          adjustedElements.add(element);
          if (Number.isFinite(fontSize) && (includeInherited || hasExplicitSize)) {
            element.style.setProperty('font-size', `${fontSize + getFontOffset(element)}px`, 'important');
          }
        }
      }

      const sidebar = document.getElementById('studioSidebar');
      const sidebarFontSize = sidebar ? getComputedStyle(sidebar).fontSize : null;
      adjustElements(document.body, true);
      if (sidebar && sidebarFontSize) {
        sidebar.style.setProperty('font-size', sidebarFontSize, 'important');
      }

      new MutationObserver(mutations => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (node instanceof Element) adjustElements(node);
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    })();
  