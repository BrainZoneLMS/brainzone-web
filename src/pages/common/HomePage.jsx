import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/common/Header';
import { CourseCard, InstructorCard, StatCard } from '../../components/cards';
import '../../styles/home.css';
import { useCourses } from '../../hooks';

// =========================================================================
// DATASETS CHO HOMEPAGE (Dữ liệu tĩnh tiêu chuẩn & fallback từ Course Service)
// =========================================================================

const STATS_DATA = [
  { title: 'Kỹ sư theo học', value: '14,820', icon: 'groups', iconColor: 'text-brand-500', subText: 'Từ 200+ doanh nghiệp công nghệ' },
  { title: 'Đánh giá trung bình', value: '4.9/5.0', icon: 'star', iconColor: 'text-amber-500', subText: 'Từ 1,420 đánh giá học viên' },
  { title: 'Khóa học & Lab', value: '12 Khóa • 180+ Lab', icon: 'terminal', iconColor: 'text-blue-500', subText: 'Thực chiến trên Docker & K8s' }
];

const FEATURES_DATA = [
  { icon: 'movie', title: 'Video VOD chuẩn Studio', desc: 'Học mọi lúc với bài giảng độ nét cao, thu âm chuyên nghiệp và giáo trình thực tế.' },
  { icon: 'science', title: '180+ bài Lab thực hành', desc: 'Thực hành Transaction phân tán, Saga Orchestration, Outbox Pattern và Event Sourcing.' },
  { icon: 'verified', title: 'Chứng chỉ số Ed25519', desc: 'Cấp chứng chỉ mật mã bất biến, xác minh tính toàn vẹn trực tuyến tại cổng CA.' }
];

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

