// Admin Console Mock Data & Formatting Helpers

export const ROLE_META = {
  ROLE_ADMIN: { label: 'Quản trị viên', shortLabel: 'Quản trị viên', badgeClass: 'badge-amber' },
  ROLE_INSTRUCTOR: { label: 'Giảng viên', shortLabel: 'Giảng viên', badgeClass: 'badge-red' },
  ROLE_STUDENT: { label: 'Học viên', shortLabel: 'Học viên', badgeClass: 'badge-navy' }
};

export const STATUS_META = {
  ACTIVE: { label: 'Hoạt động', badgeClass: 'badge-green', isLocked: false },
  LOCKED: { label: 'Đã bị khóa', badgeClass: 'badge-red', isLocked: true },
  BANNED: { label: 'Đã bị khóa', badgeClass: 'badge-red', isLocked: true },
  PENDING_VERIFICATION: { label: 'Chờ xác minh', badgeClass: 'badge-amber', isLocked: false }
};

export const DEMO_USERS_INITIAL = [
  {
    userId: 'u-1',
    fullName: 'Người dùng',
    email: 'hoangphi160105@gmail.com',
    roles: ['ROLE_INSTRUCTOR'],
    status: 'ACTIVE',
    lastLoginAt: '2026-11-11T10:00:00Z',
    createdAt: '2026-11-11T08:30:00Z'
  },
  {
    userId: 'u-2',
    fullName: 'Người dùng',
    email: 'totophiphihoang@gmail.com',
    roles: ['ROLE_STUDENT'],
    status: 'ACTIVE',
    lastLoginAt: '2026-11-12T14:20:00Z',
    createdAt: '2026-11-07T09:15:00Z'
  },
  {
    userId: 'u-3',
    fullName: 'Người dùng',
    email: 'hoangphi1@gmail.com',
    roles: ['ROLE_STUDENT'],
    status: 'ACTIVE',
    lastLoginAt: '2026-11-05T16:45:00Z',
    createdAt: '2026-10-31T11:00:00Z'
  },
  {
    userId: 'u-4',
    fullName: 'Người dùng',
    email: 'admin@admin.com',
    roles: ['ROLE_ADMIN'],
    status: 'ACTIVE',
    lastLoginAt: '2026-11-13T08:10:00Z',
    createdAt: '2026-10-31T07:20:00Z'
  },
  {
    userId: 'u-5',
    fullName: 'Người dùng',
    email: 'hoangphi123@gmail.com',
    roles: ['ROLE_STUDENT'],
    status: 'LOCKED',
    lastLoginAt: '2026-11-07T11:30:00Z',
    createdAt: '2026-10-31T15:40:00Z'
  }
];

