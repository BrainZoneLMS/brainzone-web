import React, { useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Reusable Course Card Component (Thẻ Khóa Học)
 * Phục vụ danh mục khóa học, tìm kiếm, lọc và gợi ý liên quan.
 * Hỗ trợ nhận dữ liệu trực tiếp từ API (GET /api/v1/courses) hoặc format chuẩn.
 *
 * @param {Object} props
 * @param {Object} props.course - Dữ liệu khóa học từ API
 * @param {string|number} props.course.id - ID khóa học
 * @param {string} props.course.title - Tên khóa học
 * @param {string} [props.course.description] - Mô tả ngắn (desc)
 * @param {string} [props.course.category] - Chủ đề đào tạo (cl): MICROSERVICES, CLOUD NATIVE, DEVOPS...
 * @param {string} [props.course.difficulty] - Cấp độ (d): BEG | INT | ADV | ALL
 * @param {string} [props.course.thumbnail] - Đường dẫn ảnh bìa (img)
 * @param {Object|string} [props.course.instructor] - Thông tin giảng viên { name, avatar } hoặc index
 * @param {number} [props.course.durationHours] - Thời lượng học tính bằng giờ (h)
 * @param {number} [props.course.rating] - Đánh giá sao TB (r)
 * @param {number} [props.course.reviewsCount] - Số lượt đánh giá (rv)
 * @param {number} [props.course.price] - Học phí VND (p). 0 = Miễn phí
 * @param {boolean} [props.isFavorite] - Trạng thái yêu thích
 * @param {Function} [props.onFavoriteToggle] - Callback khi bấm tim
 * @param {Function} [props.onSelect] - Callback khi click card
 */
export default function CourseCard({
  course = {},
  isFavorite: initialFavorite = false,
  onFavoriteToggle,
  onSelect,
  className = '',
}) {
  const [favorite, setFavorite] = useState(initialFavorite);

  // Normalizer: Hỗ trợ linh hoạt cả API camelCase lẫn định dạng ngắn gọn
  const id = course.id || course.courseId || course.slug || '1';
  const title = course.title || 'Khóa học chuyên sâu';
  const description = course.description || course.desc || 'Chương trình đào tạo thực chiến chuẩn Enterprise tại BrainZone.';
  const category = (course.category || course.cl || 'MICROSERVICES').toUpperCase();
  const difficulty = course.difficulty || course.d || 'ALL';
  const thumbnail = course.thumbnail || course.img || 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png';
  
  // Xử lý giảng viên (Object hoặc String)
  let instructorName = 'TS. Nguyễn Hoàng Nam';
  let instructorAvatar = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png';
  if (typeof course.instructor === 'object' && course.instructor) {
    instructorName = course.instructor.name || instructorName;
    instructorAvatar = course.instructor.avatar || instructorAvatar;
  } else if (typeof course.instructor === 'string') {
    instructorName = course.instructor;
  } else if (course.instructorName) {
    instructorName = course.instructorName;
    if (course.instructorAvatar) instructorAvatar = course.instructorAvatar;
  }

  const durationHours = course.durationHours ?? course.h ?? 48;
  const rating = Number(course.rating ?? course.r ?? 4.9).toFixed(1);
  const reviewsCount = Number(course.reviewsCount ?? course.rv ?? 1420).toLocaleString();
  const price = Number(course.price ?? course.p ?? 0);
  const detailUrl = course.detailUrl || `/course-detail?id=${id}`;

  const diffLabels = {
    BEG: 'CƠ BẢN',
    INT: 'TRUNG CẤP',
    ADV: 'NÂNG CAO',
    ALL: 'MỌI CẤP ĐỘ',
  };
  const diffBadgeText = diffLabels[difficulty] || difficulty;

  const handleHeartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !favorite;
    setFavorite(next);
    if (typeof onFavoriteToggle === 'function') {
      onFavoriteToggle(id, next);
    }
  };

  const formatPrice = (amt) => {
    if (!amt || amt === 0) return 'MIỄN PHÍ';
    return amt.toLocaleString('vi-VN') + ' đ';
  };

  return (
    <article
      onClick={() => onSelect && onSelect(course)}
      className={`card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-lg hover:border-brand-300 transition-all duration-300 ${className}`}
    >
      {/* Thumbnail + Badges */}
      <div className="ph aspect-video relative overflow-hidden bg-slate-100">
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png';
          }}
        />
        <span className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur text-xs sm:text-sm font-extrabold text-brand-500 shadow-sm">
          {diffBadgeText}
        </span>
        <button
          type="button"
          onClick={handleHeartClick}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur shadow-sm flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer"
          title={favorite ? 'Bỏ lưu khóa học' : 'Lưu vào mục yêu thích'}
        >
          <span
            className={`material-symbols-outlined text-lg transition-colors ${
              favorite ? 'text-brand-500' : 'text-[#6E6E7A] hover:text-brand-500'
            }`}
            style={{ fontVariationSettings: favorite ? "'FILL' 1" : "'FILL' 0" }}
          >
            favorite
          </span>
        </button>
      </div>

      {/* Card Content */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col gap-3">
        {/* Category Tag */}
        <div className="text-xs sm:text-sm font-extrabold text-brand-500 uppercase tracking-wider font-mono">
          {category}
        </div>

        {/* Course Title */}
        <h3 className="text-lg sm:text-xl font-bold text-navy-900 leading-snug line-clamp-2">
          <Link to={detailUrl} className="hover:text-brand-500 transition-colors">
            {title}
          </Link>
        </h3>

        {/* Short Description */}
        <p className="text-sm sm:text-base text-[#6E6E7A] line-clamp-2 leading-relaxed">
          {description}
        </p>

        {/* Instructor */}
        <div className="flex items-center gap-2.5 text-sm sm:text-base text-[#17171C] pt-1">
          <span className="inst-avatar ph w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 bg-slate-100 border border-slate-200">
            <img
              src={instructorAvatar}
              alt={instructorName}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png';
              }}
            />
          </span>
          <span className="font-semibold truncate">{instructorName}</span>
        </div>

        {/* Metrics: Duration & Rating */}
        <div className="flex items-center gap-4 text-sm sm:text-base text-[#6E6E7A] font-medium pt-1">
          <span className="flex items-center gap-1.5 font-mono text-xs sm:text-sm">
            <span className="material-symbols-outlined text-lg sm:text-xl text-[#6E6E7A]">schedule</span>
            {durationHours} giờ
          </span>
          <span className="flex items-center gap-1.5 font-mono text-xs sm:text-sm">
            <span className="material-symbols-outlined text-amber-500 text-lg sm:text-xl">star</span>
            <strong className="text-navy-900">{rating}</strong>
            <span className="text-[#A6A6B0]">({reviewsCount})</span>
          </span>
        </div>

        {/* Price & CTA Link */}
        <div className="mt-auto pt-4 border-t border-[#ECECF1] flex items-center justify-between">
          <span
            className={`text-xl sm:text-2xl font-black font-mono ${
              price === 0 ? 'text-emerald-600' : 'text-navy-900'
            }`}
          >
            {formatPrice(price)}
          </span>
          <Link
            to={detailUrl}
            className="w-11 h-11 rounded-xl bg-brand-50 text-brand-500 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-colors shadow-2xs group-hover:bg-brand-500 group-hover:text-white"
            title="Xem chi tiết khóa học"
          >
            <span className="material-symbols-outlined text-xl">arrow_forward</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
