import { expect } from '@playwright/test';
import { E2E_CONFIG } from './env.js';

/**
 * Unwrap chuẩn ApiResponse<T> của BrainZone microservices ({ success, data, message } hoặc raw object)
 */
export function unwrapApiData(body) {
  if (!body || typeof body !== 'object') return body;
  if ('data' in body && body.data !== undefined && body.data !== null) {
    return body.data;
  }
  return body;
}

export function authHeaders(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  };
}

/**
 * Đăng nhập thật qua API Gateway (POST /api/v1/auth/login) — không mock
 */
export async function loginViaApi(request, email, password) {
  expect(email, 'Thiếu email đăng nhập trong .env.e2e').toBeTruthy();
  expect(password, 'Thiếu mật khẩu đăng nhập trong .env.e2e').toBeTruthy();

  const res = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/auth/login`, {
    data: {
      authType: 'EMAIL_PASSWORD',
      email,
      password
    }
  });

  expect(
    res.ok(),
    `POST /api/v1/auth/login thất bại với HTTP ${res.status()}: ${await res.text()}`
  ).toBeTruthy();

  const json = await res.json();
  const data = unwrapApiData(json);
  expect(data?.accessToken, 'Login response không có accessToken').toBeTruthy();

  const user = {
    userId: data.userId,
    email,
    status: data.status,
    roles: data.roles,
    lastLoginAt: data.lastLoginAt
  };

  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken || '',
    user
  };
}

/**
 * Khớp chính xác các key localStorage trong src/api/axiosClientApi.js
 */
export async function seedBrowserSession(page, session, deviceId) {
  await page.addInitScript(
    ({ accessToken, refreshToken, user, deviceIdValue }) => {
      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      const userJson = JSON.stringify(user);
      localStorage.setItem('currentUser', userJson);
      localStorage.setItem('user_profile', userJson);
      if (deviceIdValue) {
        localStorage.setItem('brainzone_device_id', deviceIdValue);
      }
    },
    {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
      deviceIdValue: deviceId || ''
    }
  );
}

/**
 * Lấy danh sách ghi danh thật từ GET /api/v1/me/enrollments
 */
export async function getMyEnrollments(request, accessToken) {
  const res = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/me/enrollments?size=100`, {
    headers: authHeaders(accessToken)
  });
  expect(res.ok(), `GET /api/v1/me/enrollments lỗi HTTP ${res.status()}`).toBeTruthy();
  const json = await res.json();
  const data = unwrapApiData(json);
  return Array.isArray(data) ? data : (data?.content || []);
}

/**
 * Lấy cây tiến độ bài học & quiz thật từ GET /api/v1/courses/{courseId}/progress
 */
export async function getCourseProgress(request, accessToken, courseId = E2E_CONFIG.courseId) {
  const res = await request.get(`${E2E_CONFIG.apiGatewayUrl}/api/v1/courses/${courseId}/progress`, {
    headers: authHeaders(accessToken)
  });
  expect(res.ok(), `GET /api/v1/courses/${courseId}/progress lỗi HTTP ${res.status()}`).toBeTruthy();
  const json = await res.json();
  return unwrapApiData(json);
}

/**
 * Tìm quizId tự động từ /progress nếu chưa khai báo E2E_QUIZ_ID trong .env.e2e
 */
export async function resolveQuizId(request, accessToken, courseId = E2E_CONFIG.courseId) {
  if (E2E_CONFIG.quizId) return E2E_CONFIG.quizId;
  const progress = await getCourseProgress(request, accessToken, courseId);
  const quizzes = progress?.quizzes || [];
  const mainQuiz =
    quizzes.find((q) => (q?.quizId || q?.id) && !String(q?.title || '').startsWith('[E2E Temp]')) ||
    quizzes.find((q) => q?.quizId || q?.id);
  return mainQuiz?.quizId || mainQuiz?.id || '';
}

/**
 * Đăng nhập Giảng viên (ROLE_INSTRUCTOR) có hỗ trợ tự động đọc mã OTP MFA 6 chữ số từ Mailpit (:8025)
 */
export async function loginInstructorWithMfa(request, email, password) {
  expect(email, 'Thiếu E2E_INSTRUCTOR_EMAIL trong .env.e2e').toBeTruthy();
  expect(password, 'Thiếu E2E_INSTRUCTOR_PASSWORD trong .env.e2e').toBeTruthy();

  const startedAt = Date.now();
  const loginRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/auth/login`, {
    data: {
      authType: 'EMAIL_PASSWORD',
      email,
      password
    }
  });
  expect(
    loginRes.ok(),
    `Instructor login thất bại HTTP ${loginRes.status()}: ${await loginRes.text()}`
  ).toBeTruthy();

  const loginData = unwrapApiData(await loginRes.json());
  if (loginData?.accessToken) {
    return {
      accessToken: loginData.accessToken,
      refreshToken: loginData.refreshToken || '',
      user: {
        userId: loginData.userId,
        email,
        status: loginData.status,
        roles: loginData.roles
      }
    };
  }

  // MFA bắt buộc: poll Mailpit (:8025) tối đa 25s để lấy mã OTP mới nhất gửi cho email này
  let otpCode = '';
  await expect
    .poll(
      async () => {
        const listRes = await request.get(`${E2E_CONFIG.mailpitUrl}/api/v1/messages?limit=15`);
        if (!listRes.ok()) return '';
        const listJson = await listRes.json();
        const messages = listJson?.messages || [];

        const matched = messages.find((m) => {
          const toList = (m.To || []).map((t) => (t.Address || '').toLowerCase());
          const createdMs = new Date(m.Created).getTime();
          return toList.includes(email.toLowerCase()) && createdMs >= startedAt - 5000;
        });
        if (!matched?.ID) return '';

        const detailRes = await request.get(`${E2E_CONFIG.mailpitUrl}/api/v1/message/${matched.ID}`);
        if (!detailRes.ok()) return '';
        const detail = await detailRes.json();
        const content = `${detail.Text || ''} ${detail.HTML || ''} ${detail.Subject || ''}`;
        const mOtp = content.match(/\b(\d{6})\b/);
        otpCode = mOtp ? mOtp[1] : '';
        return otpCode;
      },
      {
        timeout: 25_000,
        intervals: [1000, 1500, 2000],
        message: `Không tìm thấy email OTP MFA cho ${email} trong Mailpit (${E2E_CONFIG.mailpitUrl})`
      }
    )
    .toMatch(/^\d{6}$/);

  const verifyRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/auth/verify-otp`, {
    data: {
      email,
      otp: otpCode,
      otpType: 'LOGIN_MFA'
    }
  });
  expect(
    verifyRes.ok(),
    `POST /api/v1/auth/verify-otp (LOGIN_MFA) thất bại HTTP ${verifyRes.status()}: ${await verifyRes.text()}`
  ).toBeTruthy();

  const verifyData = unwrapApiData(await verifyRes.json());
  expect(verifyData?.accessToken, 'Verify MFA response không có accessToken').toBeTruthy();

  return {
    accessToken: verifyData.accessToken,
    refreshToken: verifyData.refreshToken || '',
    user: {
      userId: verifyData.userId,
      email,
      status: verifyData.status,
      roles: verifyData.roles
    }
  };
}