export const INITIAL_APPROVAL_NEW_COURSES = [
  {
    id: 'cn-1',
    code: '#CRS-8821',
    title: 'Xây Dựng Distributed Tracing & Observability với OpenTelemetry và Grafana Mimir',
    instructor: 'ThS. Phạm Tuấn Anh',
    instructorInitials: 'PT',
    instructorBg: 'bg-blue-600',
    category: 'DevOps',
    categoryFull: 'DevOps & Cloud Native',
    lessons: '28 bài học',
    submittedAt: '09:15 hôm nay',
    description: 'Giáo trình gồm 6 Module, 28 bài học VOD đã chuyển mã video thành công, kèm ngân hàng 40 câu hỏi trắc nghiệm kiểm tra và tiêu chí qua môn 80%.'
  },
  {
    id: 'cn-2',
    code: '#CRS-8822',
    title: 'Phát Triển Ứng Dụng Real-time Với WebSocket, STOMP và Spring Boot 3',
    instructor: 'Lê Hoàng Huy',
    instructorInitials: 'LH',
    instructorBg: 'bg-emerald-600',
    category: 'Backend',
    categoryFull: 'Backend Architecture',
    lessons: '16 bài học',
    submittedAt: '16:40 hôm qua',
    description: 'Khóa học thực chiến về giao thức Full-Duplex, bảo vệ kết nối qua JWT Token, xây dựng hệ thống chat trực tuyến phân tán và bảng tin thông báo đẩy.'
  },
  {
    id: 'cn-3',
    code: '#CRS-8823',
    title: 'Lập Trình iOS Swift UI & Combine Nâng Cao Cho Ứng Dụng Tài Chính',
    instructor: 'Võ Minh Trí',
    instructorInitials: 'VT',
    instructorBg: 'bg-purple-600',
    category: 'Di Động',
    categoryFull: 'Di Động & iOS',
    lessons: '32 bài học',
    submittedAt: '14:10 hôm qua',
    description: 'Xây dựng ứng dụng Fintech an toàn với Swift 6, kiến trúc TCA (The Composable Architecture), mã hóa lưu trữ Keychain và Biometric Auth.'
  },
  {
    id: 'cn-4',
    code: '#CRS-8824',
    title: 'Triển Khai Apache Kafka Event Streaming Quy Mô Hàng Triệu Sự Kiện',
    instructor: 'Đặng Thanh Phong',
    instructorInitials: 'DP',
    instructorBg: 'bg-blue-500',
    category: 'Backend',
    categoryFull: 'Backend Architecture',
    lessons: '22 bài học',
    submittedAt: '11:00 hôm nay',
    description: 'Khóa học chuyên sâu về cơ chế Partitioning, Consumer Group, xử lý Rebalance Protocol và bảo toàn thứ tự thông điệp trong kiến trúc hướng sự kiện.'
  },
  {
    id: 'cn-5',
    code: '#CRS-8825',
    title: 'Thiết Kế Custom Kubernetes Operator với Golang và Kubebuilder',
    instructor: 'Nguyễn Hoàng Yến',
    instructorInitials: 'NY',
    instructorBg: 'bg-teal-600',
    category: 'DevOps',
    categoryFull: 'DevOps & Cloud Native',
    lessons: '18 bài học',
    submittedAt: '15:20 hôm qua',
    description: 'Tự động hóa vòng đời vận hành ứng dụng Cloud-Native bằng CRD (Custom Resource Definition), Reconciliation Loop và Controller Runtime.'
  },
  {
    id: 'cn-6',
    code: '#CRS-8826',
    title: 'Tối Ưu Hóa Truy Vấn Cơ Sở Dữ Liệu PostgreSQL & B-Tree Indexing',
    instructor: 'Bùi Quốc Đạt',
    instructorInitials: 'BD',
    instructorBg: 'bg-slate-700',
    category: 'Backend',
    categoryFull: 'Backend Architecture',
    lessons: '24 bài học',
    submittedAt: '18:00 hôm qua',
    description: 'Phân tích chi tiết Execution Plan bằng EXPLAIN ANALYZE, tối ưu hóa chỉ mục BRIN/GIN, xử lý Deadlocks và quản lý kết nối hiệu năng cao với PgBouncer.'
  }
];

