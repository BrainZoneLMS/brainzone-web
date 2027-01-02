import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class CoursesPage {
  constructor(page) {
    this.page = page;
    this.searchInput = page.getByTestId('courses-search-input');
    this.courseCards = page.getByTestId('course-card');
    this.levelSelect = page.getByTestId('filter-level-select');
    this.priceSelect = page.getByTestId('filter-price-select');
    this.sortSelect = page.getByTestId('filter-sort-select');
    this.resetBtn = page.getByTestId('btn-reset-filters');
  }

  async goto() {
    await gotoReady(this.page, '/courses');
    await expect(this.searchInput).toBeVisible({ timeout: 20_000 });
  }

  async waitForCoursesResponse(triggerFn) {
    const respPromise = this.page.waitForResponse(
      (res) =>
        res.request().method() === 'GET' &&
        /\/api\/v1\/courses(\?|$)/.test(res.url()) &&
        res.status() === 200,
      { timeout: 15_000 }
    );
    await triggerFn();
    return respPromise;
  }

  async search(keyword) {
    await this.waitForCoursesResponse(async () => {
      await this.searchInput.fill(keyword);
      await this.searchInput.press('Enter');
    });
  }

  async filterByLevel(levelValue) {
    await this.waitForCoursesResponse(async () => {
      await this.levelSelect.selectOption(levelValue);
    });
  }

  async filterByPrice(priceValue) {
    await this.waitForCoursesResponse(async () => {
      await this.priceSelect.selectOption(priceValue);
    });
  }

  async sortBy(sortValue) {
    await this.waitForCoursesResponse(async () => {
      await this.sortSelect.selectOption(sortValue);
    });
  }

  async resetFilters() {
    if (await this.resetBtn.isVisible()) {
      await this.waitForCoursesResponse(async () => {
        await this.resetBtn.click();
      });
    }
  }

  async expectCourseVisible(title) {
    await expect(this.page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
  }

  async expectCourseHidden(title) {
    await expect(this.page.getByText(title)).toHaveCount(0);
  }
}
