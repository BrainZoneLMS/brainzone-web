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
];

export const DEMO_AUDIT_LOGS_INITIAL = [
  {
    auditLogId: 'TRC-94821038',
    actorLabel: 'admin_root',
    action: 'ROLES_REPLACED',
    actionLabel: 'PHÂN QUYỀN',
    resourceType: 'USER',
    resourceId: 'nam.nguyen@archlab.edu.vn',
    detail: 'Thăng cấp tài khoản nam.nguyen@archlab.edu.vn lên Giảng viên',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-09-22T21:15:02Z',
    metadata: {
      user_email: 'nam.nguyen@archlab.edu.vn',
      old_role: 'ROLE_STUDENT',
      new_role: 'ROLE_INSTRUCTOR',
      assigned_by: 'admin_root',
    },
  },
  {
    auditLogId: 'TRC-94820991',
    actorLabel: 'he_thong_tu_dong',
    action: 'REFRESH_TOKEN_REUSE',
    actionLabel: 'CẢNH BÁO TOKEN',
    resourceType: 'AUTH',
    resourceId: 'family-948209',
    detail: 'Phát hiện tái sử dụng RefreshToken - Tự động thu hồi family token',
    ipAddress: '10.0.4.12',
    statusText: 'Đã thu hồi',
    isError: true,
    createdAt: '2026-09-22T20:42:18Z',
    metadata: {
      securityAlert: 'REFRESH_TOKEN_REUSE_DETECTED',
      expired_tokens_revoked: 4,
      cache_node: 'redis-cluster-master-01',
    },
  },
  {
    auditLogId: 'TRC-94820715',
    actorLabel: 'admin_root',
    action: 'USER_LOCKED',
    actionLabel: 'KHÓA TÀI KHOẢN',
    resourceType: 'USER',
    resourceId: 'duc.vu@spammer.org',
    detail: 'Khóa tài khoản duc.vu@spammer.org do vi phạm bình luận',
    ipAddress: '118.69.14.82',
    statusText: 'Đã khóa',
    isError: false,
    createdAt: '2026-09-22T18:30:10Z',
    metadata: {
      target_user: 'duc.vu@spammer.org',
      previous_status: 'ACTIVE',
      new_status: 'LOCKED',
      reason: 'Spam quảng cáo sai lệch chính sách',
    },
  },
  {
    auditLogId: 'TRC-94820420',
    actorLabel: 'admin_root',
    action: 'LOGIN_SUCCEEDED',
    actionLabel: 'ĐĂNG NHẬP',
    resourceType: 'AUTH',
    resourceId: 'admin@brainzone.vn',
    detail: 'Quản trị viên đăng nhập hệ thống bằng mật khẩu',
    ipAddress: '118.69.14.82',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-09-22T15:10:45Z',
    metadata: { email: 'admin@brainzone.vn', roles: ['ROLE_ADMIN'], loginMethod: 'PASSWORD' },
  },
  {
    auditLogId: 'TRC-94818112',
    actorLabel: 'Khách / Chưa xác thực',
    action: 'LOGIN_FAILED',
    actionLabel: 'ĐĂNG NHẬP LỖI',
    resourceType: 'AUTH',
    resourceId: 'unknown@scanner.net',
    detail: 'Đăng nhập thất bại nhiều lần từ IP 194.26.29.112 (INVALID_PASSWORD)',
    ipAddress: '194.26.29.112',
    statusText: 'Thất bại',
    isError: true,
    createdAt: '2026-09-21T03:12:59Z',
    metadata: { email: 'unknown@scanner.net', failureReason: 'INVALID_PASSWORD' },
  },
  {
    auditLogId: 'TRC-94817550',
    actorLabel: 'nguyen.minh.khang',
    action: 'PASSWORD_RESET_COMPLETED',
    actionLabel: 'ĐẶT LẠI MẬT KHẨU',
    resourceType: 'AUTH',
    resourceId: 'user-demo-6',
    detail: 'Đặt lại mật khẩu bằng reset token thành công',
    ipAddress: '14.161.32.19',
    statusText: 'Thành công',
    isError: false,
    createdAt: '2026-09-20T23:59:00Z',
    metadata: { actionDetail: 'Đặt lại mật khẩu bằng reset token thành công' },
  },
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