export const INITIAL_APPROVAL_UPDATE_COURSES = [
  {
    id: 'cu-1',
    code: '#CRS-7719',
    title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput Distributed Architecture)',
    instructor: 'TS. Nguyễn Hoàng Nam',
    instructorInitials: 'HN',
    instructorBg: 'bg-[#D92D20]',
    draftVersion: 'v1.3',
    liveVersion: 'v1.2',
    submittedAt: '14:30 hôm nay',
    diffSummary: '+2 bài học mới, +45 phút video',
    description: 'Bản nháp cập nhật Module 3: Thêm 2 bài giảng mới về Saga Choreography và Outbox Pattern kết hợp Apache Kafka. Bản phát hành hiện tại đang có 1,420 học viên học tập ổn định.'
  },
  {
    id: 'cu-2',
    code: '#CRS-7720',
    title: 'Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp từ Zero đến Production',
    instructor: 'Trần Minh Quân',
    instructorInitials: 'TM',
    instructorBg: 'bg-indigo-600',
    draftVersion: 'v2.1',
    liveVersion: 'v2.0',
    submittedAt: '11:20 sáng nay',
    diffSummary: 'Thay thế 4 bài giảng, cập nhật tài liệu PDF',
    description: 'Cập nhật lại toàn bộ video bài giảng Module 5 theo phiên bản Flutter 3.24 mới nhất, thay thế thư viện quản lý trạng thái Provider bằng Bloc/Cubit.'
  },
  {
    id: 'cu-3',
    code: '#CRS-7721',
    title: 'Kiến Trúc Clean Architecture trong Dự Án Lớn với Spring Boot & NestJS',
    instructor: 'Đỗ Tuấn Kiệt',
    instructorInitials: 'TK',
    instructorBg: 'bg-emerald-700',
    draftVersion: 'v1.1',
    liveVersion: 'v1.0',
    submittedAt: '16:15 hôm qua',
    diffSummary: '+3 tài liệu PDF, chỉnh sửa 2 bài lab',
    description: 'Tái cấu trúc mã nguồn bài giảng Module 2: Thêm Use Case mẫu cho luồng thanh toán idempotent và thiết lập Unit Testing theo phong cách TDD.'
  },
  {
    id: 'cu-4',
    code: '#CRS-7722',
    title: 'Chinh Phục Docker & Kubernetes Từ Cơ Bản Đến Nâng Cao',
    instructor: 'Nguyễn Hoàng Yến',
    instructorInitials: 'NY',
    instructorBg: 'bg-teal-600',
    draftVersion: 'v3.0',
    liveVersion: 'v2.4',
    submittedAt: '08:45 sáng nay',
    diffSummary: '+5 bài học thực hành, +8 tài liệu YAML',
    description: 'Nâng cấp hệ thống bài tập thực hành lên Kubernetes v1.31, bổ sung hướng dẫn cấu hình Gateway API thay thế Ingress Controller truyền thống.'
  },
  {
    id: 'cu-5',
    code: '#CRS-7723',
    title: 'Quản Trị Bộ Đệm Redis Nâng Cao & Redis Sentinel HA',
    instructor: 'Lê Quốc Bảo',
    instructorInitials: 'QB',
    instructorBg: 'bg-red-600',
    draftVersion: 'v1.2',
    liveVersion: 'v1.0',
    submittedAt: '17:30 hôm qua',
    diffSummary: '+3 bài học mới, +1 bài kiểm tra trắc nghiệm',
    description: 'Bổ sung Module chuyên đề về Redis Cluster Sharding, phân tích cơ chế Hash Slot và xử lý sự cố rớt Node trong môi trường sản xuất.'
  }
];

export const INITIAL_VIOLATIONS = [
  {
    id: 'v-1',
    title: 'Fullstack Web React & Node.js Toàn Diện',
    instructor: 'Nguyễn Văn A',
    category: 'Frontend',
    status: 'REPORTED',
    reportsText: '3 báo cáo bản quyền',
    studentsCount: '824 học viên',
    publishedDate: '2026-06-15'
  },
  {
    id: 'v-2',
    title: 'Kiến Trúc Clean Architecture trong Dự Án Lớn',
    instructor: 'Đỗ Tuấn Kiệt',
    category: 'Kiến trúc phần mềm',
    status: 'PUBLISHED',
    reportsText: '0 báo cáo',
    studentsCount: '1,210 học viên',
    publishedDate: '2026-05-10'
  },
  {
    id: 'v-3',
    title: 'Kỹ Thuật Hack Não Tư Duy Lập Trình Siêu Tốc',
    instructor: 'Hoàng Văn B',
    category: 'Bị tạm ẩn do nội dung sai lệch',
    status: 'HIDDEN',
    reportsText: '12 khiếu nại',
    studentsCount: '142 học viên',
    publishedDate: '2026-03-20'
  },
  {
    id: 'v-4',
    title: 'Khóa Học UI/UX Figma Design System Chuyên Sâu',
    instructor: 'Lê Thanh Thảo',
    category: 'Thiết kế UI/UX',
    status: 'REPORTED',
    reportsText: '1 khiếu nại logo',
    studentsCount: '640 học viên',
    publishedDate: '2026-07-01'
  },
  {
    id: 'v-5',
    title: 'Lập Trình Flutter Đa Nền Tảng Chuyên Nghiệp',
    instructor: 'Trần Minh Quân',
    category: 'Lập trình Di Động',
    status: 'PUBLISHED',
    reportsText: '0 báo cáo',
    studentsCount: '2,150 học viên',
    publishedDate: '2026-04-12'
  },
  {
    id: 'v-6',
    title: 'Bí Kíp Đầu Tư Tiền Ảo và Forex Lợi Nhuận Khủng',
    instructor: 'Đặng Văn C',
    category: 'Vi phạm chính sách tài chính rủi ro',
    status: 'HIDDEN',
    reportsText: '28 khiếu nại',
    studentsCount: '85 học viên',
    publishedDate: '2026-01-18'
  }
];

