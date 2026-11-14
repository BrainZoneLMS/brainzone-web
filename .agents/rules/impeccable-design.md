# Impeccable UI/UX Design System & Anti-Slop Rules

> Dựa trên tiêu chuẩn thiết kế của Paul Bakaus ([pbakaus/impeccable](https://github.com/pbakaus/impeccable)).  
> Quy tắc này là kim chỉ nam bắt buộc (non-negotiable) cho mọi tác vụ thiết kế, phát triển và sửa đổi giao diện web trong dự án `brainzone-web`.

---

## 1. Triết Lý Cốt Lõi: Đẳng Cấp Senior Product Designer
- **Tính chủ đích (Intentionality)**: Mọi pixel, khoảng cách, màu sắc và typography đều phải có lý do tồn tại rõ ràng, phục vụ trải nghiệm người dùng thực tế.
- **Loại bỏ "AI Slop"**: Kiên quyết nói không với các mẫu giao diện AI rập khuôn, vô hồn (dashboard tím/cyan neon, card lồng card vô tận, spacing 16px đều chằn chặn, font Inter mặc định).
- **Tinh giản (Distillation)**: Tối ưu thông tin, lược bỏ viền và bóng đổ thừa, để typography và khoảng trắng tự tạo nhịp điệu phân cấp.

---

## 2. Sàn Tiêu Chuẩn Tay Nghề — 9 Lệnh Cấm Tuyệt Đối (Craft Floor)

1. 🚫 **`overused-font` (Cấm font AI sáo rỗng)**:
   - Tuyệt đối không chọn theo phản xạ mặc định: *Inter, Roboto, Geist, Fraunces, Space Grotesk*.
   - Ưu tiên font có cá tính riêng biệt: *Satoshi, General Sans, Manrope, DM Sans, Plus Jakarta Sans, Newsreader*.
2. 🚫 **`ai-color-palette` & `cream-palette` (Cấm bảng màu AI sáo rỗng)**:
   - Cấm gradient tím-neon/violet và cyan trên nền tối (dấu hiệu nhận biết điển hình của AI code).
   - Cấm nền màu kem/beige nhạt giả lập phong cách vintage sáo rỗng.
   - Dùng màu đặc có chủ đích, độ bão hòa kiểm soát, tương phản sắc nét.
3. 🚫 **`side-tab` / `border-accent-on-rounded` (Cấm viền nhấn dày trên thẻ bo tròn)**:
   - Không dùng `border-left` hoặc `border-top` dày 3-4px màu nổi trên các thẻ card đã bo tròn góc (`border-radius > 4px`).
   - Thay thế bằng: badge nhỏ tinh tế, icon tint hoặc màu nền bề mặt nhạt (`surface tint`).
4. 🚫 **`nested-cards` (Cấm lồng Card trong Card)**:
   - Không bọc container bên trong container khiến UI nặng nề, bí bách và phân mảnh thị giác.
   - Làm phẳng cấu trúc: Phân tách bằng khoảng trắng (spacing), phân cấp chữ (typography) hoặc đường kẻ phân cách mảnh 1px mờ.
5. 🚫 **`monotonous-spacing` (Cấm khoảng cách đơn điệu)**:
   - Không dùng một giá trị cố định (như 16px) cho mọi khoảng cách.
   - Tuân thủ nguyên tắc Gestalt: Các item liên quan đứng sát nhau (4px - 8px), các nhóm phần tử cách nhau vừa phải (16px - 24px), các section lớn cách nhau rộng rãi (48px - 96px).
6. 🚫 **`gradient-text` (Cấm chữ chuyển sắc trên tiêu đề)**:
   - Cấm áp dụng `background-clip: text` với gradient màu mè lên tiêu đề H1/H2 và các chỉ số metric.
   - Dùng màu đơn sắc chất lượng cao kết hợp font weight để tạo điểm nhấn vững chãi.
7. 🚫 **`bounce-easing` (Cấm hiệu ứng nảy đàn hồi)**:
   - Cấm dùng easing nảy tưng tưng (bounce, elastic) gây cảm giác rẻ tiền.
   - Dùng giảm tốc mượt tự nhiên: `cubic-bezier(0.16, 1, 0.3, 1)`.
8. 🚫 **`icon-tile-stack` (Cấm cụm Icon trong ô vuông bo tròn)**:
   - Cấm kiểu AI: một icon nằm trong ô tròn/vuông bo góc màu nhạt đặt ngay trên tiêu đề nhỏ và đoạn text ngắn trong lưới 3 cột.
   - Tích hợp icon inline tự nhiên, dùng hình ảnh minh họa thực hoặc bỏ hẳn icon trang trí thừa.
9. 🚫 **`pulsing-dot` (Cấm đèn tín hiệu nhấp nháy vô cớ)**:
   - Không dùng chấm xanh/đỏ nhấp nháy nếu không đại diện cho trạng thái hệ thống thời gian thực (real-time live status).

---

## 3. Tiêu Chuẩn Thực Thi Chi Tiết

### A. Typography & Thang Bậc Thị Giác
- **Thang bậc (Modular Scale)**: Tỷ lệ chênh lệch kích thước chữ giữa các cấp (H1, H2, Body) phải đạt tối thiểu **1.25× đến 1.5×**.
- **Độ dài dòng lý tưởng (Measure)**: Giữ văn bản trong khoảng **45 – 75 ký tự/dòng** (`max-w-prose` hoặc `max-width: 65ch`).
- **Khoảng cách dòng (Leading)**:
  - Heading lớn: Siết chặt dòng (`line-height: 1.05 - 1.2`).
  - Body text: Dòng thoáng dễ đọc (`line-height: 1.5 - 1.65`).
- **Tracking (Letter Spacing)**:
  - Tiêu đề khổ lớn (H1, Display): Tracking âm nhẹ (`-0.02em` đến `-0.03em`) để gắn kết mặt chữ.
  - Nhãn viết hoa (ALL CAPS / Badges): Bắt buộc tracking dương (`+0.05em` đến `+0.1em`) và cỡ chữ nhỏ (10px - 12px).
- **Tránh từ rơi đơn độc (Stragglers/Widows)**: Áp dụng `text-wrap: balance` cho headings và `text-wrap: pretty` cho body text.

### B. Màu Sắc & Tokens Bề Mặt
- **Nguyên tắc 60-30-10**: 60% màu nền/trung tính, 30% cấu trúc bề mặt, 10% màu nhấn (Accent) mang tính hành động.
- **Tiêu chuẩn tương phản (WCAG AA)**:
  - Text thông thường: Tương phản tối thiểu **4.5:1**.
  - Text lớn (>18px bold hoặc >24px): Tương phản tối thiểu **3:1**.
  - Tuyệt đối không đặt chữ xám trên nền có màu (`gray-on-color`) gây đục và mờ mắt.
- **Dark Mode chuẩn**:
  - Không dùng `#000000` thuần cho nền toàn trang; dùng sắc độ xám đậm/xanh đen sâu (`#0E1424`, `#0F172A`, `#121214`).
  - Bề mặt card nổi lên phải sáng dần theo cao độ (elevation), không đảo ngược mù quáng.
- **Bóng đổ đa tầng (Multi-layer Shadows)**: Tránh bóng đen gắt 1 lớp. Dùng bóng đổ 2 tầng mờ mịn:
  ```css
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 16px -4px rgba(0, 0, 0, 0.06);
  ```

### C. Bố Cục & Không Gian
- **Lề an toàn Viewport**: Luôn giữ padding tối thiểu 16px - 24px trên mobile và 32px - 64px trên desktop, tránh để nội dung dính sát mép viền màn hình (`body-text-viewport-edge`).
- **Tránh lưới 3 cột nhàm chán**: Tạo nhịp điệu thị giác đa dạng (chia tỷ lệ 8/4, 7/5 hoặc xen kẽ khối đặc và khối thoáng).

### D. Tương Tác & Chuyển Động
- **Thời lượng**: 150ms - 250ms cho hover, focus, dropdown; 300ms - 400ms cho modal, drawer lớn.
- **Hiệu năng GPU**: Chỉ animate `transform` và `opacity`. Tuyệt đối không animate các thuộc tính gây reflow/repaint (`width`, `height`, `top`, `left`, `margin`).
- **Hỗ trợ Accessibility**: Bắt buộc tôn trọng `@media (prefers-reduced-motion: reduce)`.
- **Khu vực chạm (Touch Target)**: Kích thước tối thiểu cho các nút bấm và icon tương tác trên thiết bị cảm ứng là **44×44px**.

---

## 4. Bộ Lệnh Kiểm Tra & Tinh Chỉnh (Refinement Heuristics)
Khi được yêu cầu review hoặc tinh chỉnh giao diện, áp dụng các tư duy:
- **/distill (Tinh giản)**: Lược bỏ các đường viền dày thừa thãi, xóa card lồng card, nới rộng khoảng trắng.
- **/bolder (Kịch tính)**: Phóng to tiêu đề chính, nâng cao độ tương phản, chọn font chữ có cá tính mạnh mẽ hơn.
- **/quieter (Lắng đọng)**: Giảm bớt các màu sắc chói mắt, biến các nút phụ thành ghost/subtle button, đưa viền về 1px mờ.
- **/polish (Hoàn thiện)**: Làm mịn bo góc, trau chuốt bóng đổ mờ, hoàn thiện focus rings và micro-interactions.
- **/harden (Kiểm thử độ bền)**: Thử nghiệm với chuỗi ký tự cực dài, kiểm tra co giãn từ 320px đến 4K, xử lý trạng thái rỗng (*empty state*) và trạng thái lỗi mạng.
