---
name: hallmark
description: Anti-AI-slop design system and digital craftsmanship skill based on nutlope/hallmark (usehallmark.com). Use whenever designing, refactoring, styling, or auditing web pages, landing pages, application dashboards, or UI components to eliminate generic AI templates and enforce senior product design quality.
---

# Hallmark — Anti-AI-Slop Digital Craftsmanship Skill

> Dựa trên hệ thống thiết kế và phương pháp luận của **Hassan El Mghari (`@nutlope`)** ([nutlope/hallmark](https://github.com/nutlope/hallmark) - [usehallmark.com](https://usehallmark.com)).  
> Kích hoạt skill này mỗi khi thiết kế giao diện mới, tối ưu trang landing page, cải tạo dashboard, hoặc tinh chỉnh thẩm mỹ UI/UX trong dự án.

---

## 1. Triết Lý Cốt Lõi: Đập Tan "AI Slop"

Khi AI tự động sinh giao diện web, nó thường rơi vào phản xạ trung bình (mode collapse):
- Hero căn giữa nhàm chán với tiêu đề to kèm gradient chữ tím/hồng và 2 nút bấm đối xứng.
- Lưới 3 thẻ Bento card chia đều chằn chặn với icon nằm trong ô vuông bo tròn vô nghĩa.
- Bảng màu xám xịt hoặc gradient neon lòe loẹt, viền mờ nhạt 1px thiếu chủ đích.
- Văn phong quảng cáo sáo rỗng (*"Supercharge your workflow with our next-gen platform"*).

**Hallmark thiết lập kỷ luật khắt khe để biến AI thành một Senior Product Designer có bản sắc độc bản, am hiểu quy chuẩn thẩm mỹ và tôn trọng chuẩn mực web.**

---

## 2. Hệ Thống 3 Tầng Gates (Anti-Slop Gate Tiers)

Mọi giao diện trước khi xuất ra phải vượt qua 3 tầng kiểm duyệt:

### Tầng 1: The Floor (Sàn Bắt Buộc 100% — Không Được Miễn Trừ)
1. **Viewport & Responsive**:
   - Bắt buộc có thẻ `<meta name="viewport" content="width=device-width, initial-scale=1">`.
   - Tuyệt đối không để xảy ra hiện tượng thanh cuộn ngang (horizontal overflow/scroll) ở mọi kích thước màn hình từ **375px đến 1920px+**.
2. **Ngữ Nghĩa HTML5 (Semantic HTML)**:
   - Sử dụng đúng thẻ chức năng: `<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<aside>`, `<footer>`.
   - Cấm bọc toàn bộ trang bằng các thẻ `<div>` vô danh lồng nhau.
3. **Tiêu Chuẩn Tiếp Cận (WCAG AA Accessibility)**:
   - Tương phản văn bản đạt tối thiểu **4.5:1** cho body text và **3:1** cho text lớn (>18px bold hoặc >24px).
   - Toàn bộ thẻ hình ảnh `<img>` bắt buộc có `alt` mô tả thực chất (hoặc `alt=""` kèm `aria-hidden="true"` nếu là trang trí).
   - Giữ nguyên focus ring có thể thấy rõ cho người dùng bàn phím (`:focus-visible`).
4. **Hiệu Năng & Chuyển Động (GPU-Only Transitions)**:
   - Chỉ animate thuộc tính `transform` và `opacity`. Tuyệt đối không animate `width`, `height`, `margin`, `top`, `left`.
   - Tuân thủ `@media (prefers-reduced-motion: reduce)`.

---

### Tầng 2: Reflex Gates (Phản Xạ Chống Lối Mòn AI)
1. 🚫 **Cấm Hero căn giữa mặc định (No Default Centered Hero)**:
   - Không chọn kiểu Hero căn giữa 2 nút bấm theo phản xạ. Thay bằng: Off-center Left, Split Screen, Dealt Cards, hoặc Columnar Layout.
2. 🚫 **Cấm Viền Phát Sáng Gradient Tím-Hồng (No AI Purple Neon Borders)**:
   - Tuyệt đối không dùng `border-image` gradient tím/cyan phát sáng trên nền đen bóng bẩy.
3. 🚫 **Cấm Lưới 3 Bento Card đều chằn chặn (No Uniform 3-Card Stacks)**:
   - Phá vỡ cấu trúc đối xứng máy móc: Dùng tỷ lệ bất đối xứng (2/3 + 1/3), danh sách so le, hoặc kết hợp bảng dữ liệu/minh họa thực.
4. 🚫 **Cấm Icon Trong Hộp Bo Tròn Generic (No Icon-in-Tile Stacks)**:
   - Không đặt icon trừu tượng vào trong ô tròn/vuông pastel phía trên 2 dòng mô tả ngắn. Hãy để icon inline tự nhiên hoặc dùng hình ảnh thật.
5. 🚫 **Bài Kiểm Tra "Swap Test" Cho Copywriting**:
   - Cấm dùng AI buzzwords: *Unleash, Supercharge, Elevate, Next-gen, Seamless, Effortless*.
   - **Quy tắc Swap Test**: Nếu thay tên thương hiệu bằng tên của đối thủ mà câu giới thiệu vẫn nghe hợp lý, câu đó là sáo rỗng và phải viết lại cụ thể bằng dữ liệu thực tế, giải pháp thực tế.

---

### Tầng 3: Finish Checks (Đẳng Cấp Hoàn Thiện Tinh Xảo)
1. **Hệ Thống Màu Sắc OKLCH & Quy Tắc Giới Hạn Accent**:
   - `Paper` (Bề mặt nền): Tinh chỉnh sắc độ ấm hoặc lạnh, tránh `#FFFFFF` hoặc `#000000` thuần.
   - `Ink` (Mực chữ): Phân tách rõ 3 cấp độ: *Primary Ink* (tương phản mạnh), *Secondary Ink* (phụ trợ), *Muted Ink* (chỉ số phụ).
   - **Quy tắc Vàng Accent < 5%**: Màu nhấn (Brand Accent) chỉ được chiếm **dưới 5% tổng diện tích giao diện**, dành riêng cho điểm tương tác chính (Primary CTA) hoặc trạng thái cốt lõi.
2. **Thang Bậc Typography (Modular Scale)**:
   - Giới hạn tối đa **2 họ font** (1 sans/serif cho tiêu đề, 1 sans/mono cho nội dung) và tối đa **3 font-weight** (400, 500, 600/700).
   - Headings siết chặt line-height (`1.1 - 1.25`), body text thoáng đãng (`1.5 - 1.65`).
   - Độ dài dòng lý tưởng từ **45 đến 75 ký tự/dòng** (`max-w-prose` hoặc `max-width: 65ch`).
3. **Thang Bề Mặt (Surface Ladder)**:
   - Tối đa 2 - 3 độ cao (elevation). Lược bỏ bóng đen mờ xám xịt 1 tầng, thay bằng bóng 2 tầng siêu mịn hoặc đường viền 1px sắc nét.

---

## 3. Khung Tự Chấm Điểm 6 Trục (PHESRV Pre-Emit Critique)

Trước khi bàn giao code, Agent phải tự đánh giá giao diện theo 6 câu hỏi:
1. **Philosophy (Triết lý)**: Trang này thuộc trường phái nào? *(Utility, Editorial, Luxury, Industrial, Playful, Brutalist)*.
2. **Hierarchy (Cấp bậc)**: Mắt người dùng dừng lại ở đâu đầu tiên? Tiêu đề, số liệu và hành động có phân tầng rõ rệt không?
3. **Execution (Kỹ thuật)**: HTML/CSS có đúng chuẩn W3C, semantic, không layout shift, không inline styles rác?
4. **Specificity (Tính cụ thể)**: Chi tiết hiển thị có gắn liền với nghiệp vụ thực tế không, hay chỉ là văn bản giả (lorem ipsum)?
5. **Restraint (Sự tiết chế)**: Đã cắt bỏ hết các hiệu ứng thừa thãi, viền dày, bóng đậm chưa? Tỷ lệ Accent có dưới 5% không?
6. **Variety (Đa dạng nhịp điệu)**: Các section liên tiếp có thay đổi bố cục và mật độ thông tin để tạo cảm xúc không?

---

## 4. Thư Viện Bố Cục & Hình Thái (Macrostructures & Hero Postures)

### 8 Tư Thế Hero Đột Phá (Hero Postures)
1. **Off-Center Left / Right**: Nội dung lệch một phía, tạo khoảng thở lớn phía đối diện.
2. **Dealt Cards**: Các thẻ tính năng/giao diện xếp lớp tự nhiên, mô phỏng bàn làm việc thực.
3. **Split Screen Studio**: Một bên cố định thông tin cốt lõi, một bên cuộn sản phẩm/tính năng.
4. **Columnar / Editorial**: Bố cục phân cột phong cách tạp chí cao cấp với drop cap và pull quotes.
5. **Full-Bleed Visual**: Minh họa hoặc hình ảnh thực tế tràn viền kết hợp typography sắc nét.
6. **Workbench / Interactive Playground**: Người dùng có thể thử nghiệm tính năng ngay tại Hero.
7. **Stat-Led Opening**: Mở đầu bằng các con số ấn tượng và số liệu đo lường thực tế.
8. **Minimalist Headline-Only**: Tiêu đề typography ngoại cỡ đậm chất thẩm mỹ Bauhaus.

### 21 Hình Thái Trang Đích (Macrostructure Shapes)
- *Bento Asymmetric*, *Long Technical Whitepaper*, *Interactive Playground*, *Conversational FAQ*, *Manifesto*, *Split Studio*, *Feature High-Contrast Stack*, *Type Specimen*, *Catalogue Grid*, *Ecosystem Index*, v.v.

---

## 5. Quy Chuẩn Áp Dụng Cho Dự Án `brainzone-web`

1. **Font System**:
   - Headings & Body: `'Be Vietnam Pro'`, `-apple-system`, `sans-serif`.
   - Data / Metrics / Code: `'JetBrains Mono'`, `monospace`.
2. **Bảng Màu Chuẩn (Restrained Palette)**:
   - **Paper (Bề mặt)**: Nền trắng `#FFFFFF`, bề mặt thẻ phụ `#F8FAFC` hoặc `#F9FAFB`.
   - **Ink (Chữ)**: `#101828` (Primary), `#344054` (Secondary), `#475467` / `#667085` (Muted).
   - **Border**: Viền mảnh 1px `#EAECF0` hoặc `#F2F4F7`.
   - **Accent (< 5%)**: Đỏ thương hiệu `#D92D20` (Hover: `#B42318`, Surface tint: `#FEF3F2`).
3. **Thao tác khi nhận yêu cầu thiết kế / tinh chỉnh**:
   - Khai báo ngắn gọn **Hallmark Stamp** (Theme, Shape, Hero Posture, Font Pairing, Primary Accent).
   - Viết code sạch, 100% React Virtual DOM, không phá vỡ tính tương thích ngược.
   - Chạy test / build để đảm bảo chất lượng hoàn hảo.
