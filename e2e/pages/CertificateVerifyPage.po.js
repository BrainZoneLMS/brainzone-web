import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class CertificateVerifyPage {
  constructor(page) {
    this.page = page;
    this.codeInput = page.getByPlaceholder(/Nhập mã chứng chỉ/i);
    this.verifyBtn = page.getByRole('button', { name: /Thẩm Định Ngay/i });
  }

  async goto(certCode = '') {
    const url = certCode ? `/certificate-verify?cert=${encodeURIComponent(certCode)}` : '/certificate-verify';
    await gotoReady(this.page, url);
  }

  async verifyCode(code) {
    await this.codeInput.fill(code);
    await this.verifyBtn.click();
  }

  async expectValid() {
    await expect(this.page.getByText(/CHỨNG CHỈ SỐ HỢP LỆ/i)).toBeVisible({ timeout: 15_000 });
  }

  async expectNotFound() {
    await expect(this.page.getByText(/Không Tìm Thấy Mã Chứng Chỉ/i)).toBeVisible({ timeout: 15_000 });
  }
}
