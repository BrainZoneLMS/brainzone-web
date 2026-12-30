import React, { useEffect, useMemo, useRef, useState } from 'react';
import Footer from '../../components/common/Footer';
import AnimatedTitle from '../../components/common/AnimatedTitle';
import courseService from '../../api/course-service';
import {
  resolveCategoryBannerUrl,
  getCategoryFallbackImage
} from '../../components/admin/tabs/AdminCategoriesTab';
import '../../styles/home.css';
import '../../styles/about.css';
import centerIntroVideo from '../../../video/brainzone-intro.mp4';

/* =========================================================
   1. The BrainZone Center — Video giới thiệu
   ========================================================= */
const CENTER_VIDEO_URL = centerIntroVideo;
const CENTER_VIDEO_POSTER =
  'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png';

/* =========================================================
   2. Đội ngũ giảng viên — Chuyển động tự động sau mỗi 3 giây
   ========================================================= */
const INSTRUCTORS = [
  {
    code: '01',
    name: 'TS. Nguyễn Hoàng Nam',
    role: 'Giảng viên chính & Kiến trúc sư trưởng',
    specialties: 'Microservices • Domain-Driven Design • PostgreSQL',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-1.png',
    initials: 'NH',
    bio: 'Hơn 10 năm nghiên cứu và thiết kế hệ thống phân tán chịu tải cao. Phụ trách thẩm định chất lượng học thuật, chuẩn hóa giáo trình và trực tiếp giảng dạy các học phần kiến trúc phần mềm chuyên sâu.'
  },
  {
    code: '02',
    name: 'ThS. Trần Minh Đức',
    role: 'Giảng viên chuyên môn Hệ thống',
    specialties: 'Observability • Kubernetes • CI/CD',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-2.png',
    initials: 'TM',
    bio: 'Tập trung hướng dẫn vận hành hạ tầng Cloud Native, giám sát hiệu năng hệ thống và xây dựng quy trình triển khai tự động bám sát môi trường doanh nghiệp.'
  },
  {
    code: '03',
    name: 'KS. Nguyễn Ngọc Hoàng Anh',
    role: 'Giảng viên chuyên môn Kiến trúc Dữ liệu',
    specialties: 'Kafka • Event Sourcing • Clean Architecture',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Women-2.png',
    initials: 'HA',
    bio: 'Chuyên sâu về kiến trúc hướng sự kiện, xử lý luồng dữ liệu lớn và trực tiếp phản hồi chi tiết các bài tập thiết kế hệ thống cho học viên.'
  },
  {
    code: '04',
    name: 'KS. Lê Quốc Bảo',
    role: 'Giảng viên chuyên môn Bảo mật & API',
    specialties: 'API Security • gRPC & REST',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-3.png',
    initials: 'LQ',
    bio: 'Đồng hành cùng học viên trong các chuyên đề bảo mật API, phân quyền truy cập theo vai trò và tối ưu giao tiếp dịch vụ ổn định, an toàn.'
  }
];

/* =========================================================
   3. Các chương trình có thể phù hợp với bạn
      Giữ nguyên thiết kế Bento (1 banner rộng + 2 thẻ dưới)
      Chỉ lấy ảnh và thông tin từ danh mục khóa học Admin
   ========================================================= */
