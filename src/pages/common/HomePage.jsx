import React, { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Footer from '../../components/common/Footer';
import AnimatedTitle from '../../components/common/AnimatedTitle';
import courseService from '../../api/course-service';
import communityService from '../../api/community-service';
import '../../styles/home.css';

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

    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const step = (now) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      setDisplayValue(target * eased);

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

function StatsCounterGrid({ stats }) {
  const gridRef = React.useRef(null);
  const [inView, setInView] = useState(false);

  const publishedCourses = Number(stats?.publishedCourses || 0);
  const totalLessons = Number(stats?.totalLessons || 0);
  const totalEnrollments = Number(stats?.totalEnrollments || 0);
  const averageRating = Number(stats?.averageRating || 0);
  const totalReviews = Number(stats?.totalReviews || 0);

  useEffect(() => {
    let ticking = false;

    const checkVisibility = () => {
      if (!gridRef.current) return;
      const rect = gridRef.current.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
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
      {/* Thẻ 1: Khóa học đã xuất bản & Lượt ghi danh thật */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            <CountUpNumber target={publishedCourses} duration={1200} inView={inView} />
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Khóa học đang mở
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            {totalEnrollments > 0
              ? `${totalEnrollments.toLocaleString('vi-VN')} lượt ghi danh thực tế trên hệ thống`
              : 'Được kiểm duyệt và xuất bản trực tiếp trên BrainZone LMS'}
          </p>
        </div>
      </div>

      {/* Thẻ 2: Đánh giá trung bình thật từ CSDL */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0.12s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            {totalReviews > 0 ? (
              <>
                <CountUpNumber target={averageRating} decimals={1} duration={1200} inView={inView} />
                <span className="text-3xl sm:text-4xl font-bold text-[#E5382E]/80 ml-1">/5.0</span>
              </>
            ) : (
              <span className="text-4xl sm:text-5xl font-extrabold">Mới</span>
            )}
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Đánh giá từ học viên
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            {totalReviews > 0
              ? `Tổng hợp từ ${totalReviews.toLocaleString('vi-VN')} đánh giá đã xác thực`
              : 'Đánh giá được tính tự động từ học viên đã ghi danh'}
          </p>
        </div>
      </div>

      {/* Thẻ 3: Bài giảng thật từ CSDL */}
      <div
        className="relative overflow-hidden bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 transition-all hover:-translate-y-1 hover:shadow-md"
        style={{ '--stat-delay': '0.24s' }}
      >
        <span className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/40 pointer-events-none"></span>
        <div className="relative">
          <div className="text-6xl sm:text-7xl font-extrabold text-[#E5382E] leading-none flex items-baseline stat-number-wrap">
            <CountUpNumber target={totalLessons} duration={1200} inView={inView} />
          </div>
          <div className="mt-4 text-xl font-bold text-teal-ink">
            Bài giảng Video &amp; Bài đọc
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#555562]">
            Đầy đủ video bài giảng VOD, tài liệu chuyên sâu và bài kiểm tra đánh giá
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [publicStats, setPublicStats] = useState({
    publishedCourses: 0,
    totalLessons: 0,
    totalChapters: 0,
    totalEnrollments: 0,
    averageRating: 0,
    totalReviews: 0,
    featuredCourses: []
  });
  const [realReviews, setRealReviews] = useState([]);

  // Nạp số liệu thống kê thật & đánh giá thật từ Backend (không dùng số liệu mock tĩnh)
  useEffect(() => {
    let active = true;
    courseService.getPublicStats()
      .then(async (res) => {
        if (!active) return;
        const data = res?.data || res;
        if (data && typeof data === 'object') {
          setPublicStats(data);
          const featured = Array.isArray(data.featuredCourses) ? data.featuredCourses : [];
          if (featured.length > 0) {
            const collected = [];
            for (const c of featured) {
              const cid = c.id || c.courseId;
              if (!cid) continue;
              try {
                const revRes = await communityService.getCourseReviews(cid, { page: 0, size: 3 });
                const list = revRes?.content || revRes?.data?.content || (Array.isArray(revRes) ? revRes : []);
                list.forEach((r) => {
                  if (r?.comment) {
                    collected.push({
                      id: r.id || `${cid}-${collected.length}`,
                      name: r.studentName || r.authorName || 'Học viên BrainZone',
                      role: c.title || 'Học viên khóa học',
                      rating: Number(r.rating || 5).toFixed(1),
                      comment: r.comment
                    });
                  }
                });
              } catch {
                // Bỏ qua nếu khóa chưa có đánh giá
              }
              if (collected.length >= 3) break;
            }
            if (active) setRealReviews(collected.slice(0, 5));
          }
        }
      })
      .catch((err) => {
        console.warn('[HomePage] getPublicStats notice:', err?.message);
      });
    return () => {
      active = false;
    };
  }, []);

  // Tương thích ngược các hash URL cũ /#khoa-hoc và /#danh-sach sang route /courses
  const hash = location.hash || (typeof window !== 'undefined' ? window.location.hash : '');

  useEffect(() => {
    if (hash === '#lien-he') {
      setTimeout(() => {
        document.getElementById('lien-he')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [hash]);

  if (hash === '#khoa-hoc') {
    return <Navigate to="/courses" replace />;
  }
  if (hash === '#danh-sach') {
    return <Navigate to="/courses#danh-sach" replace />;
  }

  const handlePrevSlide = () => {
    if (realReviews.length === 0) return;
    setCurrentSlide(prev => (prev === 0 ? realReviews.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    if (realReviews.length === 0) return;
    setCurrentSlide(prev => (prev === realReviews.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="homepage-wrapper flex-1 flex flex-col bg-white">

      <main className="flex-1">
        <div id="view-home" className="view on">
          {/* 1. HERO SECTION */}
          <section className="py-12 lg:py-16">
            <div className="wrap grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
              {/* Cột trái: Tiêu đề & Giới thiệu */}
              <div className="space-y-6">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FDECEB] border border-[#FBD8D6] text-[#E5382E] text-xs sm:text-sm font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#E5382E]"></span>
                  Nền tảng quản lý học tập trực tuyến thông minh (LMS)
                </span>

                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0E1424] tracking-tight leading-[1.15]">
                  Học tập chủ động, phát triển kỹ năng toàn diện cùng BrainZone LMS.
                </h1>

                <p className="text-base sm:text-lg text-[#6E6E7A] leading-relaxed max-w-xl">
                  Khám phá hệ sinh thái khóa học đa dạng chủ đề cùng video bài giảng HD, tài liệu đính kèm, bài kiểm tra tương tác, gợi ý lộ trình cá nhân hóa bằng AI và chứng chỉ hoàn thành xác thực trực tuyến.
                </p>

                <div className="flex flex-wrap gap-3.5">
                  <Link
                    to="/courses#danh-sach"
                    className="tactile-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-sm transition-all cursor-pointer"
                  >
                    <span>Khám phá kho khóa học</span>
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </Link>
                  <Link
                    to="/courses"
                    className="tactile-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold text-sm sm:text-base hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    Xem danh mục &amp; gợi ý học tập
                  </Link>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#3F3F49] font-medium pt-1">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    <span>Đồng bộ tiến độ Web &amp; Mobile</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    <span>Quiz chấm điểm tức thì</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    <span>Chứng chỉ PDF xác thực trực tuyến</span>
                  </span>
                </div>
              </div>

              {/* Cột phải: Ảnh Hero & Badge nổi */}
              <div className="relative pb-6">
                <div className="ph rounded-3xl aspect-[4/3] shadow-xl overflow-hidden block relative border border-[#ECECF1]">
                  <img
                    src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png"
                    alt="Học tập trực tuyến trên BrainZone LMS"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0E1424]/10 pointer-events-none"></div>
                </div>

                {/* Badge nổi 1 (Góc trên phải — số liệu thật từ DB) */}
                <div className="absolute -top-3 right-4 bg-white rounded-2xl shadow-lg px-4 py-3 z-10 border border-[#ECECF1]">
                  <div className="font-extrabold text-xl sm:text-2xl font-mono text-[#0E1424]">
                    {publicStats.publishedCourses} Khóa • {publicStats.totalLessons} Bài
                  </div>
                  <div className="text-xs text-[#6E6E7A] font-medium">Dữ liệu học liệu trực tuyến</div>
                </div>

                {/* Badge nổi 2: Nền tảng học tập đa thiết bị (Góc dưới trái) */}
                <Link
                  to="/courses"
                  className="absolute -bottom-2 left-6 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg p-3.5 flex items-center gap-3.5 max-w-[310px] border border-[#ECECF1] group hover:border-[#E5382E]/40 transition-all cursor-pointer"
                  title="Khám phá kho khóa học trên BrainZone LMS"
                >
                  <span className="w-10 h-10 rounded-full bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-xl">devices</span>
                  </span>
                  <div>
                    <span className="block text-[10px] font-bold text-[#E5382E] tracking-wider uppercase">HỌC TẬP ĐA NỀN TẢNG</span>
                    <span className="block text-xs sm:text-sm font-bold text-[#0E1424] leading-snug">Đồng bộ tiến độ Web &amp; Mobile tức thì</span>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          {/* 2. STATS SECTION */}
          <section className="py-14 bg-white">
            <div className="wrap">
              <div className="relative text-center mb-12">
                <AnimatedTitle
                  lines={['Chương trình đào tạo', 'chất lượng cao']}
                  sparkles="both"
                />
              </div>

              <StatsCounterGrid stats={publicStats} />
            </div>
          </section>

          {/* 3. CAPSTONE & PROBLEM SOLVING SECTION */}
          <section className="py-16 bg-white">
            <div className="wrap grid lg:grid-cols-2 gap-12 items-center">
              <div className="relative">
                <div className="ph rounded-3xl aspect-[4/3] shadow-xl overflow-hidden block relative border border-[#ECECF1]">
                  <img
                    src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png"
                    alt="Lớp học thực chiến"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0E1424]/10 pointer-events-none"></div>
                </div>
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs bg-[#0E1424]/90 backdrop-blur text-white p-3.5 rounded-2xl border border-white/10 shadow-lg">
                  <span className="block text-[10px] font-mono font-bold text-brand-400 uppercase tracking-wider">TRẢI NGHIỆM HỌC TẬP SỐ</span>
                  <span className="block text-xs sm:text-sm font-bold mt-0.5">Học theo lộ trình bài bản, theo dõi tiến độ theo thời gian thực</span>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono font-bold text-[#E5382E] uppercase tracking-wider">
                    — VÌ SAO CHỌN BRAINZONE LMS
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E1424] leading-snug">
                    Học để làm chủ kiến thức, từ nền tảng đến ứng dụng thực tế
                  </h2>
                  <p className="text-sm sm:text-base text-[#6E6E7A] leading-relaxed">
                    BrainZone LMS kết hợp bài giảng video trực quan, tài liệu chuyên sâu, thảo luận hỏi đáp cùng giảng viên và hệ thống gợi ý khóa học thông minh cho từng cá nhân.
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                    <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                      <span className="material-symbols-outlined text-2xl">movie</span>
                    </span>
                    <div>
                      <div className="text-sm sm:text-base font-bold text-[#0E1424]">Bài giảng Video &amp; Tài liệu trực quan</div>
                      <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Học mọi lúc trên Web và Mobile, tự động ghi nhớ đúng giây đang xem dở và khóa mở bài tuần tự.</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                    <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                      <span className="material-symbols-outlined text-2xl">quiz</span>
                    </span>
                    <div>
                      <div className="text-sm sm:text-base font-bold text-[#0E1424]">Kiểm tra trắc nghiệm &amp; Đánh giá tức thì</div>
                      <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Làm bài Quiz tính giờ với ngân hàng câu hỏi đa dạng, chấm điểm tự động và giải thích đáp án chi tiết.</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-[#F8FAFC] rounded-2xl p-4 border border-[#ECECF1] hover:bg-slate-50 transition-colors">
                    <span className="w-11 h-11 rounded-xl bg-white text-[#E5382E] shadow-2xs flex items-center justify-center shrink-0 border border-[#ECECF1]">
                      <span className="material-symbols-outlined text-2xl">verified</span>
                    </span>
                    <div>
                      <div className="text-sm sm:text-base font-bold text-[#0E1424]">Chứng chỉ hoàn thành &amp; Xác thực trực tuyến</div>
                      <div className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Tự động phát hành chứng chỉ PDF khi hoàn thành 100% khóa học và tra cứu hợp lệ chỉ với một cú nhấp.</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. CERTIFICATES SHOWCASE */}
          <section className="py-16 bg-white">
            <div className="wrap">
              <div className="relative text-center mb-10">
                <AnimatedTitle
                  lines={['Các chương trình', 'có thể phù hợp với bạn']}
                  sparkles="top"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(publicStats.featuredCourses || []).map((c) => {
                  const cid = c.id || c.courseId;
                  const topic = c.category?.name || c.categoryName || 'Chuyên ngành';
                  const thumb = c.thumbnailUrl || '';
                  return (
                    <Link
                      key={cid}
                      to={`/course-detail?id=${cid}`}
                      className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-brand-300 transition-all flex flex-col"
                    >
                      <div className="ph aspect-[16/10] overflow-hidden bg-slate-100 relative">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={c.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#0B4B52] to-[#136F78] flex items-center justify-center text-white">
                            <span className="material-symbols-outlined text-4xl">school</span>
                          </div>
                        )}
                      </div>
                      <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#FDECEB] text-[#E5382E] truncate">
                              {topic}
                            </span>
                            <span className="text-xs font-mono font-bold text-[#0B4B52] shrink-0">
                              {c.isFree || Number(c.price || 0) === 0
                                ? 'Miễn phí'
                                : `${Number(c.price).toLocaleString('vi-VN')} đ`}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-[#0E1424] mt-2 group-hover:text-[#E5382E] transition-colors line-clamp-2">
                            {c.title}
                          </h3>
                        </div>
                        <div className="text-xs text-[#6E6E7A] pt-1 flex items-center justify-between">
                          <span>{c.totalLessons || 0} bài học</span>
                          <span>{Number(c.enrolledCount || 0).toLocaleString('vi-VN')} học viên</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 5. TESTIMONIALS CAROUSEL */}
          <section className="py-16 bg-white">
            <div className="wrap max-w-4xl mx-auto">
              <div className="relative text-center mb-10">
                <AnimatedTitle
                  lines={['Được đánh giá cao', 'bởi hàng ngàn sinh viên']}
                  sparkles="both"
                />
              </div>

              {realReviews.length > 0 ? (
                <div className="relative px-2 sm:px-4">
                  <div className="bg-teal-soft rounded-3xl p-8 sm:p-14 border border-teal-line/50 md:grid md:grid-cols-[1fr_180px] gap-8 items-center relative shadow-sm">
                    <div>
                      <div className="text-7xl leading-none text-teal-ink/30 font-serif h-10 select-none">“</div>
                      <div className="text-xl sm:text-2xl font-extrabold text-teal-ink">
                        <span className="uline">{realReviews[currentSlide % realReviews.length].name}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#0B4B52]/70 mt-1">
                        {realReviews[currentSlide % realReviews.length].role}
                      </div>
                      <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#3F3F49]">
                        {realReviews[currentSlide % realReviews.length].comment}
                      </p>
                    </div>

                    <div className="relative mx-auto mt-6 md:mt-0 flex justify-center">
                      <div className="w-32 h-32 rounded-full bg-[#0B4B52] text-white border-4 border-white shadow-md flex items-center justify-center text-3xl font-extrabold">
                        {(realReviews[currentSlide % realReviews.length].name || 'HV').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-16 h-16 rounded-full bg-[#E5382E] text-white flex flex-col items-center justify-center shadow-lg p-2 border-2 border-white">
                        <b className="text-lg leading-none font-mono font-black">
                          {realReviews[currentSlide % realReviews.length].rating}
                        </b>
                        <span className="text-[8px] font-bold mt-0.5 tracking-tighter uppercase">ĐÁNH GIÁ</span>
                      </div>
                    </div>
                  </div>

                  {realReviews.length > 1 && (
                    <>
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

                      <div className="flex items-center justify-center gap-2 mt-6">
                        {realReviews.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setCurrentSlide(i)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              i === (currentSlide % realReviews.length) ? 'w-6 bg-[#E5382E]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                            }`}
                            aria-label={`Slide ${i + 1}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="bg-teal-soft rounded-3xl p-8 sm:p-10 border border-teal-line/50 text-center space-y-3">
                  <p className="text-sm sm:text-base font-semibold text-teal-ink">
                    Phản hồi của học viên sau khi hoàn thành khóa học sẽ hiển thị trực tiếp tại đây.
                  </p>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs sm:text-sm hover:bg-[#CC2E25] transition-colors"
                  >
                    <span>Khám phá khóa học ngay</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Floating Search Button -> chuyển sang trang Khóa học */}
      <button
        type="button"
        onClick={() => navigate('/courses#danh-sach')}
        id="btnFloatSearch"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#E5382E] hover:bg-[#CC2E25] active:scale-95 text-white flex items-center justify-center shadow-xl hover:shadow-2xl transition-all transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-100 group cursor-pointer"
        title="Tìm kiếm khóa học"
        aria-label="Tìm kiếm khóa học"
      >
        <span className="material-symbols-outlined text-3xl group-hover:rotate-12 transition-transform">search</span>
      </button>

      <Footer />
    </div>
  );
}
