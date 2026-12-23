import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import recommendationService, {
  rememberRecommendationAttribution,
} from '../../api/recommendation-service';
import { prefetchRoute } from '../../utils/routePrefetch';

function CourseCardBanner({ course, onDismiss }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(course.thumbnailUrl) && !imgFailed;

  return (
    <div
      className={`relative h-32 bg-gradient-to-br ${course.accentBg || 'from-[#0B4B52] to-[#136F78]'} p-4 flex flex-col justify-between text-white overflow-hidden`}
    >
      {showImage && (
        <>
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/45 to-slate-950/55" />
        </>
      )}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 rounded-md bg-black/30 backdrop-blur-xs text-[11px] font-semibold truncate max-w-[78%]">
          {course.category}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          title="Không quan tâm khóa học này"
          aria-label={`Không quan tâm ${course.title}`}
          className="w-6 h-6 rounded-full bg-black/30 hover:bg-black/55 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-sm">close</span>
        </button>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-white/95">
        <span>{course.levelLabel}</span>
        <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs font-bold">
          Phù hợp {course.matchScore}%
        </span>
      </div>
    </div>
  );
}

export default function RecommendedCoursesSection({
  mode = 'personalized',
  placement = 'HOME',
  sourceCourseId = '',
  enrolledCourseIds = [],
  maxItems = 4,
}) {
  const [dismissedIds, setDismissedIds] = useState([]);
  const [lastDismissed, setLastDismissed] = useState(null);
  const [apiItems, setApiItems] = useState([]);
  const [impressionId, setImpressionId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const isRelated = mode === 'related';

  // Chuẩn hóa danh sách ID khóa đã học thành chuỗi ổn định để tránh gọi lặp API khi parent re-render
  const enrolledKey = Array.isArray(enrolledCourseIds)
    ? enrolledCourseIds.map(String).filter(Boolean).join(',')
    : '';

  useEffect(() => {
    let active = true;
    if (isRelated && !sourceCourseId) {
      setApiItems([]);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setDismissedIds([]);
    setLastDismissed(null);

    const excludeIds = enrolledKey ? enrolledKey.split(',').filter(Boolean) : [];
    const requestPromise = isRelated
      ? recommendationService.getRelatedCourses(sourceCourseId, {
          limit: Math.max(maxItems + 2, 6),
          excludeIds,
        })
      : recommendationService.getMyRecommendations({
          limit: Math.max(maxItems + 2, 6),
          placement,
          excludeIds,
        });

    requestPromise
      .then((data) => {
        if (!active) return;
        const items = Array.isArray(data?.items) ? data.items : [];
        setApiItems(items);
        setImpressionId(data?.impressionId || null);
      })
      .catch(() => {
        if (active) {
          setApiItems([]);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRelated, sourceCourseId, placement, maxItems, enrolledKey]);

  const visibleCourses = useMemo(() => {
    const enrolledSet = new Set(enrolledKey ? enrolledKey.split(',').filter(Boolean) : []);
    if (isRelated && sourceCourseId) {
      enrolledSet.add(String(sourceCourseId));
    }
    const dismissedSet = new Set(dismissedIds);
    const source = Array.isArray(apiItems) ? apiItems : [];
    return source
      .filter((c) => !enrolledSet.has(String(c.courseId)) && !dismissedSet.has(c.courseId))
      .slice(0, maxItems);
  }, [apiItems, enrolledKey, dismissedIds, maxItems, isRelated, sourceCourseId]);

  const effectivePlacement = isRelated ? 'COURSE_DETAIL' : placement;

  const handleCourseClick = (course, rankIndex) => {
    const rankPosition = rankIndex + 1;
    rememberRecommendationAttribution({
      impressionId,
      courseId: course.courseId,
      rankPosition,
      placement: effectivePlacement,
    });
    recommendationService
      .logTelemetry({
        impressionId,
        courseId: course.courseId,
        rankPosition,
        actionType: 'CLICK',
        placement: effectivePlacement,
      })
      .catch(() => {});
  };

  const handleDismiss = (course, rankIndex) => {
    setDismissedIds((prev) => [...prev, course.courseId]);
    setLastDismissed(course);
    recommendationService
      .logTelemetry({
        impressionId,
        courseId: course.courseId,
        rankPosition: rankIndex + 1,
        actionType: 'DISMISS',
        placement: effectivePlacement,
      })
      .catch(() => {});
    if (typeof window.showToast === 'function') {
      window.showToast(
        'Đã cập nhật gợi ý cho bạn',
        `Đã ẩn "${course.title}". BrainZone sẽ ưu tiên các khóa học phù hợp hơn với nhu cầu của bạn.`,
        'info'
      );
    }
  };

  const handleUndoDismiss = () => {
    if (!lastDismissed) return;
    setDismissedIds((prev) => prev.filter((id) => id !== lastDismissed.courseId));
    setLastDismissed(null);
  };

  // Trên trang chi tiết khóa học, nếu không có khóa liên quan nào thì ẩn gọn thay vì hiện khung rỗng
  if (isRelated && !isLoading && (!apiItems || apiItems.length === 0)) {
    return null;
  }

  const isDashboard = placement === 'DASHBOARD';
  const isCourseDetail = isRelated || placement === 'COURSE_DETAIL';

  const sectionClassName = isCourseDetail
    ? 'bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6'
    : isDashboard
      ? 'bg-white rounded-2xl border border-[#ECECF1] p-5 sm:p-6 shadow-xs space-y-5'
      : 'py-12 sm:py-14 bg-[#F6F8FB] border-t border-[#ECECF1]';

  const gridClassName = isDashboard
    ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5';

  const badgeLabel = isRelated ? 'Lộ trình & Khóa học liên quan' : 'Gợi ý dành riêng cho bạn';
  const headingText = isRelated
    ? 'Khóa học liên quan và lộ trình tiếp theo'
    : 'Khóa học đề xuất dành cho bạn';
  const subtitleText = isRelated
    ? 'Các khóa học cùng nhóm kỹ năng hoặc bậc trình độ kế tiếp giúp bạn nối mạch kiến thức liền mạch.'
    : 'Chọn lọc những khóa học sát mục tiêu nghề nghiệp nhất — giúp bạn học đúng trọng tâm, rút ngắn thời gian tự mày mò và nâng cấp kỹ năng nhanh hơn.';

  const buildPreviewState = (course) => ({
    vt: true,
    previewCourse: {
      id: course.courseId,
      title: course.title,
      category: course.category,
      level: course.levelLabel,
      thumbnailUrl: course.thumbnailUrl || '',
      rating: course.ratingAvg,
      reviews: course.ratingCount,
      enrolled: course.enrolledCount,
      hours: course.estimatedHours,
      price: course.isFree ? 0 : undefined,
      instructor: course.instructor,
    },
  });

  return (
    <section id={isRelated ? 'khoa-hoc-lien-quan' : 'goi-y-khoa-hoc'} className={sectionClassName}>
      <div className={isDashboard || isCourseDetail ? 'space-y-5' : 'wrap space-y-6'}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FDECEB] text-[#E5382E] text-xs font-bold">
              <span className="material-symbols-outlined text-sm">
                {isRelated ? 'route' : 'auto_awesome'}
              </span>
              <span>{badgeLabel}</span>
            </div>
            <h2
              className={
                isCourseDetail
                  ? 'text-xl sm:text-2xl font-extrabold text-[#0E1424]'
                  : isDashboard
                    ? 'text-lg sm:text-xl font-extrabold text-[#0E1424]'
                    : 'text-2xl sm:text-3xl font-extrabold text-[#0B4B52]'
              }
            >
              {headingText}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6E7A]">{subtitleText}</p>
          </div>

          {lastDismissed && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleUndoDismiss}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E1424] cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">undo</span>
                Hoàn tác ẩn
              </button>
            </div>
          )}
        </div>

        {/* Cards Grid */}
        {isLoading ? (
          <div className={gridClassName}>
            {Array.from({ length: Math.min(4, maxItems) }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#ECECF1] overflow-hidden animate-pulse"
              >
                <div className="h-32 bg-slate-200" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-8 bg-slate-200 rounded-xl w-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : !apiItems || apiItems.length === 0 ? (
          <div className="p-8 sm:p-10 text-center rounded-2xl border border-dashed border-[#CBD5E1] bg-white space-y-2.5">
            <span className="material-symbols-outlined text-4xl text-[#98A2B3]">auto_awesome</span>
            <p className="text-sm sm:text-base font-bold text-[#0E1424]">
              Khởi động lộ trình học dành riêng cho bạn
            </p>
            <p className="text-xs sm:text-sm text-[#6E6E7A] max-w-md mx-auto">
              Hãy xem trước hoặc bắt đầu học thử một vài chủ đề bạn quan tâm — BrainZone sẽ tự động chọn lọc các khóa học sát với mục tiêu và trình độ của bạn.
            </p>
            {!isDashboard && !isCourseDetail && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById('danh-sach')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="px-4 py-2 rounded-xl bg-[#0B4B52] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                >
                  Khám phá danh sách khóa học
                </button>
              </div>
            )}
          </div>
        ) : visibleCourses.length === 0 ? (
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
          <div className={gridClassName}>
            {visibleCourses.map((course, idx) => (
              <article
                key={course.courseId}
                className="group bg-white rounded-2xl border border-[#ECECF1] hover:border-[#0B4B52]/40 hover:shadow-md transition-all flex flex-col overflow-hidden"
              >
                <CourseCardBanner course={course} onDismiss={() => handleDismiss(course, idx)} />

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  {/* Explanation Pill */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-xs shrink-0">lightbulb</span>
                    <span className="truncate">{course.reason}</span>
                  </div>

                  <Link
                    to={`/course-detail?id=${course.courseId}`}
                    viewTransition
                    state={buildPreviewState(course)}
                    onMouseEnter={() => prefetchRoute('/course-detail')}
                    onFocus={() => prefetchRoute('/course-detail')}
                    onClick={() => handleCourseClick(course, idx)}
                    className="text-sm font-bold text-[#0E1424] leading-snug line-clamp-2 group-hover:text-[#0B4B52] transition-colors"
                  >
                    {course.title}
                  </Link>

                  <div className="text-xs text-[#6E6E7A] flex items-center justify-between gap-2">
                    <span className="truncate">{course.instructor}</span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#0E1424] shrink-0">
                      <span className="material-symbols-outlined text-sm text-amber-500">star</span>
                      {Number(course.ratingAvg || 0).toFixed(1)}
                      <span className="font-normal text-[#6E6E7A]">({course.ratingCount || 0})</span>
                    </span>
                  </div>

                  {/* Skill Chips */}
                  {Array.isArray(course.skills) && course.skills.length > 0 && (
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
                  )}

                  {/* Footer Actions */}
                  <div className="mt-auto pt-3 border-t border-[#ECECF1] flex items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#0B4B52]">
                      {course.priceLabel}
                      <span className="block text-[10px] font-normal text-[#6E6E7A]">
                        {course.estimatedHours} giờ •{' '}
                        {Number(course.enrolledCount || 0).toLocaleString('vi-VN')} HV
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/course-detail?id=${course.courseId}`}
                        viewTransition
                        state={buildPreviewState(course)}
                        onMouseEnter={() => prefetchRoute('/course-detail')}
                        onFocus={() => prefetchRoute('/course-detail')}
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
