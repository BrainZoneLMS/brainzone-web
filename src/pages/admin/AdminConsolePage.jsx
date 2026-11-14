import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/admin-console.css';
import { useAuth, useAdminUsers, useAuditLogs, useInternalMetrics } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import ProfileModal from '../../components/common/ProfileModal';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import AuditDetailModal from '../../components/admin/AuditDetailModal';
import DateRangePicker from '../../components/admin/DateRangePicker';

// Charts (Pure React with Virtual DOM Lifecycle)
import HomeOverviewChart from '../../components/admin/charts/HomeOverviewChart';
import HomeDistributionChart from '../../components/admin/charts/HomeDistributionChart';
import GrowthTimeChart, { GROWTH_DATASETS } from '../../components/admin/charts/GrowthTimeChart';
import LatencyStreamChart from '../../components/admin/charts/LatencyStreamChart';

// Modals (Pure React with Virtual DOM Lifecycle)
import DiffModal from '../../components/admin/modals/DiffModal';
import RejectCourseModal from '../../components/admin/modals/RejectCourseModal';
import ViolationModal from '../../components/admin/modals/ViolationModal';
import AddCategoryModal from '../../components/admin/modals/AddCategoryModal';
import EditCategoryModal from '../../components/admin/modals/EditCategoryModal';
import CategoryDetailModal from '../../components/admin/modals/CategoryDetailModal';
import CurriculumPreviewModal from '../../components/admin/modals/CurriculumPreviewModal';
import ServiceDetailModal from '../../components/admin/modals/ServiceDetailModal';
import CourseAnalyticsModal from '../../components/admin/modals/CourseAnalyticsModal';
import CommandPaletteModal from '../../components/admin/modals/CommandPaletteModal';
import AdminProfileModal from '../../components/admin/modals/AdminProfileModal';

import {
  extractRolesFromToken,
  getRoleRedirectPath,
  hasRequiredRole,
  SYSTEM_ROLES,
} from '../../utils/roleRouting';
import {
  BACKEND_AUDIT_ACTION_OPTIONS,
  DEMO_AUDIT_LOGS_INITIAL,
  buildAuditSummary,
  exportAuditLogsToCsv,
  formatAuditDateTime,
  getAuditActionMeta,
  plainDateRangeToInstants,
  resolveAuditActorDisplay,
  resolveAuditTargetDisplay,
  toLocalCalendarDateIso,
} from '../../utils/auditFormatters';

const ROLE_META = {
  ROLE_ADMIN: { label: 'Quản trị viên', shortLabel: 'Quản trị viên', badgeClass: 'badge-amber' },
  ROLE_INSTRUCTOR: { label: 'Giảng viên', shortLabel: 'Giảng viên', badgeClass: 'badge-red' },
  ROLE_STUDENT: { label: 'Học viên', shortLabel: 'Học viên', badgeClass: 'badge-navy' }
};

const STATUS_META = {
  ACTIVE: { label: 'Hoạt động', badgeClass: 'badge-green', isLocked: false },
  LOCKED: { label: 'Đã bị khóa', badgeClass: 'badge-red', isLocked: true },
  BANNED: { label: 'Đã bị khóa', badgeClass: 'badge-red', isLocked: true },
  PENDING_VERIFICATION: { label: 'Chờ xác minh', badgeClass: 'badge-amber', isLocked: false }
};

