import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, getCourseProgress, loginViaApi, unwrapApiData } from '../utils/api.js';

test.describe('Cluster 2 [Enrollment Integrity]: Anti-Cheat Seek Jump & Offline Progress Sync', () => {
  test('Anti-cheat heartbeat không cho nhảy cóc watchedSeconds & Offline Sync giữ Monotonic Guard', async ({
    request
  }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const headers = authHeaders(session.accessToken);

    const progressBefore = await getCourseProgress(request, session.accessToken, E2E_CONFIG.courseId);
    const lessons = progressBefore?.lessons || [];
    expect(lessons.length, 'Khóa học phải có ít nhất 1 bài học').toBeGreaterThan(0);

    const targetLesson = lessons[0];
    const lessonId = targetLesson.lessonId || targetLesson.id;
    const watchedBefore = Number(targetLesson.watchedSeconds ?? 0);
    const deviceId = `e2e-anticheat-${Date.now()}`;

    await test.step('Anti-cheat: Gửi heartbeat nhảy cóc lớn (seek jump) không làm tăng gian lận watchedSeconds', async () => {
      const psRes = await request.post(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/playback-session`,
        {
          headers,
          data: { deviceId }
        }
      );
      expect(psRes.status()).toBe(200);
      const psData = unwrapApiData(await psRes.json());
      expect(psData?.sessionId).toBeTruthy();

      // Gửi nhịp bình thường rồi nhảy cóc +5000 giây
      const hbNormalRes = await request.post(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/heartbeat`,
        {
          headers,
          data: {
            sessionId: psData.sessionId,
            deviceId,
            currentPositionSeconds: 10,
            durationSeconds: 600
          }
        }
      );
      expect(hbNormalRes.status()).toBe(200);

      const hbJumpRes = await request.post(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/heartbeat`,
        {
          headers,
          data: {
            sessionId: psData.sessionId,
            deviceId,
            currentPositionSeconds: 590,
            durationSeconds: 600
          }
        }
      );
      expect(hbJumpRes.status()).toBe(200);

      const progressAfterJump = await getCourseProgress(request, session.accessToken, E2E_CONFIG.courseId);
      const updatedLesson = (progressAfterJump?.lessons || []).find((l) => (l.lessonId || l.id) === lessonId);
      const watchedAfterJump = Number(updatedLesson?.watchedSeconds ?? 0);

      // Monotonic: không tụt tiến độ và không nhảy vọt 580s chỉ sau 1 nhịp heartbeat
      expect(watchedAfterJump).toBeGreaterThanOrEqual(watchedBefore);
      expect(watchedAfterJump - watchedBefore).toBeLessThan(120);
    });

    await test.step('Offline Sync (POST /api/v1/progress/sync): Hợp lệ trả 200 & giữ Monotonic Guard', async () => {
      const syncRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/progress/sync`, {
        headers,
        data: {
          courseId: E2E_CONFIG.courseId,
          deviceId,
          syncItems: [
            {
              lessonId,
              lessonType: 'VIDEO',
              lastPositionSeconds: 5,
              durationSeconds: 600,
              isCompleted: false,
              clientTimestamp: new Date().toISOString()
            }
          ]
        }
      });
      expect(syncRes.status(), 'POST /api/v1/progress/sync hợp lệ phải trả 200').toBe(200);

      const progressAfterSync = await getCourseProgress(request, session.accessToken, E2E_CONFIG.courseId);
      const syncedLesson = (progressAfterSync?.lessons || []).find((l) => (l.lessonId || l.id) === lessonId);
      expect(Number(syncedLesson?.watchedSeconds ?? 0)).toBeGreaterThanOrEqual(watchedBefore);
    });

    await test.step('Offline Sync Validation: Mảng syncItems rỗng phải bị chặn HTTP 400', async () => {
      const invalidSyncRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/progress/sync`, {
        headers,
        data: {
          courseId: E2E_CONFIG.courseId,
          deviceId,
          syncItems: []
        }
      });
      expect(invalidSyncRes.status(), 'syncItems rỗng phải bị @NotEmpty chặn 400').toBe(400);
    });
  });
});
