import React from 'react';

/**
 * Reusable Review Card Component (Thẻ Đánh Giá & Nhận Xét Của Học Viên)
 * Phục vụ trang chi tiết khóa học (Course Detail Page) và trung tâm phản hồi học viên.
 * Nhận dữ liệu động trực tiếp từ API (GET /api/v1/courses/:id/reviews).
 *
 * @param {Object} props
 * @param {Object} props.review - Dữ liệu đánh giá từ API
 * @param {string|number} props.review.id - ID đánh giá
 * @param {string} props.review.author - Tên người đánh giá (authorName)
 * @param {string} [props.review.role] - Vai trò/nghề nghiệp học viên (vd: "Backend Tech Lead @ VNPAY")
 * @param {string} [props.review.avatarText] - Ký tự đại diện avatar (vd: "TL")
 * @param {string} [props.review.avatarBg] - Màu nền avatar (vd: "bg-blue-600")
 * @param {string} [props.review.avatarUrl] - Link ảnh avatar nếu có
 * @param {number} props.review.rating - Điểm số sao (1 đến 5)
 * @param {string} [props.review.comment] - Nội dung đánh giá chi tiết
 * @param {string} [props.review.date] - Ngày đánh giá (vd: "08/09/2026")
 * @param {boolean} [props.review.isOwn] - Đánh giá của chính người đang đăng nhập
 * @param {boolean} [props.review.isEdited] - Đã từng chỉnh sửa hay chưa
 * @param {number} [props.review.helpfulCount] - Số lượt bấm hữu ích
 * @param {Function} [props.onEdit] - Callback khi sửa đánh giá
 * @param {Function} [props.onDelete] - Callback khi xóa đánh giá
 * @param {Function} [props.onHelpful] - Callback khi bấm hữu ích
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function ReviewCard({
  review = {},
  onEdit,
  onDelete,
  onHelpful,
  className = '',
}) {
  const id = review.id || review.reviewId || '1';
  const author = review.author || review.authorName || review.userName || 'Học viên ẩn danh';
  const role = review.role || review.userRole || review.title || 'Học viên xác thực';
  const avatarUrl = review.avatarUrl || review.avatar;
  const avatarText = review.avatarText || author.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase() || 'HV';
  const avatarBg = review.avatarBg || 'bg-[#0E1424]';
  const rating = Math.min(5, Math.max(1, Math.round(Number(review.rating || 5))));
  const comment = review.comment || review.content || '';
  const date = review.date || review.createdAt || 'Gần đây';
  const isOwn = Boolean(review.isOwn);
  const isEdited = Boolean(review.isEdited || review.updatedAt);
  const helpfulCount = review.helpfulCount || review.likes || 0;

  return (
    <div
      className={`p-5 sm:p-6 rounded-2xl ${
        isOwn ? 'bg-amber-50/30 border-2 border-amber-300' : 'bg-[#F8FAFC] border border-slate-100'
      } space-y-3.5 transition-all ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={author}
              className="w-10 h-10 rounded-full object-cover shadow-xs shrink-0"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div
              className={`w-10 h-10 rounded-full ${avatarBg} text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0`}
            >
              {avatarText}
            </div>
          )}

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-bold text-base sm:text-lg text-[#0E1424]">{author}</span>
              {isOwn && (
                <span className="badge badge-amber font-mono text-[10px] px-2 py-0.5 font-bold">
                  ĐÁNH GIÁ CỦA BẠN
                </span>
              )}
              {isEdited && (
                <span className="text-xs text-slate-400 font-sans italic">(Đã chỉnh sửa)</span>
              )}
            </div>
            <span className="text-[#6E6E7A] block text-xs sm:text-sm mt-0.5">{role}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Star Icons */}
          <div className="flex text-amber-500" aria-label={`${rating} trên 5 sao`}>
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                className={`material-symbols-outlined text-base ${
                  i < rating ? 'text-amber-500' : 'text-slate-200'
                }`}
                style={{ fontVariationSettings: i < rating ? "'FILL' 1" : "'FILL' 0" }}
              >
                star
              </span>
            ))}
          </div>

          {/* Action buttons for review owner */}
          {isOwn && (
            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
              <button
                type="button"
                onClick={() => onEdit && onEdit(review)}
                className="text-slate-500 hover:text-[#E5382E] p-1.5 cursor-pointer transition-colors"
                title="Chỉnh sửa đánh giá"
              >
                <span className="material-symbols-outlined text-base">edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete && onDelete(id)}
                className="text-slate-500 hover:text-rose-600 p-1.5 cursor-pointer transition-colors"
                title="Xóa đánh giá"
              >
                <span className="material-symbols-outlined text-base">delete</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Review content */}
      {comment ? (
        <p className="text-[#3F3F49] text-sm sm:text-base leading-relaxed">
          "{comment}"
        </p>
      ) : (
        <p className="text-slate-400 italic text-xs sm:text-sm">
          (Học viên chỉ chấm điểm sao, không kèm nhận xét văn bản)
        </p>
      )}

      {/* Footer date & helpful */}
      <div className="flex items-center justify-between text-xs text-[#A6A6B0] pt-1">
        <div>Đánh giá ngày {date}</div>
        {typeof onHelpful === 'function' && (
          <button
            type="button"
            onClick={() => onHelpful(review)}
            className="flex items-center gap-1 text-[#6E6E7A] hover:text-[#0E1424] font-medium transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">thumb_up</span>
            <span>Hữu ích {helpfulCount > 0 ? `(${helpfulCount})` : ''}</span>
          </button>
        )}
      </div>
    </div>
  );
}
