import { test, expect } from '@playwright/test';
import { E2E_CONFIG } from '../utils/env.js';
import { authHeaders, loginViaApi, seedBrowserSession, unwrapApiData } from '../utils/api.js';

test.describe('Flow 2 [Repeatable]: Single Active Stream (Redis Mutex 409 Conflict)', () => {
  test('Chặn xem song song 2 chiều trên 2 thiết bị (409) và cho phép giành lại phiên hợp lệ', async ({
    browser,
    request
  }) => {
    const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);
    const deviceA = `e2e-device-A-${Date.now()}`;
    const deviceB = `e2e-device-B-${Date.now()}`;

    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    try {
      const pageA = await contextA.newPage();
      const pageB = await contextB.newPage();

      await seedBrowserSession(pageA, session, deviceA);
      await seedBrowserSession(pageB, session, deviceB);

      const learnUrl = `/learn-player?courseId=${E2E_CONFIG.courseId}`;
      let sessionA;
      let sessionB;
      let lessonId;

      await test.step('Thiết bị A mở /learn-player và chiếm khóa Redis playback-session (200)', async () => {
        const sessionAPromise = pageA.waitForResponse(
          (res) => res.url().includes('/playback-session') && res.request().method() === 'POST' && res.status() === 200
        );
        await pageA.goto(learnUrl, { waitUntil: 'domcontentloaded' });
        const resA = await sessionAPromise;
        sessionA = unwrapApiData(await resA.json());
        lessonId = sessionA?.lessonId;

        expect(sessionA?.sessionId, 'Session A phải có sessionId').toBeTruthy();
        expect(lessonId, 'Session A phải có lessonId').toBeTruthy();
      });

      await test.step('Thiết bị B mở cùng bài học với deviceId khác và chiếm quyền phát (200)', async () => {
        const sessionBPromise = pageB.waitForResponse(
          (res) => res.url().includes('/playback-session') && res.request().method() === 'POST' && res.status() === 200
        );
        await pageB.goto(learnUrl, { waitUntil: 'domcontentloaded' });
        const resB = await sessionBPromise;
        sessionB = unwrapApiData(await resB.json());

        expect(sessionB?.sessionId, 'Session B phải có sessionId mới').toBeTruthy();
        expect(sessionB.sessionId).not.toBe(sessionA.sessionId);
      });

      await test.step('Heartbeat từ Thiết bị A bị chặn HTTP 409 (STREAM_TAKEN_OVER), Thiết bị B vẫn 200', async () => {
        const hbARes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/heartbeat`, {
          headers: authHeaders(session.accessToken),
          data: {
            sessionId: sessionA.sessionId,
            deviceId: deviceA,
            currentPositionSeconds: 15,
            durationSeconds: 300
          }
        });
        expect(hbARes.status(), 'Thiết bị A đã mất khóa Redis phải nhận HTTP 409').toBe(409);

        const hbBRes = await request.post(`${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/heartbeat`, {
          headers: authHeaders(session.accessToken),
          data: {
            sessionId: sessionB.sessionId,
            deviceId: deviceB,
            currentPositionSeconds: 20,
            durationSeconds: 300
          }
        });
        expect(hbBRes.status(), 'Thiết bị B đang giữ khóa Redis phải nhận HTTP 200').toBe(200);
      });

      await test.step('Thiết bị A giành lại phiên (playback-session 200) -> Thiết bị B lập tức bị chặn 409 (2 chiều)', async () => {
        const reclaimRes = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/playback-session`,
          {
            headers: authHeaders(session.accessToken),
            data: { deviceId: deviceA }
          }
        );
        expect(reclaimRes.status()).toBe(200);
        const reclaimedA = unwrapApiData(await reclaimRes.json());
        expect(reclaimedA?.sessionId).toBeTruthy();

        const hbBAfterReclaim = await request.post(
          `${E2E_CONFIG.apiGatewayUrl}/api/v1/lessons/${lessonId}/heartbeat`,
          {
            headers: authHeaders(session.accessToken),
            data: {
              sessionId: sessionB.sessionId,
              deviceId: deviceB,
              currentPositionSeconds: 25,
              durationSeconds: 300
            }
          }
        );
        expect(hbBAfterReclaim.status(), 'Sau khi A giành lại phiên, B phải bị chặn 409').toBe(409);
      });
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });
});
