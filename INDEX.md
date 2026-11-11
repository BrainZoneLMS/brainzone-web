# ⚡ BẢNG TRA CỨU NHANH HỆ THỐNG — BRAINZONE LMS (INDEX)

> **Mục đích**: Tóm tắt siêu gọn gàng toàn bộ cấu trúc dự án, bảng định tuyến trang, ma trận API Microservices, và cheat sheet cho 8 Card Components để lập trình viên tra cứu trong vòng 30 giây mà không cần đọc hết tài liệu dài.

---

## 🚀 1. LỆNH NHANH (CLI CHEAT SHEET)

```bash
cd brainzone-web   # Di chuyển vào thư mục dự án
npm install        # Cài đặt thư viện khi mới kéo code về
npm run dev        # Chạy máy chủ Local tại: http://localhost:5173
npm run build      # Biên dịch kiểm tra lỗi và đóng gói sản phẩm (/dist)
npm run preview    # Xem trước bản đóng gói
```

* **Tài khoản Demo (Xem mẫu giao diện)**: `demo@demo.com` / `demo.demo` (cấu hình tại [`.env`](./.env))
* **Tài khoản thường**: Bất kỳ email/pass nào khác $\rightarrow$ Gọi API backend thật.

---

## 🗺️ 2. BẢN ĐỒ ĐỊNH TUYẾN TRANG (PAGE ROUTES)

| URL / Tuyến Đường | File Trang (Page Component) | Quyền Hạn (Roles) | Mô Tả |
| :--- | :--- | :---: | :--- |
| `/` | [`HomePage.jsx`](./src/pages/common/HomePage.jsx) | Public | Trang chủ, banner tìm kiếm, danh mục khóa học, giảng viên |
| `/course-detail` | [`CourseDetailPage.jsx`](./src/pages/common/CourseDetailPage.jsx) | Public | Xem chi tiết khóa học, đề cương học thử, nhận xét học viên |
| `/certificate-verify` | [`CertificateVerifyPage.jsx`](./src/pages/common/CertificateVerifyPage.jsx) | Public | Cổng kiểm tra tính hợp lệ chữ ký mật mã Ed25519 |
| `/login` | [`LoginPage.jsx`](./src/pages/common/LoginPage.jsx) | Khách | Đăng nhập (Fix cứng vị trí mascot video bên phải) |
| `/register` | [`RegisterPage.jsx`](./src/pages/common/RegisterPage.jsx) | Khách | Đăng ký tài khoản học viên mới |
| `/forgot-password` | [`ForgotPasswordPage.jsx`](./src/pages/common/ForgotPasswordPage.jsx) | Khách | Yêu cầu khôi phục mật khẩu qua email |
| `/student-dashboard` | [`StudentDashboardPage.jsx`](./src/pages/user/StudentDashboardPage.jsx) | `ROLE_STUDENT` | Góc học tập: Khóa học của tôi, kho chứng chỉ, ghi chú |
| `/learn-player` | [`LearnPlayerPage.jsx`](./src/pages/user/LearnPlayerPage.jsx) | `ROLE_STUDENT` | Phòng phát video bài giảng VOD, đề cương, ghi chú mốc video |
| `/quiz-room` | [`QuizRoomPage.jsx`](./src/pages/user/QuizRoomPage.jsx) | `ROLE_STUDENT` | Phòng thi trắc nghiệm bấm giờ lấy chứng chỉ |
| `/instructor-studio` | [`InstructorStudioPage.jsx`](./src/pages/instructor/InstructorStudioPage.jsx) | `ROLE_INSTRUCTOR` | Quản lý giáo án, video bài giảng, chế độ Shadow Draft v1.3 |
| `/admin-console` | [`AdminConsolePage.jsx`](./src/pages/admin/AdminConsolePage.jsx) | `ROLE_ADMIN` | Quản lý người dùng, phân quyền RBAC, kiểm toán Audit Logs |

---

## 🔌 3. MA TRẬN API MICROSERVICES (API HOOKING MATRIX)

Cần gắn API nào $\rightarrow$ Mở đúng file dịch vụ tương ứng dưới đây:

