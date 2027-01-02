import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.couponInput = page.getByPlaceholder(/VD: BRAINZONE10/i);
    this.applyCouponBtn = page.getByRole('button', { name: /^Áp dụng$/i });
    this.confirmPaymentBtn = page.getByRole('button', { name: /Xác nhận thanh toán/i });
    this.fillTestCardBtn = page.getByRole('button', { name: /Điền thẻ test nhanh/i });
  }

  async goto(courseId) {
    await gotoReady(this.page, `/checkout?courseId=${courseId}`);
  }

  async applyCoupon(code) {
    await this.couponInput.fill(code);
    await this.applyCouponBtn.click();
  }

  async selectMethod(labelRegex) {
    await this.page.getByRole('button', { name: labelRegex }).click();
  }

  async confirmPaymentAndExpectReceipt() {
    await this.confirmPaymentBtn.click();
    await expect(this.page.getByText(/Thanh toán & kích hoạt thành công/i)).toBeVisible({ timeout: 20_000 });
  }
}
