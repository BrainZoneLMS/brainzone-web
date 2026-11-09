import React from 'react';

/**
 * Reusable Instructor Card Component (Thẻ Giảng Viên)
 * Phục vụ hiển thị đội ngũ giảng viên tại Trang chủ (HomePage) và Giảng viên khóa học (CourseDetailPage).
 * Tự động chuyển đổi mượt mà giữa dữ liệu API Backend (Object) và dữ liệu tĩnh (Array).
 *
 * @param {Object} props
 * @param {Object|Array} props.instructor - Dữ liệu giảng viên từ API hoặc danh sách
 * @param {'grid'|'banner'|'compact'} [props.variant='grid'] - Kiểu hiển thị card
 * @param {Function} [props.onClick] - Callback khi bấm vào giảng viên
 * @param {string} [props.className] - CSS class bổ sung
 */
export default function InstructorCard({
  instructor = {},
  variant = 'grid',
  onClick,
  className = '',
}) {
  // Normalizer: Hỗ trợ cả Object từ API Backend và Mảng [name, title, bio, avatar]
  let name = 'TS. Nguyễn Hoàng Nam';
  let title = 'Chủ Nhiệm Bộ Môn Kiến Trúc';
  let bio = 'Principal Distributed Architect • 15 năm kinh nghiệm thiết kế Core Banking & Fintech quy mô 50,000+ TPS.';
  let avatar = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png';
  let badge = 'CHỦ NHIỆM BỘ MÔN';

  if (Array.isArray(instructor)) {
    name = instructor[0] || name;
    title = instructor[1] || title;
    bio = instructor[2] || bio;
    avatar = instructor[3] || avatar;
  } else if (instructor && typeof instructor === 'object') {
    name = instructor.name || instructor.fullName || name;
    title = instructor.title || instructor.headline || instructor.role || title;
    bio = instructor.bio || instructor.description || instructor.summary || bio;
    avatar = instructor.avatar || instructor.avatarUrl || instructor.image || avatar;
    badge = instructor.badge || (instructor.isHead ? 'CHỦ NHIỆM BỘ MÔN' : 'GIẢNG VIÊN CAO CẤP');
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'GV';

  // Variant 1: Banner / Detail (Nằm ngang trong trang Course Detail)
  if (variant === 'banner' || variant === 'detail') {
    return (
      <div
        onClick={() => onClick && onClick(instructor)}
        className={`bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs flex items-start sm:items-center gap-5 sm:gap-6 ${
          onClick ? 'cursor-pointer hover:border-brand-300' : ''
        } transition-all ${className}`}
      >
        {avatar ? (
          <img
            src={avatar}
            alt={name}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0 shadow-md border border-slate-100"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.classList.remove('hidden');
              }
            }}
          />
        ) : null}
        <div
          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#E5382E] text-white flex items-center justify-center font-black text-xl sm:text-2xl shrink-0 shadow-md ${
            avatar ? 'hidden' : ''
          }`}
        >
          {initials}
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]">{name}</h3>
            {badge && (
              <span className="badge badge-red text-xs px-3 py-1 font-bold">
                {badge}
              </span>
            )}
          </div>
          <div className="text-sm sm:text-base text-[#555562] leading-relaxed">
            {bio}
          </div>
        </div>
      </div>
    );
  }

  // Variant 2: Compact (Nằm gọn gàng trong sidebar hoặc preview popup)
  if (variant === 'compact') {
    return (
      <div
        onClick={() => onClick && onClick(instructor)}
        className={`flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] ${
          onClick ? 'cursor-pointer hover:bg-slate-100' : ''
        } transition-all ${className}`}
      >
        <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0">
          <img
            src={avatar}
            alt={name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png';
            }}
          />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#0E1424] truncate">{name}</div>
          <div className="text-xs text-[#6E6E7A] truncate">{title}</div>
        </div>
      </div>
    );
  }

  // Variant 3: Grid (Thẻ card ảnh chân dung 4/5 chuẩn HomePage)
  return (
    <article
      onClick={() => onClick && onClick(instructor)}
      className={`card bg-white border border-[#ECECF1] rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-md hover:border-brand-300 transition-all group ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="ph aspect-[4/5] relative overflow-hidden bg-slate-100">
        <img
          src={avatar}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/nam.png';
          }}
        />
      </div>
      <div className="p-4 space-y-1 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-navy-900 group-hover:text-brand-500 transition-colors">
            {name}
          </h3>
          <div className="text-xs sm:text-sm font-semibold text-brand-500 mt-0.5">
            {title}
          </div>
        </div>
        <div className="text-xs text-[#6E6E7A] line-clamp-2 mt-2 leading-relaxed">
          {bio}
        </div>
      </div>
    </article>
  );
}
