import { request as playwrightRequest } from '@playwright/test';
import {
  ACCOUNTS,
  GATEWAY_URL,
  ensureAccountExists,
  gatewayApi,
} from './helpers/auth.js';

export default async function globalSetup() {
  const baseURL = process.env.BASE_URL || 'http://localhost:5173';
  const skipWebCheck = process.env.E2E_SKIP_WEB_CHECK === '1';
  const shouldEnsureAccounts = process.env.E2E_ENSURE_ACCOUNTS !== '0';

  const apiContext = await playwrightRequest.newContext({ timeout: 15_000 });
  try {
    // 1. Kiểm tra Gateway + course-service
    const catRes = await apiContext.get(`${GATEWAY_URL}/api/v1/categories`).catch((err) => {
      throw new Error(
        `[global-setup] Không kết nối được API Gateway / course-service tại ${GATEWAY_URL} (${err.message}).\n` +
          `Hãy khởi động hệ thống bằng: start-services-ka.bat`
      );
    });
    if (!catRes.ok()) {
      throw new Error(
        `[global-setup] GET ${GATEWAY_URL}/api/v1/categories trả HTTP ${catRes.status()}.\n` +
          `Hãy kiểm tra course-service (:8082) và lms-api-gateway (:8080).`
      );
    }

    // 2. Kiểm tra community-service
    const commRes = await apiContext.get(`${GATEWAY_URL}/api/v1/community/ping`).catch((err) => {
      throw new Error(
        `[global-setup] Không kết nối được community-service qua Gateway (${err.message}).\n` +
          `Hãy kiểm tra start-services-ka.bat đã bật community-service (:8085) chưa.`
      );
    });
    if (!commRes.ok()) {
      throw new Error(
        `[global-setup] GET ${GATEWAY_URL}/api/v1/community/ping trả HTTP ${commRes.status()}.\n` +
          `Hãy kiểm tra community-service (:8085).`
      );
    }

    // 3. Warm-up & kiểm tra Web frontend
    if (!skipWebCheck) {
      const webRes = await apiContext.get(`${baseURL}/`).catch((err) => {
        throw new Error(
          `[global-setup] Không kết nối được brainzone-web tại ${baseURL} (${err.message}).\n` +
            `Hãy bật Vite dev server (start-services-ka.bat) hoặc đặt E2E_SKIP_WEB_CHECK=1 nếu chỉ chạy api-ka.`
        );
      });
      if (!webRes.ok()) {
        throw new Error(`[global-setup] GET ${baseURL}/ trả HTTP ${webRes.status()}.`);
      }
    }

    // 4. Đảm bảo đủ 4 tài khoản chuẩn
    if (shouldEnsureAccounts) {
      for (const account of Object.values(ACCOUNTS)) {
        await ensureAccountExists(apiContext, account);
      }
      console.log('[global-setup] Đã xác nhận đủ 4 tài khoản E2E (admin, instructor, student1, student2).');
    }

    // 5. Cảnh báo nếu DB chưa có khóa học PUBLISHED mẫu
    const coursesRes = await gatewayApi(apiContext, null, 'GET', '/api/v1/courses?page=0&size=5');
    const publishedCount = (coursesRes.data?.content || []).length;
    if (publishedCount === 0) {
      console.warn(
        '[global-setup][WARN] Chưa có khóa học PUBLISHED nào trong course_db. ' +
          'Một số test discovery/community sẽ cần chạy: python seed_courses.py'
      );
    } else {
      console.log(`[global-setup] Preflight OK — phát hiện >= ${publishedCount} khóa học PUBLISHED.`);
    }
  } finally {
    await apiContext.dispose();
  }
}
