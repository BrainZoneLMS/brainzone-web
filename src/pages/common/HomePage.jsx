import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/common/Header';
import '../../styles/home.css';
import { useCourses } from '../../hooks';

// =========================================================================
// SPARKLE ICON & DATASETS (Đồng bộ chuẩn 100% với CSS & Thiết kế gốc)
// =========================================================================

function SparkleIcon({ className = '', style = {} }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-6 h-6 text-[#E5382E] inline-block shrink-0 ${className}`}
      style={style}
      fill="currentColor"
    >
      <path d="M12 0c.8 6.5 4.5 10.2 12 12-7.5 1.8-11.2 5.5-12 12-.8-6.5-4.5-10.2-12-12C7.5 10.2 11.2 6.5 12 0z" />
    </svg>
  );
}

function AnimatedTitle({ lines = [], sparkles = 'none', className = '' }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = React.useRef(null);

  // Phân tách từng dòng thành các từ riêng biệt để thực hiện cascade animation từng chữ
  const parsedLines = useMemo(() => {
    let wordCount = 0;
    return lines.map((line) => {
      const words = line.trim().split(/\s+/);
      const lineData = {
        words,
        startIndex: wordCount,
      };
      wordCount += words.length;
      return lineData;
    });
  }, [lines]);

  const totalWords = useMemo(() => {
    return parsedLines.reduce((acc, l) => acc + l.words.length, 0);
  }, [parsedLines]);

  useEffect(() => {
    let ticking = false;

    const checkVisibility = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;

      // Vùng hiển thị kích hoạt (Active Viewing Zone):
      // - Đã cuộn vào trong màn hình từ dưới: mép trên tiêu đề cách đáy ít nhất 70px
      // - Chưa bị cuộn khuất lên sát mép trên/header (header cao 80px, mép dưới tiêu đề cách mép trên ít nhất 120px)
      // Khi vượt ra ngoài vùng này (lướt qua mục đó theo cả 2 chiều), inView sẽ thành false để chạy hiệu ứng ngược
      const inView = rect.bottom > 120 && rect.top < vh - 70;
      setIsVisible(inView);
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(checkVisibility);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    // Kiểm tra ngay khi mount
    checkVisibility();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`heading-sweep-group ${isVisible ? 'is-visible' : ''} ${className}`}
      style={{ '--total-words': totalWords }}
    >
      <div className="relative inline-block">
        {sparkles === 'both' && (
          <>
            <SparkleIcon className="sparkle-left absolute -left-8 -top-3 w-6 h-6" />
            <SparkleIcon className="sparkle-right absolute -right-8 -top-3 w-6 h-6" />
          </>
        )}
        {sparkles === 'top' && (
          <SparkleIcon className="sparkle-top w-6 h-6 mx-auto mb-2 text-[#E5382E]" />
        )}

        <h2 className="sec-title text-3xl sm:text-4xl font-extrabold text-[#0B4B52] leading-tight">
          {parsedLines.map((lineData, lineIdx) => (
            <React.Fragment key={lineIdx}>
              {lineIdx > 0 && <br />}
              <span className="hl">
                {lineData.words.map((word, wIdx) => {
                  const globalIdx = lineData.startIndex + wIdx;
                  const revIdx = totalWords - 1 - globalIdx;
                  return (
                    <span
                      key={wIdx}
                      className="word-glide"
                      style={{
                        '--word-idx': globalIdx,
                        '--rev-idx': revIdx,
                      }}
                    >
                      {word}{wIdx < lineData.words.length - 1 ? '\u00A0' : ''}
                    </span>
                  );
                })}
              </span>
            </React.Fragment>
          ))}
        </h2>
      </div>
    </div>
  );
}

// =========================================================================
// STATS COUNT-UP ANIMATION COMPONENT (CHẠY TỪ HÀNG ĐƠN VỊ LÊN)
// =========================================================================

function CountUpNumber({ target = 0, decimals = 0, duration = 1600, inView = false }) {
  const [displayValue, setDisplayValue] = useState(0);
  const animFrameRef = React.useRef(null);
  const startTimeRef = React.useRef(null);

  useEffect(() => {
    if (!inView) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      setDisplayValue(0);
      startTimeRef.current = null;
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(target);
      return;
    }

    // Easing: easeOutExpo cho cảm giác số quay nhanh từ hàng đơn vị rồi hãm phanh mượt mà
    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const step = (now) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      const current = target * eased;

      setDisplayValue(current);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [inView, target, duration]);

  const formatted = useMemo(() => {
    if (decimals > 0) {
      return Number(displayValue).toFixed(decimals);
    }
    return Math.round(displayValue).toLocaleString('en-US');
  }, [displayValue, decimals]);

  return <span className="font-variant-numeric-tabular inline-block">{formatted}</span>;
}

