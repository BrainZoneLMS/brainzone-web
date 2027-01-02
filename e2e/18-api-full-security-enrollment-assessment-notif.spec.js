import { test, expect } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  gatewayApi,
  loginViaApi,
} from './helpers/auth.js';

test.describe('@p2 @api-security Ma trận Bảo mật Toàn sàn (Full-Stack 8 Services RBAC, IDOR & Telemetry)', () => {
  let student1Session;
  let student2Session;
  let instructorSession;
  let adminSession;

  test.beforeAll(async ({ request }) => {
    student1Session = await loginViaApi(request, ACCOUNTS.student1);
    student2Session = await loginViaApi(request, ACCOUNTS.student2);
    instructorSession = await loginViaApi(request, ACCOUNTS.instructor);
    adminSession = await loginViaApi(request, ACCOUNTS.admin);
  });

  test('TC-18.1: Guest (không có JWT) bị chặn 401/403 trên tất cả endpoint riêng tư đa-service', async ({ request }) => {
    const protectedEndpoints = [
      { method: 'GET', path: '/api/v1/user/me' },
      { method: 'GET', path: '/api/v1/me/enrollments' },
      { method: 'GET', path: '/api/v1/me/notes' },
      { method: 'GET', path: '/api/v1/notifications' },
      { method: 'GET', path: '/api/v1/admin/users' },
      { method: 'GET', path: '/api/v1/admin/audit-logs' },
      { method: 'GET', path: '/api/v1/instructor/question-banks' },
    ];

    for (const ep of protectedEndpoints) {
      const res = await gatewayApi(request, null, ep.method, ep.path);
      expect(
        [401, 403],
        `Guest gọi ${ep.method} ${ep.path} phải bị chặn 401/403, thực tế HTTP ${res.status}`
      ).toContain(res.status);
    }
  });

  test('TC-18.2: Leo thang đặc quyền (Privilege Escalation) — Student bị chặn 403 trên toàn bộ endpoint Instructor & Admin', async ({
    request,
  }) => {
    const forbiddenForStudent = [
      { method: 'GET', path: '/api/v1/admin/users' },
      { method: 'GET', path: '/api/v1/admin/audit-logs' },
      { method: 'GET', path: '/api/v1/admin/courses/pending' },
      { method: 'GET', path: '/api/v1/instructor/courses' },
      { method: 'GET', path: '/api/v1/instructor/question-banks' },
      { method: 'POST', path: '/api/v1/instructor/question-banks', data: { name: 'Forbidden Bank' } },
    ];

    for (const ep of forbiddenForStudent) {
      const res = await gatewayApi(request, student1Session.accessToken, ep.method, ep.path, ep.data);
      expect(
        [401, 403],
        `Student gọi ${ep.method} ${ep.path} phải bị chặn 403, thực tế HTTP ${res.status}`
      ).toContain(res.status);
    }

    // Instructor cũng không được vào endpoint Admin
    const instAdminUsers = await gatewayApi(request, instructorSession.accessToken, 'GET', '/api/v1/admin/users');
    expect([401, 403]).toContain(instAdminUsers.status);
  });

  test('TC-18.3: Cô lập dữ liệu chéo tài khoản (IDOR) cho Ghi chú & Khóa học không tồn tại trả 404 thật (Zero Mock Course)', async ({
    request,
  }) => {
    // 1. Lấy 1 khóa học & 1 bài học thật
    const coursesRes = await gatewayApi(request, null, 'GET', '/api/v1/courses?page=0&size=5');
    const course = (coursesRes.data?.content || [])[0];
    expect(course).toBeTruthy();
    const detailRes = await gatewayApi(request, null, 'GET', `/api/v1/courses/${course.id}`);
    const lesson = (detailRes.data?.chapters || []).flatMap((c) => c.lessons || [])[0];
    expect(lesson).toBeTruthy();

    // 2. Student1 tạo ghi chú -> Student2 cố PUT & DELETE phải bị chặn 403/404
    const createNote = await gatewayApi(request, student1Session.accessToken, 'POST', '/api/v1/me/notes', {
      courseId: course.id,
      lessonId: lesson.id,
      lessonType: lesson.lessonType || 'VIDEO',
      timestampSeconds: (lesson.lessonType || 'VIDEO') === 'VIDEO' ? 12 : null,
      content: 'E2E Security IDOR Note',
    });
    expect([200, 201]).toContain(createNote.status);
    const noteId = createNote.data?.id;
    expect(noteId).toBeTruthy();

    try {
      const idorPut = await gatewayApi(request, student2Session.accessToken, 'PUT', `/api/v1/me/notes/${noteId}`, {
        content: 'Hacked by student2',
      });
      expect([403, 404]).toContain(idorPut.status);

      const idorDel = await gatewayApi(request, student2Session.accessToken, 'DELETE', `/api/v1/me/notes/${noteId}`);
      expect([403, 404]).toContain(idorDel.status);
    } finally {
      await gatewayApi(request, student1Session.accessToken, 'DELETE', `/api/v1/me/notes/${noteId}`);
    }

    // 3. Khóa học UUID ngẫu nhiên không tồn tại phải trả 404 thật (tuyệt đối không trả "Mock Course")
    const fakeId = '00000000-0000-4000-8000-000000000099';
    const fakeRes = await gatewayApi(request, adminSession.accessToken, 'GET', `/api/v1/courses/${fakeId}`);
    expect(fakeRes.status).toBe(404);
  });

  test('TC-18.4: Xác nhận toàn bộ 7/7 Microservices đang UP trên /actuator/services-summary', async ({ request }) => {
    const res = await request.get(`${GATEWAY_URL}/actuator/services-summary`);
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    const upKeys = (json.services || []).filter((s) => s.status === 'UP').map((s) => s.serviceKey);
    expect(upKeys).toEqual(
      expect.arrayContaining([
        'auth-service',
        'course-service',
        'enrollment-service',
        'assessment-service',
        'community-service',
        'notification-service',
        'recommendation-service',
      ])
    );
  });
});