export default function HomePage() {
  const location = useLocation();
  const { fetchCourses } = useCourses();

  // Active view synced with URL hash
  const [activeView, setActiveView] = useState('home'); // 'home' | 'courses'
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

  // Quick search pill click
  const handleQuickSearch = (keyword) => {
    setSearchQuery(keyword);
    setCurrentPage(1);
    setActiveView('courses');
  };

  // Reset all filters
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

  // Filter & sort logic
  const filteredCourses = useMemo(() => {
    if (isSimulatedError) return [];

    return INITIAL_COURSES.filter(c => {
      // Query search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchDesc = c.desc.toLowerCase().includes(q);
        const matchInst = (c.instructor || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchInst) return false;
      }
      // Category
      if (selectedCat !== 'all' && c.c !== selectedCat) return false;
      // Difficulty
      if (selectedDiff !== 'all') {
        const diffMap = { advanced: 'ADV', intermediate: 'INT', beginner: 'BEG' };
        if (c.d !== diffMap[selectedDiff]) return false;
      }
      // Duration
      if (selectedDur !== 'all') {
        if (selectedDur === 'short' && c.h >= 15) return false;
        if (selectedDur === 'medium' && (c.h < 15 || c.h > 35)) return false;
        if (selectedDur === 'long' && c.h <= 35) return false;
      }
      // Instructor
      if (selectedInst !== 'all' && c.i !== selectedInst) return false;
      // Price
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

  // Paginated slice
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
      <Header activeNav="home" />

      <main className="flex-1">
        {/* ================================================= */}
        {/* ================= VIEW: TRANG CHỦ ================= */}
        {/* ================================================= */}
        {activeView === 'home' && (
          <div id="view-home" className="view on">
            {/* Hero Section */}
            <section className="py-12 lg:py-16">
              <div className="wrap grid lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-6">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-500 text-xs sm:text-sm font-bold uppercase">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                    Tiêu chuẩn đào tạo kiến trúc phần mềm thực chiến
                  </span>
                  <h1 className="text-[36px] sm:text-[48px] lg:text-[54px] font-extrabold text-navy-900 tracking-tight leading-[1.15]">
                    Nâng tầm kiến trúc hệ thống với các khóa học chuẩn Enterprise.
                  </h1>
                  <p className="text-base sm:text-lg text-[#6E6E7A] leading-relaxed max-w-xl">
                    Làm chủ Microservices, High-Throughput Distributed Transactions, Kafka Event Streaming và Cloud Native. Trải nghiệm học tập với video VOD chuẩn Studio và cấp chứng chỉ số Ed25519 bất biến.
                  </p>
                  <div className="flex flex-wrap gap-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveView('courses')}
                      className="tactile-btn btn-primary text-base px-6 py-3 cursor-pointer"
                    >
                      Khám phá 12 khóa học chuyên sâu <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </button>
                    <Link to="/course-detail?id=c-01" className="tactile-btn btn-secondary text-base px-6 py-3">
                      Học thử bài giảng mẫu
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#3F3F49] font-medium">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-green-600 text-lg">check_circle</span>
                      Video VOD chuẩn Studio
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-green-600 text-lg">check_circle</span>
                      180+ bài Lab thực hành
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-green-600 text-lg">check_circle</span>
                      Chứng chỉ số Ed25519
                    </span>
                  </div>
                </div>

                <div className="relative pb-8">
                  <Link
                    to="/learn-player?preview=1"
                    className="group/vid ph rounded-2xl aspect-[4/3] shadow-xl overflow-hidden block cursor-pointer relative"
                    title="Học thử video bài giảng SOA"
                  >
                    <img
                      src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png"
                      alt="Hero SOA"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105"
                    />
                    <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
                        <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{ fontVariationSettings: "'FILL' 1" }}>
                          play_arrow
                        </span>
                      </div>
                    </div>
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-xs font-semibold shadow-md">
                      <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
                      <span>Đang dừng • 08:45</span>
                    </div>
                  </Link>

                  <div className="absolute -top-3 right-4 bg-white rounded-xl shadow-lg px-4 py-2.5 z-10 border border-[#ECECF1]">
                    <div className="font-extrabold text-xl sm:text-2xl font-mono text-navy-900">14,820</div>
                    <div className="text-xs text-[#6E6E7A]">Kỹ sư theo học</div>
                  </div>

                  <Link
                    to="/learn-player?preview=1"
                    className="absolute bottom-0 left-6 bg-white rounded-xl shadow-lg p-3.5 flex items-center gap-3.5 max-w-[280px] border border-[#ECECF1]"
                  >
                    <span className="w-10 h-10 rounded-lg bg-brand-50 text-brand-500 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl">play_circle</span>
                    </span>
                    <span>
                      <span className="block text-[10px] sm:text-xs font-bold text-brand-500">HỌC THỬ MIỄN PHÍ • 08:45</span>
                      <span className="block text-xs sm:text-sm font-bold text-navy-900 leading-snug">Mô hình kiến trúc SOA với Dr. John</span>
                    </span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Stats Section */}
            <section className="py-14 bg-[#F6F8FB]">
              <div className="wrap">
                <div className="relative text-center mb-10">
                  <h2 className="sec-title text-2xl sm:text-3xl font-extrabold text-navy-900">
                    Chuẩn đào tạo kiến trúc phần mềm thực chiến
                  </h2>
                </div>
                <div className="grid md:grid-cols-3 gap-5">
                  {STATS_DATA.map((st, i) => (
                    <StatCard
                      key={i}
                      title={st.title}
                      value={st.value}
                      icon={st.icon}
                      iconColor={st.iconColor}
                      subText={st.subText}
                      className="border-slate-200"
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Split: Problem Solving & Features */}
            <section className="py-16">
              <div className="wrap grid lg:grid-cols-2 gap-12 items-center">
                <div className="relative">
                  <Link
                    to="/learn-player?preview=1"
                    className="group/vid ph rounded-2xl aspect-[4/3] shadow-xl overflow-hidden block cursor-pointer relative"
                    title="Học thử video bài giảng Microservices"
                  >
                    <img
                      src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png"
                      alt="Khóa học tiêu biểu Microservices"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105"
                    />
                    <div className="absolute inset-0 bg-navy-900/35 group-hover/vid:bg-navy-900/20 transition-colors flex items-center justify-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/90 group-hover/vid:bg-brand-500 text-brand-500 group-hover/vid:text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all transform group-hover/vid:scale-110">
                        <span className="material-symbols-outlined text-4xl sm:text-5xl ml-1" style={{ fontVariationSettings: "'FILL' 1" }}>
                          play_arrow
                        </span>
                      </div>
                    </div>
                    <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-xs font-semibold shadow-md">
                      <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">pause</span>
                      <span>Đang dừng • 06:30</span>
                    </div>
                  </Link>
                  <div className="absolute bottom-4 left-4 bg-navy-900/90 text-white rounded-xl p-3.5 max-w-[240px] pointer-events-none shadow-lg backdrop-blur-sm">
                    <div className="text-[10px] sm:text-xs font-bold text-[#F6ABA6]">KHÓA HỌC TIÊU BIỂU</div>
                    <div className="text-xs sm:text-sm font-bold leading-snug mt-1">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-500 uppercase">
                    <span className="w-6 h-0.5 bg-brand-500"></span>
                    Vì sao chọn BrainZone
                  </div>
                  <h2 className="text-2xl sm:text-[32px] lg:text-[36px] font-extrabold text-[#0E1424] leading-[1.35]">
                    Làm chủ Microservices, Kafka Event Streaming và Cloud Native.
                  </h2>
                  <p className="text-sm sm:text-base text-[#6E6E7A] leading-relaxed">
                    Trải nghiệm học tập với video VOD chuẩn Studio và cấp chứng chỉ số Ed25519 bất biến.
                  </p>
                  <div className="space-y-3 pt-2">
                    {FEATURES_DATA.map((feat, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-[#ECECF1] bg-white flex items-start gap-3.5 shadow-2xs">
                        <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-500 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">{feat.icon}</span>
                        </div>
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-navy-900">{feat.title}</h4>
                          <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5 leading-relaxed">{feat.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Certificates Showcase */}
            <section className="py-14 bg-[#F6F8FB]">
              <div className="wrap">
                <div className="relative text-center mb-9">
                  <h2 className="sec-title text-2xl sm:text-3xl font-extrabold text-navy-900">
                    Chứng chỉ số Ed25519 bất biến dành cho bạn
                  </h2>
                  <p className="text-sm sm:text-base text-[#6E6E7A] mt-2 max-w-xl mx-auto">
                    Mỗi chứng chỉ được ký điện tử bằng khóa riêng bí mật, lưu trữ bất biến và cho phép nhà tuyển dụng đối soát trực tuyến.
                  </p>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  {CERTS_DATA.map((c, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-[#ECECF1] p-4 shadow-xs space-y-3 group hover:border-brand-200 transition-all">
                      <div className="rounded-xl overflow-hidden aspect-[4/3] bg-slate-100 border border-slate-200">
                        <img src={c.img} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono font-bold text-brand-500 uppercase">{c.topic}</div>
                        <h4 className="text-sm sm:text-base font-bold text-navy-900 line-clamp-1">{c.title}</h4>
                      </div>
                      <Link
                        to="/certificate-verify"
                        className="text-xs font-bold text-[#E5382E] hover:underline flex items-center gap-1 pt-1"
                      >
                        <span>Thẩm định chứng chỉ mẫu</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Testimonials Carousel */}
            <section className="py-16">
              <div className="wrap max-w-4xl mx-auto">
                <div className="relative text-center mb-9">
                  <h2 className="sec-title text-2xl sm:text-3xl font-extrabold text-navy-900">
                    Được đánh giá cao bởi hàng ngàn học viên
                  </h2>
                </div>
                <div className="relative bg-[#F8FAFC] border border-[#ECECF1] rounded-3xl p-8 sm:p-10 shadow-xs">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#0E1424] text-white flex items-center justify-center hover:bg-slate-800 shadow-md cursor-pointer transition-transform active:scale-95"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_left</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#0E1424] text-white flex items-center justify-center hover:bg-slate-800 shadow-md cursor-pointer transition-transform active:scale-95"
                  >
                    <span className="material-symbols-outlined text-xl">chevron_right</span>
                  </button>

                  <div className="space-y-6 text-center">
                    <div className="flex justify-center text-amber-500 text-lg">
                      {'★'.repeat(5)}
                    </div>
                    <p className="text-base sm:text-lg text-[#3F3F49] leading-relaxed italic max-w-2xl mx-auto">
                      "{REVIEWS_DATA[currentSlide].comment}"
                    </p>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <img
                        src={REVIEWS_DATA[currentSlide].avatar}
                        alt={REVIEWS_DATA[currentSlide].name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
                      />
                      <div className="text-left">
                        <div className="font-bold text-sm sm:text-base text-[#0E1424]">
                          {REVIEWS_DATA[currentSlide].name}
                        </div>
                        <div className="text-xs text-[#6E6E7A]">
                          {REVIEWS_DATA[currentSlide].role}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dots */}
                  <div className="flex justify-center gap-2 mt-6">
                    {REVIEWS_DATA.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentSlide(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          currentSlide === idx ? 'w-8 bg-[#E5382E]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                        }`}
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

            {/* Instructors Showcase */}
            <section className="pb-14">
              <div className="wrap">
                <div className="text-center mb-10">
                  <h2 className="sec-title text-2xl sm:text-3xl font-extrabold text-navy-900">
                    Đội ngũ giảng viên tại BrainZone
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {INSTRUCTORS_DATA.map(inst => (
                    <InstructorCard
                      key={inst.key}
                      instructor={inst}
                      variant="grid"
                    />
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
                    >
                      <span className="material-symbols-outlined text-xl">grid_view</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsListView(true)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        isListView ? 'bg-brand-500 text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-100'
                      }`}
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

              {/* Course Cards Container */}
              {!isSimulatedError && paginatedCourses.length > 0 && (
                <div className={isListView ? 'space-y-4' : 'grid sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
                  {paginatedCourses.map(course => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      className="border-[#ECECF1]"
                    />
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
