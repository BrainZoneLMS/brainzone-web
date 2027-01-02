import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class AdminConsolePage {
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await gotoReady(this.page, '/admin-console');
    await expect(this.page.getByRole('tab', { name: /Kiểm duyệt khóa mới/i })).toBeVisible({ timeout: 25_000 });
  }

  async openTab(nameRegex) {
    const tab = this.page.getByRole('tab', { name: nameRegex });
    await tab.scrollIntoViewIfNeeded();
    await expect(tab).toBeVisible({ timeout: 15_000 });
    await tab.click();
  }

  // ---- Tab 1: Kiểm duyệt khóa mới ----
  getNewCourseCard(courseTitle) {
    return this.page.getByTestId('admin-approval-new-card').filter({ hasText: courseTitle }).first();
  }

  async approveNewCourse(courseTitle) {
    await this.openTab(/Kiểm duyệt khóa mới/i);
    const card = this.getNewCourseCard(courseTitle);
    await expect(card).toBeVisible({ timeout: 20_000 });

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/admin\/courses\/[^/]+\/approve$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await card.getByTestId('btn-approve-new-course').click();
    const resp = await respPromise;
    expect(resp.ok(), `POST approve thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(card).toBeHidden({ timeout: 15_000 });
  }

  async rejectNewCourse(courseTitle, reason) {
    await this.openTab(/Kiểm duyệt khóa mới/i);
    const card = this.getNewCourseCard(courseTitle);
    await expect(card).toBeVisible({ timeout: 20_000 });

    await card.getByTestId('btn-reject-new-course').click();
    const modal = this.page.locator('.lms-modal');
    await expect(modal).toBeVisible({ timeout: 10_000 });
    await modal.locator('textarea').fill(reason);

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/admin\/courses\/[^/]+\/reject$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Gửi Từ Chối/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST reject thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(card).toBeHidden({ timeout: 15_000 });
  }

  // ---- Tab 2: Duyệt bản cập nhật (Shadow Draft) ----
  getShadowDraftCard(courseTitle) {
    return this.page.getByTestId('admin-approval-update-card').filter({ hasText: courseTitle }).first();
  }

  async openShadowDraftDiff(courseTitle) {
    await this.openTab(/Duyệt bản cập nhật/i);
    const card = this.getShadowDraftCard(courseTitle);
    await expect(card).toBeVisible({ timeout: 20_000 });

    const diffRespPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'GET' && /\/api\/v1\/admin\/courses\/[^/]+\/shadow-draft\/diff$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await card.getByTestId('btn-open-shadow-diff').click();
    const diffResp = await diffRespPromise;
    expect(diffResp.ok(), `GET shadow-draft/diff thất bại: HTTP ${diffResp.status()}`).toBeTruthy();

    const modal = this.page.locator('.lms-modal');
    await expect(modal.getByRole('heading', { name: /So Sánh Khác Biệt/i })).toBeVisible({ timeout: 15_000 });
    return modal;
  }

  async approveShadowDraftFromDiffModal(courseTitle) {
    const modal = await this.openShadowDraftDiff(courseTitle);
    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/admin\/courses\/[^/]+\/shadow-draft\/approve$/i.test(res.url()),
      { timeout: 20_000 }
    );
    await modal.getByRole('button', { name: /Duyệt & Hợp Nhất Bản Live/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST shadow-draft/approve thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(this.getShadowDraftCard(courseTitle)).toBeHidden({ timeout: 15_000 });
  }

  async rejectShadowDraft(courseTitle, reason) {
    await this.openTab(/Duyệt bản cập nhật/i);
    const card = this.getShadowDraftCard(courseTitle);
    await expect(card).toBeVisible({ timeout: 20_000 });

    await card.getByTestId('btn-reject-shadow-draft').click();
    const modal = this.page.locator('.lms-modal');
    await expect(modal).toBeVisible({ timeout: 10_000 });
    await modal.locator('textarea').fill(reason);

    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/admin\/courses\/[^/]+\/shadow-draft\/reject$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Gửi Từ Chối/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST shadow-draft/reject thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(card).toBeHidden({ timeout: 15_000 });
  }

  // ---- Tab 3: Khóa học vi phạm (Suspend / Unsuspend) ----
  getViolationRow(courseTitle) {
    return this.page.getByTestId('admin-violation-row').filter({ hasText: courseTitle }).first();
  }

  async suspendCourse(courseTitle, reason) {
    await this.openTab(/Khóa học vi phạm/i);
    const row = this.getViolationRow(courseTitle);
    await expect(row).toBeVisible({ timeout: 20_000 });

    await row.getByTestId('btn-suspend-course').click();
    const modal = this.page.locator('.lms-modal');
    await expect(modal).toBeVisible({ timeout: 10_000 });
    await modal.locator('textarea').fill(reason);

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/admin\/courses\/[^/]+\/suspend$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Xác Nhận Chế Tài/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST suspend thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(row.getByText('ĐÃ TẠM ẨN')).toBeVisible({ timeout: 15_000 });
  }

  async unsuspendCourse(courseTitle) {
    await this.openTab(/Khóa học vi phạm/i);
    const row = this.getViolationRow(courseTitle);
    await expect(row).toBeVisible({ timeout: 20_000 });

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/admin\/courses\/[^/]+\/unsuspend$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await row.getByTestId('btn-unsuspend-course').click();
    const resp = await respPromise;
    expect(resp.ok(), `POST unsuspend thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(row.getByText('ĐANG PHÁT HÀNH')).toBeVisible({ timeout: 15_000 });
  }

  // ---- Tab 4: Danh mục & Chủ đề ----
  getCategoryCard(name) {
    return this.page.getByTestId('admin-category-card').filter({ hasText: name }).first();
  }

  async addCategory({ name, slug = '', icon = 'code', desc = 'Danh mục kiểm thử E2E' }) {
    await this.openTab(/Danh mục & Chủ đề/i);
    await this.page.getByTestId('btn-add-category').click();

    const modal = this.page.locator('.lms-modal');
    await expect(modal.getByRole('heading', { name: /Thêm Danh Mục Đào Tạo Mới/i })).toBeVisible({ timeout: 10_000 });

    await modal.getByPlaceholder(/Ví dụ: AI & Machine Learning/i).fill(name);
    if (slug) {
      await modal.getByPlaceholder(/ai-machine-learning/i).fill(slug);
    }
    if (icon) {
      await modal.getByPlaceholder(/neurology, hub, code/i).fill(icon);
    }
    await modal.locator('textarea').fill(desc);

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/admin\/categories$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Lưu Danh Mục/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST admin/categories thất bại: HTTP ${resp.status()}`).toBeTruthy();
    const body = await resp.json();
    const data = body?.data !== undefined ? body.data : body;
    return data?.id || data?.categoryId;
  }

  async editCategory(oldName, { name, desc }) {
    await this.openTab(/Danh mục & Chủ đề/i);
    const card = this.getCategoryCard(oldName);
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByTestId('btn-edit-category').click();

    const modal = this.page.locator('.lms-modal');
    await expect(modal.getByRole('heading', { name: /Chỉnh Sửa Danh Mục Đào Tạo/i })).toBeVisible({ timeout: 10_000 });

    const nameInput = modal.locator('input[type="text"]').first();
    await nameInput.fill(name);
    if (desc !== undefined) {
      await modal.locator('textarea').fill(desc);
    }

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'PUT' && /\/api\/v1\/admin\/categories\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Cập Nhật Thay Đổi/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `PUT admin/categories thất bại: HTTP ${resp.status()}`).toBeTruthy();
  }

  async toggleCategoryVisibility(name) {
    await this.openTab(/Danh mục & Chủ đề/i);
    const card = this.getCategoryCard(name);
    await expect(card).toBeVisible({ timeout: 15_000 });

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'PUT' && /\/api\/v1\/admin\/categories\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await card.getByTestId('btn-toggle-category').click();
    const resp = await respPromise;
    expect(resp.ok(), `PUT toggle category thất bại: HTTP ${resp.status()}`).toBeTruthy();
  }

  async deleteCategory(name, { expectConflict = false } = {}) {
    await this.openTab(/Danh mục & Chủ đề/i);
    const card = this.getCategoryCard(name);
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByTestId('btn-delete-category').click();

    const modal = this.page.locator('.lms-modal');
    await expect(modal.getByRole('heading', { name: /Xác Nhận Xóa Danh Mục/i })).toBeVisible({ timeout: 10_000 });

    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'DELETE' && /\/api\/v1\/admin\/categories\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await modal.getByRole('button', { name: /Xác Nhận Xóa/i }).click();
    const resp = await respPromise;
    if (expectConflict) {
      expect(resp.status(), 'Xóa danh mục đang có khóa học phải bị chặn 409 Conflict').toBe(409);
    } else {
      expect(resp.ok(), `DELETE admin/categories thất bại: HTTP ${resp.status()}`).toBeTruthy();
    }
    return resp.status();
  }
}