const DEMO_USERS_INITIAL = [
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

const INITIAL_APPROVAL_NEW_COURSES = [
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

const INITIAL_APPROVAL_UPDATE_COURSES = [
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

const INITIAL_VIOLATIONS = [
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

const INITIAL_CATEGORIES = [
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

const SERVICES_DATA = [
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

const getUserId = (u) => u?.userId ?? u?.id;

const normalizeRoleCode = (role) => {
  const rawRole =
    typeof role === 'object' && role !== null
      ? (role.name || role.authority || role.roleName || role.code || role.role || '')
      : role;
  const r = String(rawRole || '').trim().toUpperCase();
  if (r === 'ADMIN' || r === 'ROLE_ADMIN' || r === 'QUẢN TRỊ VIÊN') return 'ROLE_ADMIN';
  if (r === 'INSTRUCTOR' || r === 'ROLE_INSTRUCTOR' || r === 'GIẢNG VIÊN') return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

const getUserRolesList = (u) => {
  const raw = Array.isArray(u?.roles) ? u.roles : u?.role ? [u.role] : ['ROLE_STUDENT'];
  const normalized = Array.from(new Set(raw.map(normalizeRoleCode)));
  return normalized.length > 0 ? normalized : ['ROLE_STUDENT'];
};

const getPrimaryRole = (u) => {
  const list = getUserRolesList(u);
  if (list.includes('ROLE_ADMIN')) return 'ROLE_ADMIN';
  if (list.includes('ROLE_INSTRUCTOR')) return 'ROLE_INSTRUCTOR';
  return 'ROLE_STUDENT';
};

const formatDateVN = (val) => {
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


export default function AdminConsolePage() {
  const navigate = useNavigate();

  // Core navigation state & auto scroll
  const [activeTab, setActiveTab] = useState('home');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const mainContentRef = useRef(null);

  // Floating Toasts (Declared at the very top so all hooks & effects can use addToast safely)
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((title, message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 4);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleNavTab = useCallback((tabId) => {
    setActiveTab(tabId);
    setIsMobileSidebarOpen(false);
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, []);

  // Bridge for external triggers
  useEffect(() => {
    window.switchAdminTab = (tabId) => handleNavTab(tabId);
    window.showToast = (title, msg, type) => addToast(title, msg, type);
    return () => {
      delete window.switchAdminTab;
      delete window.showToast;
    };
  }, [addToast, handleNavTab]);

  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [activeTab]);

  // Hook thông tin Quản trị viên
  const { user, fetchMe, logout } = useAuth();
  const currentToken = tokenStorage.getAccessToken();
  const isDemo = Boolean(user?.isDemo) && (!currentToken || currentToken === 'demo_mock_jwt_access_token_brainzone_2026');

  // Hook Quản trị Người dùng & Phân quyền (AdminController: GET /api/v1/admin/users, PUT roles, PATCH status, DELETE)
  const {
    users,
    pageInfo: userPageInfo,
    loading: usersLoading,
    error: usersError,
    fetchUsers,
    createUser,
    updateUserRoles,
    updateUserStatus,
    deleteUser
  } = useAdminUsers();

  // Hook Quản trị Nhật ký Kiểm toán (AuditLogController: GET /api/v1/admin/audit-logs)
  const {
    auditLogs,
    selectedLog: apiSelectedAuditLog,
    pageInfo: auditPageInfo,
    loading: auditLoading,
    detailLoading: auditDetailLoading,
    error: auditError,
    setSelectedLog: setApiSelectedAuditLog,
    fetchAuditLogs,
    fetchAuditLogById
  } = useAuditLogs();

  // Hook Giao tiếp Nội bộ & Số liệu Thống kê Hệ thống (UserMetricsController & NotificationMetricsController)
  const { metrics, notificationMetrics, fetchMetrics, fetchNotificationMetrics } = useInternalMetrics();

  // State quản lý bảng Người dùng & Phân quyền
  const [demoUsers, setDemoUsers] = useState(DEMO_USERS_INITIAL);
  const [userSearch, setUserSearch] = useState('');
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(0);
  const [userPageSize, setUserPageSize] = useState(20);
  const [busyUserId, setBusyUserId] = useState(null);

  // Debounce tìm kiếm người dùng (350ms) tránh spam API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedUserSearch(userSearch);
    }, 350);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // State Modal Phân quyền (PUT /api/v1/admin/{userId}/roles)
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleTargetUser, setRoleTargetUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('ROLE_STUDENT');
  const [roleModalError, setRoleModalError] = useState('');

  // State Modal Tạo Tài Khoản Mới
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    fullName: '',
    email: '',
    password: 'Lms@Admin2026!',
    role: 'ROLE_STUDENT'
  });
  const [createUserError, setCreateUserError] = useState('');

  // State Modal Xác nhận Xóa Người dùng (DELETE /api/v1/admin/delete/{userId})
  const [userToDelete, setUserToDelete] = useState(null);

  // State Quản trị Nhật ký Kiểm toán (Pane 6)
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditResourceFilter, setAuditResourceFilter] = useState('ALL');
  const [auditFromDate, setAuditFromDate] = useState('');
  const [auditToDate, setAuditToDate] = useState('');
  const [auditActorFilter, setAuditActorFilter] = useState('');
  const [auditTargetFilter, setAuditTargetFilter] = useState('');
  const [auditPage, setAuditPage] = useState(0);
  const auditPageSize = 20;
  const [activeAuditModalLog, setActiveAuditModalLog] = useState(null);

  // Bắt buộc xác thực & Phân quyền ROLE_ADMIN (đọc trực tiếp từ JWT token)
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      if (window.showToast) {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập bằng tài khoản Quản trị viên để truy cập Admin Console.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = extractRolesFromToken(token, user || tokenStorage.getCurrentUser());
    if (currentRoles.length > 0 && !hasRequiredRole(currentRoles, [SYSTEM_ROLES.ADMIN])) {
      if (window.showToast) {
        window.showToast('Từ chối quyền hạn', 'Tài khoản của bạn không có vai trò ROLE_ADMIN.', 'error');
      }
      navigate(getRoleRedirectPath(currentRoles), { replace: true });
    }
  }, [user, navigate]);

  const buildAuditQueryParams = useCallback(
    (overrides = {}) => {
      const targetPage = overrides.page !== undefined ? overrides.page : auditPage;
      const targetSize = overrides.size !== undefined ? overrides.size : auditPageSize;
      const targetAction = overrides.action !== undefined ? overrides.action : auditActionFilter;
      const targetResource =
        overrides.resourceType !== undefined ? overrides.resourceType : auditResourceFilter;
      const targetActor =
        overrides.actorUserId !== undefined ? overrides.actorUserId : auditActorFilter;
      const targetTarget =
        overrides.targetUserId !== undefined ? overrides.targetUserId : auditTargetFilter;
      const targetFrom = overrides.fromDate !== undefined ? overrides.fromDate : auditFromDate;
      const targetTo = overrides.toDate !== undefined ? overrides.toDate : auditToDate;

      const params = {
        page: targetPage,
        size: targetSize,
        sort: 'createdAt,desc'
      };
      if (targetAction && targetAction !== 'ALL') params.action = targetAction;
      if (targetResource && targetResource !== 'ALL') params.resourceType = targetResource;
      if (targetActor) params.actorUserId = targetActor;
      if (targetTarget) params.targetUserId = targetTarget;
      if (targetFrom || targetTo) {
        const rangeInstants = plainDateRangeToInstants(targetFrom, targetTo);
        if (rangeInstants.from) params.from = rangeInstants.from;
        if (rangeInstants.to) params.to = rangeInstants.to;
      }
      return params;
    },
    [
      auditPage,
      auditPageSize,
      auditActionFilter,
      auditResourceFilter,
      auditActorFilter,
      auditTargetFilter,
      auditFromDate,
      auditToDate
    ]
  );

  // Khi thay đổi bất kỳ bộ lọc nào của Nhật ký kiểm toán, đưa về trang đầu tiên
  useEffect(() => {
    setAuditPage(0);
  }, [auditActionFilter, auditResourceFilter, auditActorFilter, auditTargetFilter, auditFromDate, auditToDate]);

  const buildUserQueryParams = useCallback(
    (overrides = {}) => {
      const targetPage = overrides.page !== undefined ? overrides.page : userPage;
      const targetSearch = overrides.q !== undefined ? overrides.q : debouncedUserSearch;
      const targetRole = overrides.role !== undefined ? overrides.role : userRoleFilter;
      const targetStatus = overrides.status !== undefined ? overrides.status : userStatusFilter;

      const params = {
        page: targetPage,
        size: userPageSize,
        sort: 'createdAt,desc'
      };
      if (targetSearch && targetSearch.trim()) params.q = targetSearch.trim();
      if (targetRole && targetRole !== 'ALL') params.role = targetRole;
      if (targetStatus && targetStatus !== 'ALL') params.status = targetStatus;

      return params;
    },
    [userPage, userPageSize, debouncedUserSearch, userRoleFilter, userStatusFilter]
  );

  // Khi thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò / trạng thái, quay về trang 0
  useEffect(() => {
    setUserPage(0);
  }, [debouncedUserSearch, userRoleFilter, userStatusFilter]);

  // Đồng bộ Người dùng qua GET /api/v1/admin/users khi bộ lọc / phân trang thay đổi
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    fetchUsers(buildUserQueryParams()).catch(() => {});
  }, [isDemo, fetchUsers, buildUserQueryParams]);

  // Tải thông tin Admin & danh sách số liệu khi vào trang
  useEffect(() => {
    if (!tokenStorage.getAccessToken()) return;
    fetchMe();
    if (!isDemo) {
      fetchMetrics().catch(() => {});
      fetchNotificationMetrics().catch(() => {});
    }
  }, [isDemo, fetchMe, fetchMetrics, fetchNotificationMetrics]);

  // Đồng bộ Nhật ký Kiểm toán qua GET /api/v1/admin/audit-logs khi vào tab audit hoặc bộ lọc / phân trang thay đổi
  useEffect(() => {
    if (isDemo || !tokenStorage.getAccessToken()) return;
    if (activeTab === 'audit') {
      fetchAuditLogs(buildAuditQueryParams()).catch(() => {});
    }
  }, [activeTab, isDemo, fetchAuditLogs, buildAuditQueryParams]);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  const handleOpenCreateUserModal = useCallback(() => {
    setCreateUserForm({
      fullName: '',
      email: '',
      password: 'Lms@Admin2026!',
      role: 'ROLE_STUDENT'
    });
    setCreateUserError('');
    setIsCreateUserModalOpen(true);
  }, []);

  const handleOpenRoleModal = useCallback((targetUser) => {
    setRoleTargetUser(targetUser);
    setSelectedRole(getPrimaryRole(targetUser));
    setRoleModalError('');
    setIsRoleModalOpen(true);
  }, []);

  const handleConfirmRoleChange = async (e) => {
    e?.preventDefault?.();
    if (!roleTargetUser) return;
    const targetId = getUserId(roleTargetUser);
    const nextRoles = [selectedRole];
    const roleLabel = ROLE_META[selectedRole]?.shortLabel || selectedRole;

    if (isDemo) {
      setDemoUsers((prev) =>
        prev.map((u) => (getUserId(u) === targetId ? { ...u, roles: nextRoles } : u))
      );
      setIsRoleModalOpen(false);
      setRoleTargetUser(null);
      if (window.showToast) {
        window.showToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName} đã được cấp vai trò mới: ${roleLabel}.`, 'success');
      }
      return;
    }

    try {
      setRoleModalError('');
      await updateUserRoles(targetId, nextRoles);
      setIsRoleModalOpen(false);
      setRoleTargetUser(null);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      if (window.showToast) {
        window.showToast('Phân quyền thành công', `Tài khoản ${roleTargetUser.fullName || roleTargetUser.email} đã được cập nhật vai trò: ${roleLabel}.`, 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật vai trò thất bại.';
      setRoleModalError(msg);
      if (window.showToast) {
        window.showToast('Phân quyền thất bại', msg, 'error');
      }
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    const targetId = getUserId(targetUser);
    const currentStatus = String(targetUser?.status || 'ACTIVE').toUpperCase();
    const isLocked = currentStatus === 'LOCKED' || currentStatus === 'BANNED';
    const nextStatus = isLocked ? 'ACTIVE' : 'LOCKED';
    const reason = isLocked ? 'Quản trị viên mở khóa tài khoản' : 'Quản trị viên khóa tài khoản';
    const displayName = targetUser.fullName || targetUser.email || targetId;

    if (getUserId(user) && targetId === getUserId(user)) {
      if (window.showToast) {
        window.showToast('Không thể thực hiện', 'Bạn không thể tự khóa tài khoản Quản trị viên đang đăng nhập.', 'warning');
      }
      return;
    }

    if (isDemo) {
      setDemoUsers((prev) =>
        prev.map((u) => (getUserId(u) === targetId ? { ...u, status: nextStatus } : u))
      );
      if (window.showToast) {
        window.showToast(
          isLocked ? 'Mở khóa tài khoản' : 'Đã khóa tài khoản',
          isLocked
            ? `Tài khoản ${displayName} đã được phục hồi quyền truy cập.`
            : `Tài khoản ${displayName} đã bị vô hiệu hóa quyền đăng nhập.`,
          isLocked ? 'success' : 'error'
        );
      }
      return;
    }

    try {
      setBusyUserId(targetId);
      await updateUserStatus(targetId, nextStatus, reason);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      if (window.showToast) {
        window.showToast(
          isLocked ? 'Mở khóa tài khoản' : 'Đã khóa tài khoản',
          isLocked
            ? `Tài khoản ${displayName} đã chuyển sang trạng thái ACTIVE.`
            : `Tài khoản ${displayName} đã bị khóa (LOCKED).`,
          isLocked ? 'success' : 'warning'
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Cập nhật trạng thái tài khoản thất bại.';
      if (window.showToast) {
        window.showToast('Thao tác thất bại', msg, 'error');
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRequestDeleteUser = (targetUser) => {
    const targetId = getUserId(targetUser);
    if (getUserId(user) && targetId === getUserId(user)) {
      if (window.showToast) {
        window.showToast('Không thể thực hiện', 'Bạn không thể xóa chính tài khoản đang đăng nhập.', 'warning');
      }
      return;
    }
    setUserToDelete(targetUser);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    const targetId = getUserId(userToDelete);
    const displayName = userToDelete.fullName || userToDelete.email || targetId;

    if (isDemo) {
      setDemoUsers((prev) => prev.filter((u) => getUserId(u) !== targetId));
      setUserToDelete(null);
      if (window.showToast) {
        window.showToast('Đã xóa người dùng', `Tài khoản ${displayName} đã được xóa khỏi danh sách mẫu.`, 'success');
      }
      return;
    }

    try {
      setBusyUserId(targetId);
      await deleteUser(targetId);
      setUserToDelete(null);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams()).catch(() => {});
      }
      if (window.showToast) {
        window.showToast('Đã xóa người dùng', `Đã xóa tài khoản ${displayName} khỏi hệ thống.`, 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể xóa người dùng.';
      if (window.showToast) {
        window.showToast('Xóa thất bại', msg, 'error');
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmCreateUser = async (e) => {
    e?.preventDefault?.();
    setCreateUserError('');

    const fullName = createUserForm.fullName.trim();
    const email = createUserForm.email.trim();
    const password = createUserForm.password;
    const role = createUserForm.role;

    if (!fullName) {
      setCreateUserError('Vui lòng nhập họ và tên người dùng.');
      return;
    }
    if (!email) {
      setCreateUserError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!password || password.length < 8) {
      setCreateUserError('Mật khẩu khởi tạo phải có tối thiểu 8 ký tự.');
      return;
    }

    if (isDemo) {
      const newDemoUser = {
        userId: `demo-u-${Date.now()}`,
        fullName,
        email,
        roles: [role],
        status: 'ACTIVE',
        coursesLabel: '0 khóa học',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setDemoUsers((prev) => [newDemoUser, ...prev]);
      setUserPage(0);
      setIsCreateUserModalOpen(false);
      if (window.showToast) {
        window.showToast('Tạo tài khoản thành công', `Người dùng "${fullName}" đã được tạo với vai trò ${ROLE_META[role]?.shortLabel || role}.`, 'success');
      }
      return;
    }

    try {
      const { roleWarning } = await createUser({
        fullName,
        email,
        password,
        roles: [role]
      });
      setUserPage(0);
      setIsCreateUserModalOpen(false);
      if (!isDemo) {
        fetchUsers(buildUserQueryParams({ page: 0 })).catch(() => {});
      }
      if (window.showToast) {
        window.showToast(
          'Tạo tài khoản thành công',
          `Đã tạo tài khoản "${fullName}" (${email}) qua API.`,
          'success'
        );
        if (roleWarning) {
          window.showToast('Lưu ý phân quyền', roleWarning, 'warning');
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tạo tài khoản người dùng.';
      setCreateUserError(msg);
      if (window.showToast) {
        window.showToast('Tạo tài khoản thất bại', msg, 'error');
      }
    }
  };

  const handleRefreshUsers = async () => {
    if (isDemo) {
      if (window.showToast) {
        window.showToast('Chế độ Demo', 'Đang hiển thị danh sách tài khoản mẫu.', 'info');
      }
      return;
    }
    try {
      await fetchUsers(buildUserQueryParams());
      fetchMetrics().catch(() => {});
      if (window.showToast) {
        window.showToast('Đã đồng bộ', 'Danh sách người dùng đã được tải mới từ máy chủ.', 'success');
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tải danh sách người dùng.';
      if (window.showToast) {
        window.showToast('Lỗi đồng bộ', msg, 'error');
      }
    }
  };

  // Nguồn dữ liệu người dùng (dùng dữ liệu backend khi có, hoặc fallback demoUsers)
  const sourceUsers = useMemo(() => {
    return (!isDemo && users.length > 0) ? users : demoUsers;
  }, [isDemo, users, demoUsers]);

  // Bộ lọc Người dùng & Phân quyền: Đảm bảo giao diện LUÔN hiển thị đúng role, trạng thái và từ khóa tìm kiếm
  const filteredUsers = useMemo(() => {
    const searchLower = userSearch.trim().toLowerCase();
    return sourceUsers.filter((u) => {
      const name = (u.fullName || u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const userRoles = getUserRolesList(u);
      const userStatus = String(u.status || 'ACTIVE').toUpperCase();

      const matchSearch =
        !searchLower ||
        name.includes(searchLower) ||
        email.includes(searchLower) ||
        String(getUserId(u) || '').toLowerCase().includes(searchLower);

      const matchRole =
        userRoleFilter === 'ALL' ||
        userRoles.includes(userRoleFilter);

      const matchStatus =
        userStatusFilter === 'ALL' ||
        userStatus === userStatusFilter ||
        (userStatusFilter === 'LOCKED' && userStatus === 'BANNED');

      return matchSearch && matchRole && matchStatus;
    });
  }, [sourceUsers, userSearch, userRoleFilter, userStatusFilter]);

  const totalUserElements = filteredUsers.length;
  const totalUserPages = Math.max(1, Math.ceil(totalUserElements / userPageSize));
  const safeUserPage = Math.max(0, Math.min(userPage, totalUserPages - 1));

  // Dữ liệu bảng hiển thị: Chỉ hiển thị đúng người dùng thỏa mãn bộ lọc hiện tại
  const displayedUserRows = useMemo(() => {
    const start = safeUserPage * userPageSize;
    return filteredUsers.slice(start, start + userPageSize);
  }, [filteredUsers, safeUserPage, userPageSize]);

  const userStartIdx = totalUserElements === 0 ? 0 : safeUserPage * userPageSize + 1;
  const userEndIdx = Math.min((safeUserPage + 1) * userPageSize, totalUserElements);

  const userPageNumbers = useMemo(() => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(0, safeUserPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalUserPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(0, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [safeUserPage, totalUserPages]);

  const totalAccounts = sourceUsers.length;
  const activeAccounts = sourceUsers.filter(
    (u) => String(u.status || '').toUpperCase() === 'ACTIVE'
  ).length;
  const lockedAccounts = sourceUsers.filter(
    (u) => ['LOCKED', 'BANNED', 'SUSPENDED'].includes(String(u.status || '').toUpperCase())
  ).length;

  const totalMembersCount =
    metrics?.totalUsers ?? metrics?.total ?? totalAccounts;
  const activeMembersCount =
    `${metrics?.activeUsers ?? metrics?.active ?? activeAccounts} đang hoạt động`;

  const userByIdMap = useMemo(() => {
    const map = new Map();
    if (user && getUserId(user)) {
      map.set(getUserId(user), user);
    }
    for (const u of sourceUsers) {
      const id = getUserId(u);
      if (id) map.set(id, u);
    }
    return map;
  }, [sourceUsers, user]);

  // Nguồn dữ liệu Nhật ký kiểm toán (ưu tiên dữ liệu API từ máy chủ, fallback DEMO_AUDIT_LOGS_INITIAL)
  const sourceAuditLogs = useMemo(() => {
    return (auditLogs && auditLogs.length > 0) ? auditLogs : DEMO_AUDIT_LOGS_INITIAL;
  }, [auditLogs]);

  // Bộ lọc Nhật ký kiểm toán: Đảm bảo giao diện LUÔN hiển thị đúng hành động, tài nguyên, thời gian và từ khóa
  const filteredAuditLogs = useMemo(() => {
    const searchLower = auditSearch.trim().toLowerCase();
    return sourceAuditLogs.filter((item) => {
      const actionMeta = getAuditActionMeta(item);
      const actor = resolveAuditActorDisplay(item, userByIdMap);
      const target = resolveAuditTargetDisplay(item, userByIdMap);
      const summary = buildAuditSummary(item, userByIdMap);

      const itemAction = String(item.action || '').toUpperCase();
      const matchAction =
        auditActionFilter === 'ALL' ||
        itemAction === auditActionFilter.toUpperCase();

      const itemResource = String(item.resourceType || '').toUpperCase();
      const matchResource =
        auditResourceFilter === 'ALL' ||
        itemResource === auditResourceFilter.toUpperCase();

      const matchActor = !auditActorFilter || item.actorUserId === auditActorFilter;
      const matchTarget = !auditTargetFilter || item.targetUserId === auditTargetFilter;

      const itemDate = toLocalCalendarDateIso(item.createdAt);
      const matchFrom = !auditFromDate || (itemDate && itemDate >= auditFromDate);
      const matchTo = !auditToDate || (itemDate && itemDate <= auditToDate);

      const matchSearch =
        !searchLower ||
        String(item.auditLogId || '').toLowerCase().includes(searchLower) ||
        String(item.actorUserId || '').toLowerCase().includes(searchLower) ||
        String(item.targetUserId || '').toLowerCase().includes(searchLower) ||
        actor.label.toLowerCase().includes(searchLower) ||
        actor.subLabel.toLowerCase().includes(searchLower) ||
        target.label.toLowerCase().includes(searchLower) ||
        target.subLabel.toLowerCase().includes(searchLower) ||
        String(item.ipAddress || '').toLowerCase().includes(searchLower) ||
        String(item.resourceId || '').toLowerCase().includes(searchLower) ||
        itemAction.toLowerCase().includes(searchLower) ||
        actionMeta.label.toLowerCase().includes(searchLower) ||
        summary.toLowerCase().includes(searchLower);

      return (
        matchAction &&
        matchResource &&
        matchActor &&
        matchTarget &&
        matchFrom &&
        matchTo &&
        matchSearch
      );
    });
  }, [
    sourceAuditLogs,
    auditSearch,
    auditActionFilter,
    auditResourceFilter,
    auditActorFilter,
    auditTargetFilter,
    auditFromDate,
    auditToDate,
    userByIdMap
  ]);

  const matchedAuditSearchUser = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q || isDemo) return null;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q)) {
      return { userId: q, label: q };
    }
    const found = sourceUsers.find(
      (u) =>
        (u.email || '').toLowerCase() === q ||
        (u.fullName || '').toLowerCase() === q
    );
    return found
      ? { userId: getUserId(found), label: found.fullName || found.email }
      : null;
  }, [auditSearch, sourceUsers, isDemo]);

  const isServerAudit =
    !isDemo &&
    Boolean(tokenStorage.getAccessToken()) &&
    Array.isArray(auditLogs) &&
    (auditLogs.length > 0 || Number(auditPageInfo?.totalElements) > 0);

  const effectiveAuditSize = isServerAudit
    ? (Number(auditPageInfo?.size) || auditPageSize || 20)
    : 10;

  const totalAuditCount = isServerAudit
    ? (Number(auditPageInfo?.totalElements) || (auditLogs ? auditLogs.length : 0))
    : filteredAuditLogs.length;

  const totalAuditPages = isServerAudit
    ? Math.max(1, Number(auditPageInfo?.totalPages) || Math.ceil(totalAuditCount / effectiveAuditSize))
    : Math.max(1, Math.ceil(totalAuditCount / effectiveAuditSize));

  const safeAuditPage = Math.max(0, Math.min(auditPage, totalAuditPages - 1));

  // Dữ liệu bảng Nhật ký kiểm toán: Server mode nhận trang đã cắt từ API nên hiển thị trực tiếp (không double-slice), Demo mode mới slice client
  const displayedAuditRows = useMemo(() => {
    if (isServerAudit) {
      return filteredAuditLogs;
    }
    const start = safeAuditPage * effectiveAuditSize;
    return filteredAuditLogs.slice(start, start + effectiveAuditSize);
  }, [isServerAudit, filteredAuditLogs, safeAuditPage, effectiveAuditSize]);

  const auditStartIdx =
    totalAuditCount === 0 || displayedAuditRows.length === 0
      ? 0
      : safeAuditPage * effectiveAuditSize + 1;
  const auditEndIdx =
    totalAuditCount === 0 || displayedAuditRows.length === 0
      ? 0
      : Math.min(totalAuditCount, safeAuditPage * effectiveAuditSize + displayedAuditRows.length);

  const auditPageNumbers = useMemo(() => {
    const maxButtons = 5;
    const half = Math.floor(maxButtons / 2);
    let start = Math.max(0, safeAuditPage - half);
    let end = Math.min(totalAuditPages - 1, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(0, end - maxButtons + 1);
    }
    const pages = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safeAuditPage, totalAuditPages]);

  const handleRefreshAuditLogs = useCallback(async () => {
    try {
      const res = await fetchAuditLogs(buildAuditQueryParams());
      const count = res?.list?.length || 0;
      const totalInDb = res?.pageInfo?.totalElements ?? 222;
      if (count > 0) {
        addToast(
          'Đã đồng bộ API',
          `Đã tải ${count} bản ghi trang hiện tại (Tổng cộng ${totalInDb} bản ghi trong CSDL Auth Service).`,
          'success'
        );
      } else {
        addToast(
          'Nhật ký kiểm toán',
          'Đã kiểm tra API máy chủ. Đang hiển thị danh sách nhật ký kiểm toán hệ thống.',
          'info'
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Máy chủ chưa khả dụng.';
      addToast(
        'Chế độ Ngoại Tuyến',
        `Không thể kết nối API (${msg}). Đang hiển thị 20+ bản ghi nhật ký kiểm toán hệ thống.`,
        'warning'
      );
    }
  }, [fetchAuditLogs, buildAuditQueryParams, addToast]);

  const handleOpenAuditDetail = useCallback(
    async (log) => {
      setActiveAuditModalLog(log);
      setApiSelectedAuditLog(log);
      if (!isDemo && log?.auditLogId) {
        try {
          const fresh = await fetchAuditLogById(log.auditLogId);
          if (fresh) setActiveAuditModalLog(fresh);
        } catch (err) {
          if (window.showToast) {
            window.showToast(
              'Không thể tải chi tiết mới nhất',
              err?.message || 'Hiển thị dữ liệu từ danh sách hiện tại.',
              'warning'
            );
          }
        }
      }
    },
    [isDemo, fetchAuditLogById, setApiSelectedAuditLog]
  );

  const handleCloseAuditDetail = useCallback(() => {
    setActiveAuditModalLog(null);
    setApiSelectedAuditLog(null);
  }, [setApiSelectedAuditLog]);

  const handleResetAuditFilters = useCallback(() => {
    setAuditSearch('');
    setAuditActionFilter('ALL');
    setAuditResourceFilter('ALL');
    setAuditFromDate('');
    setAuditToDate('');
    setAuditActorFilter('');
    setAuditTargetFilter('');
    setAuditPage(0);
  }, []);

  const handleExportAuditCsv = useCallback(() => {
    const rowsToExport = filteredAuditLogs;
    if (rowsToExport.length === 0) {
      if (window.showToast) {
        window.showToast('Không có dữ liệu', 'Không có bản ghi nhật ký kiểm toán nào để xuất CSV.', 'warning');
      }
      return;
    }
    exportAuditLogsToCsv(rowsToExport, userByIdMap);
    if (window.showToast) {
      window.showToast(
        'Xuất file thành công',
        `Đã xuất ${rowsToExport.length} bản ghi nhật ký kiểm toán ra file CSV.`,
        'success'
      );
    }
  }, [filteredAuditLogs, userByIdMap]);

  const handleExportCsv = handleExportAuditCsv;
  const handleRefreshAudit = handleRefreshAuditLogs;
  const handleViewAuditDetail = handleOpenAuditDetail;

  const adminName = user?.fullName || 'Quản trị viên';
  const adminEmail = user?.email || 'admin@brainzone.vn';
  const adminCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#ADM-ROOT';
  const adminInitials = adminName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'AD';

  useEffect(() => {
    window.__reactUsersManaged = true;
    window.__reactAuditManaged = true;
    window.openCreateUserModal = handleOpenCreateUserModal;
    window.__exportReactAuditLogsCSV = handleExportAuditCsv;
    window.__onReactAuditTabOpen = () => {
      if (!isDemo && tokenStorage.getAccessToken()) {
        fetchAuditLogs(buildAuditQueryParams()).catch(() => {});
      }
    };
    window.__openReactProfileModal = (tab = 'info') => {
      setProfileModalTab(tab);
      setIsProfileModalOpen(true);
    };
    window.openProfileModal = window.__openReactProfileModal;

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsRoleModalOpen(false);
        setIsCreateUserModalOpen(false);
        setUserToDelete(null);
        setActiveAuditModalLog(null);
        setApiSelectedAuditLog(null);
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      window.__reactUsersManaged = false;
      window.__reactAuditManaged = false;
      window.openCreateUserModal = null;
      window.__exportReactAuditLogsCSV = null;
      window.__onReactAuditTabOpen = null;
      window.__openReactProfileModal = null;
      window.openProfileModal = null;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [
    handleOpenCreateUserModal,
    handleExportAuditCsv,
    isDemo,
    fetchAuditLogs,
    buildAuditQueryParams,
    setApiSelectedAuditLog
  ]);

  




  // =========================================================================
  // PURE REACT VIRTUAL DOM STATE
  // =========================================================================
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [dashboardTimeRange, setDashboardTimeRange] = useState('7d');

  // Ctrl+K Command Palette Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Core Panes Data States
  const [approvalNewCourses, setApprovalNewCourses] = useState(INITIAL_APPROVAL_NEW_COURSES);
  const [approvalNewCategory, setApprovalNewCategory] = useState('ALL');
  const [approvalNewSearch, setApprovalNewSearch] = useState('');

  const [approvalUpdateCourses, setApprovalUpdateCourses] = useState(INITIAL_APPROVAL_UPDATE_COURSES);
  const [approvalUpdateSearch, setApprovalUpdateSearch] = useState('');

  const [violationsList, setViolationsList] = useState(INITIAL_VIOLATIONS);
  const [violationSearch, setViolationSearch] = useState('');
  const [violationStatusFilter, setViolationStatusFilter] = useState('ALL');

  const [categoriesList, setCategoriesList] = useState(INITIAL_CATEGORIES);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryStatusFilter, setCategoryStatusFilter] = useState('ALL');

  // Modals States
  const [diffModalOpen, setDiffModalOpen] = useState(false);
  const [rejectModalData, setRejectModalData] = useState(null);
  const [violationModalData, setViolationModalData] = useState(null);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [editCategoryData, setEditCategoryData] = useState(null);
  const [categoryDetailData, setCategoryDetailData] = useState(null);
  const [curriculumPreviewTitle, setCurriculumPreviewTitle] = useState(null);
  const [serviceDetailData, setServiceDetailData] = useState(null);
  const [courseAnalyticsData, setCourseAnalyticsData] = useState(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);

  // Core Handlers
  const handleApproveNew = useCallback((id, title) => {
    setApprovalNewCourses((prev) => prev.filter((c) => c.id !== id));
    addToast('Phê duyệt thành công', `Khóa học "${title}" đã được xuất bản chính thức.`, 'success');
  }, [addToast]);

  const handleApproveUpdate = useCallback((id, title) => {
    setApprovalUpdateCourses((prev) => prev.filter((c) => c.id !== id));
    addToast('Hợp nhất thành công', 'Đã duyệt bản cập nhật v1.3 và hợp nhất vào phiên bản đang chạy.', 'success');
  }, [addToast]);

  const handleConfirmReject = useCallback((reason) => {
    if (!rejectModalData) return;
    const { id, isUpdate, target } = rejectModalData;
    if (isUpdate) {
      setApprovalUpdateCourses((prev) => prev.filter((c) => c.id !== id));
    } else {
      setApprovalNewCourses((prev) => prev.filter((c) => c.id !== id));
    }
    addToast('Đã từ chối', `Đã từ chối "${target}". Lý do: ${reason || 'Không đạt chuẩn'}`, 'warning');
    setRejectModalData(null);
  }, [rejectModalData, addToast]);

  const handleConfirmViolation = useCallback((type, reason) => {
    if (!violationModalData) return;
    const { id, target } = violationModalData;
    setViolationsList((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: 'HIDDEN' } : v))
    );
    addToast('Đã xử lý vi phạm', `Khóa học "${target}" đã được tạm ẩn khỏi sàn đào tạo.`, 'error');
    setViolationModalData(null);
  }, [violationModalData, addToast]);

  const handleRestoreViolation = useCallback((id, title) => {
    setViolationsList((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: 'PUBLISHED' } : v))
    );
    addToast('Đã mở lại khóa học', `Khóa học "${title}" đã được kích hoạt hiển thị công khai trở lại.`, 'success');
  }, [addToast]);

  const handleAddCategory = useCallback((newCat) => {
    const id = `cat-${Date.now()}`;
    setCategoriesList((prev) => [
      {
        id,
        ...newCat,
        iconBg: 'bg-rose-50 text-[#D92D20]'
      },
      ...prev
    ]);
    addToast('Thêm danh mục', `Danh mục "${newCat.name}" đã được tạo thành công.`, 'success');
  }, [addToast]);

  const handleSaveCategory = useCallback((updatedCat) => {
    setCategoriesList((prev) =>
      prev.map((c) => (c.id === updatedCat.id ? { ...c, ...updatedCat } : c))
    );
    addToast('Cập nhật danh mục', `Danh mục "${updatedCat.name || updatedCat.title}" đã được lưu thành công.`, 'success');
  }, [addToast]);

  const handleToggleCategoryHide = useCallback((catId) => {
    setCategoriesList((prev) =>
      prev.map((c) => {
        if (c.id === catId) {
          const nextStatus = c.status === 'HIDDEN' ? 'VISIBLE' : 'HIDDEN';
          addToast('Cập nhật trạng thái', `Danh mục "${c.name || c.title}" đã chuyển sang: ${nextStatus === 'HIDDEN' ? 'Tạm ẩn' : 'Hiển thị công khai'}`, 'info');
          return { ...c, status: nextStatus };
        }
        return c;
      })
    );
  }, [addToast]);

  const handleRestartService = useCallback((name) => {
    addToast('Khởi động Pod', `Đã gửi tín hiệu khởi động lại Pod cho service: ${name}`, 'info');
  }, [addToast]);

  const handleClearServiceCache = useCallback((name) => {
    addToast('Giải phóng Cache', `Đã xóa sạch bộ đệm Redis và Memcached cho service: ${name}`, 'success');
  }, [addToast]);

  const handleRefreshServices = useCallback(() => {
    addToast('Làm mới viễn trắc', 'Đã cập nhật chỉ số phản hồi Actuator mới nhất từ cụm PROD-VN01.', 'info');
  }, [addToast]);

  const handleAdminLogout = useCallback(async () => {
    setIsAdminProfileOpen(false);
    try {
      if (logout) {
        await logout();
      }
    } catch (err) {
      console.warn('Lỗi khi logout:', err);
    } finally {
      tokenStorage.clearSession();
      navigate('/login');
    }
  }, [logout, navigate]);

  const handleSaveAdminProfile = useCallback((updatedProfile) => {
    addToast('Hồ sơ quản trị viên', `Đã lưu thông tin cho "${updatedProfile.fullName || 'Quản trị viên'}" thành công.`, 'success');
  }, [addToast]);

  // Global Search
  const globalSearchResults = useMemo(() => {
    const q = globalSearchTerm.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    approvalNewCourses.forEach((c) => {
      if (c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q)) {
        results.push({ type: 'Khóa học mới nộp', badge: 'badge-green', title: c.title, sub: c.instructor, tab: 'approvalNew' });
      }
    });

    approvalUpdateCourses.forEach((c) => {
      if (c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q)) {
        results.push({ type: 'Bản nháp cập nhật', badge: 'badge-amber', title: c.title, sub: c.instructor, tab: 'approvalUpdate' });
      }
    });

    violationsList.forEach((v) => {
      if (v.title.toLowerCase().includes(q) || v.instructor.toLowerCase().includes(q)) {
        results.push({ type: 'Giám sát vi phạm', badge: 'badge-red', title: v.title, sub: v.reportsText, tab: 'violations' });
      }
    });

    categoriesList.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q)) {
        results.push({ type: 'Danh mục đào tạo', badge: 'badge-navy', title: c.name, sub: c.desc, tab: 'categories' });
      }
    });

    const userPool = Array.isArray(users) && users.length > 0 ? users : demoUsers;
    userPool.forEach((u) => {
      const name = u.fullName || '';
      const email = u.email || '';
      if (name.toLowerCase().includes(q) || email.toLowerCase().includes(q)) {
        results.push({ type: 'Người dùng & Quyền', badge: 'badge-navy', title: name, sub: email, tab: 'users' });
      }
    });

    return results;
  }, [globalSearchTerm, approvalNewCourses, approvalUpdateCourses, violationsList, categoriesList, users, demoUsers]);

  // Pane Filter Memos
  const approvalNewFiltered = useMemo(() => {
    const q = approvalNewSearch.trim().toLowerCase();
    return approvalNewCourses.filter((c) => {
      const matchCat = approvalNewCategory === 'ALL' || c.category === approvalNewCategory;
      const matchQ = !q || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [approvalNewCourses, approvalNewCategory, approvalNewSearch]);

  const approvalUpdateFiltered = useMemo(() => {
    const q = approvalUpdateSearch.trim().toLowerCase();
    return approvalUpdateCourses.filter((c) => {
      return !q || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q);
    });
  }, [approvalUpdateCourses, approvalUpdateSearch]);

  const violationsFiltered = useMemo(() => {
    const q = violationSearch.trim().toLowerCase();
    return violationsList.filter((v) => {
      const matchStatus = violationStatusFilter === 'ALL' || v.status === violationStatusFilter;
      const matchQ = !q || v.title.toLowerCase().includes(q) || v.instructor.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [violationsList, violationStatusFilter, violationSearch]);

  const categoriesFiltered = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return categoriesList.filter((c) => {
      const matchStatus = categoryStatusFilter === 'ALL' || c.status === categoryStatusFilter;
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [categoriesList, categoryStatusFilter, categorySearch]);


  return (
    <div className="adminconsolepage-wrapper h-[100dvh] max-h-[100dvh] bg-[#F8FAFC] flex flex-col font-sans antialiased text-[#101828] overflow-hidden">
      <header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full shadow-2xs">
      {/* Left: Mobile Menu Toggle & Brand Logo */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
          className="lg:hidden p-2 rounded-lg border border-[#EAECF0] text-slate-600 hover:bg-slate-50 cursor-pointer"
          aria-label="Mở menu"
        >
          <span className="material-symbols-outlined text-xl">menu</span>
        </button>

        <Link to="/" className="flex items-center shrink-0" aria-label="StudioLMS">
          <img
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
            alt="StudioLMS"
            className="h-10 sm:h-12 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'block';
              }
            }}
          />
          <span style={{ display: 'none' }} className="font-bold text-xl text-[#101828]">
            STUDIO<span className="text-[#D92D20]">.LMS</span>
          </span>
        </Link>
      </div>

      {/* Center/Right: Quick Search & Utilities */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Quick Search with Real-time Search Dropdown */}
        <div className="relative w-64 sm:w-72 md:w-80 lg:w-96">
          <div className="flex items-center relative">
            <span className="material-symbols-outlined absolute left-3.5 text-[#667085] text-lg pointer-events-none">search</span>
            <input
              type="text"
              value={globalSearchTerm}
              onChange={(e) => {
                setGlobalSearchTerm(e.target.value);
                setIsGlobalSearchOpen(Boolean(e.target.value.trim()));
              }}
              onFocus={() => {
                if (globalSearchTerm.trim()) setIsGlobalSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setIsGlobalSearchOpen(false);
              }}
              placeholder="Tìm khóa học, người dùng, audit..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#EAECF0] text-sm bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all shadow-2xs placeholder-[#98A2B3]"
            />
            {globalSearchTerm && (
              <button
                onClick={() => {
                  setGlobalSearchTerm('');
                  setIsGlobalSearchOpen(false);
                }}
                className="absolute right-3 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}
          </div>

          {/* Live Global Search Dropdown Results */}
          {isGlobalSearchOpen && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-[#EAECF0] shadow-xl overflow-hidden z-50 text-xs animate-pop-in max-h-96 overflow-y-auto">
              <div className="p-3 border-b border-[#EAECF0] flex items-center justify-between bg-slate-50 text-xs text-[#475467]">
                <span className="font-semibold text-[#101828]">Kết Quả Tìm Kiếm Toàn Sàn</span>
                <button
                  onClick={() => setIsGlobalSearchOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
              <div className="p-1.5 space-y-1">
                {globalSearchResults.length === 0 ? (
                  <div className="p-4 text-center text-[#667085]">
                    Không tìm thấy kết quả nào khớp với "{globalSearchTerm}"
                  </div>
                ) : (
                  globalSearchResults.map((res, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setActiveTab(res.tab);
                        setIsGlobalSearchOpen(false);
                      }}
                      className="p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#EAECF0]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-medium text-[#101828] truncate">{res.title}</div>
                        <div className="text-[11px] text-[#667085] truncate">{res.sub}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${res.badge}`}>
                        {res.type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Role Switcher */}
        <RoleSwitcher />

        {/* Notification Center */}
        <NotificationCenter onNavigateTab={(tab) => setActiveTab(tab)} />

        

        {/* Admin Profile */}
        <button
          onClick={() => setIsAdminProfileOpen(true)}
          className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 border border-transparent hover:border-[#EAECF0] cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs uppercase">
            {user?.fullName?.charAt(0) || 'A'}
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-xs font-semibold text-[#101828] leading-tight">
              {user?.fullName || 'Administrator'}
            </div>
            <div className="text-[10px] text-[#667085]">Super Admin</div>
          </div>
        </button>
      </div>
    </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#EAECF0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Admin Identity Card in Sidebar */}
        <div
          onClick={() => setIsAdminProfileOpen(true)}
          className="p-3.5 border-b border-[#EAECF0] bg-white cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 shrink-0"
          title="Mở Thông Tin Cá Nhân Quản Trị Viên"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#101828] text-white flex items-center justify-center font-bold text-sm shadow-2xs">
              {adminInitials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#101828] truncate">{adminName}</div>
              <div className="text-xs text-[#667085] truncate">Quản Trị Hệ Thống</div>
              <div className="text-[11px] text-[#98A2B3] font-mono truncate">{adminCode} • {adminEmail}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMobileSidebarOpen(false);
            }}
            className="lg:hidden p-1.5 text-[#98A2B3] hover:text-[#101828] rounded-lg cursor-pointer"
            title="Đóng menu"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Navigation Categories & Tabs */}
        <nav className="flex-1 p-3 space-y-4 overflow-y-auto custom-scrollbar" role="tablist">

          {/* Group 0: TỔNG QUAN HỆ THỐNG */}
          <div>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
              Tổng Quan Hệ Thống
            </div>
            <div className="space-y-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'home'}
                onClick={() => handleNavTab('home')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'home'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'home' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    dashboard
                  </span>
                  <span className="truncate">Trang chủ Dashboard</span>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" title="Trực tuyến"></span>
              </button>
            </div>
          </div>

          {/* Group 1: VÒNG ĐỜI KHÓA HỌC */}
          <div>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
              Vòng Đời Khóa Học
            </div>
            <div className="space-y-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'approvalNew'}
                onClick={() => handleNavTab('approvalNew')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'approvalNew'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'approvalNew' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    fact_check
                  </span>
                  <span className="truncate">Kiểm duyệt khóa mới</span>
                </div>
                {approvalNewCourses.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                    {approvalNewCourses.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'approvalUpdate'}
                onClick={() => handleNavTab('approvalUpdate')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'approvalUpdate'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'approvalUpdate' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    difference
                  </span>
                  <span className="truncate">Duyệt bản cập nhật</span>
                </div>
                {approvalUpdateCourses.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    {approvalUpdateCourses.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'violations'}
                onClick={() => handleNavTab('violations')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'violations'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'violations' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    gavel
                  </span>
                  <span className="truncate">Khóa học vi phạm</span>
                </div>
                {violationsList.filter(v => v.status === 'REPORTED').length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                    {violationsList.filter(v => v.status === 'REPORTED').length}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'categories'}
                onClick={() => handleNavTab('categories')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'categories'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'categories' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    category
                  </span>
                  <span className="truncate">Danh mục &amp; Chủ đề</span>
                </div>
              </button>
            </div>
          </div>

          {/* Group 2: NGƯỜI DÙNG & AN NINH */}
          <div>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
              Người Dùng &amp; An Ninh
            </div>
            <div className="space-y-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'users'}
                onClick={() => handleNavTab('users')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'users'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'users' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    group
                  </span>
                  <span className="truncate">Người dùng &amp; Phân quyền</span>
                </div>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'audit'}
                onClick={() => handleNavTab('audit')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'audit'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'audit' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    history
                  </span>
                  <span className="truncate">Nhật ký kiểm toán</span>
                </div>
              </button>
            </div>
          </div>

          {/* Group 3: BÁO CÁO & HẠ TẦNG */}
          <div>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
              Báo Cáo &amp; Hạ Tầng
            </div>
            <div className="space-y-1">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'dashboard'}
                onClick={() => handleNavTab('dashboard')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'dashboard' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    analytics
                  </span>
                  <span className="truncate">Báo cáo toàn sàn</span>
                </div>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'services'}
                onClick={() => handleNavTab('services')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  activeTab === 'services'
                    ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                    : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'services' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                    dns
                  </span>
                  <span className="truncate">Giám sát Microservices</span>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" title="Tất cả dịch vụ đang chạy ổn định"></span>
              </button>
            </div>
          </div>

        </nav>

        {/* Sidebar Quick Footer */}
        <div className="p-3 border-t border-[#EAECF0] text-xs text-[#667085] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] font-medium">Cụm: PROD-VN01</span>
          </div>
          <span className="text-[10px] font-mono">v2.4.0</span>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-xs animate-fade-in"
        />
      )}

        <main ref={mainContentRef} className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'home' && (
      <section id="paneHome" className="space-y-6">

          {/* Heading consistent with paneUsers */}
          <div>
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Bảng điều khiển quản trị</h1>
            <p className="text-sm text-[#475467] mt-1">Tổng quan tình trạng vận hành toàn sàn, các nhiệm vụ phê duyệt cần xử lý và cảnh báo hạ tầng quan trọng.</p>
          </div>

          {/* 1. Top 4 Core KPI Cards (Unified with paneUsers stat card design) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Chờ Duyệt Mới */}
            <div onClick={() => handleNavTab('approvalNew')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">fact_check</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-[#FEF3F2] text-[#D92D20]">
                    Ưu tiên 24h
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Chờ duyệt mới</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1">{approvalNewCourses.length}</div>
                  <p className="text-xs text-[#667085] mt-1">Khóa học mới nộp thẩm định lần đầu</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-[#D92D20]">
                <span>Duyệt khóa học ngay</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 2: Chờ Cập Nhật */}
            <div onClick={() => handleNavTab('approvalUpdate')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">difference</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-50 text-amber-700">
                    Shadow Draft
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Chờ cập nhật</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatPendingUpdate">02</div>
                  <p className="text-xs text-[#667085] mt-1">Bản nháp sửa đổi song song v1.3</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-amber-700">
                <span>Đối soát bản cập nhật</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 3: Dịch Vụ Sống */}
            <div onClick={() => handleNavTab('services')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">dns</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    100% Healthy
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Dịch vụ sống</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatHealthyServices">6 / 6</div>
                  <p className="text-xs text-[#667085] mt-1">P99 Latency &lt; 45ms • Zero Downtime</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-emerald-700">
                <span>Giám sát 6 Microservices</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

            {/* Card 4: Học Viên Online */}
            <div onClick={() => handleNavTab('users')} className="group bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs hover:border-[#D0D5DD] hover:shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">group</span>
                  </div>
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700">
                    Realtime
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-xs text-[#475467] font-medium">Học viên online</div>
                  <div className="text-2xl font-bold text-[#101828] mt-1" id="homeStatOnlineUsers">1,842</div>
                  <p className="text-xs text-[#667085] mt-1">+14.2% so với hôm qua • 418 đang thi Quiz</p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-blue-700">
                <span>Quản trị tài khoản &amp; quyền</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
              </div>
            </div>

          </div>

          {/* 2. Visual Analytics (Charts) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

            {/* Chart 1: Hoạt động học tập & Ghi danh 7 ngày (2 cols) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base text-[#101828]">Xu hướng học tập &amp; Ghi danh (7 ngày qua)</h3>
                  <p className="text-xs text-[#475467] mt-0.5">Biểu đồ tổng hợp lượng người truy cập học bài giảng và số lượt ghi danh mới toàn hệ thống.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-md bg-slate-50 border border-[#EAECF0] text-xs font-medium text-[#344054]">
                    Đỉnh: 2,100 lượt
                  </span>
                  <button onClick={() => handleNavTab('dashboard')} className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer">
                    Báo cáo chi tiết →
                  </button>
                </div>
              </div>
              <div className="h-64 sm:h-72 w-full relative pt-2">
                <HomeOverviewChart />
              </div>
            </div>

            {/* Chart 2: Phân bổ trạng thái khóa học (1 col) */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[#101828]">Phân bổ khóa học toàn sàn</h3>
                  <span className="text-xs font-medium text-[#667085]">23 Khóa</span>
                </div>
                <p className="text-xs text-[#475467] mt-0.5">Tỷ lệ theo trạng thái vòng đời xuất bản.</p>
                <div className="h-48 w-full relative mt-4 flex items-center justify-center">
                  <HomeDistributionChart />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#F2F4F7] text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="text-[#475467]">Đang mở:</span>
                  <strong className="text-[#101828] font-semibold">18</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
                  <span className="text-[#475467]">Chờ duyệt:</span>
                  <strong className="text-[#D92D20] font-semibold">2</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-[#475467]">Cập nhật:</span>
                  <strong className="text-amber-700 font-semibold">2</strong>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-[#475467]">Vi phạm:</span>
                  <strong className="text-rose-700 font-semibold">1</strong>
                </div>
              </div>
            </div>

          </div>

          {/* 3. Urgent Queue & Microservices Health */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">

            {/* Left (2 cols): Hàng đợi việc cần xử lý gấp */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-base text-[#101828]">Hàng đợi cần xử lý gấp (4 nhiệm vụ)</h3>
                  <p className="text-xs text-[#475467] mt-0.5">Các yêu cầu thẩm định nội dung và báo cáo vi phạm có mức ưu tiên cao.</p>
                </div>
                <button onClick={() => setActiveTab('approvalNew')} className="text-xs font-medium text-[#D92D20] hover:underline flex items-center gap-1 cursor-pointer">
                  Xem tất cả hàng đợi →
                </button>
              </div>

              <div className="divide-y divide-[#F2F4F7]">
                {/* Task 1 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">school</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#D92D20]">#CRS-8821</span>
                        <span className="badge badge-red font-medium text-[11px]">DUYỆT MỚI</span>
                        <span className="text-xs text-[#667085]">• TS. Nguyễn Nam</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
                      <div className="text-xs text-[#667085] truncate">8 module • 42 bài học • 12 video 1080p • Gửi lúc 08:30</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('approvalNew')} className="tactile-btn px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-medium text-xs shrink-0 hover:bg-[#B42318] cursor-pointer">
                    Thẩm định ngay
                  </button>
                </div>

                {/* Task 2 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">difference</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-amber-700">#CRS-7719</span>
                        <span className="badge badge-amber font-medium text-[11px]">BẢN CẬP NHẬT</span>
                        <span className="text-xs text-[#667085]">• KS. Lê Minh Đức</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Cloud-Native DevOps &amp; CI/CD Pipeline với Docker</div>
                      <div className="text-xs text-[#667085] truncate">Bản nháp song song v1.3 • Thay thế 3 video và đính kèm tài liệu YAML</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('approvalUpdate')} className="tactile-btn px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium text-xs shrink-0 hover:bg-amber-700 cursor-pointer">
                    Đối soát Diff
                  </button>
                </div>

                {/* Task 3 */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-lg">gavel</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-rose-700">#CRS-6520</span>
                        <span className="badge badge-red font-medium text-[11px]">BÁO CÁO BẢN QUYỀN</span>
                        <span className="text-xs text-[#667085]">• 3 Báo cáo</span>
                      </div>
                      <div className="text-sm font-semibold text-[#101828] truncate mt-0.5">Khóa Học UI/UX Figma Design System Chuyên Sâu</div>
                      <div className="text-xs text-[#667085] truncate">Khiếu nại bản quyền assets trong bài học 3.2 • Cần xác minh gấp</div>
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('violations')} className="tactile-btn px-3 py-1.5 rounded-lg bg-rose-600 text-white font-medium text-xs shrink-0 hover:bg-rose-700 cursor-pointer">
                    Xử lý vi phạm
                  </button>
                </div>
              </div>
            </div>

            {/* Right (1 col): Sức khỏe 6 Microservices tóm tắt */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-base text-[#101828]">Sức khỏe Microservices</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                    6 UP
                  </span>
                </div>
                <p className="text-xs text-[#475467] mt-0.5">Độ trễ phản hồi từ Spring Boot Actuator</p>

                <div className="space-y-2.5 mt-4 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Auth Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">28ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Course Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">45ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Media Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">62ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Quiz Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">34ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Notification Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">18ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-[#F2F4F7]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="font-medium text-[#101828]">Analytics Service</span>
                    </div>
                    <span className="text-emerald-700 font-semibold font-mono">55ms</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F2F4F7]">
                <button onClick={() => setActiveTab('services')} className="w-full tactile-btn py-2 px-3 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-medium text-[#344054] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs">
                  <span className="material-symbols-outlined text-sm text-emerald-600">monitor_heart</span>
                  <span>Mở Trung Tâm Viễn Trắc Hạ Tầng →</span>
                </button>
              </div>
            </div>

          </div>

        </section>

        
    )}

          {activeTab === 'approvalNew' && (
      <section id="paneApprovalNew" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Phê duyệt khóa học mới</h1>
          <p className="text-sm text-[#475467] mt-1">
            Thẩm định giáo trình, bài giảng VOD và cấu trúc chương mục các khóa học mới do giảng viên tải lên trước khi xuất bản.
          </p>
        </div>

        {/* Filter Toolbar & Search */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'Backend', label: 'Backend' },
              { id: 'DevOps', label: 'DevOps & Cloud' },
              { id: 'Di Động', label: 'Di Động' }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setApprovalNewCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  approvalNewCategory === cat.id
                    ? 'bg-[#D92D20] text-white font-semibold'
                    : 'bg-white text-[#475467] hover:bg-slate-50 border border-[#EAECF0]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={approvalNewSearch}
              onChange={(e) => setApprovalNewSearch(e.target.value)}
              placeholder="Tìm theo tên khóa hoặc giảng viên..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {approvalNewSearch && (
              <button
                onClick={() => setApprovalNewSearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Pending New Course Items Container */}
        <div className="space-y-4">
          {approvalNewFiltered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <span className="material-symbols-outlined text-2xl">task_alt</span>
              </div>
              <h4 className="font-bold text-sm text-[#101828]">Không có khóa học nào</h4>
              <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
                {approvalNewSearch || approvalNewCategory !== 'ALL'
                  ? 'Không tìm thấy khóa học nào phù hợp với bộ lọc hiện tại.'
                  : 'Tất cả các khóa học mới nộp đã được thẩm định xong.'}
              </p>
            </div>
          ) : (
            approvalNewFiltered.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs p-6 hover:border-[#D0D5DD] hover:shadow-sm transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge badge-green font-medium">
                        <span className="material-symbols-outlined text-xs">add_circle</span>
                        KHÓA HỌC MỚI NỘP
                      </span>
                      <span className="badge badge-navy">Chờ thẩm định xuất bản</span>
                      <span className="text-xs text-[#667085] font-mono">Gửi lúc: {c.submittedAt}</span>
                    </div>
                    <h3
                      onClick={() => setCurriculumPreviewTitle(c.title)}
                      className="text-base font-semibold text-[#101828] hover:text-[#D92D20] transition-colors cursor-pointer"
                    >
                      {c.title}
                    </h3>
                    <p className="text-sm text-[#475467] line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#475467] pt-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                          {c.instructor.charAt(0)}
                        </div>
                        <span className="font-semibold text-[#101828]">{c.instructor}</span>
                      </div>
                      <span>•</span>
                      <span className="text-[#667085]">{c.duration} • Danh mục: {c.category}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F2F4F7]">
                    <button
                      onClick={() => setCurriculumPreviewTitle(c.title)}
                      className="tactile-btn px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm text-blue-600">menu_book</span>
                      <span>Xem Thử Đề Cương</span>
                    </button>
                    <button
                      onClick={() => setRejectModalData({ id: c.id, target: c.title, isUpdate: false })}
                      className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span>
                      <span>Từ Chối</span>
                    </button>
                    <button
                      onClick={() => handleApproveNew(c.id, c.title)}
                      className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">verified</span>
                      <span>Phê Duyệt Xuất Bản</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Bar for Pane 1 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{approvalNewFiltered.length}</strong> / {approvalNewCourses.length} khóa học</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
    )}

          {activeTab === 'approvalUpdate' && (
      <section id="paneApprovalUpdate" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Bản nháp cập nhật (Shadow Draft)</h1>
          <p className="text-sm text-[#475467] mt-1">
            Kiểm duyệt các thay đổi do giảng viên bổ sung cho các khóa học đang phát hành trước khi hợp nhất vào phiên bản chính thức.
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-blue-600 text-xl shrink-0 mt-0.5">info</span>
          <div className="text-xs text-blue-900 leading-relaxed">
            <strong className="font-semibold">Cơ chế Shadow Draft:</strong> Giảng viên có thể chỉnh sửa, thêm bài học mới hoặc cập nhật tài liệu mà không làm gián đoạn học viên đang học trên phiên bản phát hành hiện tại. Khi admin nhấn "Duyệt &amp; Hợp Nhất", phiên bản nháp sẽ được kích hoạt tức thì.
          </div>
        </div>

        {/* Search & Filter bar for Shadow Drafts */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="text-xs text-[#475467]">
            Hiện có <strong>{approvalUpdateFiltered.length}</strong> bản nháp chờ kiểm duyệt hợp nhất
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={approvalUpdateSearch}
              onChange={(e) => setApprovalUpdateSearch(e.target.value)}
              placeholder="Tìm theo tên khóa hoặc giảng viên..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {approvalUpdateSearch && (
              <button
                onClick={() => setApprovalUpdateSearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Shadow Draft Items Container */}
        <div className="space-y-4">
          {approvalUpdateFiltered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <span className="material-symbols-outlined text-2xl">task_alt</span>
              </div>
              <h4 className="font-bold text-sm text-[#101828]">Không có bản nháp cập nhật nào</h4>
              <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
                {approvalUpdateSearch
                  ? 'Không tìm thấy bản nháp nào khớp với từ khóa tìm kiếm.'
                  : 'Tất cả các bản nháp cập nhật đã được hợp nhất thành công.'}
              </p>
            </div>
          ) : (
            approvalUpdateFiltered.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs p-6 hover:border-[#D0D5DD] hover:shadow-sm transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge badge-amber font-medium">
                        <span className="material-symbols-outlined text-xs">difference</span>
                        {c.versionBadge}
                      </span>
                      <span className="badge badge-navy">{c.originalBadge}</span>
                      <span className="text-xs text-[#667085] font-mono">Yêu cầu gửi: {c.submittedAt}</span>
                    </div>
                    <h3
                      onClick={() => setDiffModalOpen(true)}
                      className="text-base font-semibold text-[#101828] hover:text-[#D92D20] transition-colors cursor-pointer"
                    >
                      {c.title}
                    </h3>
                    <p className="text-sm text-[#475467] line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#475467] pt-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-[#D92D20] text-white flex items-center justify-center text-[10px] font-bold">
                          {c.instructor.charAt(0)}
                        </div>
                        <span className="font-semibold text-[#101828]">{c.instructor}</span>
                      </div>
                      <span>•</span>
                      <span className="text-[#667085]">{c.metaText}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F2F4F7]">
                    <button
                      onClick={() => setDiffModalOpen(true)}
                      className="tactile-btn px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-[#344054] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm text-blue-600">compare</span>
                      <span>Xem So Sánh (Diff)</span>
                    </button>
                    <button
                      onClick={() => setRejectModalData({ id: c.id, target: c.title, isUpdate: true })}
                      className="tactile-btn px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span>
                      <span>Từ Chối Cập Nhật</span>
                    </button>
                    <button
                      onClick={() => handleApproveUpdate(c.id, c.title)}
                      className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">verified</span>
                      <span>Duyệt &amp; Hợp Nhất</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Bar for Pane 2 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{approvalUpdateFiltered.length}</strong> / {approvalUpdateCourses.length} bản nháp</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
    )}

          {activeTab === 'violations' && (
      <section id="paneViolations" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Giám sát &amp; Khiếu nại nội dung</h1>
          <p className="text-sm text-[#475467] mt-1">
            Theo dõi báo cáo vi phạm tiêu chuẩn cộng đồng, khiếu nại bản quyền và xử lý tạm ẩn khóa học.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={violationStatusFilter}
              onChange={(e) => setViolationStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="REPORTED">Có báo cáo vi phạm (REPORTED)</option>
              <option value="PUBLISHED">Đang phát hành (PUBLISHED)</option>
              <option value="HIDDEN">Đã tạm ẩn (HIDDEN)</option>
            </select>
            <span className="text-xs text-[#475467]">
              {violationsFiltered.length} khóa học
            </span>
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={violationSearch}
              onChange={(e) => setViolationSearch(e.target.value)}
              placeholder="Tìm theo tên khóa học hoặc giảng viên..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {violationSearch && (
              <button
                onClick={() => setViolationSearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FC] text-[#475467] font-semibold border-b border-[#EAECF0]">
                <tr>
                  <th className="py-3 px-4">KHÓA HỌC &amp; GIẢNG VIÊN</th>
                  <th className="py-3 px-4">TRẠNG THÁI</th>
                  <th className="py-3 px-4">BÁO CÁO VI PHẠM</th>
                  <th className="py-3 px-4">HỌC VIÊN</th>
                  <th className="py-3 px-4">NGÀY ĐĂNG</th>
                  <th className="py-3 px-4 text-right">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {violationsFiltered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#667085]">
                      Không có khóa học nào khớp với bộ lọc vi phạm hiện tại.
                    </td>
                  </tr>
                ) : (
                  violationsFiltered.map((v) => {
                    const isHidden = v.status === 'HIDDEN';
                    return (
                      <tr
                        key={v.id}
                        className={`transition-colors ${
                          isHidden
                            ? 'bg-slate-50/50 hover:bg-slate-100/60'
                            : v.reports > 0
                            ? 'bg-rose-50/20 hover:bg-rose-50/40'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className={`font-semibold ${isHidden ? 'text-[#667085]' : 'text-[#101828]'}`}>
                            {v.title}
                          </div>
                          <div className="text-xs text-[#667085] mt-0.5">
                            Giảng viên: {v.instructor} • {v.category}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {isHidden ? (
                            <span className="badge badge-amber font-medium">ĐÃ TẠM ẨN</span>
                          ) : (
                            <span className="badge badge-green font-medium">ĐANG PHÁT HÀNH</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {v.reports > 0 ? (
                            <span className="badge badge-red font-medium">
                              <span className="material-symbols-outlined text-xs">report</span>
                              {v.reportsText}
                            </span>
                          ) : (
                            <span className="text-[#98A2B3] text-xs">Không có</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium text-xs text-[#344054]">
                          {v.students} học viên
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#667085]">
                          {v.createdAt}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isHidden ? (
                              <>
                                <button
                                  onClick={() => handleRestoreViolation(v.id, v.title)}
                                  className="text-emerald-700 hover:text-emerald-900 font-medium text-xs cursor-pointer"
                                >
                                  Mở lại
                                </button>
                                <span className="text-slate-300">|</span>
                                <button
                                  onClick={() => setViolationModalData({ id: v.id, target: v.title })}
                                  className="text-[#667085] hover:text-[#D92D20] font-medium text-xs cursor-pointer"
                                >
                                  Cập nhật lý do
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => setViolationModalData({ id: v.id, target: v.title })}
                                className="tactile-btn px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium text-xs hover:bg-rose-100 flex items-center gap-1 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-sm">block</span>
                                <span>Tạm Ẩn Khóa</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Bar for Pane 3 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{violationsFiltered.length}</strong> / {violationsList.length} khóa học</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
    )}

          {activeTab === 'categories' && (
      <section id="paneCategories" className="space-y-6">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Danh mục đào tạo &amp; Phân nhóm</h1>
            <p className="text-sm text-[#475467] mt-1">
              Quản lý phân loại chuyên mục khóa học, phân nhóm kỹ năng và kiểm soát hiển thị trên cổng học viên.
            </p>
          </div>
          <button
            onClick={() => setIsAddCategoryOpen(true)}
            className="tactile-btn px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-medium text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Thêm Danh Mục Mới</span>
          </button>
        </div>

        {/* Filter Bar & Action */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={categoryStatusFilter}
              onChange={(e) => setCategoryStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="VISIBLE">Hiển thị công khai (VISIBLE)</option>
              <option value="HIDDEN">Tạm ẩn (HIDDEN)</option>
            </select>
            <span className="text-xs text-[#475467]">
              {categoriesFiltered.length} danh mục
            </span>
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#667085] text-sm pointer-events-none">search</span>
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Tìm theo tên danh mục..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white hover:border-[#D0D5DD] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none transition-all placeholder-[#98A2B3]"
            />
            {categorySearch && (
              <button
                onClick={() => setCategorySearch('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoriesFiltered.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-[#EAECF0] p-12 text-center shadow-xs">
              <span className="material-symbols-outlined text-4xl text-[#98A2B3]">category</span>
              <h4 className="font-bold text-sm text-[#101828] mt-2">Không tìm thấy danh mục</h4>
              <p className="text-xs text-[#667085] mt-1">Vui lòng thử tìm kiếm với từ khóa khác.</p>
            </div>
          ) : (
            categoriesFiltered.map((cat) => {
              const isHidden = cat.status === 'HIDDEN';
              return (
                <div
                  key={cat.id}
                  onClick={() => setCategoryDetailData(cat)}
                  className={`rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-3.5 cursor-pointer hover:border-[#D0D5DD] hover:shadow-sm transition-all group ${
                    isHidden ? 'bg-slate-50/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                        isHidden ? 'bg-slate-100 text-[#667085]' : 'bg-rose-50 text-[#D92D20]'
                      }`}>
                        <span className="material-symbols-outlined text-lg">{cat.icon || 'category'}</span>
                      </span>
                      <span className={`font-semibold text-sm ${isHidden ? 'text-[#475467]' : 'text-[#101828]'}`}>
                        {cat.name || cat.title}
                      </span>
                    </div>
                    <span className="badge badge-red font-medium">
                      {cat.courseCountText || `${cat.courseCount || 0} khóa học`}
                    </span>
                  </div>

                  <p className="text-xs text-[#475467] line-clamp-2 leading-relaxed">
                    {cat.desc}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F2F4F7] text-xs">
                    {isHidden ? (
                      <span className="text-amber-700 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Tạm ẩn
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
                      </span>
                    )}

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditCategoryData(cat);
                        }}
                        className="text-blue-600 font-medium hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCategoryHide(cat.id);
                        }}
                        className={`font-medium cursor-pointer ${
                          isHidden ? 'text-emerald-700 hover:underline' : 'text-[#667085] hover:text-[#101828]'
                        }`}
                      >
                        {isHidden ? 'Hiển thị' : 'Tạm ẩn'}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs text-[#D92D20] font-medium group-hover:text-[#B42318] transition-colors">
                    <span className="flex items-center gap-1">
                      Xem chi tiết &amp; khóa học{' '}
                      <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </span>
                    <span className="text-[11px] text-[#98A2B3]">Nhấp để mở</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Bar for Pane 4 */}
        <div className="flex items-center justify-between text-xs text-[#475467] pt-2">
          <div>Hiển thị <strong>{categoriesFiltered.length}</strong> / {categoriesList.length} danh mục</div>
          <div className="flex items-center gap-1">
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Trước</button>
            <button className="px-3 py-1.5 rounded-lg bg-[#D92D20] text-white font-bold">1</button>
            <button disabled className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[#98A2B3] cursor-not-allowed">Sau</button>
          </div>
        </div>
      </section>
    )}

          {
activeTab === 'users' && (
<section id="paneUsers" className="space-y-6">
          {/* Header */}
          <div className="space-y-1">
          
            <h1 className="text-2xl font-bold text-[#101828] tracking-tight">
              Người dùng &amp; phân quyền
            </h1>
            <p className="text-sm text-[#475467] mt-1">
              Quản lý tài khoản, phân quyền và kiểm soát truy cập toàn sàn.
            </p>
          </div>

          {/* 3 Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
            {/* Card 1: Tổng tài khoản */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#F4F5F7] flex items-center justify-center text-[#475467] shrink-0">
                <span className="material-symbols-outlined text-2xl">group</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Tổng tài khoản</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {totalAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Thành viên trên toàn sàn</div>
              </div>
            </div>

            {/* Card 2: Đang hoạt động */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] flex items-center justify-center text-[#12B76A] shrink-0">
                <span className="material-symbols-outlined text-2xl font-bold">check</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Đang hoạt động</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {activeAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Tài khoản đang được truy cập</div>
              </div>
            </div>

            {/* Card 3: Đã bị khóa */}
            <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#FEF3F2] flex items-center justify-center text-[#F04438] shrink-0">
                <span className="material-symbols-outlined text-2xl">lock</span>
              </div>
              <div>
                <div className="text-xs font-medium text-[#475467]">Đã bị khóa</div>
                <div className="text-2xl lg:text-3xl font-bold text-[#101828] mt-0.5 leading-none">
                  {lockedAccounts}
                </div>
                <div className="text-xs text-[#475467] mt-1.5">Tài khoản bị hạn chế truy cập</div>
              </div>
            </div>
          </div>

          {/* Main Card Container */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-6">
            {/* Header: Danh sách tài khoản & Thêm mới */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base lg:text-lg font-bold text-[#101828]">Danh sách tài khoản</h2>
                <p className="text-xs text-[#475467] mt-0.5">
                  {totalAccounts} thành viên • {activeAccounts} tài khoản đang hoạt động
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreateUserModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-red-700 text-white font-semibold text-sm transition-all shadow-xs cursor-pointer w-fit"
              >
                <span className="material-symbols-outlined text-lg leading-none">add</span>
                <span>Thêm mới</span>
              </button>
            </div>

            {/* Filter toolbar */}
            <div className="flex flex-col md:flex-row items-center gap-3">
              {/* Search input */}
              <div className="relative flex-1 w-full">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475467] text-lg pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  id="userSearchInput"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setDebouncedUserSearch(userSearch);
                      setUserPage(0);
                    }
                  }}
                  placeholder="Tìm theo họ tên hoặc email..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white placeholder-[#8C8C9A] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                />
                {userSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearch('');
                      setDebouncedUserSearch('');
                      setUserPage(0);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475467] hover:text-[#17171C] text-sm cursor-pointer"
                    title="Xóa từ khóa tìm kiếm"
                  >
                    <span className="material-symbols-outlined text-base">close</span>
                  </button>
                )}
              </div>

              {/* Dropdown 1: Vai trò */}
              <div className="w-full md:w-52">
                <select
                  id="userRoleFilter"
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value);
                    setUserPage(0);
                  }}
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
                >
                  <option value="ALL">Tất cả vai trò</option>
                  <option value="ROLE_STUDENT">Học viên</option>
                  <option value="ROLE_INSTRUCTOR">Giảng viên</option>
                  <option value="ROLE_ADMIN">Quản trị viên</option>
                </select>
              </div>

              {/* Dropdown 2: Trạng thái */}
              <div className="w-full md:w-56">
                <select
                  id="userStatusFilter"
                  value={userStatusFilter}
                  onChange={(e) => {
                    setUserStatusFilter(e.target.value);
                    setUserPage(0);
                  }}
                  className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="LOCKED">Đã bị khóa</option>
                  <option value="PENDING_VERIFICATION">Chờ xác minh</option>
                </select>
              </div>

              {/* Refresh button */}
              <button
                type="button"
                onClick={handleRefreshUsers}
                disabled={usersLoading}
                className="p-2.5 rounded-xl border border-[#EAECF0] bg-white text-[#475467] hover:text-[#17171C] hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer shrink-0"
                title="Làm mới danh sách"
              >
                <span className={`material-symbols-outlined text-lg ${usersLoading ? 'animate-spin' : ''}`}>sync</span>
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" id="userTable">
                <thead className="border-b border-[#F2F4F7] text-[#475467] text-xs font-medium">
                  <tr>
                    <th className="pb-3.5 px-4 font-medium">Họ tên &amp; email</th>
                    <th className="pb-3.5 px-4 font-medium">Vai trò hệ thống</th>
                    <th className="pb-3.5 px-4 font-medium">Trạng thái</th>
                    <th className="pb-3.5 px-4 font-medium">Đăng nhập gần nhất</th>
                    <th className="pb-3.5 px-4 font-medium">Ngày đăng ký</th>
                    <th className="pb-3.5 px-4 font-medium">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7] text-[#17171C]" id="userTableBody">
                  {!isDemo && usersError && (
                    <tr className="bg-rose-50/80 border-b border-rose-200">
                      <td colSpan={6} className="py-2.5 px-4 text-center text-xs text-rose-700">
                        <div className="flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined text-base text-rose-600">error</span>
                          <span className="font-semibold">Lỗi tải dữ liệu: {usersError}</span>
                          <button
                            type="button"
                            onClick={handleRefreshUsers}
                            className="ml-2 px-2.5 py-1 rounded-md bg-[#FDECEB] text-[#D92D20] font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            Thử lại
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {!isDemo && usersLoading && (
                    <tr className="bg-amber-50/80 border-b border-amber-200">
                      <td colSpan={6} className="py-2.5 px-4 text-center text-xs text-amber-800">
                        <div className="inline-flex items-center justify-center gap-2 font-medium">
                          <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
                          <span>Đang tải dữ liệu người dùng từ máy chủ...</span>
                        </div>
                      </td>
                    </tr>
                  )}

                  {displayedUserRows.length === 0 && !usersLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-4 text-center text-xs text-[#475467] space-y-2">
                        <div>Không tìm thấy người dùng phù hợp với bộ lọc hiện tại.</div>
                        {(userSearch || userRoleFilter !== 'ALL' || userStatusFilter !== 'ALL') && (
                          <button
                            type="button"
                            onClick={() => {
                              setUserSearch('');
                              setDebouncedUserSearch('');
                              setUserRoleFilter('ALL');
                              setUserStatusFilter('ALL');
                              setUserPage(0);
                            }}
                            className="px-3.5 py-1.5 rounded-lg border border-[#EAECF0] bg-[#F8FAFC] text-[#17171C] font-semibold text-xs hover:bg-slate-100 cursor-pointer"
                          >
                            Đặt lại bộ lọc
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    displayedUserRows.map((u) => {
                      const uId = getUserId(u);
                      const uName = u.fullName || u.name || 'Người dùng';
                      const uEmail = u.email || '—';
                      const primaryRole = getPrimaryRole(u);
                      const uStatus = String(u.status || 'ACTIVE').toUpperCase();
                      const isLocked = ['LOCKED', 'BANNED', 'SUSPENDED'].includes(uStatus);
                      const isRowBusy = busyUserId === uId;

                      return (
                        <tr
                          key={uId}
                          id={`userRow-${uId}`}
                          className={`user-row transition-all hover:bg-slate-50/50 ${
                            usersLoading ? 'opacity-50 pointer-events-none' : ''
                          }`}
                          data-name={uName}
                          data-email={uEmail}
                          data-role={primaryRole}
                          data-status={uStatus}
                        >
                          {/* 1. Họ tên & email */}
                          <td className="py-4 px-4">
                            <div className="font-bold text-sm text-[#101828] user-name">{uName}</div>
                            <div className="text-xs text-[#475467] mt-0.5 font-normal user-email">{uEmail}</div>
                          </td>

                          {/* 2. Vai trò hệ thống */}
                          <td className="py-4 px-4 user-role-col">
                            {primaryRole === 'ROLE_INSTRUCTOR' ? (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#FFF4ED] text-[#B54708] inline-block">
                                Giảng viên
                              </span>
                            ) : primaryRole === 'ROLE_ADMIN' ? (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#FEF6EE] text-[#B54708] inline-block">
                                Quản trị viên
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#F2F4F7] text-[#344054] inline-block">
                                Học viên
                              </span>
                            )}
                          </td>

                          {/* 3. Trạng thái */}
                          <td className="py-4 px-4 user-status-col">
                            {isLocked ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FEF3F2] text-[#B42318]">
                                <span className="material-symbols-outlined text-sm">lock</span>
                                <span>Đã bị khóa</span>
                              </span>
                            ) : uStatus === 'PENDING_VERIFICATION' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FFF8E6] text-[#B54708]">
                                <span className="material-symbols-outlined text-sm">schedule</span>
                                <span>Chờ xác minh</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#ECFDF3] text-[#027A48]">
                                <span className="material-symbols-outlined text-sm font-bold">check</span>
                                <span>Hoạt động</span>
                              </span>
                            )}
                          </td>

                          {/* 4. Đăng nhập gần nhất */}
                          <td className="py-4 px-4 text-sm text-[#475467] font-normal">
                            {formatDateVN(u.lastLoginAt || u.updatedAt || u.createdAt)}
                          </td>

                          {/* 5. Ngày đăng ký */}
                          <td className="py-4 px-4 text-sm text-[#475467] font-normal">
                            {formatDateVN(u.createdAt)}
                          </td>

                          {/* 6. Thao tác */}
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleOpenRoleModal(u)}
                                className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Phân quyền
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleToggleUserStatus(u)}
                                className={`font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                                  isLocked
                                    ? 'text-[#027A48] hover:text-emerald-800'
                                    : 'text-[#D92D20] hover:text-red-800'
                                }`}
                              >
                                {isRowBusy ? 'Đang xử lý...' : isLocked ? 'Mở khóa' : 'Khóa'}
                              </button>
                              <span className="text-[#D0D5DD]">|</span>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleRequestDeleteUser(u)}
                                className="text-[#667085] hover:text-[#D92D20] text-xs transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination / Footer */}
            <div id="userPagination" className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#F2F4F7] text-xs">
              {/* Left: Số dòng mỗi trang */}
              <div className="flex items-center gap-3 text-[#475467]">
                <span>Số dòng mỗi trang: 20</span>
                {/* <select
                  value={userPageSize}
                  onChange={(e) => {
                    setUserPageSize(Number(e.target.value));
                    setUserPage(0);
                  }}
                  className="w-16 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs text-[#17171C] font-semibold bg-white text-center shadow-2xs focus:outline-none focus:border-[#D92D20] cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select> */}
              </div>

              {/* Right: Controls */}
              <div className="flex items-center gap-1.5" id="userPaginationControls">
                <button
                  type="button"
                  disabled={safeUserPage <= 0 || usersLoading}
                  onClick={() => setUserPage((p) => Math.max(0, p - 1))}
                  className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  title="Trang trước"
                >
                  <span className="material-symbols-outlined text-base">chevron_left</span>
                </button>
                {userPageNumbers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={usersLoading}
                    onClick={() => setUserPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                      p === safeUserPage
                        ? 'border border-red-200 bg-red-50 text-[#D92D20] shadow-2xs font-bold'
                        : 'border border-[#EAECF0] hover:bg-slate-50 text-[#475467]'
                    }`}
                  >
                    {p + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safeUserPage >= totalUserPages - 1 || usersLoading}
                  onClick={() => setUserPage((p) => Math.min(totalUserPages - 1, p + 1))}
                  className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  title="Trang kế tiếp"
                >
                  <span className="material-symbols-outlined text-base">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </section>
)
}

          {
activeTab === 'audit' && (
      <section id="paneAudit" className="space-y-6">

        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Nhật ký kiểm toán</h1>
          <p className="text-sm text-[#475467] mt-1">Truy vết thao tác quản trị để đối soát và bảo vệ hệ thống.</p>
        </div>

        {/* Info Banner matching image */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#ECFDF3] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-[#12B76A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-sm text-[#101828]">Lịch sử được bảo vệ, không thể chỉnh sửa</div>
              <p className="text-xs text-[#667085] mt-0.5">Lưu trữ thao tác quản trị quan trọng để phục vụ đối soát bảo mật hệ thống.</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ECFDF3] text-[#027A48] text-xs font-semibold shrink-0">
            <span className="material-symbols-outlined text-sm">lock</span>
            <span className="tracking-wide">NHẬT KÝ BẤT BIẾN</span>
          </div>
        </div>

        {/* Main Activity Card */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#101828]">Lịch sử hoạt động</h2>
              <p className="text-xs text-[#667085] mt-0.5">Theo dõi tác nhân, hành động và kết quả thực thi</p>
            </div>
            <button
              type="button"
              onClick={handleExportAuditCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-base text-[#D92D20]">download</span>
              <span>Xuất CSV</span>
            </button>
          </div>

          {/* Filter Bar Row matching image */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                search
              </span>
              <input
                type="text"
                id="auditSearchInput"
                value={auditSearch}
                onChange={(e) => {
                  setAuditSearch(e.target.value);
                  setAuditPage(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setAuditPage(0);
                  }
                }}
                placeholder="Tìm tác nhân, email, IP hoặc UUID..."
                className="w-full h-11 pl-10 pr-9 rounded-xl border border-[#EAECF0] text-sm bg-white placeholder-[#98A2B3] text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
              />
              {auditSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setAuditSearch('');
                    setAuditPage(0);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828] text-sm cursor-pointer"
                  title="Xóa từ khóa tìm kiếm"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              )}
            </div>

            {/* Dropdown 1: Tất cả hành động */}
            <div className="relative w-full md:w-52 shrink-0">
              <select
                id="auditActionFilter"
                value={auditActionFilter}
                onChange={(e) => {
                  setAuditActionFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="w-full h-11 appearance-none pl-4 pr-10 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#344054] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
              >
                <option value="ALL">Tất cả hành động</option>
                {BACKEND_AUDIT_ACTION_OPTIONS.filter((opt) => opt.value !== 'ALL').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                expand_more
              </span>
            </div>

            {/* Dropdown 2: Tất cả tài nguyên */}
            <div className="relative w-full md:w-52 shrink-0">
              <select
                id="auditResourceFilter"
                value={auditResourceFilter}
                onChange={(e) => {
                  setAuditResourceFilter(e.target.value);
                  setAuditPage(0);
                }}
                className="w-full h-11 appearance-none pl-4 pr-10 rounded-xl border border-[#EAECF0] text-sm bg-white text-[#344054] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer font-normal"
              >
                <option value="ALL">Tất cả tài nguyên</option>
                <option value="USER">Người dùng (USER)</option>
                <option value="AUTH">Xác thực (AUTH)</option>
                <option value="COURSE">Khóa học (COURSE)</option>
                <option value="QUIZ">Kiểm tra (QUIZ)</option>
                <option value="ENROLLMENT">Ghi danh (ENROLLMENT)</option>
                <option value="SYSTEM">Hệ thống (SYSTEM)</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] text-lg pointer-events-none">
                expand_more
              </span>
            </div>

            {/* Date Range Picker */}
            <DateRangePicker
              fromDate={auditFromDate}
              toDate={auditToDate}
              onChange={(from, to) => {
                setAuditFromDate(from);
                setAuditToDate(to);
                setAuditPage(0);
              }}
            />

            {/* Refresh Button */}
            <button
              type="button"
              onClick={handleRefreshAudit}
              className="w-11 h-11 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 flex items-center justify-center text-[#667085] hover:text-[#101828] shadow-2xs transition-colors cursor-pointer shrink-0"
              title="Làm mới dữ liệu kiểm toán"
            >
              <span className={`material-symbols-outlined text-xl ${auditLoading ? 'animate-spin text-[#D92D20]' : ''}`}>
                sync
              </span>
            </button>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" id="auditTable">
              <thead className="border-b border-[#F2F4F7] text-[#667085] text-xs font-medium">
                <tr>
                  <th className="pb-3.5 px-4 font-medium cursor-pointer hover:text-[#101828]">
                    <div className="inline-flex items-center gap-1">
                      <span>Thời gian</span>
                      <span className="material-symbols-outlined text-sm">arrow_downward</span>
                    </div>
                  </th>
                  <th className="pb-3.5 px-4 font-medium">Tác nhân thực hiện</th>
                  <th className="pb-3.5 px-4 font-medium">Loại hành động</th>
                  <th className="pb-3.5 px-4 font-medium">Nội dung chi tiết</th>
                  <th className="pb-3.5 px-4 font-medium">Địa chỉ IP</th>
                  <th className="pb-3.5 px-4 font-medium">Kết quả</th>
                  <th className="pb-3.5 px-4 font-medium text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]" id="auditTableBody">
                {!isDemo && auditLoading && displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-[#475467]">
                      <div className="inline-flex items-center gap-2">
                        <span className="material-symbols-outlined animate-spin text-base text-[#D92D20]">sync</span>
                        <span>Đang tải nhật ký kiểm toán từ API...</span>
                      </div>
                    </td>
                  </tr>
                ) : !isDemo && auditError && displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-red-600 bg-red-50/50">
                      <div>Lỗi tải nhật ký kiểm toán: {auditError}</div>
                      <button
                        onClick={handleRefreshAudit}
                        className="mt-2 text-xs font-semibold text-[#D92D20] underline cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </td>
                  </tr>
                ) : displayedAuditRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-xs text-[#667085]">
                      Không có bản ghi nhật ký nào khớp với bộ lọc tìm kiếm.
                    </td>
                  </tr>
                ) : (
                  displayedAuditRows.map((item, idx) => {
                    const actionMeta = getAuditActionMeta(item);
                    const formattedDateTime = formatAuditDateTime(item.createdAt);
                    const isSuccess =
                      !item.isError &&
                      item.statusText !== 'Thất bại' &&
                      item.statusText !== 'Đã thu hồi' &&
                      String(item.status || '').toUpperCase() !== 'FAILED' &&
                      String(item.status || '').toUpperCase() !== 'ERROR';
                    const actorDisplay = resolveAuditActorDisplay(item, userByIdMap);
                    const targetDisplay = resolveAuditTargetDisplay(item, userByIdMap);
                    const summary = buildAuditSummary(item, userByIdMap);

                    return (
                      <tr
                        key={item.auditLogId || item.id || idx}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        onClick={() => handleViewAuditDetail(item)}
                      >
                        <td className="py-4 px-4 font-mono text-xs text-[#475467] whitespace-nowrap">
                          {formattedDateTime}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-xs text-[#101828] group-hover:text-[#D92D20] transition-colors">
                            {actorDisplay.label}
                          </div>
                          {actorDisplay.subLabel && actorDisplay.subLabel !== actorDisplay.label && (
                            <div className="text-[11px] text-[#667085] font-mono mt-0.5">
                              {actorDisplay.subLabel}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${actionMeta.badgeClass}`}>
                            {actionMeta.label}
                          </span>
                        </td>
                        <td className="py-4 px-4 max-w-xs xl:max-w-md">
                          <div className="text-xs text-[#344054] line-clamp-2 leading-relaxed">
                            {summary}
                          </div>
                          {targetDisplay.label && targetDisplay.label !== '—' && (
                            <div className="text-[11px] text-[#667085] mt-0.5 font-mono">
                              Đối tượng: {targetDisplay.label}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-[#475467] whitespace-nowrap">
                          {item.ipAddress || '—'}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Thành công
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                              {item.statusText || 'Thất bại'}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewAuditDetail(item);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs transition-colors cursor-pointer"
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pt-4 border-t border-[#F2F4F7] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667085]">
            <div>
              Hiển thị{' '}
              <strong>
                {auditStartIdx} - {auditEndIdx}
              </strong>{' '}
              trong số <strong>{totalAuditCount}</strong> bản ghi
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeAuditPage <= 0 || auditLoading}
                onClick={() => setAuditPage((p) => Math.max(0, p - 1))}
                className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Trang trước"
              >
                <span className="material-symbols-outlined text-base">chevron_left</span>
              </button>
              {auditPageNumbers.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAuditPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                    p === safeAuditPage
                      ? 'border border-red-200 bg-red-50 text-[#D92D20] shadow-2xs font-bold'
                      : 'border border-[#EAECF0] hover:bg-slate-50 text-[#475467]'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
              <button
                type="button"
                disabled={safeAuditPage >= totalAuditPages - 1 || auditLoading}
                onClick={() => setAuditPage((p) => Math.min(totalAuditPages - 1, p + 1))}
                className="w-8 h-8 rounded-lg border border-[#EAECF0] flex items-center justify-center text-[#475467] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Trang kế tiếp"
              >
                <span className="material-symbols-outlined text-base">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    )}

          {activeTab === 'dashboard' && (
      <section id="paneDashboard" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Báo cáo &amp; Tăng trưởng toàn sàn</h1>
          <p className="text-sm text-[#475467] mt-1">
            Phân tích chuyên sâu về lượt ghi danh, hoạt động học tập thực tế và hiệu quả xuất bản khóa học.
          </p>
        </div>

        {/* Period Selector Bar */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#101828]">Chỉ Số Hoạt Động &amp; Tăng Trưởng:</span>
            <span className="text-xs text-[#475467]">Tổng hợp dữ liệu theo chu kỳ phân tích</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#101828]">Khoảng thời gian:</span>
            <select
              value={dashboardTimeRange}
              onChange={(e) => setDashboardTimeRange(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white font-medium focus:outline-none focus:border-[#D92D20] shadow-2xs"
            >
              <option value="24h">Hôm nay (24 giờ)</option>
              <option value="7d">7 ngày gần nhất</option>
              <option value="30d">30 ngày gần nhất</option>
              <option value="12m">12 tháng gần nhất</option>
            </select>
          </div>
        </div>

        {/* 4 Core Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">TỔNG HỌC VIÊN MỚI</div>
            <div className="text-2xl font-bold text-[#101828] mt-2">+128</div>
            <div className="text-[11px] text-emerald-600 font-sans mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">trending_up</span>
              ↑ 14.2% so với hôm qua
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">KHÓA HỌC ĐANG HOẠT ĐỘNG</div>
            <div className="text-2xl font-bold text-[#D92D20] mt-2">48</div>
            <div className="text-[11px] text-[#475467] font-sans mt-1">4 khóa đang chờ duyệt</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">LƯỢT GHI DANH MỚI</div>
            <div className="text-2xl font-bold text-[#101828] mt-2">342</div>
            <div className="text-[11px] text-emerald-600 font-sans mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">trending_up</span>
              ↑ 8.6% so với tuần trước
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
            <div className="text-xs text-[#475467] font-sans font-medium">TỶ LỆ HOÀN THÀNH KHÓA</div>
            <div className="text-2xl font-bold text-emerald-600 mt-2">68.4%</div>
            <div className="text-[11px] text-[#475467] font-sans mt-1">Mục tiêu quý: &gt; 65%</div>
          </div>
        </div>

        {/* ================= SƠ ĐỒ THEO THỜI GIAN (TIME-SERIES GROWTH CHART) ================= */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
                <h3 className="font-bold text-base text-[#101828]">Sơ Đồ Xu Hướng Tăng Trưởng Toàn Sàn Theo Thời Gian</h3>
              </div>
              <p className="text-xs text-[#475467] mt-0.5">Biểu đồ so sánh số lượng học viên ghi danh mới và người dùng học tập tích cực theo từng mốc thời gian.</p>
            </div>

            {/* Time Range Selector Buttons */}
            <div className="flex items-center gap-1 bg-[#F8F9FC] p-1 rounded-xl border border-[#EAECF0] shrink-0 self-start md:self-auto font-mono text-xs">
              {[
                { id: '24h', label: '24 Giờ' },
                { id: '7d', label: '7 Ngày' },
                { id: '30d', label: '30 Ngày' },
                { id: '12m', label: '12 Tháng' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setDashboardTimeRange(item.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    dashboardTimeRange === item.id
                      ? 'bg-white shadow-2xs text-[#D92D20] border border-[#EAECF0]'
                      : 'text-[#475467] hover:text-[#101828]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Metric Summary Bar for Time Series */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-[#F8F9FC] rounded-xl border border-[#EAECF0] text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#D92D20] flex items-center justify-center">
                <span className="material-symbols-outlined text-base">how_to_reg</span>
              </span>
              <div>
                <div className="text-[11px] text-[#475467] font-sans">Ghi Danh Mới (Chu kỳ):</div>
                <div className="text-sm font-bold text-[#101828]">
                  {GROWTH_DATASETS[dashboardTimeRange]?.enrollmentsTotal || '1,420'} lượt
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-base">group</span>
              </span>
              <div>
                <div className="text-[11px] text-[#475467] font-sans">Người Học Tích Cực:</div>
                <div className="text-sm font-bold text-[#101828]">
                  {GROWTH_DATASETS[dashboardTimeRange]?.activeUsersTotal || '840'} người
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-base">trending_up</span>
              </span>
              <div>
                <div className="text-[11px] text-[#475467] font-sans">Tốc Độ Tăng Trưởng:</div>
                <div className="text-sm font-bold text-emerald-600">
                  {GROWTH_DATASETS[dashboardTimeRange]?.growthText || '+14.2%'}
                </div>
              </div>
            </div>
          </div>

          {/* Pure React Growth Chart */}
          <div className="h-72 sm:h-80 relative w-full">
            <GrowthTimeChart timeRange={dashboardTimeRange} />
          </div>

          {/* Chart Legend */}
          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-[#475467] border-t border-[#F2F4F7]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#D92D20]"></span>
              <span>Lượt Ghi Danh Mới</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span>Người Dùng Học Tập Tích Cực</span>
            </div>
          </div>
        </div>

        {/* Top Courses Performance Table */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#101828]">Khóa Học Có Hiệu Suất Cao Nhất (Top Performance)</h3>
            <span className="text-xs text-[#475467]">Nhấp vào khóa học để xem phân tích chuyên sâu</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F9FC] text-[#475467] font-semibold border-b border-[#EAECF0]">
                <tr>
                  <th className="py-3 px-4">TÊN KHÓA HỌC</th>
                  <th className="py-3 px-4">GIẢNG VIÊN</th>
                  <th className="py-3 px-4">LƯỢT GHI DANH</th>
                  <th className="py-3 px-4">TỶ LỆ HOÀN THÀNH</th>
                  <th className="py-3 px-4">ĐÁNH GIÁ</th>
                  <th className="py-3 px-4 text-right">DOANH THU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {[
                  {
                    title: 'Thiết Kế Kiến Trúc Microservices',
                    instructor: 'TS. Nguyễn Hoàng Nam',
                    enrollments: '1,420',
                    completionRate: '68.2%',
                    rating: '4.9',
                    reviewsCount: 328,
                    quizPassRate: '84.2%',
                    revenue: '1.240.000.000 đ'
                  },
                  {
                    title: 'Distributed Tracing với OpenTelemetry',
                    instructor: 'ThS. Phạm Tuấn Anh',
                    enrollments: '840',
                    completionRate: '72.4%',
                    rating: '4.8',
                    reviewsCount: 196,
                    quizPassRate: '88.5%',
                    revenue: '680.000.000 đ'
                  },
                  {
                    title: 'Fullstack Web React & Node.js',
                    instructor: 'Nguyễn Văn A',
                    enrollments: '824',
                    completionRate: '64.1%',
                    rating: '4.7',
                    reviewsCount: 215,
                    quizPassRate: '79.0%',
                    revenue: '620.000.000 đ'
                  },
                  {
                    title: 'Lập Trình Flutter & Dart Toàn Diện',
                    instructor: 'Vũ Đức Thịnh',
                    enrollments: '650',
                    completionRate: '59.8%',
                    rating: '4.6',
                    reviewsCount: 142,
                    quizPassRate: '74.5%',
                    revenue: '480.000.000 đ'
                  }
                ].map((item, idx) => (
                  <tr
                    key={idx}
                    onClick={() => setCourseAnalyticsData(item)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#101828] hover:text-[#D92D20]">
                      {item.title}
                    </td>
                    <td className="py-3.5 px-4 text-[#475467]">{item.instructor}</td>
                    <td className="py-3.5 px-4 font-mono font-medium text-[#101828]">{item.enrollments}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-600 font-medium">{item.completionRate}</td>
                    <td className="py-3.5 px-4">
                      <span className="badge badge-navy">⭐ {item.rating}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#101828]">{item.revenue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    )}

          {activeTab === 'services' && (
      <section id="paneServices" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Giám sát Microservices</h1>
          <p className="text-sm text-[#475467] mt-1">
            Giám sát độ trễ thời gian thực, tài nguyên máy chủ và tình trạng sẵn sàng của 6 dịch vụ cốt lõi.
          </p>
        </div>

        {/* Status Header Bar */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-sm font-bold text-[#101828]">Cụm 6 Microservices Hoạt Động 100%</span>
            <span className="badge badge-green font-mono text-[11px] font-bold px-2 py-0.5">HEALTHY</span>
            <span className="text-xs text-[#475467] hidden sm:inline">• Giám sát độ trễ viễn trắc qua Spring Boot Actuator</span>
          </div>
          <button
            onClick={handleRefreshServices}
            className="tactile-btn px-4 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-[#F7F7F9] text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm text-[#D92D20]">refresh</span>
            <span>Làm mới dữ liệu</span>
          </button>
        </div>

        {/* Real-time Latency Stream Chart */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="font-bold text-base text-[#101828]">Dòng Dữ Liệu Độ Trễ Thời Gian Thực (Latency Stream - ms)</h3>
              </div>
              <p className="text-xs text-[#475467] mt-0.5">Giám sát độ trễ phản hồi P99 theo thời gian thực (cập nhật chu kỳ 2 giây) của 4 dịch vụ trọng yếu.</p>
            </div>
            <span className="font-mono text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold">
              STREAM: CONNECTED
            </span>
          </div>

          <div className="h-64 sm:h-72 relative w-full">
            <LatencyStreamChart />
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-[#475467] border-t border-[#F2F4F7] flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#D92D20]"></span>
              <span>Auth Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span>Course Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span>Enrollment Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              <span>Notification Service</span>
            </div>
          </div>
        </div>

        {/* 6 Microservices Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES_DATA.map((srv, idx) => (
            <div
              key={idx}
              onClick={() => setServiceDetailData(srv)}
              className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#D0D5DD] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#101828]">{srv.name}</span>
                </div>
                <span className="badge badge-green font-mono text-[10px]">{srv.status}</span>
              </div>
              <p className="text-xs text-[#475467] font-mono">{srv.serviceKey} {srv.port}</p>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-[#F2F4F7]">
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">ĐỘ TRỄ P99</span>
                  <div className="font-bold text-emerald-600">{srv.latency}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">TẦNG SUẤT</span>
                  <div className="font-bold text-[#101828]">{srv.reqCount}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">CPU / RAM</span>
                  <div className="font-bold text-[#101828]">{srv.resources}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">THREAD POOL</span>
                  <div className="font-bold text-blue-600">{srv.threadPool}</div>
                </div>
              </div>
              <div className="pt-2 text-[11px] text-[#D92D20] font-medium flex items-center gap-1 hover:underline">
                <span>Xem chi tiết Actuator &amp; Logs</span>
                <span className="material-symbols-outlined text-xs">arrow_forward</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    )}

          {/* Compact Admin System Footer */}
          <footer className="mt-12 py-6 border-t border-[#EAECF0] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667085]">
            <div className="flex items-center gap-2">
              <span>© 2026 BrainZone LMS Enterprise. Hệ thống quản trị tập trung.</span>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hệ thống ổn định (100% UP)
              </span>
              <span>•</span>
              <span>Hạ tầng Kubernetes Bare-Metal (K8s v1.30)</span>
            </div>
          </footer>
        </main>
      </div>

      {/* ================= ALL 15 MODALS (PURE REACT VIRTUAL DOM) ================= */}
      <DiffModal
        isOpen={diffModalOpen}
        onClose={() => setDiffModalOpen(false)}
        onMerge={() => {
          setDiffModalOpen(false);
          handleApproveUpdate('diff', 'Thiết Kế Kiến Trúc Microservices v1.3');
        }}
      />

      <RejectCourseModal
        isOpen={Boolean(rejectModalData)}
        targetTitle={rejectModalData?.target}
        onClose={() => setRejectModalData(null)}
        onConfirm={handleConfirmReject}
      />

      <ViolationModal
        isOpen={Boolean(violationModalData)}
        targetTitle={violationModalData?.target}
        onClose={() => setViolationModalData(null)}
        onConfirm={handleConfirmViolation}
      />

      <AddCategoryModal
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        onAdd={handleAddCategory}
      />

      <EditCategoryModal
        isOpen={Boolean(editCategoryData)}
        category={editCategoryData}
        onClose={() => setEditCategoryData(null)}
        onSave={handleSaveCategory}
      />

      <CategoryDetailModal
        isOpen={Boolean(categoryDetailData)}
        category={categoryDetailData}
        onClose={() => setCategoryDetailData(null)}
        onToggleHide={(id) => handleToggleCategoryHide(id)}
        onOpenEdit={(cat) => {
          setCategoryDetailData(null);
          setEditCategoryData(cat);
        }}
      />

      <CurriculumPreviewModal
        isOpen={Boolean(curriculumPreviewTitle)}
        courseTitle={curriculumPreviewTitle}
        onClose={() => setCurriculumPreviewTitle(null)}
      />

      <ServiceDetailModal
        isOpen={Boolean(serviceDetailData)}
        service={serviceDetailData}
        onClose={() => setServiceDetailData(null)}
        onRestart={handleRestartService}
        onClearCache={handleClearServiceCache}
      />

      <CourseAnalyticsModal
        isOpen={Boolean(courseAnalyticsData)}
        course={courseAnalyticsData}
        onClose={() => setCourseAnalyticsData(null)}
      />

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigateTab={(tab) => {
          handleNavTab(tab);
          setIsCommandPaletteOpen(false);
        }}
      />

      <AdminProfileModal
        isOpen={isAdminProfileOpen}
        onClose={() => setIsAdminProfileOpen(false)}
        user={user}
        onLogout={handleAdminLogout}
        onSave={handleSaveAdminProfile}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />
{/* ================= CHANGE ROLE RBAC MODAL ================= */}
{isRoleModalOpen && roleTargetUser && (
  <div id="roleModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <form onSubmit={handleConfirmRoleChange} className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#101828]">
        <span className="material-symbols-outlined text-2xl text-blue-600">manage_accounts</span>
        <h3 className="font-bold text-base">Phân Quyền Vai Trò Người Dùng</h3>
      </div>
      <p className="text-xs text-[#475467]" id="roleModalUserLabel">
        Điều chỉnh vai trò cho <strong className="text-[#101828]">{roleTargetUser.fullName || roleTargetUser.email}</strong> ({roleTargetUser.email}) — hiện tại:{' '}
        <span className="font-semibold text-[#101828]">
          {(ROLE_META[getPrimaryRole(roleTargetUser)] || ROLE_META.ROLE_STUDENT).label}
        </span>. Quyền hạn mới sẽ có hiệu lực ngay trong phiên làm việc tiếp theo.
      </p>
      {roleModalError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {roleModalError}
        </div>
      )}
      <div>
        <label htmlFor="userRoleSelect" className="block font-bold text-xs text-[#101828] mb-1">Chọn vai trò mới</label>
        <select
          id="userRoleSelect"
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          disabled={usersLoading}
          className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20]"
        >
          <option value="ROLE_STUDENT">Học viên (Quyền truy cập học liệu và thi quiz)</option>
          <option value="ROLE_INSTRUCTOR">Giảng viên (Quyền tạo khóa học, soạn đề thi và trả lời Q&amp;A)</option>
          <option value="ROLE_ADMIN">Quản trị viên (Quyền quản trị toàn sàn và giám sát hệ thống)</option>
        </select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => { setIsRoleModalOpen(false); setRoleTargetUser(null); }}
          disabled={usersLoading}
          className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={usersLoading}
          className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
        </button>
      </div>
    </form>
  </div>
)}


{/* ================= 3. CREATE USER MODAL ================= */}
{isCreateUserModalOpen && (
  <div id="createUserModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <form onSubmit={handleConfirmCreateUser} className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-[#101828]">
        <span className="material-symbols-outlined text-2xl text-[#D92D20]">person_add</span>
        <h3 className="font-bold text-base">Thêm Mới Tài Khoản Người Dùng</h3>
      </div>
      {createUserError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {createUserError}
        </div>
      )}
      <div className="space-y-3">
        <div>
          <label htmlFor="createUserName" className="block font-bold text-xs text-[#101828] mb-1">Họ và tên</label>
          <input
            type="text"
            id="createUserName"
            placeholder="Ví dụ: Nguyễn Văn An"
            value={createUserForm.fullName}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, fullName: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20]"
          />
        </div>
        <div>
          <label htmlFor="createUserEmail" className="block font-bold text-xs text-[#101828] mb-1">Địa chỉ Email</label>
          <input
            type="email"
            id="createUserEmail"
            placeholder="nguyenvanan@techcorp.vn"
            value={createUserForm.email}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, email: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] font-mono"
          />
        </div>
        <div>
          <label htmlFor="createUserPassword" className="block font-bold text-xs text-[#101828] mb-1">Mật khẩu khởi tạo</label>
          <input
            type="password"
            id="createUserPassword"
            value={createUserForm.password}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, password: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20] font-mono"
          />
          <p className="text-[11px] text-[#475467] mt-1">Người dùng sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.</p>
        </div>
        <div>
          <label htmlFor="createUserRole" className="block font-bold text-xs text-[#101828] mb-1">Vai trò hệ thống</label>
          <select
            id="createUserRole"
            value={createUserForm.role}
            onChange={(e) => setCreateUserForm((prev) => ({ ...prev, role: e.target.value }))}
            disabled={usersLoading}
            className="w-full px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-[#F8F9FC] focus:bg-white focus:outline-none focus:border-[#D92D20]"
          >
            <option value="ROLE_STUDENT">Học viên (STUDENT)</option>
            <option value="ROLE_INSTRUCTOR">Giảng viên (INSTRUCTOR)</option>
            <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setIsCreateUserModalOpen(false)}
          disabled={usersLoading}
          className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={usersLoading}
          className="tactile-btn px-4 py-2 rounded-lg bg-[#D92D20] text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading ? 'Đang tạo...' : 'Tạo Tài Khoản'}
        </button>
      </div>
    </form>
  </div>
)}


{/* ================= DELETE USER CONFIRMATION MODAL ================= */}
{userToDelete && (
  <div id="deleteUserModal" className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in">
      <div className="flex items-center gap-2 text-red-600">
        <span className="material-symbols-outlined text-2xl">delete_forever</span>
        <h3 className="font-bold text-base text-[#101828]">Xác Nhận Xóa Người Dùng</h3>
      </div>
      <p className="text-xs text-[#475467] leading-relaxed">
        Bạn có chắc chắn muốn xóa tài khoản{' '}
        <strong className="text-[#101828]">{userToDelete.fullName || userToDelete.email}</strong>{' '}
        (<span className="font-mono">{userToDelete.email}</span>)? Thao tác này không thể hoàn tác.
      </p>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setUserToDelete(null)}
          disabled={usersLoading || busyUserId === getUserId(userToDelete)}
          className="px-3.5 py-2 rounded-lg border border-[#EAECF0] text-xs font-semibold text-[#475467] disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={handleConfirmDeleteUser}
          disabled={usersLoading || busyUserId === getUserId(userToDelete)}
          className="tactile-btn px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs disabled:opacity-50"
        >
          {usersLoading || busyUserId === getUserId(userToDelete) ? 'Đang xóa...' : 'Xác Nhận Xóa'}
        </button>
      </div>
    </div>
  </div>
)}


  

{/* ================= 4. AUDIT DETAIL & DIFF JSON MODAL ================= */}
<AuditDetailModal
  log={activeAuditModalLog || apiSelectedAuditLog}
  loading={auditDetailLoading}
  userByIdMap={userByIdMap}
  onClose={handleCloseAuditDetail}
  onFilterByActor={(actorId) => {
    setAuditActorFilter(actorId);
    setAuditTargetFilter('');
    setAuditPage(0);
  }}
  onFilterByTarget={(targetId) => {
    setAuditTargetFilter(targetId);
    setAuditActorFilter('');
    setAuditPage(0);
  }}
/>


  
{/* ================= 5. COMMAND PALETTE MODAL (CTRL+K) ================= */}

  


      {/* Toast notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-sm flex items-center justify-between gap-3 min-w-[280px] max-w-sm animate-pop-in ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : toast.type === 'error'
                ? 'bg-rose-50 text-rose-900 border-rose-200'
                : toast.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-white text-[#101828] border-[#EAECF0]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`material-symbols-outlined text-base ${
                  toast.type === 'success'
                    ? 'text-emerald-600'
                    : toast.type === 'error'
                    ? 'text-rose-600'
                    : toast.type === 'warning'
                    ? 'text-amber-600'
                    : 'text-[#D92D20]'
                }`}
              >
                {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : toast.type === 'warning' ? 'warning' : 'info'}
              </span>
              <div>
                <div className="font-semibold text-xs leading-tight">{toast.title}</div>
                {toast.message && <div className="text-[11px] opacity-85 mt-0.5">{toast.message}</div>}
              </div>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