function StatsCounterGrid() {
  const gridRef = React.useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    let ticking = false;

    const checkVisibility = () => {
      if (!gridRef.current) return;
      const rect = gridRef.current.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;

      // Kích hoạt khi cuộn đến vùng hiển thị (đã lọt vào mép dưới và chưa khuất hẳn lên trên)
      const visible = rect.bottom > 120 && rect.top < vh - 60;
      setInView(visible);
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(checkVisibility);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    checkVisibility();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div
      ref={gridRef}
      className={`grid grid-cols-1 md:grid-cols-3 gap-6 stats-grid ${inView ? 'is-visible' : ''}`}
    >
      {/* Thẻ 1: 14,820+ Kỹ sư */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            <CountUpNumber target={14820} duration={1600} inView={inView} />
            <span className="text-3xl sm:text-4xl font-bold ml-1">+</span>
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Kỹ sư theo học
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            Từ 200+ doanh nghiệp công nghệ &amp; ngân hàng
          </p>
        </div>
      </div>

      {/* Thẻ 2: 4.9/5.0 Đánh giá */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0.12s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            <CountUpNumber target={4.9} decimals={1} duration={1400} inView={inView} />
            <span className="text-3xl sm:text-4xl font-bold text-[#E5382E]/80 ml-1">/5.0</span>
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Đánh giá trung bình
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            Từ 1,420 đánh giá học viên hoàn thành khóa
          </p>
        </div>
      </div>

      {/* Thẻ 3: 12+ Khóa • 180+ Lab */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0.24s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            <CountUpNumber target={12} duration={1300} inView={inView} />
            <span className="text-3xl sm:text-4xl font-bold ml-1">+</span>
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Khóa học &amp; 180+ bài Lab
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            Thực chiến chuyên sâu trên Docker &amp; Kubernetes
          </p>
        </div>
      </div>
    </div>
  );
}

const CERTS_DATA = [
  {
    topic: 'Microservices',
    title: 'Kiến Trúc Microservices Chịu Tải Cao',
    img: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Micro.png'
  },
  {
    topic: 'Kafka Streaming',
    title: 'Kafka & Event-Driven Architecture',
    img: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Kafka.png'
  },
  {
    topic: 'Cloud Native',
    title: 'Kubernetes & Istio Service Mesh',
    img: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Clound.png'
  }
];

const INSTRUCTORS_DATA = [
  {
    key: 'nam',
    name: 'TS. Nguyễn Hoàng Nam',
    title: 'Kiến trúc sư trưởng',
    bio: 'Microservices • DDD • PostgreSQL High Availability • 15 năm kinh nghiệm.',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-1.png'
  },
  {
    key: 'duc',
    name: 'ThS. Trần Minh Đức',
    title: 'Giảng viên chuyên môn',
    bio: 'Observability • Kubernetes • CI/CD GitOps • Cựu Tech Lead.',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-2.png'
  },
  {
    key: 'thanh',
    name: 'KS. Đinh Thị Nguyệt Thanh',
    title: 'Giảng viên chuyên môn',
    bio: 'Kafka Streaming • Event Sourcing • Clean Architecture.',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Women-2.png'
  },
  {
    key: 'bao',
    name: 'KS. Lê Quốc Bảo',
    title: 'Giảng viên chuyên môn',
    bio: 'API Security • OAuth2 / OIDC • gRPC & High Performance REST.',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-3.png'
  }
];

const INSTRUCTORS_MAP = {
  nam: INSTRUCTORS_DATA[0],
  duc: INSTRUCTORS_DATA[1],
  thanh: INSTRUCTORS_DATA[2],
  bao: INSTRUCTORS_DATA[3]
};

const REVIEWS_DATA = [
  {
    name: 'Trương Ngọc Ánh',
    role: 'Backend Engineer @ Fintech',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-1.png',
    rating: '5.0',
    comment: 'Trong suốt khóa học, các giảng viên luôn hỗ trợ tụi em rất tận tình, sửa bài cực kỳ có tâm. Các bài Lab Saga Orchestration và Kafka Partitioning rất sát thực tế, giúp em tự tin thiết kế hệ thống thanh toán chịu tải cao tại doanh nghiệp!'
  },
  {
    name: 'Nguyễn Minh Khang',
    role: 'Software Architect @ VNG',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-2.png',
    rating: '5.0',
    comment: 'Khóa Microservices giúp mình hiểu sâu sắc cách phân định ranh giới Bounded Context theo Domain-Driven Design thay vì chia nhỏ theo cảm tính. Trải nghiệm video VOD chuẩn Studio và chứng chỉ số Ed25519 rất uy tín.'
  },
  {
    name: 'Nguyễn Lê Bình An',
    role: 'Senior DevOps Engineer',
    avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-3.png',
    rating: '4.9',
    comment: 'Phần thực hành với Docker Compose, Kubernetes và OpenTelemetry giải quyết đúng bài toán Distributed Tracing mà team mình đang gặp phải. Rất cảm ơn BrainZone đã xây dựng chương trình đào tạo chất lượng cao như thế này.'
  }
];

const COURSE_IMAGES = {
  'c-01': 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png',
  'c-02': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
  'c-03': 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80',
  'c-04': 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80',
  'c-05': 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80',
  'c-06': 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800&auto=format&fit=crop&q=80',
  'c-07': 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80',
  'c-08': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
  'c-09': 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
  'c-10': 'https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=800&auto=format&fit=crop&q=80',
  'c-11': 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800&auto=format&fit=crop&q=80',
  'c-12': 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80'
};

const INITIAL_COURSES = [
  { id: 'c-01', title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput)', desc: 'Transaction phân tán, Saga Orchestration, Outbox Pattern và Event-Driven với Apache Kafka.', c: 'microservices', cl: 'MICROSERVICES', d: 'ADV', h: 48, i: 'nam', instructor: 'TS. Nguyễn Hoàng Nam', r: 4.9, rv: 1420, en: 14820, p: 2490000, img: COURSE_IMAGES['c-01'] },
  { id: 'c-02', title: 'Distributed Tracing & Observability với OpenTelemetry & Grafana', desc: 'Truy vết lỗi vi mô qua hàng chục microservice với W3C TraceContext, Prometheus và Loki.', c: 'cloud', cl: 'OBSERVABILITY', d: 'ADV', h: 32, i: 'duc', instructor: 'ThS. Trần Minh Đức', r: 4.8, rv: 820, en: 8210, p: 1890000, img: COURSE_IMAGES['c-02'] },
  { id: 'c-03', title: 'Nhập Môn Apache Kafka & Event-Driven Architecture Cơ Bản', desc: 'Hiểu rõ Partition, Offset, Consumer Group và cơ chế Guaranteed Delivery At-Least-Once.', c: 'events', cl: 'KAFKA STREAMING', d: 'BEG', h: 12, i: 'thanh', instructor: 'KS. Đinh Thị Nguyệt Thanh', r: 4.9, rv: 2150, en: 21500, p: 0, img: COURSE_IMAGES['c-03'] },
  { id: 'c-04', title: 'Quản Trị Transaction Phân Tán với Saga & Outbox Pattern', desc: 'Giải quyết triệt để vấn đề mất tính toàn vẹn dữ liệu trong giao dịch đa dịch vụ ngân hàng.', c: 'database', cl: 'DISTRIBUTED TX', d: 'ADV', h: 40, i: 'nam', instructor: 'TS. Nguyễn Hoàng Nam', r: 5.0, rv: 940, en: 9450, p: 2790000, img: COURSE_IMAGES['c-04'] },
  { id: 'c-05', title: 'Bảo Mật Hệ Thống Phân Tán: OAuth2, OIDC & Zero-Trust Architecture', desc: 'Thiết kế API Gateway bảo mật, JWT Token Rotation, Redis Blacklist và mã hóa nội bộ mTLS.', c: 'security', cl: 'API SECURITY', d: 'ADV', h: 28, i: 'bao', instructor: 'KS. Lê Quốc Bảo', r: 4.8, rv: 630, en: 6320, p: 2190000, img: COURSE_IMAGES['c-05'] },
  { id: 'c-06', title: 'Triển Khai Hạ Tầng Microservices với Kubernetes & Istio Service Mesh', desc: 'Quản lý lưu lượng mạng, Circuit Breaking, Rate Limiting và Blue-Green Deployment thực chiến.', c: 'cloud', cl: 'KUBERNETES', d: 'ADV', h: 45, i: 'duc', instructor: 'ThS. Trần Minh Đức', r: 4.9, rv: 1120, en: 11200, p: 2990000, img: COURSE_IMAGES['c-06'] },
  { id: 'c-07', title: 'Tối Ưu Hóa Hiệu Năng CSDL PostgreSQL ở Quy Mô Hàng Triệu Bản Ghi', desc: 'Indexing thông minh, Partitioning bảng, Connection Pooling và Read-Write Replica tối ưu.', c: 'database', cl: 'POSTGRES INTERNALS', d: 'INT', h: 24, i: 'nam', instructor: 'TS. Nguyễn Hoàng Nam', r: 4.7, rv: 790, en: 7890, p: 1590000, img: COURSE_IMAGES['c-07'] },
  { id: 'c-08', title: 'Thiết Kế RESTful & gRPC High-Performance API cho Người Mới Bắt Đầu', desc: 'Chuẩn hóa thiết kế API hợp đồng, Protocol Buffers, tối ưu serialize và xử lý RFC 7807.', c: 'security', cl: 'GRPC & REST', d: 'BEG', h: 14, i: 'bao', instructor: 'KS. Lê Quốc Bảo', r: 4.8, rv: 1670, en: 16700, p: 0, img: COURSE_IMAGES['c-08'] },
  { id: 'c-09', title: 'Event Sourcing & CQRS Thực Chiến với Axon Framework & Kafka', desc: 'Lưu trữ biến cố bất biến (Append-Only Log), Replay State và tối ưu hóa mô hình đọc ghi tách biệt.', c: 'events', cl: 'EVENT SOURCING', d: 'ADV', h: 36, i: 'thanh', instructor: 'KS. Đinh Thị Nguyệt Thanh', r: 4.9, rv: 540, en: 5420, p: 2690000, img: COURSE_IMAGES['c-09'] },
  { id: 'c-10', title: 'CI/CD Pipeline Tự Động Hóa Cho Hệ Thống Microservices', desc: 'Xây dựng đường ống kiểm thử tự động, quét lỗ hổng bảo mật và triển khai liên tục qua ArgoCD.', c: 'cloud', cl: 'DEVOPS CI/CD', d: 'INT', h: 20, i: 'duc', instructor: 'ThS. Trần Minh Đức', r: 4.7, rv: 890, en: 8900, p: 1390000, img: COURSE_IMAGES['c-10'] },
  { id: 'c-11', title: 'Nền Tảng Thiết Kế Hướng Miền (Domain-Driven Design - DDD)', desc: 'Khái niệm Ubiquitous Language, Bounded Context, Aggregates và phân rã hệ thống lớn mạch lạc.', c: 'microservices', cl: 'DOMAIN DRIVEN', d: 'BEG', h: 10, i: 'nam', instructor: 'TS. Nguyễn Hoàng Nam', r: 4.9, rv: 2540, en: 25400, p: 0, img: COURSE_IMAGES['c-11'] },
  { id: 'c-12', title: 'Clean Architecture & Modular Monolith Transition Strategy', desc: 'Phương pháp tái cấu trúc ứng dụng Monolith sang kiến trúc module độc lập trước khi tách Service.', c: 'microservices', cl: 'CLEAN ARCHITECTURE', d: 'INT', h: 18, i: 'thanh', instructor: 'KS. Đinh Thị Nguyệt Thanh', r: 4.8, rv: 910, en: 9150, p: 1790000, img: COURSE_IMAGES['c-12'] }
];

const DIFF_LABELS = {
  ADV: 'Chuyên sâu',
  INT: 'Trung cấp',
  BEG: 'Nền tảng',
  ALL: 'Mọi cấp độ'
};

export default function HomePage() {
  const location = useLocation();
  const { courses, fetchCourses } = useCourses();

  // Active view synced with URL hash: 'home' | 'courses'
  const [activeView, setActiveView] = useState('home');
  const [currentSlide, setCurrentSlide] = useState(0);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [selectedDiff, setSelectedDiff] = useState('all');
  const [selectedDur, setSelectedDur] = useState('all');
  const [selectedInst, setSelectedInst] = useState('all');
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isListView, setIsListView] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSimulatedError, setIsSimulatedError] = useState(false);
  const [favs, setFavs] = useState({});

  const PAGE_SIZE = 6;

  // Sync hash routing
  useEffect(() => {
    const h = location.hash || window.location.hash || '#trang-chu';
    if (h === '#khoa-hoc' || h === '#danh-sach') {
      setActiveView('courses');
    } else {
      setActiveView('home');
    }
    if (h === '#lien-he') {
      const contactEl = document.getElementById('lien-he');
      if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  // Load backend courses if available
  useEffect(() => {
    fetchCourses({ page: 0, size: 20 }).catch(() => {});
  }, [fetchCourses]);

  const toggleFav = (id) => {
    setFavs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuickSearch = (keyword) => {
    setSearchQuery(keyword);
    setCurrentPage(1);
    setActiveView('courses');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCat('all');
    setSelectedDiff('all');
    setSelectedDur('all');
    setSelectedInst('all');
    setSelectedPrice('all');
    setSelectedSort('rating');
    setCurrentPage(1);
    setIsSimulatedError(false);
  };

  // Lấy danh sách khóa học thật từ Backend Microservice (fallback dữ liệu demo nếu trống)
  const rawCourses = useMemo(() => {
    if (courses && courses.length > 0) {
      return courses.map((c) => ({
        id: c.id,
        title: c.title,
        desc: c.headline || c.description || c.desc || '',
        c: (c.category || c.categoryName || 'microservices').toLowerCase(),
        cl: (c.category || c.categoryName || 'MICROSERVICES').toUpperCase(),
        d: c.level === 'BEGINNER' ? 'BEG' : c.level === 'INTERMEDIATE' ? 'INT' : 'ADV',
        h: c.totalDuration ? Math.round(c.totalDuration / 3600) : (c.durationHours || c.h || 24),
        i: (c.instructorName || c.instructor || 'nam').toLowerCase().replace(/\s+/g, ''),
        instructor: c.instructorName || c.instructor || 'Giảng viên BrainZone',
        r: c.rating || c.averageRating || 4.9,
        rv: c.reviewCount || c.reviewsCount || 120,
        en: c.enrollmentCount || c.studentsCount || 1200,
        p: c.price !== undefined ? c.price : 2490000,
        img: c.thumbnailUrl || c.coverUrl || COURSE_IMAGES['c-01']
      }));
    }
    return INITIAL_COURSES;
  }, [courses]);

  // Filter & sort logic
  const filteredCourses = useMemo(() => {
    if (isSimulatedError) return [];

    return rawCourses.filter(c => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchDesc = c.desc.toLowerCase().includes(q);
        const matchInst = (c.instructor || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchInst) return false;
      }
      if (selectedCat !== 'all' && c.c !== selectedCat) return false;
      if (selectedDiff !== 'all') {
        const diffMap = { advanced: 'ADV', intermediate: 'INT', beginner: 'BEG' };
        if (c.d !== diffMap[selectedDiff]) return false;
      }
      if (selectedDur !== 'all') {
        if (selectedDur === 'short' && c.h >= 15) return false;
        if (selectedDur === 'medium' && (c.h < 15 || c.h > 35)) return false;
        if (selectedDur === 'long' && c.h <= 35) return false;
      }
      if (selectedInst !== 'all' && c.i !== selectedInst) return false;
      if (selectedPrice === 'paid' && c.p === 0) return false;
      if (selectedPrice === 'free' && c.p > 0) return false;

      return true;
    }).sort((a, b) => {
      if (selectedSort === 'rating') return (b.r || 0) - (a.r || 0);
      if (selectedSort === 'newest') return b.id.localeCompare(a.id);
      if (selectedSort === 'popular') return (b.en || 0) - (a.en || 0);
      if (selectedSort === 'price_asc') return (a.p || 0) - (b.p || 0);
      if (selectedSort === 'price_desc') return (b.p || 0) - (a.p || 0);
      return 0;
    });
  }, [searchQuery, selectedCat, selectedDiff, selectedDur, selectedInst, selectedPrice, selectedSort, isSimulatedError]);

  const totalPages = Math.ceil(filteredCourses.length / PAGE_SIZE) || 1;
  const paginatedCourses = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredCourses.slice(start, start + PAGE_SIZE);
  }, [filteredCourses, currentPage]);

  const handlePrevSlide = () => {
    setCurrentSlide(prev => (prev === 0 ? REVIEWS_DATA.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setCurrentSlide(prev => (prev === REVIEWS_DATA.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="homepage-wrapper min-h-screen flex flex-col bg-white">
      {/* Global Navigation Header */}
      <Header activeNav={location.hash === '#lien-he' ? 'contact' : activeView} />

      <main className="flex-1">
        {/* ================================================= */}
        {/* ================= VIEW: TRANG CHỦ ================= */}
        {/* ================================================= */}
        {activeView === 'home' && (
          <div id="view-home" className="view on">
            
            {/* 1. HERO SECTION */}
            <section className="py-12 lg:py-16">
              <div className="wrap grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
                {/* Cột trái: Tiêu đề & Giới thiệu */}
                <div className="space-y-6">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FDECEB] border border-[#FBD8D6] text-[#E5382E] text-xs sm:text-sm font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#E5382E]"></span>
                    Nền tảng đào tạo kiến trúc phần mềm chuyên sâu
                  </span>

                  <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0E1424] tracking-tight leading-[1.15]">
                    Nâng tầm kiến trúc hệ thống với các khóa học chuẩn Enterprise.
                  </h1>

                  <p className="text-base sm:text-lg text-[#6E6E7A] leading-relaxed max-w-xl">
                    Làm chủ Microservices, High-Throughput Distributed Transactions, Kafka Event Streaming và Cloud Native. Trải nghiệm học tập với video VOD chuẩn Studio và cấp chứng chỉ số Ed25519 bất biến.
                  </p>

                  <div className="flex flex-wrap gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('courses');
                        setTimeout(() => {
                          const ds = document.getElementById('danh-sach');
                          if (ds) ds.scrollIntoView({ behavior: 'smooth' });
                        }, 50);
                      }}
                      className="tactile-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-sm transition-all cursor-pointer"
                    >
                      <span>Khám phá 12 khóa học chuyên sâu</span>
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </button>
                    <Link
                      to="/course-detail?id=c-01"
                      className="tactile-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold text-sm sm:text-base hover:bg-slate-50 transition-all cursor-pointer"
                    >
                      Học thử bài giảng mẫu
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#3F3F49] font-medium pt-1">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <span>Mentor đồng hành</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <span>180+ bài Lab thực tế</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <span>Chứng chỉ số Ed25519</span>
                    </span>
                  </div>
                </div>

                {/* Cột phải: Ảnh Hero & Badge nổi */}
                <div className="relative pb-6">
                  <div className="ph rounded-3xl aspect-[4/3] shadow-xl overflow-hidden block relative border border-[#ECECF1]">
                    <img
                      src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png"
                      alt="Hero SOA"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[#0E1424]/10 pointer-events-none"></div>
                  </div>

                  {/* Badge nổi 1 (Góc trên phải) */}
                  <div className="absolute -top-3 right-4 bg-white rounded-2xl shadow-lg px-4 py-3 z-10 border border-[#ECECF1]">
                    <div className="font-extrabold text-xl sm:text-2xl font-mono text-[#0E1424]">14,820+</div>
                    <div className="text-xs text-[#6E6E7A] font-medium">Kỹ sư theo học</div>
                  </div>

                  {/* Badge nổi 2: Live Workshop (Góc dưới trái) */}
                  <Link
                    to="/learn-player?preview=1"
                    className="absolute -bottom-2 left-6 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg p-3.5 flex items-center gap-3.5 max-w-[300px] border border-[#ECECF1] group hover:border-[#E5382E]/40 transition-all cursor-pointer"
                    title="Xem video học thử"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                    </span>
                    <div>
                      <span className="block text-[10px] font-bold text-[#E5382E] tracking-wider uppercase">LIVE WORKSHOP • 08:45</span>
                      <span className="block text-xs sm:text-sm font-bold text-[#0E1424] leading-snug">Thiết kế hệ thống chịu tải cao</span>
                    </div>
                  </Link>
                </div>
              </div>
            </section>

            {/* 2. STATS SECTION (Chương trình đào tạo chất lượng cao) */}
            <section className="py-14 bg-white">
              <div className="wrap">
                <div className="relative text-center mb-12">
                  <AnimatedTitle
                    lines={['Chương trình đào tạo', 'chất lượng cao']}
                    sparkles="both"
                  />
                </div>

                <StatsCounterGrid />
              </div>
            </section>

            {/* 3. CAPSTONE & PROBLEM SOLVING SECTION */}
            <section className="py-16 bg-white">
              <div className="wrap grid lg:grid-cols-2 gap-12 items-center">
                {/* Cột trái: Ảnh Capstone có badge góc dưới */}
                <div className="relative">
                  <div className="ph rounded-3xl aspect-[4/3] shadow-xl overflow-hidden block relative border border-[#ECECF1]">
                    <img
                      src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png"
                      alt="Lớp học thực chiến"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[#0E1424]/10 pointer-events-none"></div>
                  </div>
                  {/* Badge nổi dưới đáy ảnh */}
                  <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs bg-[#0E1424]/90 backdrop-blur text-white p-3.5 rounded-2xl border border-white/10 shadow-lg">
                    <span className="block text-[10px] font-mono font-bold text-brand-400 uppercase tracking-wider">CAPSTONE PROJECT</span>
                    <span className="block text-xs sm:text-sm font-bold mt-0.5">Thiết kế nền tảng thương mại điện tử 1 triệu người dùng</span>
                  </div>
                </div>

                {/* Cột phải: Nội dung Vì sao chọn BrainZone */}
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-bold text-[#E5382E] uppercase tracking-wider">
                      — VÌ SAO CHỌN BRAINZONE
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1424] leading-snug">
                      Học để giải quyết vấn đề, không chỉ để biết khái niệm
                    </h2>
                    <p className="text-sm sm:text-base text-[#6E6E7A] leading-relaxed">
                      Mỗi khóa học là một hành trình chuyển hóa từ kiến thức nền tảng đến năng lực đưa ra quyết định kỹ thuật có trách nhiệm trong môi trường sản xuất thực tế.
                    </p>
                  </div>

                  <div className="space-y-3.5 pt-1">
                    <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                      <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                        <span className="material-symbols-outlined text-2xl">movie</span>
                      </span>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-[#0E1424]">Video VOD chuẩn Studio</div>
                        <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Học mọi lúc với bài giảng độ nét cao, thu âm chuyên nghiệp và giáo trình thực tế.</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                      <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                        <span className="material-symbols-outlined text-2xl">science</span>
                      </span>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-[#0E1424]">180+ bài Lab thực hành</div>
                        <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Thực hành Transaction phân tán, Saga Orchestration, Outbox Pattern và Event Sourcing.</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                      <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                        <span className="material-symbols-outlined text-2xl">verified</span>
                      </span>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-[#0E1424]">Chứng chỉ số Ed25519</div>
                        <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Cấp chứng chỉ mật mã bất biến, xác minh tính toàn vẹn trực tuyến tại cổng CA.</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. CERTIFICATES SHOWCASE (Các chương trình có thể phù hợp với bạn) */}
            <section className="py-16 bg-white">
              <div className="wrap">
                <div className="relative text-center mb-10">
                  <AnimatedTitle
                    lines={['Các chương trình', 'có thể phù hợp với bạn']}
                    sparkles="top"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {CERTS_DATA.map((c, i) => (
                    <Link
                      key={i}
                      to="/certificate-verify"
                      className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-brand-300 transition-all flex flex-col"
                    >
                      <div className="ph aspect-[16/10] overflow-hidden bg-slate-100 relative">
                        <img
                          src={c.img}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#FDECEB] text-[#E5382E]">
                              {c.topic}
                            </span>
                            <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                              verified
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-[#0E1424] mt-2 group-hover:text-[#E5382E] transition-colors line-clamp-1">
                            {c.title}
                          </h3>
                        </div>
                        <div className="text-xs text-[#6E6E7A] pt-1">
                          Cấp bởi BrainZone • Xác minh trực tuyến
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            {/* 5. TESTIMONIALS CAROUSEL (Được đánh giá cao bởi hàng ngàn sinh viên) */}
            <section className="py-16 bg-white">
              <div className="wrap max-w-4xl mx-auto">
                <div className="relative text-center mb-10">
                  <AnimatedTitle
                    lines={['Được đánh giá cao', 'bởi hàng ngàn sinh viên']}
                    sparkles="both"
                  />
                </div>

                <div className="relative px-2 sm:px-4">
                  {/* Thẻ trượt lớn tông màu Teal */}
                  <div className="bg-teal-soft rounded-3xl p-8 sm:p-14 border border-teal-line/50 md:grid md:grid-cols-[1fr_240px] gap-8 items-center relative shadow-sm">
                    {/* Phần nội dung trích dẫn bên trái */}
                    <div>
                      <div className="text-7xl leading-none text-teal-ink/30 font-serif h-10 select-none">“</div>
                      <div className="text-xl sm:text-2xl font-extrabold text-teal-ink">
                        <span className="uline">{REVIEWS_DATA[currentSlide].name}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#0B4B52]/70 mt-1">
                        {REVIEWS_DATA[currentSlide].role}
                      </div>
                      <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#3F3F49]">
                        {REVIEWS_DATA[currentSlide].comment}
                      </p>
                    </div>

                    {/* Phần ảnh đại diện tròn có badge đánh giá đỏ bên phải */}
                    <div className="relative mx-auto mt-6 md:mt-0 flex justify-center">
                      <div className="ph w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 border-white shadow-md overflow-hidden shrink-0">
                        <img
                          src={REVIEWS_DATA[currentSlide].avatar}
                          alt={REVIEWS_DATA[currentSlide].name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {/* Huy hiệu đỏ nổi hình tròn */}
                      <div className="absolute -bottom-2 -right-2 w-18 h-18 rounded-full bg-[#E5382E] text-white flex flex-col items-center justify-center shadow-lg p-2 border-2 border-white">
                        <b className="text-xl leading-none font-mono font-black">{REVIEWS_DATA[currentSlide].rating}</b>
                        <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 tracking-tighter uppercase">ĐÁNH GIÁ</span>
                      </div>
                    </div>
                  </div>

                  {/* Nút điều hướng Trước / Sau */}
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 sm:-translate-x-5 w-10 h-10 rounded-full bg-white text-[#0B4B52] shadow-md border border-[#ECECF1] flex items-center justify-center hover:bg-[#E5382E] hover:text-white transition-all cursor-pointer z-10"
                    aria-label="Đánh giá trước"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_left</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 sm:translate-x-5 w-10 h-10 rounded-full bg-white text-[#0B4B52] shadow-md border border-[#ECECF1] flex items-center justify-center hover:bg-[#E5382E] hover:text-white transition-all cursor-pointer z-10"
                    aria-label="Đánh giá tiếp theo"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_right</span>
                  </button>

                  {/* Thanh chấm chỉ số Slide */}
                  <div className="flex items-center justify-center gap-2 mt-6">
                    {REVIEWS_DATA.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentSlide(i)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          i === currentSlide ? 'w-6 bg-[#E5382E]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                        }`}
                        aria-label={`Slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================= */}
        {/* ================ VIEW: KHÓA HỌC ================== */}
        {/* ================================================= */}
        {activeView === 'courses' && (
          <div id="view-courses" className="view on">
            {/* Program Banner */}
            <section className="pt-4 pb-10 sm:pt-6 sm:pb-12 lg:pt-6 lg:pb-14 overflow-hidden">
              <div className="wrap grid lg:grid-cols-2 gap-8 lg:gap-10 items-center">
                <div className="space-y-6 lg:pl-8">
                  <div className="font-black text-brand-500 text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-none">
                    Enterprise<span className="text-navy-900">.</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0E1424] tracking-tight">
                    Khóa học tiêu biểu
                  </h2>
                  <p className="text-base sm:text-lg lg:text-xl text-[#5A5A66] leading-relaxed max-w-xl font-medium">
                    Thiết Kế Kiến Trúc Microservices Chịu Tải Cao — Transaction phân tán, Saga Orchestration, Outbox Pattern và Event-Driven với Apache Kafka.
                  </p>
                  <div>
                    <Link
                      to="/course-detail?id=c-01"
                      className="tactile-btn btn-primary text-base sm:text-lg px-8 py-3.5 rounded-xl font-bold shadow-md inline-flex items-center gap-2"
                    >
                      Xem chi tiết <span className="material-symbols-outlined text-xl">arrow_forward</span>
                    </Link>
                  </div>
                </div>

                <div className="relative mx-auto w-full max-w-[460px] lg:max-w-[500px] aspect-square">
                  <div className="absolute inset-0 bg-brand-500 overflow-hidden shadow-2xl" style={{ borderRadius: '50% 50% 50% 4%' }}>
                    <Link
                      to="/learn-player?preview=1"
                      className="text-center text-white font-black text-[40px] sm:text-[50px] pt-[5%] sm:pt-[15%] tracking-wider drop-shadow-sm block hover:opacity-95 transition-opacity"
                    >
                      HỌC THỬ
                    </Link>
                    <Link
                      to="/learn-player?preview=1"
                      className="group/vid ph absolute left-[10%] right-[8%] bottom-[10%] top-[10%] sm:top-[10%] rounded-2xl shadow-2xl overflow-hidden block cursor-pointer"
                    >
                      <img
                        src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png"
                        alt="Video học thử"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105"
                      />
                      <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
                          <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{ fontVariationSettings: "'FILL' 1" }}>
                            play_arrow
                          </span>
                        </div>
                      </div>
                      <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex items-center justify-between px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-[11px] sm:text-xs font-semibold shadow-md">
                        <span className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
                          <span>Đang dừng • 04:15 / 48:20</span>
                        </span>
                        <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-brand-200 font-bold uppercase tracking-wider">
                          <span>Xem thử</span>
                          <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
                        </span>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* INSTRUCTORS SHOWCASE (Đội ngũ chuyên gia thực chiến hàng đầu) */}
            <section className="py-14 sm:py-16 bg-white border-t border-[#ECECF1]">
              <div className="wrap">
                <div className="relative text-center mb-10">
                  <AnimatedTitle
                    lines={['Đội ngũ chuyên gia', 'thực chiến hàng đầu']}
                    sparkles="both"
                  />
                  <p className="text-sm sm:text-base text-[#6E6E7A] mt-2 max-w-xl mx-auto">
                    Các Solution Architect và Tech Lead với nhiều năm trực tiếp thiết kế, vận hành hệ thống phân tán chịu tải lớn tại các tập đoàn công nghệ.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {INSTRUCTORS_DATA.map(t => (
                    <div
                      key={t.key}
                      onClick={() => {
                        setSelectedInst(t.key);
                        document.getElementById('danh-sach')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-brand-300 transition-all cursor-pointer"
                      title={`Xem các khóa học của ${t.name}`}
                    >
                      <div className="ph aspect-[4/5] overflow-hidden bg-slate-100 relative">
                        <img
                          src={t.avatar}
                          alt={t.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-brand-500/0 group-hover:bg-brand-500/10 transition-colors pointer-events-none flex items-end justify-center pb-3">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-navy-900/80 text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-md backdrop-blur">
                            Xem khóa học →
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-1">
                        <div className="text-sm sm:text-base font-bold text-[#0E1424] group-hover:text-brand-500 transition-colors">
                          {t.name}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-[#E5382E]">
                          {t.title}
                        </div>
                        <div className="text-xs text-[#6E6E7A] leading-relaxed">
                          {t.bio}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Search Hero & Filter Controls */}
            <section id="danh-sach" className="pt-16 pb-12 bg-[#F6F8FB] border-t border-b border-[#ECECF1]">
              <div className="wrap text-center space-y-7">
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-900 tracking-tight leading-tight">
                  Tìm khóa học cho bước tiến tiếp theo
                </h2>
                <p className="text-base sm:text-lg text-[#6E6E7A]">
                  Tìm kiếm từ khóa và lọc đa chiều theo chủ đề, cấp độ, thời lượng, giảng viên và hình thức học phí.
                </p>

                {/* Search Bar */}
                <div className="max-w-3xl mx-auto flex items-center bg-white border-2 border-[#ECECF1] hover:border-brand-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-50 rounded-2xl shadow-md p-2 sm:p-2.5 pl-4 sm:pl-6 transition-all">
                  <span className="material-symbols-outlined text-[#A6A6B0] text-2xl sm:text-3xl">search</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Tìm khóa học, giảng viên, công nghệ..."
                    className="flex-1 border-0 focus:ring-0 text-base sm:text-lg text-[#17171C] placeholder-[#A6A6B0] px-3 py-2 bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    className="tactile-btn px-7 sm:px-9 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-base sm:text-lg font-bold shadow-md shrink-0 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-xl sm:text-2xl">search</span>
                    <span>Tìm kiếm</span>
                  </button>
                </div>

                {/* Quick Suggestion Pills */}
                <div className="text-sm sm:text-base text-[#6E6E7A] flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <span className="font-semibold text-[#3F3F49]">Gợi ý tìm kiếm:</span>
                  {['Microservices', 'Kafka', 'Docker', 'Saga'].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleQuickSearch(tag)}
                      className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                {/* Filters Grid */}
                <div className="w-full pt-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 w-full text-left text-sm sm:text-base font-bold text-[#17171C]">
                    <label className="block w-full">Chủ đề
                      <div className="relative mt-2 group">
                        <select
                          value={selectedCat}
                          onChange={(e) => { setSelectedCat(e.target.value); setCurrentPage(1); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="all">Tất cả chủ đề</option>
                          <option value="microservices">Microservices</option>
                          <option value="cloud">Cloud &amp; DevOps</option>
                          <option value="events">Event Streaming</option>
                          <option value="database">CSDL &amp; Transaction</option>
                          <option value="security">An Toàn &amp; API</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>

                    <label className="block w-full">Cấp độ
                      <div className="relative mt-2 group">
                        <select
                          value={selectedDiff}
                          onChange={(e) => { setSelectedDiff(e.target.value); setCurrentPage(1); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="all">Tất cả cấp độ</option>
                          <option value="advanced">Chuyên sâu (Senior)</option>
                          <option value="intermediate">Trung cấp (Mid)</option>
                          <option value="beginner">Nền tảng (Junior)</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>

                    <label className="block w-full">Thời lượng
                      <div className="relative mt-2 group">
                        <select
                          value={selectedDur}
                          onChange={(e) => { setSelectedDur(e.target.value); setCurrentPage(1); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="all">Tất cả thời lượng</option>
                          <option value="short">Ngắn (&lt; 15h)</option>
                          <option value="medium">Trung bình (15-35h)</option>
                          <option value="long">Dài (&gt; 35h)</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>

                    <label className="block w-full">Giảng viên
                      <div className="relative mt-2 group">
                        <select
                          value={selectedInst}
                          onChange={(e) => { setSelectedInst(e.target.value); setCurrentPage(1); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="all">Tất cả giảng viên</option>
                          <option value="nam">TS. Nguyễn Hoàng Nam</option>
                          <option value="duc">ThS. Trần Minh Đức</option>
                          <option value="thanh">KS. Đinh Thị Nguyệt Thanh</option>
                          <option value="bao">KS. Lê Quốc Bảo</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>

                    <label className="block w-full">Học phí
                      <div className="relative mt-2 group">
                        <select
                          value={selectedPrice}
                          onChange={(e) => { setSelectedPrice(e.target.value); setCurrentPage(1); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="all">Tất cả học phí</option>
                          <option value="paid">Có phí</option>
                          <option value="free">Miễn phí</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>

                    <label className="block w-full">Sắp xếp
                      <div className="relative mt-2 group">
                        <select
                          value={selectedSort}
                          onChange={(e) => { setSelectedSort(e.target.value); }}
                          className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                        >
                          <option value="rating">Đánh giá cao nhất</option>
                          <option value="newest">Mới nhất</option>
                          <option value="popular">Học viên đông nhất</option>
                          <option value="price_asc">Học phí tăng dần</option>
                          <option value="price_desc">Học phí giảm dần</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">expand_more</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </section>

            {/* Course List & Results */}
            <section className="wrap py-10 space-y-8 bg-white">
              <div className="flex items-end justify-between border-b border-[#ECECF1] pb-6 flex-wrap gap-4">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
                    Khóa học chuyên sâu
                  </h3>
                  <div className="text-sm sm:text-base text-[#6E6E7A] mt-1.5 font-medium">
                    Hiển thị {paginatedCourses.length} trên tổng số {filteredCourses.length} khóa học phù hợp
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-sm sm:text-base font-semibold text-[#6E6E7A] hover:text-brand-500 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">restart_alt</span>
                    <span>Đặt lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSimulatedError(!isSimulatedError)}
                    className="hidden sm:flex text-xs sm:text-sm text-[#A6A6B0] hover:text-rose-600 items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">signal_disconnected</span>
                    <span>{isSimulatedError ? 'Khôi phục kết nối' : 'Mô phỏng lỗi kết nối'}</span>
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsListView(false)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        !isListView ? 'bg-brand-500 text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-100'
                      }`}
                      title="Dạng lưới"
                    >
                      <span className="material-symbols-outlined text-xl">grid_view</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsListView(true)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        isListView ? 'bg-brand-500 text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-100'
                      }`}
                      title="Dạng danh sách"
                    >
                      <span className="material-symbols-outlined text-xl">view_list</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Simulated Error State */}
              {isSimulatedError && (
                <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm sm:text-base text-rose-800 flex items-center justify-between gap-4">
                  <span>
                    <b>Dịch vụ danh mục tạm thời gián đoạn (Quá thời gian chờ 5s).</b> Không thể đồng bộ dữ liệu khóa học từ máy chủ. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại.
                  </span>
                  <span className="flex gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsSimulatedError(false)}
                      className="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm sm:text-base shadow-sm cursor-pointer"
                    >
                      Thử Lại Ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('home')}
                      className="px-5 py-2.5 rounded-xl border border-rose-300 bg-white font-semibold text-sm sm:text-base hover:bg-rose-50 cursor-pointer"
                    >
                      Về Trang Chủ
                    </button>
                  </span>
                </div>
              )}

              {/* Empty State */}
              {!isSimulatedError && filteredCourses.length === 0 && (
                <div className="bg-white rounded-2xl border border-[#ECECF1] p-12 text-center space-y-3.5">
                  <span className="material-symbols-outlined text-brand-500 text-5xl">manage_search</span>
                  <h3 className="text-xl font-bold text-navy-900">Không tìm thấy khóa học phù hợp</h3>
                  <p className="text-sm sm:text-base text-[#6E6E7A] max-w-md mx-auto leading-relaxed">
                    Không có khóa học nào thỏa mãn các điều kiện lọc và từ khóa hiện tại. Hãy thử từ khóa ngắn gọn hơn hoặc xóa bớt tiêu chí lọc.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="tactile-btn btn-primary text-sm sm:text-base px-7 py-3 mt-2 cursor-pointer"
                  >
                    Đặt Lại Toàn Bộ Bộ Lọc
                  </button>
                </div>
              )}

              {/* Native Grid / List Articles */}
              {!isSimulatedError && paginatedCourses.length > 0 && (
                <div id="courseGrid" className={isListView ? 'list space-y-4' : 'grid sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
                  {paginatedCourses.map(c => (
                    <article
                      key={c.id}
                      className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-lg transition-all"
                    >
                      {/* Thumbnail + Cấp độ + Nút yêu thích */}
                      <div className="ph aspect-video relative overflow-hidden bg-slate-100">
                        <img
                          src={c.img}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 text-xs sm:text-sm font-extrabold text-[#E5382E] shadow-sm">
                          {DIFF_LABELS[c.d] || c.d}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            toggleFav(c.id);
                          }}
                          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                          aria-label="Yêu thích khóa học"
                        >
                          <span
                            className={`material-symbols-outlined text-lg ${favs[c.id] ? 'text-[#E5382E]' : 'text-[#6E6E7A]'}`}
                            style={{ fontVariationSettings: favs[c.id] ? "'FILL' 1" : "'FILL' 0" }}
                          >
                            favorite
                          </span>
                        </button>
                      </div>

                      {/* Nội dung thông tin khóa học */}
                      <div className="p-6 flex-1 flex flex-col gap-3">
                        <div className="text-xs sm:text-sm font-extrabold text-[#E5382E] uppercase tracking-wider">
                          {c.cl}
                        </div>

                        <h3 className="text-lg sm:text-xl font-bold text-[#0E1424] leading-snug line-clamp-2">
                          <Link to={`/course-detail?id=${c.id}`} className="hover:text-[#E5382E] transition-colors">
                            {c.title}
                          </Link>
                        </h3>

                        <p className="text-sm sm:text-base text-[#6E6E7A] line-clamp-2 leading-relaxed">
                          {c.desc}
                        </p>

                        <div className="flex items-center gap-2.5 text-sm sm:text-base text-[#17171C]">
                          <span className="inst-avatar ph w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0 overflow-hidden">
                            <img
                              src={INSTRUCTORS_MAP[c.i]?.avatar || INSTRUCTORS_DATA[0].avatar}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </span>
                          <span className="font-semibold">{c.instructor}</span>
                        </div>

                        <div className="flex items-center gap-4 text-sm sm:text-base text-[#6E6E7A] font-medium">
                          <span className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-lg sm:text-xl">schedule</span>
                            {c.h} giờ
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-amber-500 text-lg sm:text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            {c.r?.toFixed(1)} ({c.rv?.toLocaleString()})
                          </span>
                        </div>

                        <div className="mt-auto pt-4 border-t border-[#ECECF1] flex items-center justify-between">
                          <span className={`text-xl sm:text-2xl font-black font-mono ${c.p ? 'text-[#0E1424]' : 'text-emerald-600'}`}>
                            {c.p ? `${c.p.toLocaleString('en-US')} đ` : 'MIỄN PHÍ'}
                          </span>
                          <Link
                            to={`/course-detail?id=${c.id}`}
                            className="w-11 h-11 rounded-xl bg-[#FDECEB] text-[#E5382E] hover:bg-[#E5382E] hover:text-white flex items-center justify-center transition-colors shadow-xs"
                            title="Xem chi tiết khóa học"
                          >
                            <span className="material-symbols-outlined text-xl">arrow_forward</span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {!isSimulatedError && totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#ECECF1]">
                  <div className="text-xs sm:text-sm text-[#6E6E7A]">
                    Trang {currentPage} trên tổng số {totalPages}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className="px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                    >
                      Trước
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx + 1)}
                        className={`w-9 h-9 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                          currentPage === idx + 1
                            ? 'bg-[#E5382E] text-white'
                            : 'border border-[#ECECF1] text-[#0E1424] hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className="px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Floating Search Button (Kính lúp góc phải) */}
      <button
        type="button"
        onClick={() => {
          setActiveView('courses');
          setTimeout(() => {
            const ds = document.getElementById('danh-sach');
            if (ds) ds.scrollIntoView({ behavior: 'smooth' });
          }, 50);
        }}
        id="btnFloatSearch"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#E5382E] hover:bg-[#CC2E25] active:scale-95 text-white flex items-center justify-center shadow-xl hover:shadow-2xl transition-all transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-100 group cursor-pointer"
        title="Tìm kiếm khóa học"
        aria-label="Tìm kiếm khóa học"
      >
        <span className="material-symbols-outlined text-3xl group-hover:rotate-12 transition-transform">search</span>
      </button>

      {/* Global Footer */}
      <footer id="lien-he" className="bg-navy-900 text-slate-300 text-sm">
        <div className="wrap py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3.5">
            <div className="font-mono font-bold text-xl sm:text-2xl text-white">
              BRAIN<span className="text-brand-500">ZONE</span>
            </div>
            <p className="leading-relaxed text-slate-400 text-sm">
              Nơi giúp bạn rèn luyện cách tư duy, học tập và phát triển mọi kỹ năng kiến trúc phần mềm chuyên sâu.
            </p>
            <div className="flex gap-2.5 pt-1">
              <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
                <span className="material-symbols-outlined text-lg">public</span>
              </a>
              <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
                <span className="material-symbols-outlined text-lg">smart_display</span>
              </a>
              <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
                <span className="material-symbols-outlined text-lg">mail</span>
              </a>
            </div>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Khám phá</div>
            <button type="button" onClick={() => setActiveView('home')} className="block hover:text-white text-left cursor-pointer">
              Trang chủ
            </button>
            <button type="button" onClick={() => setActiveView('courses')} className="block hover:text-white text-left cursor-pointer">
              Khóa học
            </button>
            <Link to="/student-dashboard" className="block hover:text-white">Góc học tập</Link>
            <a href="#lien-he" className="block hover:text-white">Diễn đàn</a>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Hỗ trợ &amp; Xác thực</div>
            <Link to="/certificate-verify" className="block hover:text-white">Thẩm định chứng chỉ</Link>
            <Link to="/login" className="block hover:text-white">Đăng nhập</Link>
            <Link to="/register" className="block hover:text-white">Đăng ký</Link>
            <Link to="/forgot-password" className="block hover:text-white">Quên mật khẩu</Link>
          </div>
          <div className="space-y-2.5">
            <div className="font-bold text-white mb-3.5 text-base">Liên hệ</div>
            <div className="flex items-center gap-2"><span className="material-symbols-outlined text-base">mail</span>contact@brainzone.vn</div>
            <div className="flex items-center gap-2"><span className="material-symbols-outlined text-base">call</span>0900 000 000</div>
            <div className="flex items-center gap-2"><span className="material-symbols-outlined text-base">location_on</span>TP. Hồ Chí Minh, Việt Nam</div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="wrap py-4 flex flex-col sm:flex-row justify-between gap-3 text-xs sm:text-sm text-slate-400">
            <span>© 2026 BrainZone LMS. Bảo lưu mọi quyền.</span>
            <span>Tiêu chuẩn đào tạo Microservices Enterprise</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