| Nghiệp Vụ | Cổng Mặc Định | Method & Endpoint | File Xử Lý (Service) | Hook React |
| :--- | :---: | :--- | :--- | :--- |
| **Đăng ký tài khoản** | `:8081` | `POST /api/v1/auth/register` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuth().register` |
| **Đăng nhập** | `:8081` | `POST /api/v1/auth/login` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuth().login` |
| **Làm mới Token (Rotation)**| `:8081` | `POST /api/v1/auth/refresh-token` | [`src/api/axiosClientApi.js`](./src/api/axiosClientApi.js) | Tự động khi HTTP 401 |
| **Đổi mật khẩu** | `:8081` | `POST /api/v1/auth/change-password` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuth().changePassword` |
| **Lấy hồ sơ cá nhân** | `:8081` | `GET /api/v1/user/me` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuth().fetchMe` |
| **Cập nhật hồ sơ** | `:8081` | `PATCH /api/v1/user/me` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuth().updateProfile` |
| **Quản trị người dùng** | `:8081` | `GET /api/v1/admin/users` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAdminUsers()` |
| **Nhật ký kiểm toán** | `:8081` | `GET /api/v1/admin/audit-logs` | [`src/api/auth-service.js`](./src/api/auth-service.js) | `useAuditLogs()` |
| **Danh mục khóa học** | `:8082` | `GET /api/v1/courses` | [`src/api/course-service.js`](./src/api/course-service.js) | `useCourses()` |
| **Chi tiết & Đề cương** | `:8082` | `GET /api/v1/courses/:id` | [`src/api/course-service.js`](./src/api/course-service.js) | `useCourses()` |
| **Khóa học đã đăng ký**| `:8083` | `GET /api/v1/enrollments/me` | [`src/api/enrollment-service.js`](./src/api/enrollment-service.js) | `useEnrollment()` |
| **Ghi danh khóa học** | `:8083` | `POST /api/v1/enrollments` | [`src/api/enrollment-service.js`](./src/api/enrollment-service.js) | `useEnrollment().enrollCourse` |
| **Bài thi trắc nghiệm** | `:8084` | `GET /api/v1/quizzes/:courseId` | [`src/api/assessment-service.js`](./src/api/assessment-service.js) | `useAssessment()` |
| **Thẩm định chứng chỉ** | `:8084` | `GET /api/v1/certificates/:code` | [`src/api/assessment-service.js`](./src/api/assessment-service.js) | `assessmentService.verifyCert` |
| **Trung tâm thông báo** | `:8085` | `GET /api/v1/notifications` | [`src/api/notification-service.js`](./src/api/notification-service.js) | `useNotifications()` |

---

## 🧩 4. CHEAT SHEET 8 DYNAMIC CARD COMPONENTS

Tất cả component import từ: `import { ... } from '../../components/cards';`

### 1. `CourseCard`
* **File**: [`src/components/cards/CourseCard.jsx`](./src/components/cards/CourseCard.jsx)
* **Props**: `<CourseCard course={obj} isFavorite={bool} onFavoriteToggle={fn} onSelect={fn} />`
* **JSON mẫu**:
  ```json
  { "id": "1", "title": "Microservices Chịu Tải Cao", "category": "ARCHITECTURE", "difficulty": "ADV", "thumbnail": "...", "instructor": "TS. Nguyễn Hoàng Nam", "durationHours": 48, "rating": 4.9, "reviewsCount": 1420, "price": 2490000 }
  ```

### 2. `EnrolledCourseCard`
* **File**: [`src/components/cards/EnrolledCourseCard.jsx`](./src/components/cards/EnrolledCourseCard.jsx)
* **Props**: `<EnrolledCourseCard course={obj} onContinue={fn} onViewProgress={fn} onViewCertificate={fn} onDownloadPdf={fn} />`
* **JSON mẫu**:
  ```json
  { "id": "c1", "title": "Microservices Chịu Tải Cao", "instructor": "TS. Nguyễn Hoàng Nam", "progress": 65, "hoursStudied": "31h / 48h", "nextLesson": "3.2 Saga Orchestration", "status": "in_progress", "badge": "ĐANG HỌC DỞ", "certCode": null }
  ```

### 3. `ReviewCard`
* **File**: [`src/components/cards/ReviewCard.jsx`](./src/components/cards/ReviewCard.jsx)
* **Props**: `<ReviewCard review={obj} onEdit={fn} onDelete={fn} onHelpful={fn} />`
* **JSON mẫu**:
  ```json
  { "id": "r1", "author": "Trần Tuấn Kiệt", "role": "Tech Lead @ VNPAY", "rating": 5, "comment": "Khóa học rất sát thực tế.", "date": "08/09/2026", "isOwn": true, "helpfulCount": 12 }
  ```

