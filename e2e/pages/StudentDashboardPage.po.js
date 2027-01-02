import { expect } from '@playwright/test';
import { gotoReady } from '../helpers/auth.js';

export class StudentDashboardPage {
  constructor(page) {
    this.page = page;
    this.coursesTabBtn = page.getByRole('button', { name: /Khóa học của tôi/i });
    this.certsTabBtn = page.getByRole('button', { name: /Kho chứng chỉ số/i });
    this.notesTabBtn = page.getByRole('button', { name: /Ghi chú tổng hợp/i });
    this.searchInput = page.getByPlaceholder(/Tìm kiếm theo tên khóa học hoặc giảng viên/i);
    this.dashboardNoteCards = page.getByTestId('dashboard-note-card');
  }

  async goto() {
    await gotoReady(this.page, '/student-dashboard');
    await expect(this.page.getByText(/Khóa Học Của Tôi/i).first()).toBeVisible({ timeout: 20_000 });
  }

  async openNotesTab() {
    await this.notesTabBtn.click();
    await expect(this.page.getByText(/Sổ Tay Ghi Chú Cá Nhân/i).first()).toBeVisible({ timeout: 10_000 });
  }

  async openCertificatesTab() {
    await this.certsTabBtn.click();
    await expect(this.page.getByText(/Kho Chứng Chỉ Số Mật Mã/i).first()).toBeVisible({ timeout: 10_000 });
  }

  noteCardByText(text) {
    return this.dashboardNoteCards.filter({ hasText: text }).first();
  }
}
