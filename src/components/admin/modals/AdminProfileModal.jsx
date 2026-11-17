/**
 * AdminProfileModal hiện tại đã được chuẩn hóa và hợp nhất vào ProfileModal dùng chung
 * cho cả Admin, Instructor và Student (src/components/common/ProfileModal.jsx).
 *
 * Quy chuẩn API:
 * - Lấy thông tin hồ sơ: GET /api/v1/user/me
 * - Cập nhật thông tin & ảnh đại diện: PATCH /api/v1/user/me (không dùng upload avatar riêng)
 * - Đổi mật khẩu: POST /api/v1/user/me/change-password
 */
import ProfileModal from '../../common/ProfileModal';

export default ProfileModal;
