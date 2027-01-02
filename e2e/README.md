# BrainZone LMS — Automated E2E Test Suite (Playwright)

Bộ test E2E tự động cho miền **Học tập & Đánh giá** (`enrollment-service :8083`, `assessment-service :8084`, `brainzone-web :5173`), chạy xuyên suốt API Gateway `:8080` và các dịch vụ thật (PostgreSQL, Redis, RabbitMQ, MinIO) — **không mock, không sửa tay DB**.

## 1. Chuẩn bị môi trường
1. Khởi động hạ tầng Docker + các Spring Boot microservices (`lms-api-gateway :8080`, `auth-service :8081`, `course-service :8082`, `enrollment-service :8083`, `assessment-service :8084`).
2. Khởi động Frontend:
   ```bash
   cd D:\BrainZone\brainzone-web
   npm run dev
   ```
3. Tạo file cấu hình `.env.e2e` từ mẫu:
   ```bash
   copy .env.e2e.example .env.e2e
   ```
   Điền `E2E_STUDENT_PASSWORD` (và `E2E_FRESH_STUDENT_*` nếu chạy luồng mới từ 0%).

## 2. Chạy test (tự động chụp ảnh + quay video `.webm` + ghi Trace)
- **Nhóm Repeatable miền Enrollment & Assessment (khuyên dùng hằng ngày / trước khi merge PR):**
  ```bash
  npm run test:e2e:thanh
  ```
- **Nhóm Full Fresh Journey (trên tài khoản học viên mới sạch 0% -> 100%):**
  ```bash
  npm run test:e2e:thanh:fresh
  ```
- **Chạy chế độ giao diện trực quan (Playwright UI Mode):**
  ```bash
  npm run test:e2e:ui
  ```
- **Mở báo cáo HTML (kèm ảnh chụp, video quay màn hình & timeline API):**
  ```bash
  npm run test:e2e:report
  ```
