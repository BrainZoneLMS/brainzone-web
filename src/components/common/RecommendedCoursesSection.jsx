import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import recommendationService from '../../api/recommendation-service';

const FALLBACK_RECOMMENDATIONS = [
  {
    courseId: 'rec-spring-boot-microservices',
    title: 'Spring Boot 4 & Kiến trúc Microservices Thực chiến',
    category: 'Backend Engineering',
    level: 'INTERMEDIATE',
    levelLabel: 'Trung cấp',
    instructor: 'TS. Nguyễn Minh Quân',
    ratingAvg: 4.9,
    ratingCount: 312,
    enrolledCount: 1420,
    estimatedHours: 24,
    isFree: false,
    priceLabel: '690.000đ',
    reason: 'Phù hợp sau khóa Java Core & OOP',
    reasonType: 'CONTENT',
    matchScore: 96,
    accentBg: 'from-[#0B4B52] to-[#136F78]',
    skills: ['Java 21', 'Spring Boot 4', 'RabbitMQ'],
  },
  {
    courseId: 'rec-postgresql-tuning',
    title: 'PostgreSQL 16: Thiết kế CSDL & Tối ưu Truy vấn',
    category: 'Cơ sở dữ liệu',
    level: 'INTERMEDIATE',
    levelLabel: 'Trung cấp',
    instructor: 'ThS. Trần Quốc Bảo',
    ratingAvg: 4.8,
    ratingCount: 218,
    enrolledCount: 980,
    estimatedHours: 16,
    isFree: true,
    priceLabel: 'Miễn phí',
    reason: 'Kỹ năng bổ trợ lộ trình Backend',
    reasonType: 'HYBRID',
    matchScore: 93,
    accentBg: 'from-[#1D4E89] to-[#2B6CB0]',
    skills: ['PostgreSQL', 'Indexing', 'Flyway'],
  },
  {
    courseId: 'rec-docker-devops',
    title: 'Docker Compose & Triển khai Hệ thống Phân tán',
    category: 'DevOps & Hạ tầng',
    level: 'BEGINNER',
    levelLabel: 'Cơ bản',
    instructor: 'KS. Lê Hoàng Nam',
    ratingAvg: 4.8,
    ratingCount: 274,
    enrolledCount: 1650,
    estimatedHours: 14,
    isFree: true,
    priceLabel: 'Miễn phí',
    reason: 'Học viên có lộ trình tương tự đã chọn',
    reasonType: 'COLLABORATIVE',
    matchScore: 91,
    accentBg: 'from-[#0F766E] to-[#14B8A6]',
    skills: ['Docker', 'Redis', 'Nginx'],
  },
  {
    courseId: 'rec-react-typescript',
    title: 'React 19 & Kiến trúc Frontend Đa nền tảng',
    category: 'Frontend Development',
    level: 'INTERMEDIATE',
    levelLabel: 'Trung cấp',
    instructor: 'ThS. Phạm Thảo Vy',
    ratingAvg: 4.7,
    ratingCount: 185,
    enrolledCount: 890,
    estimatedHours: 20,
    isFree: false,
    priceLabel: '540.000đ',
    reason: 'Mở rộng sang Fullstack Web & Mobile',
    reasonType: 'HYBRID',
    matchScore: 88,
    accentBg: 'from-[#9A3412] to-[#C2410C]',
    skills: ['React 19', 'REST API', 'Tailwind'],
  },
  {
    courseId: 'rec-python-scikit',
    title: 'Học máy Ứng dụng với Python và Scikit-learn',
    category: 'Trí tuệ nhân tạo',
    level: 'BEGINNER',
    levelLabel: 'Cơ bản',
    instructor: 'TS. Vũ Đức Anh',
    ratingAvg: 4.9,
    ratingCount: 405,
    enrolledCount: 2110,
    estimatedHours: 22,
    isFree: true,
    priceLabel: 'Miễn phí',
    reason: 'Chủ đề khám phá được đánh giá cao',
    reasonType: 'EXPLORE',
    matchScore: 85,
    accentBg: 'from-[#312E81] to-[#4338CA]',
    skills: ['Python', 'Scikit-learn', 'TF-IDF'],
  },
  {
    courseId: 'rec-system-design',
    title: 'Thiết kế Hệ thống Chịu tải Cao & Resilience Patterns',
    category: 'Kiến trúc Phần mềm',
    level: 'ADVANCED',
    levelLabel: 'Nâng cao',
    instructor: 'TS. Nguyễn Minh Quân',
    ratingAvg: 4.9,
    ratingCount: 164,
    enrolledCount: 740,
    estimatedHours: 18,
    isFree: false,
    priceLabel: '790.000đ',
    reason: 'Tiến cấp trình độ từ Microservices',
    reasonType: 'CONTENT',
    matchScore: 84,
    accentBg: 'from-[#1E293B] to-[#334155]',
    skills: ['Circuit Breaker', 'Caching', 'Outbox'],
  },
];

