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
