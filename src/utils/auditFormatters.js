export const AUDIT_ACTION_META = {
  LOGIN_SUCCEEDED: {
    label: 'ĐĂNG NHẬP',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  LOGIN_FAILED: {
    label: 'ĐĂNG NHẬP LỖI',
    badgeClass: 'badge-red',
    statusText: 'Thất bại',
    isError: true,
  },
  LOGOUT: {
    label: 'ĐĂNG XUẤT',
    badgeClass: 'badge-navy',
    statusText: 'Thành công',
    isError: false,
  },
  USER_REGISTERED: {
    label: 'ĐĂNG KÝ MỚI',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  PASSWORD_RESET_REQUESTED: {
    label: 'YÊU CẦU RESET MK',
    badgeClass: 'badge-amber',
    statusText: 'Đã gửi OTP',
    isError: false,
  },
  PASSWORD_RESET_COMPLETED: {
    label: 'ĐẶT LẠI MẬT KHẨU',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  PASSWORD_CHANGED: {
    label: 'ĐỔI MẬT KHẨU',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  PASSWORD_CHANGE_FAILED: {
    label: 'ĐỔI MK THẤT BẠI',
    badgeClass: 'badge-red',
    statusText: 'Thất bại',
    isError: true,
  },
  REFRESH_TOKEN_REUSE: {
    label: 'CẢNH BÁO TOKEN',
    badgeClass: 'badge-red',
    statusText: 'Đã thu hồi',
    isError: true,
  },
  ROLES_REPLACED: {
    label: 'PHÂN QUYỀN',
    badgeClass: 'badge-amber',
    statusText: 'Thành công',
    isError: false,
  },
  USER_LOCKED: {
    label: 'KHÓA TÀI KHOẢN',
    badgeClass: 'badge-red',
    statusText: 'Đã khóa',
    isError: false,
  },
  USER_STATUS_UPDATED: {
    label: 'CẬP NHẬT TRẠNG THÁI',
    badgeClass: 'badge-navy',
    statusText: 'Thành công',
    isError: false,
  },
  USER_DELETED: {
    label: 'XÓA TÀI KHOẢN',
    badgeClass: 'badge-red',
    statusText: 'Thành công',
    isError: false,
  },
  COURSE_APPROVED: {
    label: 'DUYỆT KHÓA HỌC',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  COURSE_REJECTED: {
    label: 'TỪ CHỐI KHÓA',
    badgeClass: 'badge-red',
    statusText: 'Đã từ chối',
    isError: false,
  },
  CATEGORY_CREATED: {
    label: 'TẠO DANH MỤC',
    badgeClass: 'badge-green',
    statusText: 'Thành công',
    isError: false,
  },
  POD_RESTARTED: {
    label: 'KHỞI ĐỘNG POD',
    badgeClass: 'badge-amber',
    statusText: 'Thành công',
    isError: false,
  },
  CACHE_FLUSHED: {
    label: 'GIẢI PHÓNG CACHE',
    badgeClass: 'badge-navy',
    statusText: 'Thành công',
    isError: false,
  },
};

export const BACKEND_AUDIT_ACTION_OPTIONS = [
  { value: 'LOGIN_SUCCEEDED', label: 'Đăng nhập thành công (LOGIN_SUCCEEDED)' },
  { value: 'LOGIN_FAILED', label: 'Đăng nhập thất bại (LOGIN_FAILED)' },
  { value: 'LOGOUT', label: 'Đăng xuất (LOGOUT)' },
  { value: 'USER_REGISTERED', label: 'Đăng ký tài khoản (USER_REGISTERED)' },
  { value: 'ROLES_REPLACED', label: 'Phân quyền tài khoản (ROLES_REPLACED)' },
  { value: 'USER_LOCKED', label: 'Khóa tài khoản (USER_LOCKED)' },
  { value: 'USER_STATUS_UPDATED', label: 'Cập nhật trạng thái (USER_STATUS_UPDATED)' },
  { value: 'USER_DELETED', label: 'Xóa tài khoản (USER_DELETED)' },
  { value: 'PASSWORD_RESET_REQUESTED', label: 'Yêu cầu đặt lại MK (PASSWORD_RESET_REQUESTED)' },
  { value: 'PASSWORD_RESET_COMPLETED', label: 'Hoàn tất đặt lại MK (PASSWORD_RESET_COMPLETED)' },
  { value: 'PASSWORD_CHANGED', label: 'Đổi mật khẩu (PASSWORD_CHANGED)' },
  { value: 'PASSWORD_CHANGE_FAILED', label: 'Đổi mật khẩu lỗi (PASSWORD_CHANGE_FAILED)' },
  { value: 'REFRESH_TOKEN_REUSE', label: 'Cảnh báo Reuse Token (REFRESH_TOKEN_REUSE)' },
  { value: 'COURSE_APPROVED', label: 'Phê duyệt khóa học (COURSE_APPROVED)' },
  { value: 'COURSE_REJECTED', label: 'Từ chối khóa học (COURSE_REJECTED)' },
  { value: 'CATEGORY_CREATED', label: 'Tạo danh mục mới (CATEGORY_CREATED)' },
  { value: 'POD_RESTARTED', label: 'Khởi động Pod viễn trắc (POD_RESTARTED)' },
  { value: 'CACHE_FLUSHED', label: 'Giải phóng Cache (CACHE_FLUSHED)' },
];

export const DEMO_AUDIT_LOGS_INITIAL = [
  {
    auditLogId: 'TRC-94821045',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'ROLES_REPLACED',
    actionLabel: 'PHÂN QUYỀN',
    resourceType: 'USER',
    resourceId: 'hoangphi160105@gmail.com',
    detail: 'Thăng cấp tài khoản hoangphi160105@gmail.com lên Giảng viên (ROLE_INSTRUCTOR)',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-14T08:30:15Z',
    metadata: {
      user_email: 'hoangphi160105@gmail.com',
      old_role: 'ROLE_STUDENT',
      new_role: 'ROLE_INSTRUCTOR',
      assigned_by: 'admin_root',
    },
  },
  {
    auditLogId: 'TRC-94821042',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'LOGIN_SUCCEEDED',
    actionLabel: 'ĐĂNG NHẬP',
    resourceType: 'AUTH',
    resourceId: 'admin@admin.com',
    detail: 'Quản trị viên đăng nhập hệ thống bằng mật khẩu và xác thực 2FA thành công',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-14T08:15:02Z',
    metadata: { email: 'admin@admin.com', roles: ['ROLE_ADMIN'], loginMethod: 'PASSWORD_2FA' },
  },
  {
    auditLogId: 'TRC-94821038',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'COURSE_APPROVED',
    actionLabel: 'DUYỆT KHÓA HỌC',
    resourceType: 'COURSE',
    resourceId: 'c-101',
    detail: 'Phê duyệt xuất bản khóa học: "Thiết Kế Kiến Trúc Microservices Chịu Tải Cao"',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-13T17:45:00Z',
    metadata: { courseTitle: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao', instructor: 'TS. Nguyễn Nam' },
  },
  {
    auditLogId: 'TRC-94821031',
    actorLabel: 'he_thong_tu_dong',
    actorUserId: null,
    action: 'REFRESH_TOKEN_REUSE',
    actionLabel: 'CẢNH BÁO TOKEN',
    resourceType: 'AUTH',
    resourceId: 'family-948209',
    detail: 'Phát hiện tái sử dụng RefreshToken từ dải IP lạ 103.142.12.89 - Đã thu hồi toàn bộ Family Token',
    ipAddress: '103.142.12.89',
    statusText: 'Đã thu hồi',
    isError: true,
    createdAt: '2026-11-13T16:20:18Z',
    metadata: {
      securityAlert: 'REFRESH_TOKEN_REUSE_DETECTED',
      expired_tokens_revoked: 4,
      cache_node: 'redis-cluster-master-01',
    },
  },
  {
    auditLogId: 'TRC-94821025',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'USER_LOCKED',
    actionLabel: 'KHÓA TÀI KHOẢN',
    resourceType: 'USER',
    resourceId: 'hoangphi123@gmail.com',
    detail: 'Khóa tài khoản hoangphi123@gmail.com do vi phạm điều khoản bình luận spam',
    ipAddress: '118.69.14.82',
    statusText: 'Đã khóa',
    isError: false,
    createdAt: '2026-11-13T14:10:05Z',
    metadata: {
      target_user: 'hoangphi123@gmail.com',
      previous_status: 'ACTIVE',
      new_status: 'LOCKED',
      reason: 'Spam bình luận trên diễn đàn học tập',
    },
  },
  {
    auditLogId: 'TRC-94821018',
    actorLabel: 'Khách / Chưa xác thực',
    actorUserId: null,
    action: 'USER_REGISTERED',
    actionLabel: 'ĐĂNG KÝ MỚI',
    resourceType: 'USER',
    resourceId: 'totophiphihoang@gmail.com',
    detail: 'Đăng ký tài khoản học viên mới thành công từ trang chủ',
    ipAddress: '14.161.45.102',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-13T11:22:40Z',
    metadata: { email: 'totophiphihoang@gmail.com', role: 'ROLE_STUDENT' },
  },
  {
    auditLogId: 'TRC-94821012',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'POD_RESTARTED',
    actionLabel: 'KHỞI ĐỘNG POD',
    resourceType: 'SYSTEM',
    resourceId: 'b-auth-8081',
    detail: 'Gửi tín hiệu khởi động lại Pod k8s cho service: Auth & Identity Service',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-12T19:05:12Z',
    metadata: { cluster: 'PROD-VN01', serviceName: 'Auth & Identity Service', port: ':8081' },
  },
  {
    auditLogId: 'TRC-94821005',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'CACHE_FLUSHED',
    actionLabel: 'GIẢI PHÓNG CACHE',
    resourceType: 'SYSTEM',
    resourceId: 'redis-cache-cluster',
    detail: 'Xóa sạch bộ đệm Redis và Memcached cho cụm Course Service',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-12T18:40:00Z',
    metadata: { target: 'Course Service', node: 'redis-node-02' },
  },
  {
    auditLogId: 'TRC-94820998',
    actorLabel: 'Khách / Chưa xác thực',
    actorUserId: null,
    action: 'LOGIN_FAILED',
    actionLabel: 'ĐĂNG NHẬP LỖI',
    resourceType: 'AUTH',
    resourceId: 'spammer_bot@net.ru',
    detail: 'Đăng nhập thất bại liên tiếp 5 lần do sai mật khẩu từ IP 194.26.29.112',
    ipAddress: '194.26.29.112',
    statusText: 'Thất bại',
    isError: true,
    createdAt: '2026-11-12T15:30:19Z',
    metadata: { email: 'spammer_bot@net.ru', failureReason: 'BAD_CREDENTIALS', attempts: 5 },
  },
  {
    auditLogId: 'TRC-94820990',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'CATEGORY_CREATED',
    actionLabel: 'TẠO DANH MỤC',
    resourceType: 'COURSE',
    resourceId: 'cat-ai-llm',
    detail: 'Tạo danh mục khóa học mới: "Trí Tuệ Nhân Tạo & LLM Engineering"',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-12T10:15:30Z',
    metadata: { categoryName: 'Trí Tuệ Nhân Tạo & LLM Engineering', slug: 'ai-llm-engineering' },
  },
  {
    auditLogId: 'TRC-94820982',
    actorLabel: 'totophiphihoang@gmail.com',
    actorUserId: 'u-2',
    action: 'PASSWORD_CHANGED',
    actionLabel: 'ĐỔI MẬT KHẨU',
    resourceType: 'USER',
    resourceId: 'u-2',
    detail: 'Người dùng tự đổi mật khẩu cá nhân thành công',
    ipAddress: '14.161.45.102',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-11T20:12:00Z',
    metadata: { user: 'totophiphihoang@gmail.com', method: 'SELF_UPDATE' },
  },
  {
    auditLogId: 'TRC-94820975',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'COURSE_REJECTED',
    actionLabel: 'TỪ CHỐI KHÓA',
    resourceType: 'COURSE',
    resourceId: 'c-902',
    detail: 'Từ chối phê duyệt khóa học: "Lập trình C++ Căn Bản" - Lý do: Video bài học 3.3 lỗi âm thanh',
    ipAddress: '118.69.14.82',
    statusText: 'Đã từ chối',
    isError: false,
    createdAt: '2026-11-11T16:45:22Z',
    metadata: { courseTitle: 'Lập trình C++ Căn Bản', reason: 'Video bài học 3.3 lỗi âm thanh' },
  },
  {
    auditLogId: 'TRC-94820968',
    actorLabel: 'hoangphi1@gmail.com',
    actorUserId: 'u-3',
    action: 'PASSWORD_RESET_COMPLETED',
    actionLabel: 'ĐẶT LẠI MẬT KHẨU',
    resourceType: 'AUTH',
    resourceId: 'hoangphi1@gmail.com',
    detail: 'Hoàn tất quy trình đặt lại mật khẩu bằng mã OTP 6 số xác thực thành công',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-10T14:00:15Z',
    metadata: { email: 'hoangphi1@gmail.com', channel: 'EMAIL_OTP' },
  },
  {
    auditLogId: 'TRC-94820960',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'USER_STATUS_UPDATED',
    actionLabel: 'CẬP NHẬT TRẠNG THÁI',
    resourceType: 'USER',
    resourceId: 'hoangphi1@gmail.com',
    detail: 'Mở khóa kích hoạt lại trạng thái hoạt động (ACTIVE) cho tài khoản hoangphi1@gmail.com',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-09T09:30:00Z',
    metadata: { target_user: 'hoangphi1@gmail.com', status: 'ACTIVE' },
  },
  {
    auditLogId: 'TRC-94820950',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'USER_DELETED',
    actionLabel: 'XÓA TÀI KHOẢN',
    resourceType: 'USER',
    resourceId: 'spammer_temp@throwaway.email',
    detail: 'Xóa vĩnh viễn tài khoản giả mạo spammer_temp@throwaway.email khỏi cơ sở dữ liệu',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-08T18:15:30Z',
    metadata: { deletedUser: 'spammer_temp@throwaway.email', deletedBy: 'admin_root' },
  },
  {
    auditLogId: 'TRC-94820942',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'LOGOUT',
    actionLabel: 'ĐĂNG XUẤT',
    resourceType: 'AUTH',
    resourceId: 'admin@admin.com',
    detail: 'Quản trị viên đăng xuất khỏi phiên làm việc web console',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-08T17:50:10Z',
    metadata: { email: 'admin@admin.com', sessionDuration: '4h 25m' },
  },
  {
    auditLogId: 'TRC-94820935',
    actorLabel: 'hoangphi160105@gmail.com',
    actorUserId: 'u-1',
    action: 'LOGIN_SUCCEEDED',
    actionLabel: 'ĐĂNG NHẬP',
    resourceType: 'AUTH',
    resourceId: 'hoangphi160105@gmail.com',
    detail: 'Giảng viên đăng nhập hệ thống thành công và truy cập Studio giảng viên',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-07T15:20:00Z',
    metadata: { email: 'hoangphi160105@gmail.com', roles: ['ROLE_INSTRUCTOR'] },
  },
  {
    auditLogId: 'TRC-94820928',
    actorLabel: 'Khách / Chưa xác thực',
    actorUserId: null,
    action: 'PASSWORD_RESET_REQUESTED',
    actionLabel: 'YÊU CẦU RESET MK',
    resourceType: 'AUTH',
    resourceId: 'hoangphi1@gmail.com',
    detail: 'Yêu cầu gửi mã OTP đặt lại mật khẩu qua email hoangphi1@gmail.com',
    ipAddress: '118.69.14.82',
    statusText: 'Đã gửi OTP',
    isError: false,
    createdAt: '2026-11-07T14:10:05Z',
    metadata: { email: 'hoangphi1@gmail.com', otpExpiresIn: '15m' },
  },
  {
    auditLogId: 'TRC-94820915',
    actorLabel: 'he_thong_tu_dong',
    actorUserId: null,
    action: 'REFRESH_TOKEN_REUSE',
    actionLabel: 'CẢNH BÁO TOKEN',
    resourceType: 'AUTH',
    resourceId: 'family-881290',
    detail: 'Phát hiện token đã sử dụng được gửi lại từ máy khách - Thu hồi phiên đăng nhập',
    ipAddress: '42.114.88.21',
    statusText: 'Đã thu hồi',
    isError: true,
    createdAt: '2026-11-06T22:45:10Z',
    metadata: { securityAlert: 'TOKEN_ROTATION_VIOLATION', targetFamily: 'family-881290' },
  },
  {
    auditLogId: 'TRC-94820902',
    actorLabel: 'admin_root',
    actorUserId: 'u-4',
    action: 'COURSE_APPROVED',
    actionLabel: 'DUYỆT KHÓA HỌC',
    resourceType: 'COURSE',
    resourceId: 'c-102',
    detail: 'Phê duyệt xuất bản khóa học: "Cloud-Native DevOps & CI/CD Pipeline với Docker"',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-11-06T16:00:00Z',
    metadata: { courseTitle: 'Cloud-Native DevOps & CI/CD Pipeline với Docker', instructor: 'KS. Lê Minh Đức' },
  }
];

export function parseAuditMetadata(metadata) {
  if (!metadata) return {};
  if (typeof metadata === 'object') return metadata;
  try {
    return JSON.parse(metadata);
  } catch {
    return { raw: String(metadata) };
  }
}

export function formatAuditDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Kiểm tra trình duyệt có hỗ trợ Temporal API bản địa hay không (Chrome/Edge 144+, Firefox 139+).
 * Cung cấp fallback thuần số nguyên cho Safari/trình duyệt cũ.
 */
export function hasTemporalSupport() {
  return (
    typeof Temporal !== 'undefined' &&
    typeof Temporal.PlainDate?.from === 'function' &&
    typeof Temporal.PlainTime?.from === 'function' &&
    typeof Temporal.Instant?.fromEpochMilliseconds === 'function' &&
    typeof Temporal.Now?.plainDateISO === 'function' &&
    typeof Temporal.Now?.timeZoneId === 'function'
  );
}

/** Định dạng bộ ba (year, month, day) thành chuỗi chuẩn YYYY-MM-DD. */
export function formatPlainDateIso(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Phân tích và kiểm tra hợp lệ chuỗi ngày lịch YYYY-MM-DD (không phụ thuộc múi giờ). */
export function parseIsoPlainDate(iso) {
  if (typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;

  if (hasTemporalSupport()) {
    try {
      const pd = Temporal.PlainDate.from(trimmed);
      return { year: pd.year, month: pd.month, day: pd.day, iso: pd.toString() };
    } catch {
      return null;
    }
  }

  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, iso: trimmed };
}

/** Chuyển YYYY-MM-DD sang DD/MM/YYYY thuần lịch để hiển thị tiếng Việt. */
export function formatPlainDateDisplay(iso) {
  const parsed = parseIsoPlainDate(iso);
  if (!parsed) return '';
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}/${parsed.year}`;
}

/** Lấy ngày hôm nay dạng PlainDate YYYY-MM-DD theo múi giờ hiện tại của người dùng. */
export function getTodayPlainDateIso() {
  if (hasTemporalSupport()) {
    return Temporal.Now.plainDateISO().toString();
  }
  const now = new Date();
  return formatPlainDateIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Cộng/trừ số ngày trên chuỗi YYYY-MM-DD an toàn qua tháng/năm. */
export function addDaysPlainDateIso(iso, deltaDays) {
  const parsed = parseIsoPlainDate(iso);
  if (!parsed) return '';
  if (hasTemporalSupport()) {
    return Temporal.PlainDate.from(parsed.iso).add({ days: deltaDays }).toString();
  }
  const moved = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return formatPlainDateIso(
    moved.getUTCFullYear(),
    moved.getUTCMonth() + 1,
    moved.getUTCDate()
  );
}

/** Dịch chuyển (year, month) đi deltaMonths tháng bất biến. */
export function addMonthsYearMonth(year, month, deltaMonths) {
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (((totalMonths % 12) + 12) % 12) + 1;
  return { year: nextYear, month: nextMonth };
}

/** Trả về số ngày trong tháng và offset thứ (0 = Thứ 2 .. 6 = Chủ nhật). */
export function getCalendarMonthMeta(year, month) {
  if (hasTemporalSupport()) {
    const firstDay = new Temporal.PlainDate(year, month, 1);
    return {
      daysInMonth: firstDay.daysInMonth,
      startOffsetMonFirst: firstDay.dayOfWeek - 1,
    };
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstUtcDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return {
    daysInMonth,
    startOffsetMonFirst: (firstUtcDay + 6) % 7,
  };
}

/** Đưa mốc thời gian Instant/ISO về YYYY-MM-DD theo múi giờ cục bộ của người dùng. */
export function toLocalCalendarDateIso(timestampValue) {
  if (!timestampValue) return '';
  const d = new Date(timestampValue);
  if (Number.isNaN(d.getTime())) return '';
  if (hasTemporalSupport()) {
    const pd = Temporal.Instant.fromEpochMilliseconds(d.getTime())
      .toZonedDateTimeISO(Temporal.Now.timeZoneId())
      .toPlainDate();
    return pd.toString();
  }
  return formatPlainDateIso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Chuyển khoảng ngày cục bộ [fromIso, toIso] sang cặp ISO Instant (00:00:00.000 -> 23:59:59.999). */
export function plainDateRangeToInstants(fromIso, toIso) {
  const result = {};
  const parsedFrom = parseIsoPlainDate(fromIso);
  const parsedTo = parseIsoPlainDate(toIso);

  if (hasTemporalSupport()) {
    const timeZone = Temporal.Now.timeZoneId();
    if (parsedFrom) {
      const startZdt = Temporal.PlainDate.from(parsedFrom.iso).toZonedDateTime({
        timeZone,
        plainTime: Temporal.PlainTime.from({ hour: 0, minute: 0, second: 0, millisecond: 0 }),
      });
      result.from = new Date(startZdt.epochMilliseconds).toISOString();
    }
    if (parsedTo) {
      const endZdt = Temporal.PlainDate.from(parsedTo.iso).toZonedDateTime({
        timeZone,
        plainTime: Temporal.PlainTime.from({ hour: 23, minute: 59, second: 59, millisecond: 999 }),
      });
      result.to = new Date(endZdt.epochMilliseconds).toISOString();
    }
    return result;
  }

  if (parsedFrom) {
    const fromDt = new Date(parsedFrom.year, parsedFrom.month - 1, parsedFrom.day, 0, 0, 0, 0);
    if (!Number.isNaN(fromDt.getTime())) result.from = fromDt.toISOString();
  }
  if (parsedTo) {
    const toDt = new Date(parsedTo.year, parsedTo.month - 1, parsedTo.day, 23, 59, 59, 999);
    if (!Number.isNaN(toDt.getTime())) result.to = toDt.toISOString();
  }
  return result;
}

export function getAuditActionMeta(log) {
  const rawAction = String(log?.action || 'UNKNOWN_ACTION').trim().toUpperCase();
  const known = AUDIT_ACTION_META[rawAction];
  if (known) return known;

  const isFailed = rawAction.includes('FAIL') || rawAction.includes('REUSE') || rawAction.includes('ALERT');
  const isDanger = isFailed || rawAction.includes('LOCK') || rawAction.includes('DELETE');
  return {
    label: log?.actionLabel || rawAction,
    badgeClass: isDanger ? 'badge-red' : 'badge-navy',
    statusText: log?.statusText || (isFailed ? 'Thất bại' : 'Thành công'),
    isError: isFailed,
  };
}

export function resolveAuditActorDisplay(log, userByIdMap) {
  if (log?.actorLabel) {
    return { label: log.actorLabel, subLabel: log.actorUserId || '' };
  }
  const meta = parseAuditMetadata(log?.metadata);
  if (!log?.actorUserId) {
    return {
      label: meta.email ? `Khách (${meta.email})` : 'Hệ thống / Khách',
      subLabel: 'Không có phiên đăng nhập',
    };
  }
  const matched = userByIdMap?.get?.(log.actorUserId);
  if (matched) {
    return {
      label: matched.fullName || matched.email || log.actorUserId.slice(0, 8),
      subLabel: matched.email || log.actorUserId,
    };
  }
  if (meta.email && log.actorUserId === log.targetUserId) {
    return { label: meta.email, subLabel: log.actorUserId };
  }
  return {
    label: `UID: ${String(log.actorUserId).slice(0, 8)}`,
    subLabel: String(log.actorUserId),
  };
}

export function resolveAuditTargetDisplay(log, userByIdMap) {
  const meta = parseAuditMetadata(log?.metadata);
  if (!log?.targetUserId) {
    return { label: meta.email || log?.resourceId || '—', subLabel: '' };
  }
  const matched = userByIdMap?.get?.(log.targetUserId);
  if (matched) {
    return {
      label: matched.fullName || matched.email || log.targetUserId.slice(0, 8),
      subLabel: matched.email || log.targetUserId,
    };
  }
  return {
    label: meta.email || `UID: ${String(log.targetUserId).slice(0, 8)}`,
    subLabel: String(log.targetUserId),
  };
}

export function buildAuditSummary(log, userByIdMap) {
  if (log?.detail) return log.detail;

  const meta = parseAuditMetadata(log?.metadata);
  const parts = [];

  if (meta.actionDetail) {
    parts.push(meta.actionDetail);
  } else {
    parts.push(getAuditActionMeta(log).label);
  }

  const targetUser = log?.targetUserId ? userByIdMap?.get?.(log.targetUserId) : null;
  const emailHint = meta.email || targetUser?.email;
  if (emailHint && !String(parts[0] || '').includes(emailHint)) {
    parts.push(emailHint);
  }

  if (Array.isArray(meta.newRoles) && meta.newRoles.length > 0) {
    parts.push(`Quyền mới: ${meta.newRoles.join(', ')}`);
  } else if (Array.isArray(meta.roles) && meta.roles.length > 0) {
    parts.push(`Vai trò: ${meta.roles.join(', ')}`);
  } else if (meta.role) {
    parts.push(`Vai trò: ${meta.role}`);
  }

  if (meta.newStatus) {
    parts.push(`Trạng thái: ${meta.newStatus}`);
  }
  if (meta.failureReason) {
    parts.push(`Lý do: ${meta.failureReason}`);
  }
  if (meta.securityAlert) {
    parts.push(`Cảnh báo: ${meta.securityAlert}`);
  }

  if (parts.length === 1 && log?.resourceType) {
    parts.push(
      log.resourceId ? `${log.resourceType} #${String(log.resourceId).slice(0, 12)}` : log.resourceType
    );
  }

  return parts.join(' • ');
}

export function exportAuditLogsToCsv(logs = [], userByIdMap = null) {
  let csvContent =
    '\uFEFF"Audit Log ID","Thời Gian","Tác Nhân","Mục Tiêu","Hành Động","Tài Nguyên","Nội Dung Chi Tiết","Địa Chỉ IP","Kết Quả"\n';

  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  for (const log of logs) {
    const id = log.auditLogId || log.id || '';
    const time = formatAuditDateTime(log.createdAt);
    const actor = resolveAuditActorDisplay(log, userByIdMap).label;
    const target = resolveAuditTargetDisplay(log, userByIdMap).label;
    const meta = getAuditActionMeta(log);
    const resource = [log.resourceType, log.resourceId].filter(Boolean).join(': ');
    const summary = buildAuditSummary(log, userByIdMap);
    const ip = log.ipAddress || '—';

    csvContent += [
      esc(id),
      esc(time),
      esc(actor),
      esc(target),
      esc(`${meta.label} (${log.action || ''})`),
      esc(resource),
      esc(summary),
      esc(ip),
      esc(meta.statusText),
    ].join(',') + '\n';
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `StudioLMS_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