const buildFlatCategories = (rawList) => {
  const source = (Array.isArray(rawList) ? rawList : []).filter(
    (item) => item && item.isActive !== false && item.status !== 'HIDDEN'
  );
  const result = [];
  const seen = new Set();

  const pushNode = (cat, idx) => {
    if (!cat || cat.isActive === false || cat.status === 'HIDDEN') return;
    const id = String(cat?.categoryId || cat?.id || cat?.category_id || `cat-${idx}-${result.length}`);
    if (seen.has(id)) return;
    seen.add(id);

    const rawName = cat?.name || cat?.title || 'Danh mục khóa học';
    const trimmedName = String(rawName).trim();
    const isNodeMicroservices = /^(backend engineering|node\.js\s*&\s*microservices|kiến trúc microservices?)$/i.test(
      trimmedName
    );
    const hasDataScience = /khoa học dữ liệu/i.test(trimmedName);
    const name = isNodeMicroservices
      ? 'Kiến trúc Microservices'
      : hasDataScience
        ? trimmedName.replace(/khoa học dữ liệu/gi, 'Thiết kế Dịch vụ Web')
        : rawName;
    const nodeMicroservicesImg =
      'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png';

    result.push({
      id,
      name,
      description:
        cat?.description ||
        cat?.desc ||
        'Lộ trình đào tạo được thiết kế và quản lý trên hệ thống BrainZone.',
      courseCount: Number(cat?.courseCount ?? cat?.coursesCount ?? 0),
      img: isNodeMicroservices ? nodeMicroservicesImg : resolveCategoryBannerUrl(cat),
      fallbackImg: isNodeMicroservices ? nodeMicroservicesImg : getCategoryFallbackImage(cat)
    });

    if (Array.isArray(cat?.children)) {
      cat.children.forEach((child, cIdx) => pushNode(child, `${idx}-${cIdx}`));
    }
  };

  source.forEach((cat, idx) => pushNode(cat, idx));
  return result;
};

const SECONDARY_CARD_STYLES = [
  { tintClass: 'about-bento-teal', titleColor: 'text-[#0B4B52]' },
  { tintClass: 'about-bento-slate', titleColor: 'text-[#0E1424]' }
];

/* =========================================================
   4. Hệ thống trung tâm — Lưới ô hình ảnh bất đối xứng (7/5 + 5/7)
   Thay URL `img` bằng ảnh cơ sở thực tế khi sẵn sàng
   ========================================================= */
const CENTER_GALLERY = [
  {
    code: 'CS-01',
    city: 'TP. Hồ Chí Minh',
    name: 'Trụ sở chính BrainZone Center',
    detail: 'Phòng học thực hành, không gian thảo luận & điều phối học thuật',
    img: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png',
    spanClass: 'lg:col-span-7'
  },
  {
    code: 'CS-02',
    city: 'Hà Nội',
    name: 'Cơ sở đào tạo miền Bắc',
    detail: 'Tư vấn lộ trình & không gian học tập kết hợp trực tiếp',
    img: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png',
    spanClass: 'lg:col-span-5'
  }
];

const SLIDE_INTERVAL_MS = 3000;

function SafeImage({ src, fallbackSrc, alt, fallbackLabel = 'BZ', className = '' }) {
  const [imgState, setImgState] = useState({ currentSrc: src, failedPrimary: false, failedAll: false });

  useEffect(() => {
    setImgState({ currentSrc: src, failedPrimary: false, failedAll: false });
  }, [src]);

  if (imgState.failedAll || !imgState.currentSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-[#0E1424] text-white font-mono font-bold text-xl select-none ${className}`}
        aria-label={alt}
      >
        {fallbackLabel}
      </div>
    );
  }

  return (
    <img
      src={imgState.currentSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (!imgState.failedPrimary && fallbackSrc && fallbackSrc !== imgState.currentSrc) {
          setImgState({ currentSrc: fallbackSrc, failedPrimary: true, failedAll: false });
        } else {
          setImgState((prev) => ({ ...prev, failedAll: true }));
        }
      }}
      className={className}
    />
  );
}

function RevealSection({ children, className = '', id, delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      style={{ '--reveal-delay': `${delay}ms` }}
      className={`about-reveal ${visible ? 'is-in' : ''} ${className}`}
    >
      {children}
    </section>
  );
}

