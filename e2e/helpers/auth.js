import { execFileSync } from 'node:child_process';

export const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8080';
export const MAILPIT_URL = process.env.MAILPIT_URL || 'http://localhost:8025';
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || 'redis_secure_pass_2026';
const AUTH_DB_USER = process.env.AUTH_DB_USER || 'auth_user';
const AUTH_DB_NAME = process.env.AUTH_DB_NAME || 'auth_db';

export const ACCOUNTS = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || 'admin@brainzone.vn',
    password: process.env.E2E_ADMIN_PASSWORD || 'admin@brainzone.vn',
    fullName: 'Quản trị viên BrainZone',
    roleCode: 'ROLE_ADMIN',
  },
  instructor: {
    email: process.env.E2E_INSTRUCTOR_EMAIL || 'instructor@brainzone.vn',
    password: process.env.E2E_INSTRUCTOR_PASSWORD || 'instructor@brainzone.vn',
    fullName: 'TS. Nguyễn Minh Quân',
    roleCode: 'ROLE_INSTRUCTOR',
  },
  student1: {
    email: process.env.E2E_STUDENT1_EMAIL || 'student1@brainzone.vn',
    password: process.env.E2E_STUDENT1_PASSWORD || 'student1@brainzone.vn',
    fullName: 'Học viên E2E 1',
    roleCode: 'ROLE_STUDENT',
  },
  student2: {
    email: process.env.E2E_STUDENT2_EMAIL || 'student2@brainzone.vn',
    password: process.env.E2E_STUDENT2_PASSWORD || 'student2@brainzone.vn',
    fullName: 'Học viên E2E 2',
    roleCode: 'ROLE_STUDENT',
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

function promoteUserRole(email, roleCode) {
  const safeEmail = String(email).replace(/'/g, "''");
  const safeRole = String(roleCode).replace(/'/g, "''");
  const sql =
    `UPDATE user_roles ` +
    `SET role_id = (SELECT role_id FROM roles WHERE code = '${safeRole}') ` +
    `WHERE user_id = (SELECT user_id FROM users WHERE email = '${safeEmail}');`;
  execFileSync(
    'docker',
    ['exec', '-i', 'postgres_auth', 'psql', '-U', AUTH_DB_USER, '-d', AUTH_DB_NAME, '-v', 'ON_ERROR_STOP=1'],
    { input: sql, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
  );
}

/**
 * Tạo fixture người dùng E2E tạm thời trực tiếp trong auth_db (copy password_hash của student2)
 * để test login/reset-password/admin-lock-delete mà không chạm CAPTCHA đăng ký công khai.
 */
export function seedTempE2EUser({
  email,
  fullName = 'E2E Temp User',
  roleCode = 'ROLE_STUDENT',
}) {
  const safeEmail = String(email).trim().toLowerCase().replace(/'/g, "''");
  const safeName = String(fullName).replace(/'/g, "''");
  const safeRole = String(roleCode).replace(/'/g, "''");
  const templateEmail = String(ACCOUNTS.student2.email).replace(/'/g, "''");

  const sql = `
    WITH inserted AS (
      INSERT INTO users (email, password_hash, status, email_verified_at)
      SELECT '${safeEmail}', password_hash, 'ACTIVE', CURRENT_TIMESTAMP
      FROM users WHERE email = '${templateEmail}'
      RETURNING user_id
    ),
    ins_profile AS (
      INSERT INTO user_profiles (user_id, full_name)
      SELECT user_id, '${safeName}' FROM inserted
    ),
    ins_role AS (
      INSERT INTO user_roles (user_id, role_id)
      SELECT i.user_id, r.role_id
      FROM inserted i
      JOIN roles r ON r.code = '${safeRole}'
    )
    SELECT user_id FROM inserted;
  `;

  const out = execFileSync(
    'docker',
    ['exec', '-i', 'postgres_auth', 'psql', '-U', AUTH_DB_USER, '-d', AUTH_DB_NAME, '-t', '-A', '-v', 'ON_ERROR_STOP=1'],
    { input: sql, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
  ).trim();

  const userId = out.split(/\r?\n/).map((l) => l.trim()).find((l) => /^[0-9a-f-]{36}$/i.test(l));
  if (!userId) {
    throw new Error(`Không thể seed user E2E tạm ${email} trong auth_db (output: ${out})`);
  }
  return { userId, email: safeEmail, password: ACCOUNTS.student2.password };
}

/**
 * Xóa fixture người dùng E2E tạm thời khỏi auth_db (an toàn, idempotent).
 */
export function deleteTempE2EUser(email) {
  if (!email) return;
  const safeEmail = String(email).trim().toLowerCase().replace(/'/g, "''");
  try {
    execFileSync(
      'docker',
      [
        'exec',
        'postgres_auth',
        'psql',
        '-U',
        AUTH_DB_USER,
        '-d',
        AUTH_DB_NAME,
        '-c',
        `DELETE FROM users WHERE email = '${safeEmail}';`,
      ],
      { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }
    );
  } catch {
    // ignore cleanup error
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

/**
 * Fallback đọc mã OTP 6 chữ số từ Mailpit REST API khi Redis CLI không khả dụng.
 */
export async function readOtpFromMailpit(request, email) {
  try {
    const res = await request.get(`${MAILPIT_URL}/api/v1/messages`);
    if (!res.ok()) return null;
    const data = await res.json();
    const messages = Array.isArray(data?.messages) ? data.messages : [];
    const targetEmail = String(email).toLowerCase();

    for (const msg of messages) {
      const recipients = (msg?.To || []).map((r) => String(r?.Address || '').toLowerCase());
      if (!recipients.includes(targetEmail)) continue;

      const snippet = String(msg?.Snippet || '');
      const snippetMatch = snippet.match(/\b(\d{6})\b/);
      if (snippetMatch) return snippetMatch[1];

      if (msg?.ID) {
        const detailRes = await request.get(`${MAILPIT_URL}/api/v1/message/${msg.ID}`);
        if (detailRes.ok()) {
          const detail = await detailRes.json();
          const body = `${detail?.Text || ''} ${detail?.HTML || ''}`;
          const bodyMatch = body.match(/\b(\d{6})\b/);
          if (bodyMatch) return bodyMatch[1];
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function waitForOtp(request, otpType, email, maxAttempts = 15) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const redisOtp = readOtpFromRedis(otpType, email);
    if (redisOtp) return redisOtp;

    const mailpitOtp = await readOtpFromMailpit(request, email);
    if (mailpitOtp) return mailpitOtp;

    await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}

export function unwrapData(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.data !== undefined) return payload.data;
  return payload;
}

/**
 * Đảm bảo tài khoản tồn tại, đã kích hoạt OTP và đúng roleCode (idempotent).
 */
export async function ensureAccountExists(
  request,
  { email, password, fullName = 'E2E User', roleCode = 'ROLE_STUDENT' }
) {
  try {
    await loginViaApi(request, { email, password });
    if (roleCode && roleCode !== 'ROLE_STUDENT') {
      promoteUserRole(email, roleCode);
    }
    return true;
  } catch {
    // Tài khoản chưa tồn tại hoặc chưa verify OTP -> tiếp tục đăng ký idempotent
  }

  clearOtpCooldown('REGISTER', email);
  const registerRes = await request.post(`${GATEWAY_URL}/api/v1/auth/register`, {
    data: {
      fullName,
      userName: fullName,
      email,
      password,
      confirmPassword: password,
    },
  });

  if (registerRes.ok()) {
    const otp = await waitForOtp(request, 'REGISTER', email);
    if (!otp) {
      throw new Error(`Không tìm thấy OTP REGISTER cho ${email} (cả Redis lẫn Mailpit).`);
    }
    const verifyRes = await request.post(`${GATEWAY_URL}/api/v1/auth/verify-otp`, {
      data: { email, otp, otpType: 'REGISTER' },
    });
    if (!verifyRes.ok()) {
      throw new Error(`Verify REGISTER OTP thất bại cho ${email}: HTTP ${verifyRes.status()} ${await verifyRes.text()}`);
    }
  } else if (registerRes.status() === 400 || registerRes.status() === 409) {
    const pendingOtp = readOtpFromRedis('REGISTER', email) || (await readOtpFromMailpit(request, email));
    if (pendingOtp) {
      await request
        .post(`${GATEWAY_URL}/api/v1/auth/verify-otp`, {
          data: { email, otp: pendingOtp, otpType: 'REGISTER' },
        })
        .catch(() => {});
    }
  } else {
    throw new Error(`Đăng ký tài khoản ${email} thất bại: HTTP ${registerRes.status()} ${await registerRes.text()}`);
  }

  if (roleCode && roleCode !== 'ROLE_STUDENT') {
    promoteUserRole(email, roleCode);
  }

  return true;
}

/**
 * Đăng nhập qua API Gateway (tự động vượt bước LOGIN_MFA bằng OTP từ Redis hoặc Mailpit fallback).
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
    const otp = await waitForOtp(request, 'LOGIN_MFA', email);
    if (!otp) {
      throw new Error(`MFA OTP not found in Redis or Mailpit for ${email}`);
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
 * Điều hướng tới URL với waitUntil='domcontentloaded' để tránh treo chờ event 'load' từ font/media.
 */
export async function gotoReady(page, url, options = {}) {
  return page.goto(url, { waitUntil: 'domcontentloaded', ...options });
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
