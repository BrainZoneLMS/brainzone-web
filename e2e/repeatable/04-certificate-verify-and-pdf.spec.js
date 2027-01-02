import { test, expect } from '@playwright/test';
import { E2E_CONFIG, INVALID_CERT_UUID } from '../utils/env.js';

test.describe('Flow 4 [Repeatable]: Certificate Verification & PDF Download', () => {
  test('Tra cứu UUID chứng chỉ thật báo Hợp lệ, mở/thu gọn bản xem trước và tải được PDF gốc', async ({
    page,
    request
  }) => {
    expect(E2E_CONFIG.certUuid, 'Thiếu E2E_CERT_UUID trong .env.e2e').toBeTruthy();

    await test.step('Mở /certificate-verify và tra cứu UUID thật', async () => {
      await page.goto('/certificate-verify', { waitUntil: 'domcontentloaded' });

      const input = page.getByPlaceholder(/Nhập mã chứng chỉ/i);
      await input.fill(E2E_CONFIG.certUuid);

      const verifyResPromise = page.waitForResponse(
        (res) => res.url().includes(`/api/v1/certificates/${E2E_CONFIG.certUuid}`) && res.status() === 200
      );
      await page.getByRole('button', { name: 'Thẩm Định Ngay' }).click();
      await verifyResPromise;
    });

    await test.step('Khẳng định hiển thị trạng thái hợp lệ và nút Xem / Thu Gọn hoạt động (Bug #5)', async () => {
      await expect(page.getByText('CHỨNG CHỈ SỐ HỢP LỆ • ED25519 VERIFIED')).toBeVisible();
      await expect(page.getByText(E2E_CONFIG.certUuid).first()).toBeVisible();

      await page.getByRole('button', { name: 'Xem Bản Chứng Chỉ' }).click();
      await expect(page.getByRole('button', { name: 'Thu Gọn Chứng Chỉ' })).toBeVisible();
      await page.getByRole('button', { name: 'Thu Gọn Chứng Chỉ' }).click();
      await expect(page.getByRole('button', { name: 'Xem Bản Chứng Chỉ' })).toBeVisible();
    });

    await test.step('Xác minh endpoint tải PDF gốc trả về binary %PDF- hợp lệ từ MinIO', async () => {
      const pdfRes = await request.get(
        `${E2E_CONFIG.apiGatewayUrl}/api/v1/certificates/${E2E_CONFIG.certUuid}/download`
      );
      expect(pdfRes.status(), 'GET /certificates/{uuid}/download phải trả HTTP 200').toBe(200);
      expect(pdfRes.headers()['content-type'] || '').toContain('application/pdf');

      const pdfBuffer = await pdfRes.body();
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      expect(pdfBuffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    });
  });

  test('Tra cứu UUID giả báo Không Tìm Thấy Mã Chứng Chỉ Trên Sổ Cái', async ({ page }) => {
    await page.goto('/certificate-verify', { waitUntil: 'domcontentloaded' });

    const input = page.getByPlaceholder(/Nhập mã chứng chỉ/i);
    await input.fill(INVALID_CERT_UUID);
    await page.getByRole('button', { name: 'Thẩm Định Ngay' }).click();

    await expect(page.getByText('Không Tìm Thấy Mã Chứng Chỉ Trên Sổ Cái')).toBeVisible();
  });
});
