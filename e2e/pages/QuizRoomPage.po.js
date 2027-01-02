import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class QuizRoomPage {
  constructor(page) {
    this.page = page;
    this.startQuizBtn = page.getByRole('button', { name: /Bắt đầu làm bài|Làm lại bài thi/i });
    this.submitQuizBtn = page.getByRole('button', { name: /Nộp bài/i });
  }

  async goto(quizId, courseId) {
    const params = new URLSearchParams({ quizId });
    if (courseId) params.set('courseId', courseId);
    await gotoReady(this.page, `/quiz-room?${params.toString()}`);
  }

  async startAttempt() {
    await expect(this.startQuizBtn.first()).toBeVisible({ timeout: 20_000 });
    await this.startQuizBtn.first().click();
  }
}