export default function RecommendedCoursesSection({
  placement = 'HOME',
  enrolledCourseIds = [],
  maxItems = 4,
}) {
  const [dismissedIds, setDismissedIds] = useState([]);
  const [lastDismissed, setLastDismissed] = useState(null);
  const [telemetryCount, setTelemetryCount] = useState(0);
  const [apiItems, setApiItems] = useState(null);
  const [impressionId, setImpressionId] = useState(null);
  const [modelVersion, setModelVersion] = useState('hybrid-v1.0');
  const [isLiveApi, setIsLiveApi] = useState(false);

  // Chuẩn hóa danh sách ID khóa đã học thành chuỗi ổn định để tránh gọi lặp API khi parent re-render với mảng [] mới
  const enrolledKey = Array.isArray(enrolledCourseIds)
    ? enrolledCourseIds.map(String).join(',')
    : '';

  useEffect(() => {
    let active = true;
    const excludeIds = enrolledKey ? enrolledKey.split(',').filter(Boolean) : [];
    recommendationService
      .getMyRecommendations({
        limit: Math.max(maxItems + 2, 6),
        placement,
        excludeIds,
      })
      .then((data) => {
        if (!active || !data?.items?.length) return;
        setApiItems(data.items);
        setImpressionId(data.impressionId || null);
        setModelVersion(data.modelVersion || 'hybrid-v1.0');
        setIsLiveApi(true);
      })
      .catch(() => {
        // Fail-open graceful degradation: keep local fallback recommendations
        if (active) setIsLiveApi(false);
      });
    return () => {
      active = false;
    };
  }, [placement, maxItems, enrolledKey]);

  const visibleCourses = useMemo(() => {
    const enrolledSet = new Set(enrolledKey ? enrolledKey.split(',').filter(Boolean) : []);
    const dismissedSet = new Set(dismissedIds);
    const source = apiItems && apiItems.length > 0 ? apiItems : FALLBACK_RECOMMENDATIONS;
    return source
      .filter((c) => !enrolledSet.has(String(c.courseId)) && !dismissedSet.has(c.courseId))
      .slice(0, maxItems);
  }, [apiItems, enrolledKey, dismissedIds, maxItems]);

  const handleCourseClick = (course, rankIndex) => {
    recommendationService
      .logTelemetry({
        impressionId,
        courseId: course.courseId,
        rankPosition: rankIndex + 1,
        actionType: 'CLICK',
        placement,
      })
      .catch(() => {});
  };

  const handleDismiss = (course, rankIndex) => {
    setDismissedIds((prev) => [...prev, course.courseId]);
    setLastDismissed(course);
    setTelemetryCount((prev) => prev + 1);
    recommendationService
      .logTelemetry({
        impressionId,
        courseId: course.courseId,
        rankPosition: rankIndex + 1,
        actionType: 'DISMISS',
        placement,
      })
      .catch(() => {});
    if (typeof window.showToast === 'function') {
      window.showToast(
        'Đã ghi nhận phản hồi gợi ý',
        `Đã ẩn "${course.title}" (vị trí #${rankIndex + 1}) để cải thiện đề xuất tiếp theo.`,
        'info'
      );
    }
  };

  const handleUndoDismiss = () => {
    if (!lastDismissed) return;
    setDismissedIds((prev) => prev.filter((id) => id !== lastDismissed.courseId));
    setLastDismissed(null);
  };

  const isDashboard = placement === 'DASHBOARD';

  return (
    <section
      id="goi-y-khoa-hoc"
      className={
        isDashboard
          ? 'bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-xs space-y-5'
          : 'py-12 sm:py-14 bg-[#F6F8FB] border-t border-[#ECECF1]'
      }
    >
      <div className={isDashboard ? 'space-y-5' : 'wrap space-y-6'}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDECEB] text-[#E5382E] text-xs font-bold">
              <span className="material-symbols-outlined text-sm">auto_awesome</span>
              <span>Gợi ý cá nhân hóa • Hybrid Recommender</span>
            </div>
            <h2
              className={
                isDashboard
                  ? 'text-lg sm:text-xl font-extrabold text-[#0E1424]'
                  : 'text-2xl sm:text-3xl font-extrabold text-[#0B4B52]'
              }
            >
              Khóa học đề xuất dành cho bạn
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6E7A]">
              Kết hợp đặc trưng nội dung khóa học (TF-IDF) và hành vi học tập cộng đồng (Collaborative Filtering) phù hợp với lộ trình hiện tại.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lastDismissed && (
              <button
                type="button"
                onClick={handleUndoDismiss}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1424] cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">undo</span>
                Hoàn tác ẩn
              </button>
            )}
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#ECECF1] text-[11px] font-mono text-[#6E6E7A]">
              <span className={`w-2 h-2 rounded-full ${isLiveApi ? 'bg-emerald-500' : 'bg-amber-400'}`}></span>
              model: {modelVersion} {isLiveApi ? '• live' : '• fallback'}{telemetryCount > 0 ? ` • feedback: ${telemetryCount}` : ''}
            </span>
          </div>
        </div>

        {/* Cards Grid */}
        {visibleCourses.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-[#CBD5E1] bg-white space-y-2">
            <p className="text-sm font-semibold text-[#0E1424]">
              Bạn đã ẩn toàn bộ các gợi ý hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setDismissedIds([]);
                setLastDismissed(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#0B4B52] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              Làm mới danh sách đề xuất
            </button>
          </div>
        ) : (
          <div
            className={
              isDashboard
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
            }
          >
            {visibleCourses.map((course, idx) => (
              <article
                key={course.courseId}
                className="group bg-white rounded-2xl border border-[#ECECF1] hover:border-[#0B4B52]/40 hover:shadow-md transition-all flex flex-col overflow-hidden"
              >
                {/* Banner header */}
                <div
                  className={`relative h-28 bg-gradient-to-br ${course.accentBg} p-4 flex flex-col justify-between text-white`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-white/15 backdrop-blur-xs text-[11px] font-semibold">
                      {course.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDismiss(course, idx)}
                      title="Không quan tâm khóa học này"
                      aria-label={`Không quan tâm ${course.title}`}
                      className="w-6 h-6 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium text-white/90">
                    <span>{course.levelLabel}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/20 font-bold">
                      Phù hợp {course.matchScore}%
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  {/* Explanation Pill */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-xs">lightbulb</span>
                    <span className="truncate">{course.reason}</span>
                  </div>

                  <h3 className="text-sm font-bold text-[#0E1424] leading-snug line-clamp-2 group-hover:text-[#0B4B52] transition-colors">
                    {course.title}
                  </h3>

                  <div className="text-xs text-[#6E6E7A] flex items-center justify-between">
                    <span className="truncate">{course.instructor}</span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#0E1424] shrink-0">
                      <span className="material-symbols-outlined text-sm text-amber-500">star</span>
                      {course.ratingAvg}
                      <span className="font-normal text-[#6E6E7A]">({course.ratingCount})</span>
                    </span>
                  </div>

                  {/* Skill Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {course.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded-md bg-[#F7F7F9] text-[#475569] text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-auto pt-3 border-t border-[#ECECF1] flex items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#0B4B52]">
                      {course.priceLabel}
                      <span className="block text-[10px] font-normal text-[#6E6E7A]">
                        {course.estimatedHours} giờ • {course.enrolledCount.toLocaleString('vi-VN')} HV
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/course-detail?id=${course.courseId}`}
                        onClick={() => handleCourseClick(course, idx)}
                        className="px-3 py-1.5 rounded-xl bg-[#0B4B52] hover:bg-[#093A40] text-white text-xs font-bold transition-colors"
                      >
                        Học thử
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
