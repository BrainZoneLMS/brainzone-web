import React, { useState } from 'react';

/**
 * Kiểm tra xem một chuỗi có phải là URL / đường dẫn ảnh hay không
 */
export const isImageUrl = (val) => {
  if (!val || typeof val !== 'string') return false;
  const s = val.trim();
  if (!s) return false;
  return (
    s.startsWith('http://') ||
    s.startsWith('https://') ||
    s.startsWith('data:') ||
    s.startsWith('blob:') ||
    s.startsWith('/') ||
    s.includes('/') ||
    /\.(png|jpe?g|svg|webp|gif|ico)(\?.*)?$/i.test(s)
  );
};

/**
 * Chuẩn hóa tên biểu tượng Google Material Symbol hợp lệ
 */
export const sanitizeIconSymbol = (val) => {
  if (!val || typeof val !== 'string') return 'category';
  const s = val.trim();
  if (/^[a-z0-9_-]+$/i.test(s) && !s.includes('/') && !s.includes('.')) {
    return s;
  }
  return 'category';
};

/**
 * Component hiển thị Biểu tượng Danh mục thông minh:
 * - Nếu là URL ảnh: hiển thị thẻ <img> nhỏ gọn, tự động fallback nếu ảnh hỏng
 * - Nếu là tên Material Symbol: hiển thị <span className="material-symbols-outlined">
 * - Luôn bảo đảm không bị tràn vỡ layout và lỗi font text thô ra ngoài
 */
export default function CategoryIcon({
  icon,
  iconUrl,
  name = 'Danh mục',
  size = 'md', // 'sm' (16px), 'md' (20px), 'lg' (24px)
  className = ''
}) {
  const [hasError, setHasError] = useState(false);

  const rawUrl = iconUrl || (isImageUrl(icon) ? icon : null);
  const symbol = sanitizeIconSymbol(icon);

  const imgSize = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const iconSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  if (rawUrl && !hasError) {
    return (
      <img
        src={rawUrl}
        alt={name}
        className={`${imgSize} object-contain shrink-0 ${className}`}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <span className={`material-symbols-outlined ${iconSize} shrink-0 select-none ${className}`}>
      {symbol}
    </span>
  );
}
