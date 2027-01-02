import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { STUDENT_AUTH_FILE } from '../playwright.config.js';
import { E2E_CONFIG } from './utils/env.js';
import { loginViaApi } from './utils/api.js';

setup('Authenticate student via real Auth API and save storageState', async ({ page, request }) => {
  const session = await loginViaApi(request, E2E_CONFIG.studentEmail, E2E_CONFIG.studentPassword);

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ accessToken, refreshToken, user }) => {
      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
      const userJson = JSON.stringify(user);
      localStorage.setItem('currentUser', userJson);
      localStorage.setItem('user_profile', userJson);
      localStorage.setItem('brainzone_device_id', `e2e-primary-${Date.now()}`);
    },
    session
  );

  // Xác minh truy cập được /student-dashboard với phiên thật
  await page.goto('/student-dashboard', { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/student-dashboard/);

  fs.mkdirSync(path.dirname(STUDENT_AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: STUDENT_AUTH_FILE });
});
