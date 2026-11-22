import React, { useMemo } from 'react';

/**
 * Trích xuất YouTube Video ID và thời gian bắt đầu từ đa dạng định dạng URL:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube-nocookie.com/embed/VIDEO_ID
 * - https://youtube.com/shorts/VIDEO_ID
 */
export const extractYouTubeVideoId = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|v\/|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
};

/**
 * Chuẩn hóa URL video phục vụ phát thực tế:
 * - Chuyển đổi container internal `minio:9000` thành `localhost:9000`
 * - Xác định nguồn phát: 'youtube' | 'video' | 'empty'
 */
export const resolveVideoSource = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { type: 'empty', url: null };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { type: 'empty', url: null };
  }

  // 1. Kiểm tra xem có phải URL YouTube hay không
  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    // Trích xuất timestamp nếu có (ví dụ: ?t=120 hoặc &t=2m30s)
    let startSeconds = 0;
    const timeMatch = trimmed.match(/[?&]t=(\d+h)?(\d+m)?(\d+s?)?/i);
    if (timeMatch) {
      const hours = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
      const mins = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const secs = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
      startSeconds = hours * 3600 + mins * 60 + secs;
    }
    return {
      type: 'youtube',
      videoId: ytId,
      rawUrl: trimmed,
      startSeconds
    };
  }

  // 2. Xử lý đường dẫn video upload trực tiếp (MinIO, S3, Blob, CDN, MP4, WebM)
  let directUrl = trimmed;
  if (directUrl.includes('minio:9000')) {
    directUrl = directUrl.replace('http://minio:9000', 'http://localhost:9000');
  }

  // Nếu là relative path MinIO (ví dụ: 'videos/intro.mp4')
  if (!directUrl.startsWith('http://') && !directUrl.startsWith('https://') && !directUrl.startsWith('blob:') && !directUrl.startsWith('data:')) {
    const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
    const minioBucket = import.meta.env?.VITE_MINIO_BUCKET || 'lms-docs';
    directUrl = `${minioEndpoint}/${minioBucket}/${directUrl.replace(/^\/+/, '')}`;
  }

  return {
    type: 'video',
    url: directUrl,
    rawUrl: trimmed
  };
};

/**
 * Component VideoPlayerEmbed:
 * - Nhúng iframe đối với video YouTube từ URL
 * - Sử dụng thẻ <video> đối với video tải lên trực tiếp (MinIO S3 / file nội bộ / direct URL)
 * - Hiển thị fallback UI mượt mà khi chưa có URL
 */
export default function VideoPlayerEmbed({
  url,
  title = 'Bài giảng video',
  poster = '',
  autoPlay = false,
  controls = true,
  className = '',
  aspectRatio = 'aspect-video',
  onEnded,
  onError
}) {
  const source = useMemo(() => resolveVideoSource(url), [url]);

  if (source.type === 'youtube') {
    const embedUrl = `https://www.youtube-nocookie.com/embed/${source.videoId}?autoplay=${
      autoPlay ? 1 : 0
    }&rel=0&modestbranding=1&enablejsapi=1${
      source.startSeconds ? `&start=${source.startSeconds}` : ''
    }`;

    return (
      <div className={`relative w-full ${aspectRatio} bg-black overflow-hidden rounded-xl shadow-md ${className}`}>
        <iframe
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
          loading="lazy"
        />
      </div>
    );
  }

  if (source.type === 'video') {
    return (
      <div className={`relative w-full ${aspectRatio} bg-black overflow-hidden rounded-xl shadow-md ${className}`}>
        <video
          src={source.url}
          title={title}
          poster={poster || undefined}
          controls={controls}
          autoPlay={autoPlay}
          playsInline
          onEnded={onEnded}
          onError={onError}
          className="w-full h-full object-contain"
        >
          Trình duyệt của bạn không hỗ trợ phát thẻ video HTML5.
        </video>
      </div>
    );
  }

  // Fallback UI khi chưa có đường dẫn video
  return (
    <div
      className={`relative w-full ${aspectRatio} bg-slate-900 border border-slate-800 rounded-xl flex flex-col items-center justify-center p-6 text-center text-slate-400 select-none ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-3xl text-slate-400">videocam_off</span>
      </div>
      <p className="text-sm font-semibold text-slate-200">Chưa có liên kết video</p>
      <p className="text-xs text-slate-400 mt-1 max-w-sm">
        Vui lòng dán đường dẫn YouTube hoặc tải video bài giảng lên máy chủ lưu trữ.
      </p>
    </div>
  );
}
