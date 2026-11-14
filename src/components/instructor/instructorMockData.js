// =========================================================================
// MOCK DATASETS FOR INSTRUCTOR STUDIO
// =========================================================================

export const INITIAL_INSTRUCTOR_COURSES = [
  {
    id: 'CRS-8821',
    title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
    status: 'live',
    statusText: 'ĐÃ XUẤT BẢN',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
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
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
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
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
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
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    students: '0',
    modules: 3,
    videos: 6,
    completion: '0%',
    quizAttempts: '0',
    revenue: '0 đ',
    updatedAt: '3 tuần trước'
  }
];

export const INITIAL_COURSE_DATA = {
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
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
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
          videoUrl: '',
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
          content: '### Hướng dẫn thiết lập cụm Docker Compose cho môi trường Microservices\n\n1. Cài đặt Docker Desktop và kích hoạt Docker Compose v2.\n2. Cấu hình file `docker-compose.yml` với các services: Kafka, Zookeeper, PostgreSQL, MinIO.\n3. Khởi chạy bằng lệnh `docker compose up -d`.\n4. Kiểm tra trạng thái health check tại cổng 8080.',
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
          videoUrl: '',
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
          videoUrl: '',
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
          videoUrl: '',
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
          videoUrl: '',
          attachments: [
            { id: 'att-5', name: 'Saga-State-Machine-Sample.zip', size: '12.5 MB', ext: 'zip' }
          ]
        },
        {
          id: 'les-3-3',
          title: '3.3 Transactional Outbox Pattern với Debezium CDC',
          type: 'video',
          duration: '32:10',
          freePreview: false,
          isNewInDraft: true,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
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

export const INITIAL_QUESTION_BANK = [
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

export const INITIAL_QA_THREADS = [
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

export const INITIAL_ANNOUNCEMENTS = [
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

export const MOCK_STUDENT_ATTEMPTS = [
  { student: 'Đặng Thanh Tùng', email: 'tung.dt@fpt.com', score: 95, pass: true, time: 'Hôm nay 10:15', duration: '24m 12s' },
  { student: 'Nguyễn Thị Mai', email: 'mai.nt@viettel.vn', score: 85, pass: true, time: 'Hôm nay 09:30', duration: '28m 40s' },
  { student: 'Lê Hoàng Long', email: 'long.lh@momo.vn', score: 90, pass: true, time: 'Hôm qua 18:20', duration: '22m 10s' },
  { student: 'Vũ Minh Trí', email: 'tri.vm@zalopay.vn', score: 65, pass: false, time: 'Hôm qua 15:45', duration: '30m 00s' },
  { student: 'Phạm Thu Trang', email: 'trang.pt@shopee.vn', score: 100, pass: true, time: '2 ngày trước', duration: '19m 50s' }
];

// =========================================================================
// ANALYTICS PERFORMANCE CHART COMPONENT
// =========================================================================

export const ANALYTICS_CHART_DATA = {
  '7d': {
    labels: ['T2 (08/11)', 'T3 (09/11)', 'T4 (10/11)', 'T5 (11/11)', 'T6 (12/11)', 'T7 (13/11)', 'CN (14/11)'],
    completions: [142, 168, 185, 210, 195, 240, 228],
    quizPassRate: [82, 85, 84, 88, 86, 91, 89]
  },
  '30d': {
    labels: ['01/10', '04/10', '07/10', '10/10', '13/10', '16/10', '19/10', '22/10', '25/10', '28/10', '31/10'],
    completions: [110, 128, 145, 172, 160, 198, 215, 205, 230, 245, 238],
    quizPassRate: [79, 81, 83, 85, 84, 86, 88, 87, 89, 90, 89]
  },
  '90d': {
    labels: ['Tháng 8', 'Giữa T8', 'Tháng 9', 'Giữa T9', 'Tháng 10', 'Giữa T10', 'Tháng 11'],
    completions: [850, 980, 1120, 1250, 1420, 1580, 1690],
    quizPassRate: [76, 78, 82, 84, 86, 88, 89]
  },
  'all': {
    labels: ['Q1/2026', 'Q2/2026', 'Q3/2026', 'Q4/2026'],
    completions: [2400, 3850, 5200, 6800],
    quizPassRate: [75, 80, 85, 89]
  }
};


export const INITIAL_QA_ITEMS = INITIAL_QA_THREADS;