export const INITIAL_CATEGORIES = [
  {
    id: 'cat-1',
    name: 'Kiến Trúc Phân Tán',
    slug: 'kien-truc-phan-tan',
    icon: 'hub',
    iconBg: 'bg-rose-50 text-[#D92D20]',
    count: '14 khóa học',
    desc: 'Chủ đề: Microservices, Event-Driven, Saga Pattern, Outbox Pattern, Message Broker.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-2',
    name: 'DevOps & Cloud Native',
    slug: 'devops-cloud-native',
    icon: 'cloud_sync',
    iconBg: 'bg-blue-50 text-blue-600',
    count: '10 khóa học',
    desc: 'Chủ đề: Kubernetes, Docker, OpenTelemetry, Grafana, Istio Mesh, CI/CD Pipeline.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-3',
    name: 'Lập Trình Di Động',
    slug: 'lap-trinh-di-dong',
    icon: 'devices',
    iconBg: 'bg-emerald-50 text-emerald-600',
    count: '8 khóa học',
    desc: 'Chủ đề: Flutter, React Native, Swift iOS, Kotlin Android, Offline-First Sync.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-4',
    name: 'Frontend Chuyên Sâu',
    slug: 'frontend-chuyen-sau',
    icon: 'code',
    iconBg: 'bg-purple-50 text-purple-600',
    count: '12 khóa học',
    desc: 'Chủ đề: React 19, Next.js App Router, Vue 3 Composition, Tailwind CSS, Micro-Frontend.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-5',
    name: 'Cơ Sở Dữ Liệu & Big Data',
    slug: 'co-so-du-lieu-big-data',
    icon: 'database',
    iconBg: 'bg-amber-50 text-amber-700',
    count: '9 khóa học',
    desc: 'Chủ đề: PostgreSQL, MongoDB, Redis, Apache Spark, Elasticsearch, Data Modeling.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-6',
    name: 'Bảo Mật & An Toàn Thông Tin',
    slug: 'bao-mat-an-toan-thong-tin',
    icon: 'security',
    iconBg: 'bg-teal-50 text-teal-700',
    count: '6 khóa học',
    desc: 'Chủ đề: OAuth2, OpenID Connect, JWT, OWASP Top 10, Penetration Testing, HashiCorp Vault.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-7',
    name: 'Trí Tuệ Nhân Tạo & ML',
    slug: 'tri-tue-nhan-tao-machine-learning',
    icon: 'neurology',
    iconBg: 'bg-indigo-50 text-indigo-600',
    count: '7 khóa học',
    desc: 'Chủ đề: LLM Integration, LangChain, RAG Architecture, Python PyTorch, Vector Database.',
    status: 'VISIBLE'
  },
  {
    id: 'cat-8',
    name: 'Lập Trình Game',
    slug: 'lap-trinh-game-unity-unreal',
    icon: 'sports_esports',
    iconBg: 'bg-slate-100 text-[#667085]',
    count: '3 khóa học',
    desc: 'Chủ đề: C# Unity, Unreal Engine 5 C++, Shader Graph, Game Physics, Multiplayer Netcode.',
    status: 'HIDDEN'
  }
];

