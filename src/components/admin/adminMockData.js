// Admin Console Formatting Helpers & Metadata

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
