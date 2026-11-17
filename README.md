# 🎓 BRAINZONE LMS — HỆ THỐNG QUẢN LÝ HỌC TẬP TRỰC TUYẾN CHUYÊN SÂU

> **Tài liệu Kỹ thuật & Hướng dẫn Tích hợp Microservices Frontend**  
> Dự án Frontend xây dựng trên nền tảng **React 19**, **Vite 6** và **Tailwind CSS**, thiết kế theo kiến trúc module hóa linh hoạt, sẵn sàng tích hợp với cụm Microservices backend (Auth, Courses, Enrollment, Assessment, Notification, Community).

---

## 📑 MỤC LỤC

1. [Công nghệ sử dụng, Phiên bản & Cài đặt Local](#1-công-nghệ-sử-dụng-phiên-bản--cài-đặt-local)
   - [1.1 Stack công nghệ & Phiên bản](#11-stack-công-nghệ--phiên-bản)
   - [1.2 Yêu cầu môi trường](#12-yêu-cầu-môi-trường)
   - [1.3 Cài đặt khi clone/pull dự án về](#13-cài-đặt-khi-clonepull-dự-án-về)
   - [1.4 Khởi chạy môi trường Local](#14-khởi-chạy-môi-trường-local)
   - [1.5 Cơ chế Tài khoản Demo vs Gọi API Thật](#15-cơ-chế-tài-khoản-demo-vs-gọi-api-thật)
2. [Cây thư mục & Chức năng từng File / Module](#2-cây-thư-mục--chức-năng-từng-file--module)
   - [2.1 Sơ đồ cây thư mục (Directory Tree)](#21-sơ-đồ-cây-thư-mục-directory-tree)
   - [2.2 Mô tả chi tiết vai trò từng thư mục](#22-mô-tả-chi-tiết-vai-trò-từng-thư-mục)
3. [Hướng dẫn Cấu hình Microservices & Điểm gắn API](#3-hướng-dẫn-cấu-hình-microservices--điểm-gắn-api)
   - [3.1 Cấu hình biến môi trường (.env)](#31-cấu-hình-biến-môi-trường-env)
   - [3.2 Cơ chế Axios Client, Interceptors & Refresh Token Rotation](#32-cơ-chế-axios-client-interceptors--refresh-token-rotation)
   - [3.3 Bảng định tuyến API Microservices & File phụ trách](#33-bảng-định-tuyến-api-microservices--file-phụ-trách)
4. [Đặc tả Chi tiết Các Dynamic Card Components](#4-đặc-tả-chi-tiết-các-dynamic-card-components)
   - [4.1 CourseCard (Thẻ Khóa Học Catalog / Gợi ý)](#41-coursecard-thẻ-khóa-học-catalog--gợi-ý)
   - [4.2 EnrolledCourseCard (Thẻ Khóa Học Đã Ghi Danh)](#42-enrolledcoursecard-thẻ-khóa-học-đã-ghi-danh)
   - [4.3 ReviewCard (Thẻ Đánh Giá & Nhận Xét)](#43-reviewcard-thẻ-đánh-giá--nhận-xét)
   - [4.4 InstructorCard (Thẻ Giảng Viên)](#44-instructorcard-thẻ-giảng-viên)
   - [4.5 StatCard (Thẻ Chỉ Số KPI / Dashboard Stats)](#45-statcard-thẻ-chỉ-số-kpi--dashboard-stats)
   - [4.6 CurriculumItem (Thẻ Bài Học Đề Cương)](#46-curriculumitem-thẻ-bài-học-đề-cương)
   - [4.7 CertificateCard (Thẻ Chứng Chỉ Số Mật Mã)](#47-certificatecard-thẻ-chứng-chỉ-số-mật-mã)
   - [4.8 NotificationCard (Thẻ Thông Báo Cá Nhân)](#48-notificationcard-thẻ-thông-báo-cá-nhân)
5. [Quy chuẩn Phát triển & Lưu ý An toàn](#5-quy-chuẩn-phát-triển--lưu-ý-an-toàn)

---

## 1. CÔNG NGHỆ SỬ DỤNG, PHIÊN BẢN & CÀI ĐẶT LOCAL

### 1.1 Stack công nghệ & Phiên bản

| Thư viện / Công cụ | Phiên bản | Mô tả vai trò trong dự án |
| :--- | :--- | :--- |
| **React** | `^19.0.0` | Thư viện UI cốt lõi, sử dụng kiến trúc Functional Components & Hooks hiện đại |
| **React DOM** | `^19.0.0` | Cầu nối render React components vào Browser DOM |
| **Vite** | `^6.0.0` | Build tool và Dev Server thế hệ mới với tốc độ HMR (Hot Module Replacement) mili-giây |
| **React Router DOM** | `^7.1.0` | Định tuyến Single Page Application (SPA), bảo vệ tuyến đường (Protected Routes) |
| **Axios** | `^1.7.9` | HTTP Client xử lý gọi API, tự động đính kèm JWT Bearer Token và Silent Refresh Token |
| **Tailwind CSS** | Standard | Utility-first CSS framework phục vụ dàn layout responsive và đồng bộ thiết kế |
| **Google Material Symbols** | CDN Outlined | Bộ icon hệ thống (sharp/rounded/outlined) |
| **Google Fonts** | Inter & Mono | Typography chuẩn Enterprise |

### 1.2 Yêu cầu môi trường

- **Node.js**: Phiên bản `>= 18.20.0` (Khuyến nghị **Node.js LTS 20.x** hoặc **22.x**).
- **Trình quản lý gói**: `npm` `>= 9.x` (hoặc `pnpm` / `yarn`).
- **Hệ điều hành**: Tương thích Windows, macOS, Linux.

### 1.3 Cài đặt khi clone/pull dự án về

Khi clone hoặc pull mã nguồn mới nhất từ kho lưu trữ Git:

```bash
# 1. Di chuyển vào thư mục dự án (nếu đang ở thư mục cha)
cd brainzone-web

# 2. Cài đặt toàn bộ dependencies
npm install

# 3. Tạo file cấu hình môi trường từ mẫu (nếu chưa có file .env)
# Trên Linux / macOS:
cp .env.example .env
# Hoặc trên Windows PowerShell:
Copy-Item .env.example -Destination .env -Force
```

### 1.4 Khởi chạy môi trường Local

```bash
# Chạy dự án ở chế độ phát triển (Development Mode)
npm run dev
```

Sau khi chạy lệnh, truy cập trình duyệt theo địa chỉ:  
👉 **`http://localhost:5173`**

Các câu lệnh hữu ích khác:

```bash
# Biên dịch đóng gói dự án phục vụ môi trường Production (Output thư mục: /dist)
npm run build

# Xem thử bản đóng gói production trên local server
npm run preview
```

### 1.5 Cơ chế Tài khoản Demo vs Gọi API Thật

Hệ thống được thiết kế với cơ chế tách biệt tài khoản thông minh:

- **Tài khoản Demo (Xem mẫu giao diện)**:
  - Cấu hình trong `.env`: `VITE_DEMO_EMAIL=demo@demo.com` / `VITE_DEMO_PASSWORD=demo.demo`.
  - Khi đăng nhập bằng tài khoản này, hệ thống sẽ nạp dữ liệu mẫu phong phú (4 khóa học đang học, KPI 12 ngày streak, 1 chứng chỉ số, danh sách ghi chú) để kiểm tra toàn diện layout.
- **Tài khoản Người Dùng Bình Thường**:
  - Nhập bất kỳ email/mật khẩu nào khác: Hệ thống sẽ gọi API Backend thật `POST /api/v1/auth/login`.
  - Sau khi đăng nhập thành công, dữ liệu khóa học, chứng chỉ và hồ sơ người dùng sẽ được tải hoàn toàn từ API backend (`GET /api/v1/user/me`, `GET /api/v1/enrollments/me`). Nếu tài khoản mới chưa có khóa học, màn hình sẽ hiển thị Empty State chuẩn UX, không bị nạp dữ liệu ảo.

---

## 2. CÂY THƯ MỤC & CHỨC NĂNG TỪNG FILE / MODULE

### 2.1 Sơ đồ cây thư mục (Directory Tree)

```text
brainzone-web/
├── .env                          # File cấu hình biến môi trường các cổng Microservices
├── .env.example                  # File cấu hình biến môi trường mẫu
├── .gitignore                    # Danh sách tệp/thư mục Git bỏ qua (node_modules, dist, .env)
├── common.js                     # Script tiện ích toàn cục dùng chung
├── index.html                    # Single Page Application HTML root template
├── INDEX.md                      # Bảng tra cứu nhanh route, API & components (Cheat Sheet)
├── package.json                  # Khai báo dependencies, scripts chạy dự án
├── package-lock.json             # Khóa phiên bản dependencies chi tiết
├── README.md                     # Tài liệu kỹ thuật & hướng dẫn tích hợp chi tiết
├── style.css                     # File CSS gốc
├── vite.config.js                # Cấu hình plugin React và reverse proxy cho Vite
├── public/                       # Tài nguyên tĩnh độc lập không qua bundler
│   ├── common.js                 # Script common cho browser runtime
│   └── scripts/                  # Script phụ trợ tương tác (Modal, Video player, DOM events)
│       ├── AdminConsolePage.js
│       ├── CertificateVerifyPage.js
│       ├── CourseDetailPage.js
│       ├── ForgotPasswordPage.js
│       ├── HomePage.js
│       ├── InstructorStudioPage.js
│       ├── LearnPlayerPage.js
│       ├── LoginPage.js
│       ├── QuizRoomPage.js
│       ├── RegisterPage.js
│       └── StudentDashboardPage.js
├── scripts/                      # Script công cụ tự động hóa & convert giao diện
│   ├── convert-all.cjs
│   ├── converter.cjs
│   ├── extract-styles.cjs
│   └── reorganize-and-hook.cjs
└── src/
    ├── main.jsx                  # Điểm khởi chạy React app, gắn ReactDOM vào #root
    ├── App.jsx                   # Khởi tạo React Router, AuthProvider và khai báo toàn bộ Routes
    ├── api/                      # Tầng giao tiếp HTTP Client & Service API Adapters
    │   ├── axiosClientApi.js     # Axios instance chính, TokenStorage, Token Rotation Interceptors
    │   ├── auth-service.js       # AuthController, UserController, AdminController, AuditLog
    │   ├── course-service.js     # CourseController, CategoryController, LessonController
    │   ├── enrollment-service.js # EnrollmentController, ProgressController
    │   ├── assessment-service.js # QuizController, CertificateController
    │   ├── notification-service.js # NotificationController, UserPreferences
    │   ├── community-service.js  # ForumController, DiscussionController
    │   └── index.js              # Barrel export toàn bộ API client & services
    ├── components/               # Các React Component tái sử dụng
    │   ├── cards/                # CÁC CARD ĐỘNG NHẬN DỮ LIỆU TỪ API
    │   │   ├── CourseCard.jsx           # Thẻ khóa học tổng quát (Catalog & Gợi ý)
    │   │   ├── EnrolledCourseCard.jsx   # Thẻ khóa học học viên đã ghi danh
    │   │   ├── ReviewCard.jsx           # Thẻ đánh giá / nhận xét của học viên
    │   │   ├── InstructorCard.jsx       # Thẻ thông tin giảng viên (3 variants)
    │   │   ├── StatCard.jsx             # Thẻ KPI / Thống kê số liệu
    │   │   ├── CurriculumItem.jsx       # Thẻ bài học đề cương (1 dòng thời lượng)
    │   │   ├── CertificateCard.jsx      # Thẻ chứng chỉ số bảo mật Ed25519
    │   │   ├── NotificationCard.jsx     # Thẻ thông báo cá nhân
    │   │   └── index.js                 # Barrel export cards
    │   ├── common/               # Component dùng chung trên nhiều trang
    │   │   ├── Header.jsx               # Header toàn cầu với navigation & profile menu
    │   │   ├── Footer.jsx               # Footer toàn cầu
    │   │   ├── Toast.jsx                # Hệ thống thông báo nổi (Toast notifications)
    │   │   └── ProfileModal.jsx         # Modal Hồ Sơ Cá Nhân & Đổi Mật Khẩu
    │   └── index.js              # Barrel export tất cả components
    ├── context/                  # React Context quản lý Global State
    │   └── AuthContext.jsx       # Quản lý phiên đăng nhập, User Profile, Roles & Permissions
    ├── hooks/                    # Custom React Hooks
    │   ├── useAuth.js            # Hook đăng nhập, đăng ký, đăng xuất, đổi mật khẩu
    │   ├── useAdminUsers.js      # Hook quản lý người dùng phía Quản trị viên
    │   ├── useAuditLogs.js       # Hook nhật ký kiểm toán hệ thống
    │   ├── useInternalMetrics.js # Hook đo lường số liệu nội bộ
    │   ├── useServicesStub.js    # Hook kết nối Courses, Enrollment, Assessment, Notifications
    │   └── index.js              # Barrel export hooks
    ├── pages/                    # Các trang giao diện chính của hệ thống
    │   ├── index.js              # Barrel export các trang giao diện
    │   ├── admin/
    │   │   └── AdminConsolePage.jsx     # Trung tâm Điều hành Quản trị viên (Admin)
    │   ├── common/
    │   │   ├── HomePage.jsx             # Trang chủ BrainZone LMS (Khám phá & Tìm kiếm)
    │   │   ├── CourseDetailPage.jsx     # Trang chi tiết khóa học, Đề cương & Đánh giá
    │   │   ├── CertificateVerifyPage.jsx# Cổng thẩm định chứng chỉ công khai (Ed25519)
    │   │   ├── LoginPage.jsx            # Màn hình đăng nhập (Form + Video cố định)
    │   │   ├── RegisterPage.jsx         # Màn hình đăng ký học viên mới
    │   │   └── ForgotPasswordPage.jsx   # Màn hình quên mật khẩu & gửi OTP khôi phục
    │   ├── instructor/
    │   │   └── InstructorStudioPage.jsx # Studio Giảng viên, Shadow Draft & Soạn giáo án
    │   └── user/
    │       ├── StudentDashboardPage.jsx # Góc học tập cá nhân của học viên
    │       ├── LearnPlayerPage.jsx      # Trình phát bài giảng VOD & Ghi chú timestamp
    │       └── QuizRoomPage.jsx         # Phòng thi trắc nghiệm tính giờ trực tuyến
    └── styles/                   # File CSS riêng biệt cho từng trang & CSS dùng chung
        ├── style.css             # Base styles, Tailwind directives, theme variables
        ├── home.css              # Style riêng trang chủ
        ├── course-detail.css     # Style chi tiết khóa học
        ├── student-dashboard.css # Style góc học tập học viên
        ├── learn-player.css      # Style phòng học VOD
        ├── instructor-studio.css # Style studio giảng viên
        ├── admin-console.css     # Style quản trị hệ thống
        ├── login.css             # Style màn hình đăng nhập
        ├── register.css          # Style màn hình đăng ký
        ├── forgot-password.css   # Style màn hình quên mật khẩu
        ├── certificate-verify.css# Style cổng thẩm định chứng chỉ
        └── quiz-room.css         # Style phòng thi trắc nghiệm
```

### 2.2 Mô tả chi tiết vai trò từng thư mục

- **`src/api/`**: Nơi tập trung toàn bộ mã nguồn gọi mạng. `axiosClientApi.js` cấu hình Base URL, timeout, headers và các bộ interceptors để tự động chèn token và xử lý refresh token xoay vòng (Token Rotation). Các file `*-service.js` ánh xạ 1-1 với các microservice controller phía Backend.
- **`src/components/cards/`**: Tập hợp các thẻ giao diện động. Mỗi card component đều có logic **Normalizer** bên trong giúp nhận cả format dữ liệu chuẩn REST API backend lẫn định dạng rút gọn, hỗ trợ hàm tương tác callback (`onClick`, `onFavoriteToggle`, `onContinue`, v.v.).
- **`src/components/common/`**: Các thành phần cấu trúc dùng chung như Header thanh điều hướng, Footer, Modal quản lý hồ sơ / đổi mật khẩu và Toast thông báo đa dạng.
- **`src/context/`**: Quản lý trạng thái xác thực người dùng xuyên suốt toàn bộ vòng đời ứng dụng. Ngăn chặn hiện tượng mất đăng nhập khi F5 trang bằng cách đồng bộ với `localStorage`.
- **`src/hooks/`**: Cung cấp giao diện dễ sử dụng cho các component trang, đóng gói trạng thái `loading`, `error`, `data` khi gọi API.
- **`src/pages/`**: Nơi chứa các màn hình giao diện người dùng, được phân chia theo module người dùng (`user`), giảng viên (`instructor`), quản trị viên (`admin`) và màn hình chung (`common`).
- **`src/styles/`**: Hệ thống CSS tách theo từng trang giúp CSS gọn gàng, tránh xung đột thuộc tính và dễ bảo trì.
- **`public/scripts/`**: Các đoạn script tương tác DOM / Player độc lập cho các chức năng đặc thù.
- **`scripts/`**: Các công cụ tiện ích Node.js hỗ trợ chuyển đổi mã nguồn và bóc tách stylesheet.

---

## 3. HƯỚNG DẪN CẤU HÌNH MICROSERVICES & ĐIỂM GẮN API

### 3.1 Cấu hình biến môi trường (`.env`)

File [`.env`](./.env) nằm tại thư mục gốc của dự án, quản lý địa chỉ cổng kết nối của toàn bộ cụm Microservices:

```properties
# =============================================================================
# Cấu hình biến môi trường kết nối API Microservices (React Vite)
# =============================================================================

# 1. Auth Service (Port: 8081)
VITE_AUTH_SERVICE_URL=http://localhost:8081
VITE_API_BASE_URL=http://localhost:8081

# 2. Cấu hình cổng cho 5 dịch vụ Microservices còn lại
VITE_COURSE_SERVICE_URL=http://localhost:8082
VITE_ENROLLMENT_SERVICE_URL=http://localhost:8083
VITE_ASSESSMENT_SERVICE_URL=http://localhost:8084
VITE_NOTIFICATION_SERVICE_URL=http://localhost:8085
VITE_COMMUNITY_SERVICE_URL=http://localhost:8086

# 3. Tài khoản Demo (Chế độ xem mẫu giao diện)
VITE_DEMO_EMAIL=demo@demo.com
VITE_DEMO_PASSWORD=demo.demo

# 4. Cấu hình chung
VITE_APP_NAME=BrainZone LMS
VITE_APP_ENV=development
```

> [!TIP]
> Khi chuyển sang môi trường Production hoặc triển khai Docker/Kubernetes, chỉ cần thay đổi các giá trị `VITE_*_URL` thành domain tương ứng (ví dụ: `https://auth.brainzone.vn`, `https://course.brainzone.vn`).

### 3.2 Cơ chế Axios Client, Interceptors & Refresh Token Rotation

Toàn bộ kết nối API được quản lý tập trung tại [`src/api/axiosClientApi.js`](./src/api/axiosClientApi.js):

1. **Request Interceptor**: Tự động lấy `accessToken` từ `localStorage` và gán vào header:
   ```http
   Authorization: Bearer <access_token>
   ```
2. **Response Interceptor (Tự động xoay vòng Refresh Token)**:
   - Khi Backend trả về mã lỗi **HTTP 401 Unauthorized**, client sẽ tạm dừng các request đang đợi.
   - Tự động gọi `POST /api/v1/auth/refresh-token` với `refreshToken` hiện có.
   - Nhận cặp AccessToken / RefreshToken mới, lưu vào `localStorage`, và tự động thử lại request ban đầu mà người dùng không bị gián đoạn trải nghiệm.
3. **Helper tạo Client riêng cho từng Microservice**:
   Dự án cung cấp sẵn hàm `createServiceClient(baseURL)` để tạo instance cho các service khác ngoài cổng 8081:
   ```javascript
   import { createServiceClient } from './axiosClientApi';

   const courseApiClient = createServiceClient(import.meta.env.VITE_COURSE_SERVICE_URL);
   ```

### 3.3 Bảng định tuyến API Microservices & File phụ trách

Dưới đây là danh sách chi tiết các API, phương thức HTTP, và file code cần mở ra để gắn hoặc chỉnh sửa logic:

| Microservice & Port | Nhóm API | Method & Endpoint | File code xử lý trên Frontend |
| :--- | :--- | :--- | :--- |
| **Auth Service**<br>`:8081` | Đăng ký | `POST /api/v1/auth/register` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.register`) |
| | Đăng nhập | `POST /api/v1/auth/login` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.login`) |
| | Làm mới Token | `POST /api/v1/auth/refresh-token` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.refreshToken`) |
| | Đăng xuất | `POST /api/v1/auth/logout` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.logout`) |
| | Quên mật khẩu | `POST /api/v1/auth/forgot-password` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.forgotPassword`) |
| | Xác minh OTP khôi phục | `POST /api/v1/auth/verify-otp` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.verifyOtp`) |
| | Đặt lại mật khẩu | `POST /api/v1/auth/reset-password` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.resetPassword`) |
| | Đổi mật khẩu | `POST /api/v1/auth/change-password` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`authController.changePassword`) |
| | Lấy hồ sơ của tôi | `GET /api/v1/user/me` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`userController.getMe`) |
| | Cập nhật hồ sơ | `PATCH /api/v1/user/me` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`userController.updateMe`) |
| | Danh sách người dùng | `GET /api/v1/admin/users` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`adminController.listUsers`) |
| | Khóa / Kích hoạt user | `PATCH /api/v1/admin/users/:id/status`| [`src/api/auth-service.js`](./src/api/auth-service.js) (`adminController.updateUserStatus`)|
| | Nhật ký kiểm toán | `GET /api/v1/admin/audit-logs` | [`src/api/auth-service.js`](./src/api/auth-service.js) (`auditLogController.getAuditLogs`) |
| **Course Service**<br>`:8082` | Danh sách khóa học | `GET /api/v1/courses` | [`src/api/course-service.js`](./src/api/course-service.js) (`courseService.getCourses`) |
| | Chi tiết khóa học | `GET /api/v1/courses/:id` | [`src/api/course-service.js`](./src/api/course-service.js) (`courseService.getCourseDetail`)|
| | Đề cương khóa học | `GET /api/v1/courses/:id/curriculum` | [`src/api/course-service.js`](./src/api/course-service.js) (`courseService.getCurriculum`)|
| | Đánh giá nhận xét | `GET /api/v1/courses/:id/reviews` | [`src/api/course-service.js`](./src/api/course-service.js) (`courseService.getReviews`) |
| | Tạo khóa học mới | `POST /api/v1/courses` | [`src/api/course-service.js`](./src/api/course-service.js) (`courseService.createCourse`) |
| **Enrollment Service**<br>`:8083` | Khóa học đã đăng ký | `GET /api/v1/enrollments/me` | [`src/api/enrollment-service.js`](./src/api/enrollment-service.js) (`enrollmentService.getMyEnrollments`)|
| | Đăng ký khóa học | `POST /api/v1/enrollments` | [`src/api/enrollment-service.js`](./src/api/enrollment-service.js) (`enrollmentService.enrollCourse`)|
| | Cập nhật tiến độ | `PUT /api/v1/enrollments/:id/progress` | [`src/api/enrollment-service.js`](./src/api/enrollment-service.js) (`enrollmentService.updateProgress`)|
| **Assessment Service**<br>`:8084` | Lấy đề thi trắc nghiệm | `GET /api/v1/quizzes/:courseId` | [`src/api/assessment-service.js`](./src/api/assessment-service.js) (`assessmentService.getQuiz`)|
| | Nộp bài thi | `POST /api/v1/quizzes/:id/submit` | [`src/api/assessment-service.js`](./src/api/assessment-service.js) (`assessmentService.submitQuiz`)|
| | Thẩm định chứng chỉ | `GET /api/v1/certificates/verify/:code`| [`src/api/assessment-service.js`](./src/api/assessment-service.js) (`assessmentService.verifyCert`)|
| **Notification Service**<br>`:8085` | Lấy thông báo | `GET /api/v1/notifications` | [`src/api/notification-service.js`](./src/api/notification-service.js) (`notificationService.getList`)|
| | Đánh dấu đã đọc | `PATCH /api/v1/notifications/:id/read` | [`src/api/notification-service.js`](./src/api/notification-service.js) (`notificationService.markAsRead`)|

---

## 4. ĐẶC TẢ CHI TIẾT CÁC DYNAMIC CARD COMPONENTS

Tất cả component nằm tại thư mục [`src/components/cards/`](./src/components/cards). Dưới đây là hướng dẫn chi tiết cách dùng, props đầu vào, hàm gọi API và cấu trúc JSON trả về tương ứng.

---

### 4.1 CourseCard (Thẻ Khóa Học Catalog / Gợi ý)
- **Vị trí file**: [`src/components/cards/CourseCard.jsx`](./src/components/cards/CourseCard.jsx)
- **Sử dụng tại**: Trang chủ (`HomePage`), Danh mục tìm kiếm, Khóa học liên quan (`CourseDetailPage`).
- **Hàm & Hook gọi API**: `courseService.getCourses(params)` qua hook `useCourses()`.
- **API Endpoint**: `GET /api/v1/courses`

#### Props đầu vào:
| Tên Prop | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `course` | `Object` | **Có** | Object chứa thông tin khóa học trả về từ API |
| `isFavorite` | `Boolean` | Không | Trạng thái đã lưu vào danh sách yêu thích (`true`/`false`) |
| `onFavoriteToggle` | `Function(id, nextState)` | Không | Callback khi người dùng click icon trái tim |
| `onSelect` | `Function(course)` | Không | Callback khi click vào card |
| `className` | `String` | Không | Class CSS bổ sung |

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "c-01",
  "title": "Thiết Kế Kiến Trúc Microservices Chịu Tải Cao",
  "description": "Làm chủ Saga Pattern, Outbox Pattern, Event-Driven với Apache Kafka và Kubernetes.",
  "category": "MICROSERVICES",
  "difficulty": "ADV",
  "thumbnail": "https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png",
  "instructor": {
    "name": "TS. Nguyễn Hoàng Nam",
    "avatar": "https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png"
  },
  "durationHours": 48,
  "rating": 4.9,
  "reviewsCount": 1420,
  "price": 2490000
}
```

#### Code mẫu triển khai:
```jsx
import { CourseCard } from '../../components/cards';
import { useCourses } from '../../hooks';

export function CourseCatalog() {
  const { courses, loading } = useCourses();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          onFavoriteToggle={(id, isFav) => console.log('Toggle fav:', id, isFav)}
        />
      ))}
    </div>
  );
}
```

---

### 4.2 EnrolledCourseCard (Thẻ Khóa Học Đã Ghi Danh)
- **Vị trí file**: [`src/components/cards/EnrolledCourseCard.jsx`](./src/components/cards/EnrolledCourseCard.jsx)
- **Sử dụng tại**: Góc học tập học viên (`StudentDashboardPage`).
- **Hàm & Hook gọi API**: `enrollmentService.getMyEnrollments()` qua hook `useEnrollment()`.
- **API Endpoint**: `GET /api/v1/enrollments/me`

#### Props đầu vào:
| Tên Prop | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `course` | `Object` | **Có** | Object khóa học đã đăng ký kèm tiến độ học viên |
| `onContinue` | `Function(course)` | Không | Callback khi nhấn "Tiếp Tục Học" |
| `onViewProgress` | `Function(course)` | Không | Callback khi nhấn "Chi tiết tiến độ" để mở Modal xem phần trăm từng chương |
| `onViewCertificate` | `Function(course)` | Không | Callback khi nhấn "Xem Bằng" (khóa học đã hoàn thành 100%) |
| `onDownloadPdf` | `Function(course)` | Không | Callback khi nhấn "Tải PDF" chứng chỉ |

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "c1",
  "title": "Thiết Kế Kiến Trúc Microservices Chịu Tải Cao",
  "instructor": "TS. Nguyễn Hoàng Nam",
  "status": "in_progress",
  "progress": 65,
  "hoursStudied": "31h / 48h",
  "nextLesson": "3.2 Saga Choreography vs Orchestration",
  "lastActive": "2 giờ trước",
  "category": "Architecture",
  "badge": "ĐANG HỌC DỞ",
  "certCode": null
}
```

#### Code mẫu triển khai:
```jsx
import { EnrolledCourseCard } from '../../components/cards';

<EnrolledCourseCard
  course={enrollmentItem}
  onViewProgress={(c) => window.openCourseProgressModal(c.title, c.progress)}
  onViewCertificate={(c) => navigate(`/certificate-verify?cert=${c.certCode}`)}
  onDownloadPdf={(c) => window.showToast('Tải PDF', 'Đang tải bản in chứng chỉ...', 'success')}
/>
```

---

### 4.3 ReviewCard (Thẻ Đánh Giá & Nhận Xét)
- **Vị trí file**: [`src/components/cards/ReviewCard.jsx`](./src/components/cards/ReviewCard.jsx)
- **Sử dụng tại**: Phần Đánh giá học viên trong `CourseDetailPage`.
- **Hàm & Hook gọi API**: `courseService.getCourseReviews(courseId)`.
- **API Endpoint**: `GET /api/v1/courses/:id/reviews`

#### Props đầu vào:
| Tên Prop | Kiểu dữ liệu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `review` | `Object` | **Có** | Object nhận xét từ API |
| `onEdit` | `Function(review)` | Không | Callback khi chủ sở hữu nhấn Sửa nhận xét |
| `onDelete` | `Function(reviewId)` | Không | Callback khi chủ sở hữu nhấn Xóa nhận xét |
| `onHelpful` | `Function(review)` | Không | Callback khi học viên khác nhấn icon "Hữu ích" |

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "rev-101",
  "author": "Trần Tuấn Kiệt",
  "role": "Backend Tech Lead @ VNPAY",
  "avatarText": "TK",
  "avatarBg": "bg-blue-600",
  "avatarUrl": null,
  "rating": 5,
  "comment": "Khóa học rất chi tiết, phần phân tích Saga pattern và Transactional Outbox giải quyết đúng vấn đề nghẽn dữ liệu thực tế tại cty mình.",
  "date": "08/09/2026",
  "isOwn": true,
  "isEdited": false,
  "helpfulCount": 24
}
```

---

### 4.4 InstructorCard (Thẻ Giảng Viên)
- **Vị trí file**: [`src/components/cards/InstructorCard.jsx`](./src/components/cards/InstructorCard.jsx)
- **Sử dụng tại**: Lưới giảng viên tại `HomePage`, hoặc Banner giảng viên trong `CourseDetailPage`.
- **Variants**:
  - `variant="grid"`: Khung ảnh chân dung 4/5 chuẩn trang chủ.
  - `variant="banner"`: Hàng ngang dài với avatar, tên, badge "CHỦ NHIỆM BỘ MÔN" và kinh nghiệm.
  - `variant="compact"`: Thu gọn trong modal hoặc dropdown.

#### Props đầu vào:
| Tên Prop | Kiểu dữ liệu | Mặc định | Mô tả |
| :--- | :--- | :---: | :--- |
| `instructor` | `Object` hoặc `Array` | `{}` | Dữ liệu giảng viên |
| `variant` | `'grid'` \| `'banner'` \| `'compact'` | `'grid'` | Dạng hiển thị mong muốn |
| `onClick` | `Function(instructor)` | `undefined` | Callback khi click vào thẻ |

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "inst-01",
  "name": "TS. Nguyễn Hoàng Nam",
  "title": "Kiến trúc sư trưởng",
  "badge": "CHỦ NHIỆM BỘ MÔN",
  "bio": "Principal Distributed Architect • 15 năm kinh nghiệm thiết kế Core Banking & Fintech quy mô 50,000+ TPS.",
  "avatar": "https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png"
}
```

---

### 4.5 StatCard (Thẻ Chỉ Số KPI / Dashboard Stats)
- **Vị trí file**: [`src/components/cards/StatCard.jsx`](./src/components/cards/StatCard.jsx)
- **Sử dụng tại**: `StudentDashboardPage`, `InstructorStudioPage`, `AdminConsolePage`.
- **API Endpoint**: `GET /api/internal/metrics` hoặc `GET /api/v1/user/stats`

#### Props đầu vào:
| Tên Prop | Kiểu dữ liệu | Mặc định | Mô tả |
| :--- | :--- | :---: | :--- |
| `title` | `String` | `'Chỉ số'` | Tiêu đề nhãn của thẻ KPI |
| `value` | `String` \| `Number` | `0` | Giá trị số liệu thống kê |
| `icon` | `String` | `'analytics'` | Tên icon Material Symbols |
| `iconColor` | `String` | `'text-[#E5382E]'` | Class màu chữ icon |
| `valueColor` | `String` | `'text-[#0E1424]'` | Class màu chữ giá trị |
| `subText` | `String` | `undefined` | Dòng giải thích nhỏ bên dưới |
| `trend` | `{ direction: 'up'\|'down', percent: number }` | `undefined` | Mũi tên và tỷ lệ % tăng/giảm |

#### Code mẫu triển khai:
```jsx
<div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
  <StatCard
    title="Streak liên tục"
    value="12 ngày"
    icon="local_fire_department"
    iconColor="text-[#E5382E]"
    valueColor="text-[#E5382E]"
  />
  <StatCard
    title="Doanh thu"
    value="889.2M ₫"
    icon="payments"
    iconColor="text-emerald-600"
    trend={{ direction: 'up', percent: 14 }}
  />
</div>
```

---

### 4.6 CurriculumItem (Thẻ Bài Học Đề Cương)
- **Vị trí file**: [`src/components/cards/CurriculumItem.jsx`](./src/components/cards/CurriculumItem.jsx)
- **Sử dụng tại**: Danh sách bài học của trình phát video [`LearnPlayerPage`](./src/pages/user/LearnPlayerPage.jsx) và đề cương [`CourseDetailPage`](./src/pages/common/CourseDetailPage.jsx).
- **Đặc điểm nổi bật**: Đảm bảo tiêu đề bài học và thời lượng luôn **nằm trên 1 dòng duy nhất**, tự động hiển thị trạng thái `check_circle` (Đã học), `play_arrow` (Đang học), `lock` (Khóa) hoặc nhãn `VIDEO • HỌC THỬ`.

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "lesson-32",
  "title": "3.2. Kiến Trúc Microservices Phân Tán Chịu Tải Cao",
  "duration": "28:45",
  "type": "video",
  "isPreview": true,
  "isLocked": false,
  "isCompleted": false
}
```

---

### 4.7 CertificateCard (Thẻ Chứng Chỉ Số Mật Mã)
- **Vị trí file**: [`src/components/cards/CertificateCard.jsx`](./src/components/cards/CertificateCard.jsx)
- **Sử dụng tại**: Kho chứng chỉ [`StudentDashboardPage`](./src/pages/user/StudentDashboardPage.jsx) và Cổng thẩm định [`CertificateVerifyPage`](./src/pages/common/CertificateVerifyPage.jsx).
- **Hỗ trợ 2 trạng thái**:
  1. `status: 'verified'` — Đã cấp chứng chỉ thành công kèm mã Ed25519.
  2. `status: 'pending'` — Đang hoàn thiện điều kiện (tiến độ %, danh sách các mục còn thiếu).

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "certCode": "LMS-CERT-2026-8821",
  "courseTitle": "Distributed Tracing & Observability Specialist",
  "issuedDate": "18/09/2026",
  "status": "verified",
  "score": 92,
  "signature": "4f8a92bc71e3d64a09c2...d82a10c9e"
}
```

---

### 4.8 NotificationCard (Thẻ Thông Báo Cá Nhân)
- **Vị trí file**: [`src/components/cards/NotificationCard.jsx`](./src/components/cards/NotificationCard.jsx)
- **Sử dụng tại**: Popover thông báo trên Header và Danh sách thông báo trong Dashboard.
- **Phân loại `type`**: `'course'` (Xanh dương), `'cert'` (Xanh lá), `'quiz'` (Hổ phách), `'system'` (Đỏ).

#### Cấu trúc JSON Response Backend mong đợi:
```json
{
  "id": "notif-01",
  "title": "Bài giảng mới được cập nhật",
  "content": "Chương 4: High-Throughput Caching với Redis vừa bổ sung thêm bài Lab thực hành.",
  "time": "15 phút trước",
  "isRead": false,
  "type": "course"
}
```

---

## 5. QUY CHUẨN PHÁT TRIỂN & LƯU Ý AN TOÀN

1. **Bảo toàn giao diện gốc**: Khi bổ sung API hoặc thay đổi code, tuyệt đối giữ nguyên các class Tailwind CSS và cấu trúc CSS trong thư mục `src/styles/` để không làm vỡ tỉ lệ responsive hay layout fixed.
2. **Quản lý Token**: Không lưu token nhạy cảm trong code thuần. Luôn dùng helper `tokenStorage` từ [`src/api/axiosClientApi.js`](./src/api/axiosClientApi.js) để đảm bảo cơ chế Token Rotation và xóa sạch phiên khi Logout.
3. **Phân quyền truy cập (RBAC)**:
   - Học viên (`ROLE_STUDENT`): Chỉ truy cập `/student-dashboard`, `/learn-player`, `/quiz-room`.
   - Giảng viên (`ROLE_INSTRUCTOR`): Truy cập `/instructor-studio`.
   - Quản trị viên (`ROLE_ADMIN`): Truy cập toàn quyền vào `/admin-console`.
   - Cơ chế kiểm tra vai trò được quản lý tự động tại [`src/context/AuthContext.jsx`](./src/context/AuthContext.jsx) thông qua hàm `hasRole()`.
4. **Kiểm tra biên dịch trước khi commit**:
   Luôn chạy lệnh build trước khi đẩy code lên remote repository:
   ```bash
   npm run build
   ```
   Đảm bảo `vite build` báo `✓ built in ...s` với **0 lỗi**.

---

<p align="center">
  <b>© 2026 BrainZone LMS • Kiến trúc Microservices Chuẩn Doanh Nghiệp</b>
</p>