export const SERVICES_DATA = [
  {
    name: 'Xác Thực & Người Dùng',
    serviceKey: 'Auth Service',
    port: ':8081',
    status: 'UP',
    latency: '14ms',
    reqCount: '480 req/s',
    resources: '18% / 512MB',
    threadPool: '24 / 200 luồng',
    dbPool: '12 / 30 pool',
    stack: 'Spring Boot 3.2, Redis JWT, PostgreSQL, Spring Security OAuth2'
  },
  {
    name: 'Khóa Học & Nội Dung',
    serviceKey: 'Course Service',
    port: ':8082',
    status: 'UP',
    latency: '22ms',
    reqCount: '320 req/s',
    resources: '24% / 780MB',
    threadPool: '36 / 200 luồng',
    dbPool: '18 / 30 pool',
    stack: 'Spring Boot 3.2, Hibernate 6, MySQL 8, MinIO S3 Transcoder'
  },
  {
    name: 'Cộng Đồng & Thảo Luận',
    serviceKey: 'Community Service',
    port: ':8083',
    status: 'UP',
    latency: '18ms',
    reqCount: '190 req/s',
    resources: '12% / 410MB',
    threadPool: '16 / 200 luồng',
    dbPool: '8 / 30 pool',
    stack: 'Spring Boot 3.2, STOMP over WebSocket, RabbitMQ, MongoDB'
  },
  {
    name: 'Media Transcoder Video',
    serviceKey: 'Media Service',
    port: ':8084',
    status: 'UP',
    latency: '350ms',
    reqCount: '45 req/s',
    resources: '68% / 2.4GB',
    threadPool: '80 / 100 luồng',
    dbPool: '10 / 20 pool',
    stack: 'FFmpeg HLS C++, Go Worker, SQS Queue, AWS S3 Compatible'
  },
  {
    name: 'Kiểm Tra & Đánh Giá',
    serviceKey: 'Quiz Service',
    port: ':8085',
    status: 'UP',
    latency: '16ms',
    reqCount: '150 req/s',
    resources: '14% / 460MB',
    threadPool: '20 / 200 luồng',
    dbPool: '14 / 30 pool',
    stack: 'Spring Boot 3.2, Redis Caching, PostgreSQL Partitioned'
  },
  {
    name: 'Thông Báo Đẩy & Email',
    serviceKey: 'Notification Service',
    port: ':8086',
    status: 'UP',
    latency: '9ms',
    reqCount: '410 req/s',
    resources: '10% / 320MB',
    threadPool: '12 / 100 luồng',
    dbPool: '6 / 20 pool',
    stack: 'Spring Boot 3.2, Apache Kafka Consumer, SendGrid Mailer'
  }
];

export const getUserId = (u) => u?.userId ?? u?.id;

export const normalizeRoleCode = (role) => {
  const rawRole =
    typeof role === 'object' && role !== null
      ? (role.name || role.authority || role.roleName || role.code || role.role || '')
      : role;
  const r = String(rawRole || '').trim().toUpperCase();
  if (r === 'ADMIN' || r === 'ROLE_ADMIN' || r === 'QUẢN TRỊ VIÊN') return 'ROLE_ADMIN';
  if (r === 'INSTRUCTOR' || r === 'ROLE_INSTRUCTOR' || r === 'GIẢNG VIÊN') return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

export const getUserRolesList = (u) => {
  const raw = Array.isArray(u?.roles) ? u.roles : u?.role ? [u.role] : ['ROLE_STUDENT'];
  const normalized = Array.from(new Set(raw.map(normalizeRoleCode)));
  return normalized.length > 0 ? normalized : ['ROLE_STUDENT'];
};

export const getPrimaryRole = (u) => {
  const list = getUserRolesList(u);
  if (list.includes('ROLE_ADMIN')) return 'ROLE_ADMIN';
  if (list.includes('ROLE_INSTRUCTOR')) return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

export const formatDateVN = (val) => {
  if (!val) return '—';
  try {
    const str = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const [y, m, d] = str.split('-');
      return `${d}/${m}/${y}`;
    }
    const d = new Date(str);
    if (Number.isNaN(d.getTime())) return str;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return String(val);
  }
};


