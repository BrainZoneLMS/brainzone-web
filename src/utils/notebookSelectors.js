/**
 * Pure selectors & formatting helpers cho Sổ tay Ghi chú theo Khóa học (Notebook by Course).
 * Tách khỏi React để dễ unit test và tái sử dụng đa nền tảng.
 */

export function formatNoteTimestamp(secs) {
  const safe = Math.max(0, Math.floor(Number(secs) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const rem = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatRelativeTimeVi(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Hôm qua';
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function buildNoteDeepLink(note) {
  const isReading = String(note?.lessonType || 'VIDEO').toUpperCase() === 'READING';
  const params = new URLSearchParams();
  if (note?.courseId) params.set('courseId', note.courseId);
  if (note?.lessonId) params.set('lessonId', note.lessonId);
  if (!isReading && typeof note?.timestampSeconds === 'number' && note.timestampSeconds > 0) {
    params.set('t', String(note.timestampSeconds));
  }
  const qs = params.toString();
  return `/learn-player${qs ? `?${qs}` : ''}`;
}

/**
 * Xây dựng danh sách khóa học cho cột điều hướng bên trái (Course Rail).
 * Hợp nhất khóa đã ghi danh (dù 0 ghi chú) + khóa có ghi chú, sắp xếp theo số ghi chú giảm dần rồi mới nhất.
 */
export function buildCourseRailItems(notes = [], enrolledCourses = []) {
  const map = new Map();

  for (const c of enrolledCourses || []) {
    const id = String(c?.courseId || c?.id || '');
    if (!id) continue;
    map.set(id, {
      courseId: id,
      courseTitle: c?.title || c?.courseTitle || 'Khóa học của bạn',
      totalCount: 0,
      videoCount: 0,
      readingCount: 0,
      latestAt: 0,
    });
  }

  for (const n of notes || []) {
    const id = String(n?.courseId || '');
    if (!id) continue;
    if (!map.has(id)) {
      map.set(id, {
        courseId: id,
        courseTitle: n?.courseTitle || 'Khóa học của bạn',
        totalCount: 0,
        videoCount: 0,
        readingCount: 0,
        latestAt: 0,
      });
    }
    const entry = map.get(id);
    if (n?.courseTitle && entry.courseTitle === 'Khóa học của bạn') {
      entry.courseTitle = n.courseTitle;
    }
    entry.totalCount += 1;
    const isReading = String(n?.lessonType || 'VIDEO').toUpperCase() === 'READING';
    if (isReading) entry.readingCount += 1;
    else entry.videoCount += 1;

    const ts = new Date(n?.updatedAt || n?.createdAt || 0).getTime() || 0;
    if (ts > entry.latestAt) entry.latestAt = ts;
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
    if (b.latestAt !== a.latestAt) return b.latestAt - a.latestAt;
    return a.courseTitle.localeCompare(b.courseTitle, 'vi');
  });
}

/**
 * Lọc ghi chú theo khóa học, loại bài và từ khóa tìm kiếm.
 */
export function filterNotes(notes = [], { courseId = 'all', type = 'all', query = '' } = {}) {
  const normQ = normalizeSearchText(query);
  return (notes || []).filter((n) => {
    if (courseId && courseId !== 'all' && String(n?.courseId) !== String(courseId)) {
      return false;
    }
    const nType = String(n?.lessonType || 'VIDEO').toUpperCase();
    if (type && type !== 'all' && nType !== type) {
      return false;
    }
    if (normQ) {
      const haystack = normalizeSearchText(
        `${n?.content || ''} ${n?.lessonTitle || ''} ${n?.chapterTitle || ''} ${n?.courseTitle || ''}`
      );
      if (!haystack.includes(normQ)) return false;
    }
    return true;
  });
}

function getNoteTimeMs(note) {
  return new Date(note?.updatedAt || note?.createdAt || 0).getTime() || 0;
}

/**
 * Nhóm ghi chú phân cấp: Khóa học -> Chương -> Bài học -> Ghi chú.
 * sortMode: 'curriculum' | 'newest' | 'oldest'
 */
export function groupNotesHierarchy(notes = [], sortMode = 'curriculum') {
  const courseMap = new Map();

  for (const note of notes || []) {
    const cId = String(note?.courseId || 'unknown-course');
    if (!courseMap.has(cId)) {
      courseMap.set(cId, {
        courseId: cId,
        courseTitle: note?.courseTitle || 'Khóa học của bạn',
        totalNotes: 0,
        latestAt: 0,
        chaptersMap: new Map(),
      });
    }
    const cGroup = courseMap.get(cId);
    cGroup.totalNotes += 1;
    const tMs = getNoteTimeMs(note);
    if (tMs > cGroup.latestAt) cGroup.latestAt = tMs;

    const hasChapter = Boolean(note?.chapterId || note?.chapterTitle);
    const chKey = hasChapter ? String(note.chapterId || note.chapterTitle) : '__other_chapter__';
    if (!cGroup.chaptersMap.has(chKey)) {
      cGroup.chaptersMap.set(chKey, {
        chapterKey: `${cId}::${chKey}`,
        chapterId: note?.chapterId || null,
        chapterTitle: note?.chapterTitle || (note?.inCurriculum === false ? 'Bài học ngoài giáo trình hiện hành' : 'Chưa phân chương'),
        chapterOrder: typeof note?.chapterOrder === 'number' ? note.chapterOrder : 9999,
        totalNotes: 0,
        latestAt: 0,
        lessonsMap: new Map(),
      });
    }
    const chGroup = cGroup.chaptersMap.get(chKey);
    chGroup.totalNotes += 1;
    if (tMs > chGroup.latestAt) chGroup.latestAt = tMs;

    const lId = String(note?.lessonId || 'unknown-lesson');
    if (!chGroup.lessonsMap.has(lId)) {
      chGroup.lessonsMap.set(lId, {
        lessonId: lId,
        lessonTitle: note?.lessonTitle || 'Bài học',
        lessonType: String(note?.lessonType || 'VIDEO').toUpperCase(),
        lessonOrder: typeof note?.lessonOrder === 'number' ? note.lessonOrder : 9999,
        inCurriculum: note?.inCurriculum ?? null,
        latestAt: 0,
        notes: [],
      });
    }
    const lGroup = chGroup.lessonsMap.get(lId);
    if (tMs > lGroup.latestAt) lGroup.latestAt = tMs;
    lGroup.notes.push(note);
  }

  const courses = Array.from(courseMap.values()).map((cGroup) => {
    const chapters = Array.from(cGroup.chaptersMap.values()).map((chGroup) => {
      const lessons = Array.from(chGroup.lessonsMap.values()).map((lGroup) => {
        const sortedNotes = [...lGroup.notes].sort((a, b) => {
          if (sortMode === 'newest') return getNoteTimeMs(b) - getNoteTimeMs(a);
          if (sortMode === 'oldest') return getNoteTimeMs(a) - getNoteTimeMs(b);
          // curriculum: Video theo mốc giây tăng dần, Reading theo thời gian tạo tăng dần
          const aIsVideo = String(a?.lessonType || 'VIDEO').toUpperCase() === 'VIDEO';
          const bIsVideo = String(b?.lessonType || 'VIDEO').toUpperCase() === 'VIDEO';
          if (aIsVideo && bIsVideo) {
            const diff = (a?.timestampSeconds ?? 0) - (b?.timestampSeconds ?? 0);
            if (diff !== 0) return diff;
          }
          return (new Date(a?.createdAt || 0).getTime() || 0) - (new Date(b?.createdAt || 0).getTime() || 0);
        });
        return { ...lGroup, notes: sortedNotes };
      });

      lessons.sort((a, b) => {
        if (sortMode === 'newest') return b.latestAt - a.latestAt;
        if (sortMode === 'oldest') return a.latestAt - b.latestAt;
        if (a.lessonOrder !== b.lessonOrder) return a.lessonOrder - b.lessonOrder;
        return a.lessonTitle.localeCompare(b.lessonTitle, 'vi');
      });

      return {
        chapterKey: chGroup.chapterKey,
        chapterId: chGroup.chapterId,
        chapterTitle: chGroup.chapterTitle,
        chapterOrder: chGroup.chapterOrder,
        totalNotes: chGroup.totalNotes,
        latestAt: chGroup.latestAt,
        lessons,
      };
    });

    chapters.sort((a, b) => {
      if (sortMode === 'newest') return b.latestAt - a.latestAt;
      if (sortMode === 'oldest') return a.latestAt - b.latestAt;
      if (a.chapterOrder !== b.chapterOrder) return a.chapterOrder - b.chapterOrder;
      return a.chapterTitle.localeCompare(b.chapterTitle, 'vi');
    });

    return {
      courseId: cGroup.courseId,
      courseTitle: cGroup.courseTitle,
      totalNotes: cGroup.totalNotes,
      latestAt: cGroup.latestAt,
      chapters,
    };
  });

  courses.sort((a, b) => {
    if (sortMode === 'oldest') return a.latestAt - b.latestAt;
    return b.latestAt - a.latestAt;
  });

  return courses;
}

