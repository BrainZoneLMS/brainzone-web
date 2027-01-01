import { execFileSync } from 'node:child_process';

export const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8080';
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || 'redis_secure_pass_2026';

export const ACCOUNTS = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || 'admin@brainzone.vn',
    password: process.env.E2E_ADMIN_PASSWORD || 'admin@brainzone.vn',
  },
  instructor: {
    email: process.env.E2E_INSTRUCTOR_EMAIL || 'instructor@brainzone.vn',
    password: process.env.E2E_INSTRUCTOR_PASSWORD || 'instructor@brainzone.vn',
  },
  student1: {
    email: process.env.E2E_STUDENT1_EMAIL || 'student1@brainzone.vn',
    password: process.env.E2E_STUDENT1_PASSWORD || 'student1@brainzone.vn',
  },
};

function runRedisCli(args) {
  try {
    return execFileSync(
      'docker',
      ['exec', '-e', `REDISCLI_AUTH=${REDIS_PASSWORD}`, 'redis', 'redis-cli', '--raw', ...args],
      { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }
    ).trim();
  } catch {
    return '';
  }
}

export function clearOtpCooldown(otpType, email) {
  runRedisCli(['DEL', `otp:cooldown:${otpType}:${email.toLowerCase()}`]);
}

export function readOtpFromRedis(otpType, email) {
  const raw = runRedisCli(['GET', `otp:${otpType}:${email.toLowerCase()}`]);
  const match = raw.match(/\b(\d{6})\b/);
  return match ? match[1] : null;
}

export function unwrapData(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.data !== undefined) return payload.data;
  return payload;
}

/**
 * Đăng nhập qua API Gateway (tự động vượt bước LOGIN_MFA bằng OTP đọc từ Redis cho Instructor/Admin).
 */
export async function loginViaApi(request, { email, password }) {
  clearOtpCooldown('LOGIN_MFA', email);

  const loginRes = await request.post(`${GATEWAY_URL}/api/v1/auth/login`, {
    data: { email, password },
  });
  if (!loginRes.ok()) {
    throw new Error(`Login failed for ${email}: HTTP ${loginRes.status()} ${await loginRes.text()}`);
  }

  const loginBody = unwrapData(await loginRes.json());
  let authData = loginBody;

  if (loginBody?.mfaRequired || !loginBody?.accessToken) {
    let otp = null;
    for (let attempt = 0; attempt < 15; attempt++) {
      otp = readOtpFromRedis('LOGIN_MFA', email);
      if (otp) break;
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!otp) {
      throw new Error(`MFA OTP not found in Redis for ${email}`);
    }

    const verifyRes = await request.post(`${GATEWAY_URL}/api/v1/auth/verify-otp`, {
      data: { email, otp, otpType: 'LOGIN_MFA' },
    });
    if (!verifyRes.ok()) {
      throw new Error(`Verify LOGIN_MFA failed for ${email}: HTTP ${verifyRes.status()} ${await verifyRes.text()}`);
    }
    const verifyBody = unwrapData(await verifyRes.json());
    authData = unwrapData(verifyBody);
  }

  const accessToken = authData?.accessToken || authData?.token;
  const refreshToken = authData?.refreshToken || '';
  if (!accessToken) {
    throw new Error(`Missing accessToken after login for ${email}`);
  }

  let userProfile = {
    userId: authData?.userId,
    email,
    roles: authData?.roles || [],
    status: authData?.status || 'ACTIVE',
    isDemo: false,
  };
  const meRes = await request.get(`${GATEWAY_URL}/api/v1/user/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (meRes.ok()) {
    const meData = unwrapData(await meRes.json());
    userProfile = {
      ...userProfile,
      ...meData,
      roles: authData?.roles?.length ? authData.roles : meData?.roles || [],
      isDemo: false,
    };
  }

  return { accessToken, refreshToken, user: userProfile };
}

/**
 * Tiêm phiên đăng nhập vào localStorage trước khi ứng dụng tải (khớp tokenStorage của brainzone-web).
 */
export async function injectAuthSession(page, session) {
  await page.addInitScript((s) => {
    window.localStorage.setItem('accessToken', s.accessToken);
    if (s.refreshToken) {
      window.localStorage.setItem('refreshToken', s.refreshToken);
    }
    const serialized = JSON.stringify(s.user);
    window.localStorage.setItem('currentUser', serialized);
    window.localStorage.setItem('user_profile', serialized);
  }, session);
}

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(base64, 'base64').toString('utf-8'));
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  const r = String(role || '').trim().toUpperCase();
  if (!r) return '';
  return r.startsWith('ROLE_') ? r : `ROLE_${r}`;
}

function buildIdentityHeaders(token) {
  if (!token) return {};
  const headers = { Authorization: `Bearer ${token}` };
  const payload = decodeJwtPayload(token);
  if (payload) {
    const userId = payload.userId || payload.user_id || payload.sub;
    if (userId) {
      headers['X-User-Id'] = String(userId);
    }
    const rawRoles = payload.roles || payload.authorities || payload.role;
    const roleList = Array.isArray(rawRoles)
      ? rawRoles
      : typeof rawRoles === 'string'
        ? rawRoles.split(/[\s,]+/).filter(Boolean)
        : [];
    const roles = [...new Set(roleList.map(normalizeRole).filter(Boolean))];
    if (roles.length > 0) {
      headers['X-User-Roles'] = roles.join(',');
    }
  }
  return headers;
}

/**
 * Gọi REST API qua Gateway có gắn Bearer token + header định danh Gateway (X-User-Id, X-User-Roles)
 * khớp 100% với hành vi của axiosClientApi.js trong brainzone-web.
 */
export async function gatewayApi(request, token, method, path, data = undefined) {
  const options = {
    headers: buildIdentityHeaders(token),
  };
  if (data !== undefined) {
    options.data = data;
  }
  const url = path.startsWith('http') ? path : `${GATEWAY_URL}${path}`;
  const res = await request.fetch(url, { method, ...options });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status(), ok: res.ok(), body: json, data: unwrapData(json) };
}

/**
 * Gắn listener bắt lỗi 5xx API và pageerror để đảm bảo trang sạch lỗi runtime.
 */
export function attachRuntimeErrorGuard(page, { ignoreUrlPatterns = [] } = {}) {
  const serverErrors = [];
  const pageErrors = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/api/') && res.status() >= 500) {
      if (ignoreUrlPatterns.some((re) => re.test(url))) {
        return;
      }
      serverErrors.push(`${res.status()} ${res.request().method()} ${url}`);
    }
  });

  return { serverErrors, pageErrors };
}
