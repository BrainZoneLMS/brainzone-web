import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class CourseDetailPage {
  constructor(page) {
    this.page = page;
    this.freePreviewBtn = page.getByTestId('btn-free-preview');
  }

  async gotoByIdOrSlug(idOrSlug) {
    await gotoReady(this.page, `/course-detail?id=${encodeURIComponent(idOrSlug)}`);
  }

  async expectLoaded(title) {
    await expect(this.page.getByRole('heading', { name: title })).toBeVisible({ timeout: 20_000 });
    await expect(this.page.getByText('[object Object]')).toHaveCount(0);
  }

  async expectThumbnailLoaded() {
    const img = this.page.locator('img[alt]').filter({ hasNotText: /BrainZone/i }).first();
    if (await img.count() === 0) return;
    await expect
      .poll(
        async () =>
          img.evaluate((el) => ({
            complete: el.complete,
            naturalWidth: el.naturalWidth,
            src: el.getAttribute('src') || '',
          })),
        { timeout: 15_000, message: 'Thumbnail khóa học phải tải thành công (naturalWidth > 0)' }
      )
      .toMatchObject({ complete: true });
    const src = await img.getAttribute('src');
    expect(src || '').not.toContain('http://minio:9000');
  }

  async toggleFirstFaq() {
    const faqHeading = this.page.getByRole('heading', { name: /Câu Hỏi Thường Gặp/i });
    await faqHeading.scrollIntoViewIfNeeded();
    const firstFaqBtn = this.page.getByRole('button', {
      name: /Khóa học có yêu cầu kiến thức nền tảng/i,
    });
    await expect(firstFaqBtn).toBeVisible();
    await firstFaqBtn.click();
    await expect(
      this.page.getByText(/Mỗi khóa học đều hiển thị rõ cấp độ và đối tượng phù hợp/i)
    ).toBeVisible();
  }

  async openFreePreview() {
    await expect(this.freePreviewBtn).toBeVisible({ timeout: 15_000 });
    await this.freePreviewBtn.click();
    await expect(this.page).toHaveURL(/\/learn-player\?.*preview=1/, { timeout: 15_000 });
  }
}