### 4. `InstructorCard`
* **File**: [`src/components/cards/InstructorCard.jsx`](./src/components/cards/InstructorCard.jsx)
* **Props**: `<InstructorCard instructor={obj} variant="grid" | "banner" | "compact" onClick={fn} />`
* **JSON mẫu**:
  ```json
  { "name": "TS. Nguyễn Hoàng Nam", "title": "Kiến trúc sư trưởng", "badge": "CHỦ NHIỆM BỘ MÔN", "bio": "15 năm kinh nghiệm Fintech 50,000+ TPS.", "avatar": "..." }
  ```

### 5. `StatCard`
* **File**: [`src/components/cards/StatCard.jsx`](./src/components/cards/StatCard.jsx)
* **Props**: `<StatCard title="Streak liên tục" value="12 ngày" icon="local_fire_department" iconColor="text-[#E5382E]" trend={{ direction: 'up', percent: 12 }} />`

### 6. `CurriculumItem`
* **File**: [`src/components/cards/CurriculumItem.jsx`](./src/components/cards/CurriculumItem.jsx)
* **Props**: `<CurriculumItem lesson={obj} isActive={bool} isLocked={bool} onSelect={fn} onPreview={fn} onLockedClick={fn} />`
* **JSON mẫu**:
  ```json
  { "id": "3.2", "title": "3.2 Kiến Trúc Microservices", "duration": "28:45", "type": "video", "isPreview": true, "isCompleted": false, "isLocked": false }
  ```

### 7. `CertificateCard`
* **File**: [`src/components/cards/CertificateCard.jsx`](./src/components/cards/CertificateCard.jsx)
* **Props**: `<CertificateCard certificate={obj} onPreview={fn} onDownloadPdf={fn} onViewRequirements={fn} />`
* **JSON mẫu**:
  ```json
  { "certCode": "LMS-CERT-2026-8821", "courseTitle": "Distributed Tracing Specialist", "issuedDate": "18/09/2026", "status": "verified", "score": 92, "signature": "4f8a92bc..." }
  ```

### 8. `NotificationCard`
* **File**: [`src/components/cards/NotificationCard.jsx`](./src/components/cards/NotificationCard.jsx)
* **Props**: `<NotificationCard notification={obj} onMarkRead={fn} onAction={fn} />`
* **JSON mẫu**:
  ```json
  { "id": "n1", "title": "Cập nhật bài giảng", "content": "Bài 3.2 vừa có video HD mới.", "time": "10 phút trước", "isRead": false, "type": "course" }
  ```

---

## 🔒 5. QUY TẮC CỐT LÕI CẦN NHỚ KHI VIẾT TIẾP CODE

1. **Vị trí cố định (Sticky / Fixed)**:
   * Header & Sidebar trong `StudentDashboardPage` và `InstructorStudioPage` là **cố định 100%**. Khi cuộn trang, chỉ có vùng `<main id="appMain">` cuộn nội dung.
   * Side panel "Đề Cương Bài Giảng" trong `LearnPlayerPage` và khối "Học Phí Trọn Gói" trong `CourseDetailPage` đều dùng `sticky top-24` (được bảo vệ bằng `overflow-x: clip !important` trong CSS).
   * Video Mascot tại `LoginPage`, `RegisterPage`, `ForgotPasswordPage` luôn dùng `position: fixed !important`.
2. **Thời lượng bài giảng trên 1 dòng**:
   * Tiêu đề và thời lượng bài học trong `CurriculumItem` và `LearnPlayerPage` bắt buộc dùng `truncate min-w-0` và `shrink-0 whitespace-nowrap ml-auto` để đảm bảo luôn hiển thị trên **1 dòng duy nhất**.
3. **Session & Token Storage**:
   * Luôn truy xuất token qua `tokenStorage` trong [`src/api/axiosClientApi.js`](./src/api/axiosClientApi.js), không tự ý ghi đè tên key trong `localStorage`.

---

<p align="center">
  <b>Tài liệu hướng dẫn chi tiết toàn diện vui lòng đọc tại: <a href="./README.md">README.md</a></b>
</p>