export default function AboutPage() {
  const [activeInstructor, setActiveInstructor] = useState(0);
  const [activeProgramVideo, setActiveProgramVideo] = useState(2);
  const [adminCategories, setAdminCategories] = useState([]);
  const videoRef = useRef(null);
  const audioControlRef = useRef(null);
  const lastVolumeRef = useRef(0.7);
  const [videoVolume, setVideoVolume] = useState(0);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);
  const [isVideoPaused, setIsVideoPaused] = useState(false);

  // Đồng bộ âm lượng và trạng thái tắt tiếng (mặc định volume = 0, muted = true để autoplay)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const effectiveMuted = isVideoMuted || videoVolume <= 0;
    video.volume = Math.max(0, Math.min(1, videoVolume));
    video.muted = effectiveMuted;
  }, [videoVolume, isVideoMuted]);

  // Thu gọn thanh kéo âm lượng khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isVolumeOpen) return undefined;
    const handlePointerDown = (e) => {
      if (audioControlRef.current && !audioControlRef.current.contains(e.target)) {
        setIsVolumeOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsVolumeOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVolumeOpen]);

  const handleToggleMute = () => {
    const video = videoRef.current;
    const currentlyMuted = isVideoMuted || videoVolume <= 0;
    setIsVolumeOpen(true);

    if (currentlyMuted) {
      const nextVol = lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.7;
      setVideoVolume(nextVol);
      setIsVideoMuted(false);
      if (video) {
        video.volume = nextVol;
        video.muted = false;
        if (video.paused) video.play().catch(() => {});
      }
    } else {
      lastVolumeRef.current = videoVolume;
      setVideoVolume(0);
      setIsVideoMuted(true);
      if (video) {
        video.volume = 0;
        video.muted = true;
      }
    }
  };

  const handleVolumeChange = (e) => {
    const nextVol = Number(e.target.value);
    const video = videoRef.current;
    setVideoVolume(nextVol);
    if (nextVol > 0) {
      lastVolumeRef.current = nextVol;
      setIsVideoMuted(false);
      if (video) {
        video.volume = nextVol;
        video.muted = false;
        if (video.paused) video.play().catch(() => {});
      }
    } else {
      setIsVideoMuted(true);
      if (video) {
        video.volume = 0;
        video.muted = true;
      }
    }
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const effectiveVolume = isVideoMuted ? 0 : videoVolume;
  const volumePercent = Math.round(effectiveVolume * 100);
  const volumeIcon =
    effectiveVolume <= 0 ? 'volume_off' : effectiveVolume < 0.5 ? 'volume_down' : 'volume_up';

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Về chúng tôi — BrainZone LMS';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Lấy ảnh bìa & danh mục khóa học đã tạo trong Admin (GET /api/v1/categories)
  useEffect(() => {
    let active = true;
    courseService
      .getCategories()
      .then((res) => {
        if (!active) return;
        const payload = res?.data !== undefined ? res.data : res;
        const rawList = Array.isArray(payload) ? payload : payload?.content || [];
        setAdminCategories(buildFlatCategories(rawList));
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[AboutPage] Error loading categories:', err?.message);
        setAdminCategories([]);
      });

    return () => {
      active = false;
    };
  }, []);

  // Luôn giữ đủ 3 card quạt (banner trên) + 2 card bên dưới đúng thiết kế gốc
  const { featuredProgram, deckItems, secondaryPrograms } = useMemo(() => {
    const list = adminCategories;
    const pick = (index) => (list.length > 0 ? list[index % list.length] : null);

    const topCat = pick(0);
    const deck = [0, 1, 2].map((idx) => {
      const cat = pick(idx);
      return {
        key: cat ? `${cat.id}-${idx}` : `empty-${idx}`,
        label: cat?.courseCount > 0 ? `${cat.courseCount} khóa học` : `Danh mục 0${idx + 1}`,
        title: cat?.name || 'Đang cập nhật danh mục',
        img: cat?.img || getCategoryFallbackImage(null),
        fallbackImg: cat?.fallbackImg || getCategoryFallbackImage(null)
      };
    });

    const bottom = SECONDARY_CARD_STYLES.map((style, idx) => {
      const cat = pick(idx + 1) || pick(0);
      return {
        id: cat ? `${cat.id}-sub-${idx}` : `sub-${idx}`,
        tintClass: style.tintClass,
        titleColor: style.titleColor,
        title: cat?.name || 'Chuyên đề đào tạo',
        description:
          cat?.description ||
          'Lộ trình đào tạo được thiết kế và quản lý trên hệ thống BrainZone LMS.',
        meta: cat?.courseCount > 0 ? `${cat.courseCount} khóa học` : 'Danh mục khóa học',
        overlayTitle: cat?.name || 'Đang cập nhật danh mục',
        img: cat?.img || getCategoryFallbackImage(null),
        fallbackImg: cat?.fallbackImg || getCategoryFallbackImage(null)
      };
    });

    return {
      featuredProgram: {
        title: topCat?.name || 'Phát triển Phần mềm & Microservices',
        description:
          topCat?.description ||
          'Xây dựng nền tảng kiến trúc hệ thống bài bản, từ thiết kế dịch vụ, giao tiếp API đến xử lý lỗi thực tế trong dự án quy mô lớn.'
      },
      deckItems: deck,
      secondaryPrograms: bottom
    };
  }, [adminCategories]);

  // Auto-transition giảng viên và 3 khung xếp quạt mỗi 3 giây
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return undefined;

    const timer = window.setInterval(() => {
      setActiveInstructor((prev) => (prev + 1) % INSTRUCTORS.length);
      setActiveProgramVideo((prev) => (prev + 1) % 3);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const currentInstructor = INSTRUCTORS[activeInstructor];
  const currentDeckItem = deckItems[activeProgramVideo];

  return (
    <div className="about-page flex-1 flex flex-col bg-white">

      <main className="flex-1">
        {/* =====================================================
            1. THE BRAINZONE CENTER — Mô tả ngắn + Video nhúng
            ===================================================== */}
        <section id="brainzone-center" className="pt-12 pb-16 lg:pt-16 lg:pb-24 border-b border-[#ECECF1]">
          <div className="about-container space-y-10 lg:space-y-12">
            <div className="about-hero-enter max-w-3xl mx-auto text-center space-y-4 px-6">
              <p className="about-eyebrow">The BrainZone Center</p>
              <AnimatedTitle
                lines={['Nền tảng học tập', 'công nghệ bài bản']}
                sparkles="both"
              />
              <p className="about-lead mx-auto">
                BrainZone là hệ sinh thái quản lý học tập trực tuyến (LMS) kết nối video bài giảng chất lượng cao, tài liệu chuyên sâu, bài kiểm tra trắc nghiệm tự động và chứng chỉ xác thực trực tuyến — giúp sinh viên và kỹ sư phát triển kỹ năng bền vững trên cả Web và Mobile.
              </p>
            </div>

            <figure className="about-hero-enter-delay m-0">
              <div className="about-video-shell aspect-[16/9]">
                <video
                  ref={videoRef}
                  src={CENTER_VIDEO_URL}
                  poster={CENTER_VIDEO_POSTER}
                  autoPlay
                  muted={isVideoMuted || videoVolume <= 0}
                  loop
                  playsInline
                  preload="metadata"
                  onPlay={() => setIsVideoPaused(false)}
                  onPause={() => setIsVideoPaused(true)}
                  aria-label="Video giới thiệu nền tảng học tập BrainZone LMS"
                />

                <div className="about-video-controls">
                  <div
                    ref={audioControlRef}
                    className={`about-audio-control ${isVolumeOpen ? 'is-open' : ''}`}
                    onMouseEnter={() => setIsVolumeOpen(true)}
                    onMouseLeave={() => setIsVolumeOpen(false)}
                  >
                    <div className="about-audio-panel" aria-hidden={!isVolumeOpen}>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={effectiveVolume}
                        onChange={handleVolumeChange}
                        onFocus={() => setIsVolumeOpen(true)}
                        tabIndex={isVolumeOpen ? 0 : -1}
                        style={{ '--vol-pct': `${volumePercent}%` }}
                        className="about-audio-slider"
                        aria-label="Âm lượng video"
                        aria-valuetext={`${volumePercent}%`}
                      />
                      <span className="about-audio-pct">{volumePercent}%</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      onFocus={() => setIsVolumeOpen(true)}
                      className="about-audio-btn"
                      aria-label={effectiveVolume <= 0 ? 'Bật âm thanh video' : 'Tắt âm thanh video'}
                      aria-pressed={effectiveVolume > 0}
                      title={effectiveVolume <= 0 ? 'Bật âm thanh' : 'Tắt âm thanh'}
                    >
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        {volumeIcon}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="about-audio-btn"
                    aria-label={isVideoPaused ? 'Phát video' : 'Tạm dừng video'}
                    aria-pressed={isVideoPaused}
                    title={isVideoPaused ? 'Phát video' : 'Tạm dừng video'}
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {isVideoPaused ? 'play_arrow' : 'pause'}
                    </span>
                  </button>
                </div>
              </div>
              <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#6E6E7A] font-mono">
                <span>BRAINZONE LMS • GIỚI THIỆU NỀN TẢNG</span>
                <span>WEB &amp; MOBILE • ĐỒNG BỘ TIẾN ĐỘ</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* =====================================================
            2. ĐỘI NGŨ GIẢNG VIÊN — Ảnh 1 bên / Thông tin 1 bên (3s)
            ===================================================== */}
        <RevealSection id="doi-ngu-giang-vien" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#ECECF1]">
          <div className="about-container space-y-12">
            <div className="relative text-center mb-10 px-6">
              <AnimatedTitle
                lines={['Đội ngũ giảng viên', 'giàu kinh nghiệm thực tiễn']}
                sparkles="both"
              />
              <p className="text-sm sm:text-base text-[#6E6E7A] mt-2 max-w-xl mx-auto">
                Các giảng viên đến từ nhiều lĩnh vực công nghệ, dữ liệu và thiết kế — trực tiếp biên soạn giáo trình và đồng hành giải đáp Q&amp;A cùng học viên.
              </p>
            </div>

            {/* Split Auto-Advancing Showcase */}
            <div className="about-slide-stage grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
              {/* Ảnh giảng viên */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-[#EEF1F5] border border-[#E2E4EB] aspect-[4/3] sm:aspect-[5/4] lg:aspect-[4/4]">
                  <SafeImage
                    key={currentInstructor.code}
                    src={currentInstructor.avatar}
                    alt={currentInstructor.name}
                    fallbackLabel={currentInstructor.initials}
                    className="about-instructor-photo w-full h-full object-cover object-top"
                  />
                  {/* Họa tiết nét highlight chéo hơi cong che watermark chữ D ở góc dưới phải */}
                  <div className="about-instructor-corner" aria-hidden="true">
                    <svg viewBox="0 0 180 120" fill="none" className="w-full h-full block">
                      <g transform="rotate(17 110 75)">
                        {/* Nét trên cùng — uốn cong nhẹ năng động */}
                        <path
                          d="M 6 38 Q 108 18 210 38 L 210 62 Q 108 42 6 62 Z"
                          fill="#E5382E"
                        />
                        {/* Nét giữa — dày hơn, lệch nhẹ để phủ kín vùng chữ D */}
                        <path
                          d="M 26 59 Q 118 42 210 60 L 210 92 Q 118 74 26 91 Z"
                          fill="#CC2E25"
                        />
                        {/* Nét dưới — khóa kín hoàn toàn góc dưới phải */}
                        <path
                          d="M 50 85 Q 130 68 214 84 L 214 142 L 50 142 Z"
                          fill="#B42318"
                        />
                        {/* Khe cắt trắng cong nhẹ tạo độ tách khối hiện đại */}
                        <path
                          d="M 26 58.5 Q 68 50 104 49"
                          stroke="#FFFFFF"
                          strokeOpacity="0.85"
                          strokeWidth="2"
                        />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>

              {/* Thông tin giảng viên */}
              <div className="lg:col-span-7 flex flex-col justify-between min-h-[260px] lg:min-h-[320px] gap-8">
                <div key={currentInstructor.code} className="about-instructor-copy space-y-4">
                  <div className="flex items-center gap-3 font-mono text-xs text-[#6E6E7A]">
                    <span className="font-bold text-[#CC2E25] tabular-nums">
                      {currentInstructor.code}
                    </span>
                    <span aria-hidden="true">/</span>
                    <span className="tabular-nums">0{INSTRUCTORS.length}</span>
                    <span aria-hidden="true">•</span>
                    <span className="uppercase tracking-[0.06em]">{currentInstructor.role}</span>
                  </div>

                  <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0E1424]">
                    {currentInstructor.name}
                  </h3>

                  <p className="font-mono text-xs sm:text-sm font-medium text-[#CC2E25]">
                    {currentInstructor.specialties}
                  </p>

                  <p className="about-lead pt-1">
                    {currentInstructor.bio}
                  </p>
                </div>

                {/* Progress hairline (non-interactive, visual cue for 3s cycle) */}
                <div className="space-y-3" aria-hidden="true">
                  <div className="about-progress-track">
                    <span key={activeInstructor} className="about-progress-bar" />
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {INSTRUCTORS.map((item, idx) => (
                      <div key={item.code} className="space-y-1.5">
                        <div className={`about-step-pip ${idx === activeInstructor ? 'is-active' : ''}`} />
                        <span
                          className={`block text-[11px] font-mono truncate transition-colors duration-300 ${
                            idx === activeInstructor ? 'text-[#0E1424] font-semibold' : 'text-[#6E6E7A]'
                          }`}
                        >
                          {item.name.split(' ').slice(-2).join(' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =====================================================
            3. CÁC CHƯƠNG TRÌNH CÓ THỂ PHÙ HỢP VỚI BẠN
               Giữ nguyên thiết kế Bento: 1 banner rộng + 2 thẻ bên dưới
               Ảnh lấy trực tiếp từ danh mục khóa học Admin
            ===================================================== */}
        <RevealSection id="chuong-trinh" className="py-16 lg:py-24 bg-white border-b border-[#ECECF1]">
          <div className="about-container space-y-10">
            <div className="max-w-2xl mx-auto text-center space-y-3 px-6">
              <p className="about-eyebrow">Chương trình đào tạo</p>
              <AnimatedTitle
                lines={['Các chương trình', 'có thể phù hợp với bạn']}
                sparkles="both"
              />
            </div>

            <div className="space-y-6">
              {/* Top Full-Width Blush Card */}
              <article className="about-bento-card about-bento-rose p-7 sm:p-10 lg:p-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                    <div className="space-y-3.5">
                      <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#881B15]">
                        {featuredProgram.title}
                      </h3>
                      <p className="text-sm sm:text-base leading-relaxed text-[#3F3F49] max-w-[44ch]">
                        {featuredProgram.description}
                      </p>
                    </div>

                    <div
                      key={currentDeckItem.key}
                      className="about-caption-anim pt-4 border-t border-[#E5382E]/15 space-y-1"
                    >
                      <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A8241D]">
                        Đang hiển thị • {currentDeckItem.label}
                      </span>
                      <span className="block text-sm font-bold text-[#0E1424]">
                        {currentDeckItem.title}
                      </span>
                    </div>
                  </div>

                  {/* Fanned Frames (luôn giữ đủ 3 ô xếp quạt đúng thiết kế trước) */}
                  <div className="lg:col-span-7">
                    <div className="about-video-deck">
                      {deckItems.map((item, idx) => {
                        const posClass =
                          idx === 0
                            ? 'about-deck-card-left'
                            : idx === 1
                              ? 'about-deck-card-center'
                              : 'about-deck-card-right';
                        const isFront = idx === activeProgramVideo;
                        return (
                          <div
                            key={item.key}
                            className={`about-deck-card ${posClass} ${isFront ? 'is-front' : ''}`}
                          >
                            <SafeImage
                              src={item.img}
                              fallbackSrc={item.fallbackImg}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  'linear-gradient(to top, rgba(14,20,36,0.92) 0%, rgba(14,20,36,0.28) 55%, rgba(14,20,36,0.06) 100%)'
                              }}
                            />
                            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 text-white flex items-end justify-between gap-2">
                              <div className="min-w-0">
                                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#F6ABA6]">
                                  {item.label}
                                </span>
                                <span className="block text-xs sm:text-sm font-bold leading-snug truncate">
                                  {item.title}
                                </span>
                              </div>
                              <span
                                className="material-symbols-outlined text-xl text-white/90 shrink-0"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                                aria-hidden="true"
                              >
                                play_circle
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>

              {/* Bottom 2-Column Tinted Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {secondaryPrograms.map((program) => (
                  <article
                    key={program.id}
                    className={`about-bento-card ${program.tintClass} px-7 pt-8 sm:px-9 sm:pt-10 pb-0 flex flex-col justify-between gap-8`}
                  >
                    <div className="space-y-3">
                      <h3 className={`text-2xl sm:text-[26px] font-extrabold tracking-tight ${program.titleColor}`}>
                        {program.title}
                      </h3>
                      <p className="text-sm sm:text-base leading-relaxed text-[#3F3F49] max-w-[46ch]">
                        {program.description}
                      </p>
                    </div>

                    {/* Peeking Frame lấy ảnh từ danh mục Admin */}
                    <div className="about-peek-video">
                      <SafeImage
                        src={program.img}
                        fallbackSrc={program.fallbackImg}
                        alt={program.title}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(14,20,36,0.92) 0%, rgba(14,20,36,0.3) 55%, rgba(14,20,36,0.06) 100%)'
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4 pb-6 text-white flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#F6ABA6]">
                            {program.meta}
                          </span>
                          <span className="block text-sm sm:text-base font-bold leading-snug mt-0.5 truncate">
                            {program.overlayTitle}
                          </span>
                        </div>
                        <span
                          className="material-symbols-outlined text-2xl text-white/95 shrink-0"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          play_circle
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>

        {/* =====================================================
            4. HỆ THỐNG TRUNG TÂM — Chia ô ảnh bất đối xứng
            ===================================================== */}
        <RevealSection id="he-thong-trung-tam" className="py-16 lg:py-24 bg-[#F8FAFC]">
          <div className="about-container space-y-10">
            <div className="max-w-2xl mx-auto text-center space-y-3 px-6">
              <p className="about-eyebrow">Hệ thống trung tâm</p>
              <AnimatedTitle
                lines={['Hệ thống trung tâm', 'trực tiếp & trực tuyến']}
                sparkles="top"
              />
              <p className="text-sm sm:text-base leading-relaxed text-[#555562]">
                Kết nối các điểm đào tạo trực tiếp cùng hệ thống học tập trực tuyến xuyên suốt trên toàn quốc.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
              {CENTER_GALLERY.map((spot) => (
                <figure
                  key={spot.code}
                  className={`about-center-tile m-0 ${spot.spanClass}`}
                >
                  <SafeImage
                    src={spot.img}
                    alt={`${spot.name} — ${spot.city}`}
                    fallbackLabel={spot.code}
                  />
                  <div className="about-center-scrim" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-white space-y-1.5">
                    <div className="flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-200">
                      <span className="text-[#F6ABA6]">{spot.code}</span>
                      <span aria-hidden="true">/</span>
                      <span>{spot.city}</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
                      {spot.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200/95 max-w-[46ch]">
                      {spot.detail}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </RevealSection>
      </main>

      <Footer />
    </div>
  );
}
