import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class InstructorStudioPage {
  constructor(page) {
    this.page = page;
    this.tablist = page.getByRole('tablist', { name: /Điều hướng Studio/i });
  }

  async goto() {
    await gotoReady(this.page, '/instructor-studio');
    await expect(this.page.getByRole('tab', { name: /Quản lý khóa học/i })).toBeVisible({ timeout: 25_000 });
    await expect(this.tablist).toBeVisible({ timeout: 15_000 });
  }

  async openTab(nameRegex) {
    const tabBtn = this.page.getByRole('tab', { name: nameRegex });
    await tabBtn.scrollIntoViewIfNeeded();
    await expect(tabBtn).toBeEnabled({ timeout: 10_000 });
    await tabBtn.click();
    await expect(this.page.getByText(/Đã xảy ra sự cố hiển thị/i)).toHaveCount(0);
  }

  async selectCourseByTitle(courseTitle) {
    await this.openTab(/Quản lý khóa học/i);
    const row = this.page.locator('main table tbody tr', { hasText: courseTitle }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await row.getByRole('button', { name: /Mở đề cương/i }).click();
    await expect(this.page.getByRole('heading', { name: /Cấu Trúc Đề Cương/i })).toBeVisible({ timeout: 15_000 });
  }

  async openCreateCourseModal() {
    await this.openTab(/Quản lý khóa học/i);
    await this.page.getByRole('button', { name: /Tạo khóa học/i }).first().click();
    await expect(this.page.locator('#new-course-modal-title')).toBeVisible({ timeout: 10_000 });
  }

  async fillAndSubmitNewCourse({
    title,
    categoryId,
    level = 'BEGINNER',
    thumbnail = 'https://picsum.photos/800/450?random=21',
    description,
    price = 0,
    whatYouWillLearn = '',
    skillsAcquired = '',
    toolsLearned = '',
  }) {
    await this.page.locator('#course-title-input').fill(title);
    if (categoryId) {
      await this.page.locator('#course-category-select').selectOption(String(categoryId));
    }
    await this.page.locator('#course-level-select').selectOption(level);
    await this.page.locator('#course-thumbnail-input').fill(thumbnail);
    await this.page.locator('#course-description-input').fill(description);
    await this.page.locator('#course-price-input').fill(String(price));

    if (whatYouWillLearn) {
      await this.page.locator('#course-learn-input').fill(whatYouWillLearn);
    }
    if (skillsAcquired) {
      await this.page.locator('#course-skills-input').fill(skillsAcquired);
    }
    if (toolsLearned) {
      await this.page.locator('#course-tools-input').fill(toolsLearned);
    }

    const createRespPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/courses$/i.test(res.url()),
      { timeout: 20_000 }
    );

    await this.page.getByRole('button', { name: /Lưu nháp và soạn đề cương/i }).click();
    const createResp = await createRespPromise;
    expect(createResp.ok(), `POST /api/v1/instructor/courses thất bại: HTTP ${createResp.status()}`).toBeTruthy();

    const json = await createResp.json();
    const data = json?.data !== undefined ? json.data : json;
    const courseId = data?.id || data?.courseId;
    expect(courseId, 'Response tạo khóa học phải có courseId').toBeTruthy();

    await expect(this.page.locator('#new-course-modal-title')).toBeHidden({ timeout: 10_000 });
    return courseId;
  }

  async addModule(title) {
    const addBtn = this.page.getByRole('button', { name: /Thêm Module/i }).first();
    await expect(addBtn).toBeEnabled({ timeout: 10_000 });
    await addBtn.click();

    const input = this.page.getByPlaceholder(/Ví dụ: Bảo mật & Phân quyền Microservices/i);
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill(title);

    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/courses\/[^/]+\/chapters$/i.test(res.url()),
      { timeout: 15_000 }
    );

    await this.page.getByRole('button', { name: /Lưu Module/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `POST chapters thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(this.page.getByRole('heading', { name: title })).toBeVisible({ timeout: 10_000 });
    return resp.json();
  }

  async editModuleTitle(oldTitle, newTitle) {
    const moduleCard = this.page.getByRole('heading', { name: oldTitle }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
    await moduleCard.locator('button[title="Chỉnh sửa tên Module"]').click();

    const input = this.page.getByPlaceholder(/Ví dụ: Bảo mật & Phân quyền Microservices/i);
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill(newTitle);

    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'PUT' &&
        /\/api\/v1\/instructor\/chapters\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await this.page.getByRole('button', { name: /Lưu Module/i }).click();
    const resp = await respPromise;
    expect(resp.ok(), `PUT chapters thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(this.page.getByRole('heading', { name: newTitle })).toBeVisible({ timeout: 10_000 });
  }

  async moveModuleDown(moduleTitle) {
    const moduleCard = this.page.getByRole('heading', { name: moduleTitle }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'PUT' &&
        /\/api\/v1\/instructor\/courses\/[^/]+\/chapters\/reorder$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await moduleCard.locator('button[title="Di chuyển xuống dưới"]').click();
    const resp = await respPromise;
    expect(resp.ok(), `PUT chapters/reorder thất bại: HTTP ${resp.status()}`).toBeTruthy();
  }

  async addLessonToModule(moduleTitle, { title, type = 'video', videoUrl = '', freePreview = false }) {
    const moduleCard = this.page.getByRole('heading', { name: moduleTitle }).locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
    await moduleCard.getByRole('button', { name: /Bài học/i }).first().click();

    const titleInput = this.page.getByPlaceholder(/Ví dụ: 3\.4 Idempotency Key/i);
    await expect(titleInput).toBeVisible({ timeout: 10_000 });
    await titleInput.fill(title);

    const typeSelect = this.page.locator('form select').filter({ hasText: /Video bài giảng/i }).first();
    await typeSelect.selectOption(type);

    if (type === 'video' && videoUrl) {
      await this.page.getByPlaceholder(/https:\/\/www\.youtube\.com\/watch\?v=/i).fill(videoUrl);
    }

    const previewCheckbox = this.page.getByLabel(/Cho phép học thử miễn phí/i);
    if (freePreview) {
      await previewCheckbox.check();
    } else {
      await previewCheckbox.uncheck();
    }

    const createLessonRespPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/chapters\/[^/]+\/lessons$/i.test(res.url()),
      { timeout: 15_000 }
    );

    await this.page.getByRole('button', { name: /Lưu Bài Học/i }).click();
    const resp = await createLessonRespPromise;
    expect(resp.ok(), `POST lessons thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(this.page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
    return resp.json();
  }

  async selectMediaLesson(lessonTitle) {
    await this.openTab(/Video & tài liệu/i);
    const lessonBtn = this.page.getByRole('button', { name: new RegExp(lessonTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first();
    await expect(lessonBtn).toBeVisible({ timeout: 15_000 });
    await lessonBtn.click();
  }

  async uploadVideoFile(filePath) {
    await this.page.getByRole('button', { name: /Tải lên trực tiếp/i }).click();
    const confirmPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/lessons\/[^/]+\/video\/confirm$/i.test(res.url()),
      { timeout: 60_000 }
    );
    await this.page.getByTestId('media-video-file-input').setInputFiles(filePath);
    const confirmResp = await confirmPromise;
    expect(confirmResp.ok(), `POST video/confirm thất bại: HTTP ${confirmResp.status()}`).toBeTruthy();
    await expect(this.page.getByText(/Sẵn sàng phát/i).first()).toBeVisible({ timeout: 15_000 });
  }

  async uploadAttachmentFile(filePath, expectedFileName) {
    const createAttPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/lessons\/[^/]+\/attachments$/i.test(res.url()),
      { timeout: 30_000 }
    );
    await this.page.getByTestId('media-attachment-file-input').setInputFiles(filePath);
    const createAttResp = await createAttPromise;
    expect(createAttResp.ok(), `POST attachments thất bại: HTTP ${createAttResp.status()}`).toBeTruthy();
    if (expectedFileName) {
      await expect(this.page.getByText(expectedFileName).first()).toBeVisible({ timeout: 15_000 });
    }
  }

  async deleteAttachmentByName(fileName) {
    const row = this.page.locator('div', { hasText: fileName }).filter({ has: this.page.locator('button[title="Xóa"]') }).last();
    const delPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'DELETE' &&
        /\/api\/v1\/instructor\/attachments\/[^/]+$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await row.locator('button[title="Xóa"]').click();
    const resp = await delPromise;
    expect(resp.ok(), `DELETE attachment thất bại: HTTP ${resp.status()}`).toBeTruthy();
    await expect(this.page.getByText(fileName)).toHaveCount(0);
  }

  async openSubmitReviewAndConfirm(summary) {
    await this.page.getByRole('button', { name: /Gửi duyệt/i }).first().click();
    await expect(this.page.getByRole('heading', { name: /Nộp Kiểm Duyệt Khóa Học/i })).toBeVisible({ timeout: 10_000 });

    if (summary) {
      await this.page.getByPlaceholder(/Ví dụ: Đã hoàn thiện đề cương/i).fill(summary);
    }

    const submitPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        /\/api\/v1\/instructor\/courses\/[^/]+\/submit-review$/i.test(res.url()),
      { timeout: 20_000 }
    );
    await this.page.getByRole('button', { name: /Xác nhận nộp duyệt/i }).click();
    const submitResp = await submitPromise;
    expect(submitResp.ok(), `POST submit-review thất bại: HTTP ${submitResp.status()}`).toBeTruthy();
    await expect(this.page.getByText(/Đang Chờ Duyệt/i).first()).toBeVisible({ timeout: 15_000 });
  }
}
