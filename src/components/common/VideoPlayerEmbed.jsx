import React, { useEffect, useMemo, useRef } from 'react';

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

  // Nếu là relative path MinIO (ví dụ: 'seed-videos/01_java_oop_co_ban.mp4')
  if (!directUrl.startsWith('http://') && !directUrl.startsWith('https://') && !directUrl.startsWith('blob:') && !directUrl.startsWith('data:')) {
    const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
    const minioBucket = import.meta.env?.VITE_MINIO_MEDIA_BUCKET || 'lms-media';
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
 * - Nhúng iframe đối với video YouTube từ URL (ổn định src để không reload lại iframe khi play/pause/timeupdate)
 * - Sử dụng thẻ <video> đối với video tải lên trực tiếp (MinIO S3 / file nội bộ / direct URL)
 * - Hiển thị fallback UI mượt mà khi chưa có URL
 */
export default function VideoPlayerEmbed({
  url,
  title = 'Bài giảng video',
  poster = '',
  autoPlay = false,
  controls = true,
  isLoading = false,
  playbackRate = 1.0,
  startAtSeconds = 0,
  seekTrigger = 0,
  className = '',
  aspectRatio = 'aspect-video',
  onPlay,
  onPause,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
  onError
}) {
  const source = useMemo(() => resolveVideoSource(url), [url]);
  const videoRef = useRef(null);
  const iframeRef = useRef(null);
  const appliedSeekRef = useRef('');

  // Giữ callback refs ổn định để không re-bind listener khi parent re-render
  const callbacksRef = useRef({ onPlay, onPause, onTimeUpdate, onLoadedMetadata, onEnded, onError });
  useEffect(() => {
    callbacksRef.current = { onPlay, onPause, onTimeUpdate, onLoadedMetadata, onEnded, onError };
  }, [onPlay, onPause, onTimeUpdate, onLoadedMetadata, onEnded, onError]);

  // Chốt giá trị autoplay ban đầu theo từng video/seek để không làm reload iframe khi người dùng bấm Play/Pause
  const embedUrl = useMemo(() => {
    if (source.type !== 'youtube') return '';
    const startSec = seekTrigger > 0
      ? Math.max(0, Math.floor(startAtSeconds || 0))
      : (source.startSeconds || (startAtSeconds > 0 ? Math.floor(startAtSeconds) : 0));
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    return `https://www.youtube.com/embed/${source.videoId}?autoplay=${
      autoPlay ? 1 : 0
    }&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(currentOrigin)}${
      startSec ? `&start=${startSec}` : ''
    }`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.type, source.videoId, source.startSeconds, seekTrigger, autoPlay, startAtSeconds]);

  // Áp dụng tốc độ phát cho thẻ <video>
  useEffect(() => {
    if (source.type === 'video' && videoRef.current) {
      videoRef.current.playbackRate = Number(playbackRate || 1.0);
    }
  }, [playbackRate, source.type, source.url]);

  // Tua tới mốc startAtSeconds cho thẻ <video> chỉ khi seekTrigger thay đổi
  useEffect(() => {
    if (source.type !== 'video' || !videoRef.current || seekTrigger <= 0) return;
    const key = `${source.url}:${seekTrigger}`;
    if (appliedSeekRef.current === key) return;
    if (videoRef.current.readyState >= 1) {
      videoRef.current.currentTime = Math.max(0, Number(startAtSeconds || 0));
      if (autoPlay) {
        videoRef.current.play().catch(() => {});
      }
      appliedSeekRef.current = key;
    }
  }, [seekTrigger, startAtSeconds, autoPlay, source.type, source.url]);

  // Lắng nghe sự kiện từ YouTube IFrame API (postMessage) & tương tác trực tiếp
  useEffect(() => {
    if (source.type !== 'youtube') return;

    // Bắt tay gửi tín hiệu listening định kỳ trong 3.5 giây đầu
    const sendListening = () => {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'listening', id: source.videoId }),
          '*'
        );
      } catch {}
    };

    const handshakeTimer = setInterval(sendListening, 500);
    const stopHandshake = setTimeout(() => clearInterval(handshakeTimer), 3500);

    const handleMessage = (event) => {
      if (
        !event.origin ||
        (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))
      ) {
        return;
      }

      let msg = event.data;
      if (typeof msg === 'string') {
        try {
          msg = JSON.parse(msg);
        } catch {
          return;
        }
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.event === 'onStateChange') {
        if (msg.info === 1) callbacksRef.current.onPlay?.();
        else if (msg.info === 2) callbacksRef.current.onPause?.();
        else if (msg.info === 0) callbacksRef.current.onEnded?.();
      } else if (msg.event === 'infoDelivery' && msg.info) {
        if (msg.info.playerState === 1) callbacksRef.current.onPlay?.();
        else if (msg.info.playerState === 2) callbacksRef.current.onPause?.();
        else if (msg.info.playerState === 0) callbacksRef.current.onEnded?.();

        if (typeof msg.info.currentTime === 'number') {
          callbacksRef.current.onTimeUpdate?.(msg.info.currentTime, msg.info.duration);
        }
        if (typeof msg.info.duration === 'number' && msg.info.duration > 0) {
          callbacksRef.current.onLoadedMetadata?.(msg.info.duration);
        }
      }
    };

    // Bắt sự kiện focus vào iframe (người dùng bấm Play trực tiếp trên video YouTube)
    const handleBlur = () => {
      setTimeout(() => {
        if (document.activeElement === iframeRef.current) {
          callbacksRef.current.onPlay?.();
        }
      }, 150);
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('blur', handleBlur);

    return () => {
      clearInterval(handshakeTimer);
      clearTimeout(stopHandshake);
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('blur', handleBlur);
    };
  }, [source.type, source.videoId]);

  if (source.type === 'youtube') {
    return (
      <div 
        className={`relative w-full ${aspectRatio} bg-black overflow-hidden rounded-xl shadow-md cursor-pointer ${className}`}
        onClick={() => callbacksRef.current.onPlay?.()}
      >
        <iframe
          ref={iframeRef}
          src={embedUrl}
          title={title}
          onLoad={() => {
            try {
              iframeRef.current?.contentWindow?.postMessage(
                JSON.stringify({ event: 'listening', id: source.videoId }),
                '*'
              );
            } catch {
              // ignore
            }
          }}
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
          ref={videoRef}
          src={source.url}
          title={title}
          poster={poster || undefined}
          controls={controls}
          autoPlay={autoPlay}
          playsInline
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            vid.playbackRate = Number(playbackRate || 1.0);
            if (seekTrigger > 0 && appliedSeekRef.current !== `${source.url}:${seekTrigger}`) {
              vid.currentTime = Math.max(0, Number(startAtSeconds || 0));
              appliedSeekRef.current = `${source.url}:${seekTrigger}`;
            }
            callbacksRef.current.onLoadedMetadata?.(vid.duration);
          }}
          onPlay={() => callbacksRef.current.onPlay?.()}
          onPause={() => callbacksRef.current.onPause?.()}
          onTimeUpdate={(e) => callbacksRef.current.onTimeUpdate?.(e.currentTarget.currentTime, e.currentTarget.duration)}
          onEnded={() => callbacksRef.current.onEnded?.()}
          onError={(e) => callbacksRef.current.onError?.(e)}
          className="w-full h-full object-contain"
        >
          Trình duyệt của bạn không hỗ trợ phát thẻ video HTML5.
        </video>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className={`relative w-full ${aspectRatio} bg-[#0A0E17] rounded-xl ${className}`}
      />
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
