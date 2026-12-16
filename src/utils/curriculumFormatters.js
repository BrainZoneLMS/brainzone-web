const CHAPTER_PREFIX_RE = /^(?:chương|chuong|chapter|module|phần|phan)\s*\d+\s*(?:[:.\-–—]\s*|\s+)/i;
const CHAPTER_ONLY_RE = /^(?:chương|chuong|chapter|module|phần|phan)\s*\d+\s*[:.\-–—]?\s*$/i;
const LESSON_PREFIX_RE = /^(?:(?:bài|bai|lesson)\s*\d+(?:\.\d+)?\s*(?:[:.\-–—]\s*|\s+)|\d+(?:\.\d+)+\s*(?:[:.\-–—]\s*|\s+)|\d+\s*[.:)\-–—]\s+)/i;

/**
 * Strip redundant numbering prefixes (e.g. "Chương 1:", "Module 2 -") so stored titles stay pure.
 */
export function stripChapterPrefix(rawTitle) {
  let current = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  while (current) {
    if (CHAPTER_ONLY_RE.test(current)) {
      return '';
    }
    const next = current.replace(CHAPTER_PREFIX_RE, '').trim();
    if (next === current) {
      break;
    }
    current = next;
  }
  return current;
}

/**
 * Format chapter title consistently with 1-based numbering without duplicating prefixes.
 */
export function formatChapterTitle(rawTitle, index = 0) {
  const clean = stripChapterPrefix(rawTitle);
  const label = `Chương ${index + 1}`;
  return clean ? `${label}: ${clean}` : label;
}

/**
 * Strip redundant lesson numbering prefixes (e.g. "1.1.", "Bài 1:") before rendering.
 */
export function stripLessonNumberPrefix(rawTitle) {
  let current = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  while (current) {
    const next = current.replace(LESSON_PREFIX_RE, '').trim();
    if (next === current) {
      break;
    }
    current = next;
  }
  return current;
}

/**
 * Format lesson title with chapter.lesson numbering without duplicating existing prefixes.
 */
export function formatLessonTitle(rawTitle, chapterIndex = 0, lessonIndex = 0) {
  const clean = stripLessonNumberPrefix(rawTitle) || `Bài học ${lessonIndex + 1}`;
  return `${chapterIndex + 1}.${lessonIndex + 1}. ${clean}`;
}
