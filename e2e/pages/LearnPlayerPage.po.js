import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

/**
 * Page Object Model cho LearnPlayerPage (/learn-player)
 * Tập trung các luồng Ka phụ trách: Free Preview, chuyển bài, và Hỏi đáp Q&A.
 */
export class LearnPlayerPage {
  constructor(page) {
    this.page = page;
    this.qaTabButton = page.getByTestId('learn-tab-qa');
    this.qaTitleInput = page.getByTestId('qa-title-input');
    this.qaBodyInput = page.getByTestId('qa-body-input');
    this.qaSubmitButton = page.getByTestId('qa-submit-btn');
    this.qaThreadCards = page.getByTestId('qa-thread-card');
    // Notes tab locators
    this.notesTabButton = page.getByTestId('learn-tab-notes');
    this.notesScopeCurrentBtn = page.getByTestId('notes-scope-current');
    this.notesScopeAllBtn = page.getByTestId('notes-scope-all');
    this.notesFilterAllBtn = page.getByTestId('notes-filter-all');
    this.notesFilterVideoBtn = page.getByTestId('notes-filter-video');
    this.notesFilterReadingBtn = page.getByTestId('notes-filter-reading');
    this.noteInput = page.getByTestId('note-input');
    this.noteSubmitButton = page.getByTestId('note-submit-btn');
    this.noteCards = page.getByTestId('note-card');
  }

  async goto(courseId, lessonId, { preview = false } = {}) {
    const params = new URLSearchParams({ courseId });
    if (lessonId) params.set('lessonId', lessonId);
    if (preview) params.set('preview', '1');
    await gotoReady(this.page, `/learn-player?${params.toString()}`);
  }

  async openQaTab() {
    await expect(this.qaTabButton).toBeVisible({ timeout: 20_000 });
    await this.qaTabButton.click();
    await expect(this.qaTitleInput).toBeVisible({ timeout: 10_000 });
  }

  async askQuestion({ title, body }) {
    await this.openQaTab();
    await this.qaTitleInput.fill(title);
    await this.qaBodyInput.fill(body);
    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/lessons\/[^/]+\/qa\/threads/i.test(res.url()),
      { timeout: 15_000 }
    );
    await this.qaSubmitButton.click();
    const res = await respPromise;
    expect(res.ok(), `POST Q&A thread thất bại: HTTP ${res.status()}`).toBeTruthy();
    const json = await res.json().catch(() => null);
    const data = json?.data !== undefined ? json.data : json;
    await expect(this.page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    return data?.id || data?.threadId || null;
  }

  threadCardByText(text) {
    return this.qaThreadCards.filter({ hasText: text }).first();
  }

  async replyToThread(threadText, replyBody) {
    const card = this.threadCardByText(threadText);
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByRole('button', { name: /\+ Trả lời/i }).click();
    await card.getByPlaceholder(/Nhập câu trả lời/i).fill(replyBody);
    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/qa\/threads\/[^/]+\/answers/i.test(res.url()),
      { timeout: 15_000 }
    );
    await card.getByRole('button', { name: /^Gửi$/i }).click();
    const res = await respPromise;
    expect(res.ok(), `POST Q&A answer thất bại: HTTP ${res.status()}`).toBeTruthy();
    await expect(card.getByText(replyBody).first()).toBeVisible({ timeout: 15_000 });
  }

  async openNotesTab() {
    await expect(this.notesTabButton).toBeVisible({ timeout: 20_000 });
    await this.notesTabButton.click();
    await expect(this.noteInput).toBeVisible({ timeout: 10_000 });
  }

  async addNote(content) {
    await this.openNotesTab();
    await this.noteInput.fill(content);
    const respPromise = this.page.waitForResponse(
      (res) => res.request().method() === 'POST' && /\/api\/v1\/me\/notes$/i.test(res.url()),
      { timeout: 15_000 }
    );
    await this.noteSubmitButton.click();
    const res = await respPromise;
    expect(res.ok(), `POST /api/v1/me/notes thất bại: HTTP ${res.status()}`).toBeTruthy();
    const json = await res.json().catch(() => null);
    const data = json?.data !== undefined ? json.data : json;
    await expect(this.noteCards.filter({ hasText: content }).first()).toBeVisible({ timeout: 10_000 });
    return data;
  }

  noteCardByText(text) {
    return this.noteCards.filter({ hasText: text }).first();
  }
}
