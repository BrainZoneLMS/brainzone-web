import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/learn-player.css';
import { useAuth, useCourses, useCommunity } from '../../hooks';
import communityService, { extractProblemMessage } from '../../api/community-service';
import courseService from '../../api/course-service';
import enrollmentService, { getOrCreateDeviceId } from '../../api/enrollment-service';
import assessmentService from '../../api/assessment-service';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import VideoPlayerEmbed from '../../components/common/VideoPlayerEmbed';
import { getRoleRedirectPath, SYSTEM_ROLES } from '../../utils/roleRouting';
import { formatChapterTitle } from '../../utils/curriculumFormatters';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;



// Format seconds to mm:ss (hàm thuần túy nằm ngoài component để không bị tái tạo khi re-render)
function formatTime(secs) {
  if (typeof secs !== 'number' || isNaN(secs) || secs < 0) return '00:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function LearnPlayerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawParamCourseId = searchParams.get('courseId') || searchParams.get('id');
  const isValidCourseId = Boolean(rawParamCourseId && rawParamCourseId !== '11111111-1111-1111-1111-111111111111');
  const courseId = isValidCourseId ? rawParamCourseId : '';
  const isPreviewMode = searchParams.get('preview') === '1';

  const { isAuthenticated, roles, user, authInitialized } = useAuth();
  const isStudentRole = roles.includes(SYSTEM_ROLES.STUDENT) || roles.includes('STUDENT');
  const isDemo = false;
  const backHomePath = isAuthenticated ? getRoleRedirectPath(roles) : '/';

  // Dynamic Course & Curriculum State
  const [courseDetail, setCourseDetail] = useState(null);
  const [curriculumModules, setCurriculumModules] = useState([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);
  const [isCurriculumReady, setIsCurriculumReady] = useState(!courseId || !UUID_REGEX.test(courseId));
  const [isCourseEnrolled, setIsCourseEnrolled] = useState(null); // null = chưa kiểm tra | true | false
  const [isPreviewOnlyPlayback, setIsPreviewOnlyPlayback] = useState(isPreviewMode);
  const [quizOverviewData, setQuizOverviewData] = useState(null);
  const [courseProgressPercent, setCourseProgressPercent] = useState(0);
  const [unlockedLessonIds, setUnlockedLessonIds] = useState(new Set());
  const [lessonProgressMap, setLessonProgressMap] = useState({});

  // Refs chống loop re-render và cache theo lessonId
  const hasLoadedCourseIdRef = useRef(null);
  const hasAttemptedResolutionRef = useRef(false);
  const hasAttemptedAutoEnrollRef = useRef({});
  const completedLessonsSentRef = useRef(new Set());
  const lastFetchedLessonIdRef = useRef(null);
  const lastFetchedQaKeyRef = useRef(null);
  const qaThreadsCacheRef = useRef(new Map());
  const lessonVideoCacheRef = useRef(new Map());
  const lessonContentCacheRef = useRef(new Map());
  const initialSeekHandledRef = useRef(false);
  const activeLessonIdRef = useRef(
    searchParams.get('lessonId') && UUID_REGEX.test(searchParams.get('lessonId'))
      ? searchParams.get('lessonId')
      : null
  );
  const userRef = useRef(user);
  userRef.current = user;
  const currentTimeRef = useRef(0);

  // Video & Playback State
  const [lessonMode, setLessonMode] = useState('video'); // 'video' | 'reading'
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(1725); // thời lượng bài giảng (giây)
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showResumeBanner, setShowResumeBanner] = useState(false);
  const [resumePositionSeconds, setResumePositionSeconds] = useState(0);
  const [seekState, setSeekState] = useState({ seconds: 0, trigger: 0 });
  const [autoPlayVideo, setAutoPlayVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const playbackSessionIdRef = useRef(null);
  const [activePlaybackSessionId, setActivePlaybackSessionId] = useState(null);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const isSyncingOfflineRef = useRef(false);
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);

  // Đồng bộ currentTimeRef với currentTime
  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Lesson & Curriculum State
  const initialLessonParam = searchParams.get('lessonId');
  const [currentLesson, setCurrentLesson] = useState({
    id: initialLessonParam && UUID_REGEX.test(initialLessonParam) ? initialLessonParam : null,
    title: 'Đang tải bài giảng...',
    type: 'video',
    duration: '--:--',
    videoUrl: ''
  });
  const [isSequentialMode, setIsSequentialMode] = useState(true);
  const [isLesson33Unlocked, setIsLesson33Unlocked] = useState(false);

  // Auto-next & Scenario Simulation State
  const [autoNextCountdown, setAutoNextCountdown] = useState(null);
  const [streamConflictModal, setStreamConflictModal] = useState(false);
  const [courseCompleteModal, setCourseCompleteModal] = useState(false);
  const [earnedCertUuid, setEarnedCertUuid] = useState('');
  const [lockedLessonModal, setLockedLessonModal] = useState({ isOpen: false, title: '' });

  // Interactive Tabs State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'qa' | 'notes' | 'attachments'

  // Notes State (Backend API: GET/POST/PUT/DELETE /api/v1/me/notes)
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesScope, setNotesScope] = useState('current'); // 'current' | 'all'
  const [notesTypeFilter, setNotesTypeFilter] = useState('all'); // 'all' | 'video' | 'reading'
  const [newNoteInput, setNewNoteInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const noteInputRef = useRef(null);

  // QA Forum State
  const [qaThreads, setQaThreads] = useState([]);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'mine' | 'resolved' | 'unresolved'
  const [newQuestionForm, setNewQuestionForm] = useState({ title: '', body: '', timestamp: '00:00' });
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyInput, setReplyInput] = useState('');

  // Video Scrubber
  const handleScrubberClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    setCurrentTime(Math.floor(pct * duration));
  };

  const handleTogglePlay = () => {
    setIsPlaying(prev => !prev);
  };

  const handleChangeSpeed = () => {
    const speeds = [1.0, 1.25, 1.5, 2.0];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  // Danh sách toàn bộ bài học làm phẳng để tự động chuyển bài tiếp theo
  const allLessons = useMemo(() => {
    const list = [];
    curriculumModules.forEach((m) => {
      if (Array.isArray(m?.lessons)) {
        m.lessons.forEach((l) => list.push(l));
      }
    });
    return list;
  }, [curriculumModules]);

  // Danh sách toàn bộ bài thi trắc nghiệm của khóa học
  const allQuizzes = useMemo(() => {
    const list = [];
    curriculumModules.forEach((m) => {
      if (Array.isArray(m?.quizzes) && m.quizzes.length > 0) {
        m.quizzes.forEach((q) => {
          const qId = q.id || q.quizId || q.quiz_id || q.quizz_id;
          if (qId && !list.some((existing) => (existing.id || existing.quizId || existing.quiz_id || existing.quizz_id) === qId)) {
            list.push(q);
          }
        });
      } else if (m?.quiz && (m.quiz.id || m.quiz.quizId || m.quiz.quiz_id || m.quiz.quizz_id)) {
        const qId = m.quiz.id || m.quiz.quizId || m.quiz.quiz_id || m.quiz.quizz_id;
        if (!list.some((existing) => (existing.id || existing.quizId || existing.quiz_id || existing.quizz_id) === qId)) {
          list.push(m.quiz);
        }
      }
    });
    return list;
  }, [curriculumModules]);

  const finalQuiz = useMemo(() => {
    if (allQuizzes.length === 0) return null;
    let savedCourseQuizId = null;
    try {
      savedCourseQuizId = localStorage.getItem(`quiz_course_${courseId}`);
    } catch (e) {}
    if (savedCourseQuizId) {
      const match = allQuizzes.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === savedCourseQuizId);
      if (match) return match;
    }
    if (quizOverviewData?.quizId) {
      const match = allQuizzes.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === quizOverviewData.quizId);
      if (match) return match;
    }
    // Mặc định bài thi mới nhất / ưu tiên hàng đầu (index 0)
    return allQuizzes[0];
  }, [allQuizzes, courseId, quizOverviewData]);

  // console.log("allQuizzes: ", allQuizzes);
  // console.log("finalQuizzes: ", finalQuiz);

  // Tiến độ khóa học động theo thời gian thực (kết hợp các bài đã hoàn thành + % bài đang học dở)
  const displayCourseProgress = useMemo(() => {
    const totalLessons = allLessons.length;
    const totalQuizzes = allQuizzes.length;
    const totalItems = totalLessons + totalQuizzes;
    if (totalItems === 0) return courseProgressPercent;

    let completedUnits = 0;
    allLessons.forEach((l) => {
      const lid = l.id || l.lessonId;
      const prog = lessonProgressMap[lid];
      if (prog?.status === 'COMPLETED' || l.status === 'COMPLETED') {
        completedUnits += 1;
      } else {
        const isCurrent = String(lid) === String(currentLesson?.id);
        const dur = (isCurrent && duration > 0)
          ? duration
          : (prog?.durationSeconds || l.durationSeconds || l.duration_seconds || 900);
        const watched = isCurrent
          ? Math.max(currentTime, prog?.watchedSeconds || prog?.lastPositionSeconds || 0)
          : (prog?.watchedSeconds || prog?.lastPositionSeconds || 0);
        if (dur > 0 && watched > 0) {
          completedUnits += Math.min(0.9, watched / dur);
        }
      }
    });

    allQuizzes.forEach((q) => {
      const qId = q.id || q.quizId || q.quiz_id;
      if (quizOverviewData?.passed && (quizOverviewData?.quizId === qId || quizOverviewData?.id === qId)) {
        completedUnits += 1;
      }
    });

    const livePct = Math.round((completedUnits / totalItems) * 100);
    return Math.min(100, Math.max(courseProgressPercent, livePct));
  }, [allLessons, allQuizzes, lessonProgressMap, currentLesson?.id, duration, currentTime, courseProgressPercent, quizOverviewData]);

  const offlineStorageKey = useMemo(
    () => (courseId && UUID_REGEX.test(courseId) ? `brainzone_offline_progress_${courseId}` : null),
    [courseId]
  );

  const enqueueOfflineProgress = useCallback((lessonId, overrides = {}) => {
    if (!offlineStorageKey || !lessonId || !UUID_REGEX.test(String(lessonId)) || isPreviewMode) return;
    try {
      const raw = localStorage.getItem(offlineStorageKey);
      const map = raw ? JSON.parse(raw) : {};
      const prev = map[lessonId] || {};
      const nextPos = Math.max(
        Number(prev.lastPositionSeconds || 0),
        Math.max(0, Math.floor(Number(overrides.lastPositionSeconds ?? currentTimeRef.current ?? 0)))
      );
      const nextDur = Math.max(
        Number(prev.durationSeconds || 0),
        Math.max(0, Math.floor(Number(overrides.durationSeconds ?? duration ?? 0)))
      );
      const nextType = String(overrides.lessonType || prev.lessonType || lessonMode || 'VIDEO').toUpperCase() === 'READING'
        ? 'READING'
        : 'VIDEO';

      map[lessonId] = {
        lessonId,
        lessonType: nextType,
        lastPositionSeconds: nextPos,
        durationSeconds: nextDur,
        isCompleted: Boolean(prev.isCompleted || overrides.isCompleted),
        clientTimestamp: new Date().toISOString()
      };
      localStorage.setItem(offlineStorageKey, JSON.stringify(map));
    } catch {
      // ignore storage errors
    }
  }, [offlineStorageKey, isPreviewMode, duration, lessonMode]);

  const flushOfflineProgress = useCallback(async () => {
    if (
      !offlineStorageKey ||
      !courseId ||
      !UUID_REGEX.test(courseId) ||
      !isAuthenticated ||
      isPreviewMode ||
      isSyncingOfflineRef.current ||
      (typeof navigator !== 'undefined' && !navigator.onLine)
    ) {
      return;
    }

    let pendingMap = {};
    try {
      const raw = localStorage.getItem(offlineStorageKey);
      pendingMap = raw ? JSON.parse(raw) : {};
    } catch {
      return;
    }

    const items = Object.values(pendingMap).filter((item) => item?.lessonId && UUID_REGEX.test(String(item.lessonId)));
    if (items.length === 0) return;

    isSyncingOfflineRef.current = true;
    try {
      const res = await enrollmentService.syncProgress({
        courseId,
        deviceId,
        syncItems: items
      });
      const data = res?.data?.data || res?.data || res;
      if (data) {
        try {
          const latestRaw = localStorage.getItem(offlineStorageKey);
          const latestMap = latestRaw ? JSON.parse(latestRaw) : {};
          items.forEach((syncedItem) => {
            const cur = latestMap[syncedItem.lessonId];
            if (cur && cur.clientTimestamp === syncedItem.clientTimestamp) {
              delete latestMap[syncedItem.lessonId];
            }
          });
          if (Object.keys(latestMap).length === 0) {
            localStorage.removeItem(offlineStorageKey);
          } else {
            localStorage.setItem(offlineStorageKey, JSON.stringify(latestMap));
          }
        } catch {
          localStorage.removeItem(offlineStorageKey);
        }

        if (data.courseProgressPercent !== undefined) {
          setCourseProgressPercent(Number(data.courseProgressPercent));
        }
        if (data.isCourseCompleted) {
          setCourseCompleteModal(true);
        }
        if (typeof window.showToast === 'function' && data.syncedCount > 0) {
          window.showToast(
            'Đã đồng bộ tiến độ offline',
            `Đã đồng bộ ${data.syncedCount} bài học lên hệ thống.`,
            'success'
          );
        }
      }
    } catch (err) {
      console.warn('[LearnPlayer] syncProgress offline queue notice:', err?.message);
    } finally {
      isSyncingOfflineRef.current = false;
    }
  }, [offlineStorageKey, courseId, isAuthenticated, isPreviewMode, deviceId]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      flushOfflineProgress();
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (currentLesson?.id && UUID_REGEX.test(currentLesson.id)) {
        enqueueOfflineProgress(currentLesson.id, {
          lessonType: lessonMode === 'reading' ? 'READING' : 'VIDEO',
          lastPositionSeconds: Math.floor(currentTimeRef.current),
          durationSeconds: Math.floor(duration || 0)
        });
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        flushOfflineProgress();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushOfflineProgress, enqueueOfflineProgress, currentLesson?.id, lessonMode, duration]);

  useEffect(() => {
    if (isOnline && isAuthenticated && courseId && UUID_REGEX.test(courseId)) {
      flushOfflineProgress();
    }
  }, [isOnline, isAuthenticated, courseId, flushOfflineProgress]);

  const markLessonCompletedOnServer = useCallback(async (lessonId) => {
    if (!lessonId || !UUID_REGEX.test(lessonId) || isPreviewMode || isPreviewOnlyPlayback || isCourseEnrolled !== true || !isAuthenticated) {
      return null;
    }
    if (completedLessonsSentRef.current.has(lessonId)) return null;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      enqueueOfflineProgress(lessonId, {
        lessonType: lessonMode === 'reading' ? 'READING' : 'VIDEO',
        lastPositionSeconds: Math.floor(currentTimeRef.current),
        durationSeconds: Math.floor(duration || 0),
        isCompleted: true
      });
      setUnlockedLessonIds((prev) => new Set([...prev, lessonId]));
      setLessonProgressMap((prev) => ({
        ...prev,
        [lessonId]: { ...(prev[lessonId] || {}), lessonId, status: 'COMPLETED' }
      }));
      return null;
    }

    completedLessonsSentRef.current.add(lessonId);
    try {
      const res = await enrollmentService.completeLesson(lessonId);
      const data = res?.data?.data || res?.data || res;
      setUnlockedLessonIds((prev) => {
        const next = new Set(prev);
        next.add(lessonId);
        if (data?.nextUnlockedLessonId) {
          next.add(data.nextUnlockedLessonId);
        }
        return next;
      });
      setLessonProgressMap((prev) => ({
        ...prev,
        [lessonId]: { ...(prev[lessonId] || {}), lessonId, status: 'COMPLETED' }
      }));
      const nextCourseProgress = data?.courseProgressPercent ?? data?.progressPercent;
      if (nextCourseProgress !== undefined) {
        setCourseProgressPercent(Number(nextCourseProgress));
      }
      if (data?.certificateUuid) {
        setEarnedCertUuid(data.certificateUuid);
      }
      if (data?.isCourseCompleted) {
        setCourseCompleteModal(true);
      }
      return data;
    } catch (err) {
      completedLessonsSentRef.current.delete(lessonId);
      if (!err?.response || err?.code === 'ERR_NETWORK') {
        enqueueOfflineProgress(lessonId, {
          lessonType: lessonMode === 'reading' ? 'READING' : 'VIDEO',
          lastPositionSeconds: Math.floor(currentTimeRef.current),
          durationSeconds: Math.floor(duration || 0),
          isCompleted: true
        });
      }
      console.warn('[completeLesson] notice:', err?.message);
      return null;
    }
  }, [isPreviewMode, isPreviewOnlyPlayback, isCourseEnrolled, isAuthenticated, enqueueOfflineProgress, lessonMode, duration]);

  // Chuyển sang bài học tiếp theo theo tiến độ thực tế
  const handleGoToNextLesson = useCallback(async () => {
    setAutoNextCountdown(null);
    if (currentLesson?.id) {
      await markLessonCompletedOnServer(currentLesson.id);
    }
    const currIdx = allLessons.findIndex((l) => String(l.id || l.lessonId) === String(currentLesson?.id));
    if (currIdx !== -1 && currIdx + 1 < allLessons.length) {
      const nextLes = allLessons[currIdx + 1];
      const nextId = nextLes.id || nextLes.lessonId;
      const nextIsFreePreview = Boolean(nextLes.isFreePreview || nextLes.freePreview || nextLes.isPreview);
      if ((isPreviewMode || isCourseEnrolled !== true) && !nextIsFreePreview) {
        return;
      }
      const isReading = String(nextLes.lessonType || nextLes.type || '').toLowerCase() === 'reading';
      const rawNextUrl = nextLes.videoUrl || nextLes.video_url || nextLes.mediaUrl || nextLes.media_url || '';
      const resolvedNextUrl = rawNextUrl || (nextId ? lessonVideoCacheRef.current.get(String(nextId)) || '' : '');
      activeLessonIdRef.current = nextId || null;
      setVideoError(false);
      setVideoLoading(!isReading && !resolvedNextUrl);
      setCurrentLesson({
        id: nextId,
        title: nextLes.title,
        type: isReading ? 'reading' : 'video',
        duration: nextLes.durationSeconds ? formatTime(nextLes.durationSeconds) : (nextLes.duration || '25:00'),
        readingContent: nextLes.readingContent || nextLes.content || '',
        attachments: nextLes.attachments || [],
        videoUrl: resolvedNextUrl,
        isFreePreview: nextIsFreePreview
      });
      setLessonMode(isReading ? 'reading' : 'video');
      setCurrentTime(0);
      setSeekState({ seconds: 0, trigger: 0 });
      setAutoPlayVideo(!isReading);
      setIsPlaying(!isReading);
      if (nextId) {
        const params = new URLSearchParams(searchParams);
        if (params.get('lessonId') !== nextId) {
          params.set('lessonId', nextId);
          navigate(`?${params.toString()}`, { replace: true });
        }
      }
    } else if (currIdx !== -1 && currIdx + 1 >= allLessons.length && !isPreviewMode && !isPreviewOnlyPlayback && isCourseEnrolled === true) {
      setCourseCompleteModal(true);
    }
  }, [allLessons, currentLesson?.id, isPreviewMode, isPreviewOnlyPlayback, isCourseEnrolled, markLessonCompletedOnServer, navigate, searchParams]);

  // Auto next countdown effect & Complete Lesson (mục 5.1 POST /api/v1/lessons/{lessonId}/complete)
  useEffect(() => {
    if (autoNextCountdown === null) return;
    if (autoNextCountdown <= 0) {
      handleGoToNextLesson();
      return;
    }
    const timer = setTimeout(() => {
      setAutoNextCountdown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoNextCountdown, handleGoToNextLesson]);

  // Lấy luồng video thực tế từ CSDL qua microservices (Enrollment Service playback-session / Course Service)
  const fetchRealLessonVideo = useCallback(async (lessonId, targetCourseId) => {
    if (!lessonId || !UUID_REGEX.test(lessonId)) return null;

    playbackSessionIdRef.current = null;
    setActivePlaybackSessionId(null);
    setShowResumeBanner(false);
    setResumePositionSeconds(0);
    setSeekState({ seconds: 0, trigger: 0 });

    const cid = targetCourseId || courseId;
    const applySessionData = (sessionRes) => {
      const sData = sessionRes?.data?.sessionId
        ? sessionRes.data
        : (sessionRes?.data?.data || sessionRes?.data || sessionRes);
      if (sData?.sessionId && UUID_REGEX.test(String(sData.sessionId))) {
        playbackSessionIdRef.current = sData.sessionId;
        setActivePlaybackSessionId(sData.sessionId);
      }
      const stopPos = Number(sData?.lastStopPosition || sData?.lastPositionSeconds || 0);
      if (stopPos > 0 && currentTimeRef.current === 0) {
        setResumePositionSeconds(stopPos);
        setShowResumeBanner(true);
      }
      if (sData?.durationSeconds) {
        setDuration(sData.durationSeconds);
      }
      const playUrl = sData?.playbackUrl || sData?.streamUrl || sData?.videoUrl;
      if (playUrl && typeof playUrl === 'string' && !playUrl.includes('storage.lms.internal')) {
        return {
          videoUrl: playUrl,
          videoSourceType: sData?.videoSourceType || 'MINIO',
          durationSeconds: sData?.durationSeconds
        };
      }
      return null;
    };

    // 1. Thử tạo playback session từ enrollment-service (chỉ gọi khi không ở chế độ xem thử và đã ghi danh với ROLE_STUDENT)
    const isInstructorOrAdmin = roles.includes(SYSTEM_ROLES.INSTRUCTOR) || roles.includes(SYSTEM_ROLES.ADMIN);
    if (!isPreviewMode && isAuthenticated && isStudentRole && isCourseEnrolled !== false) {
      try {
        const sessionRes = await enrollmentService.createPlaybackSession(lessonId, { deviceId });
        const result = applySessionData(sessionRes);
        if (result) {
          setIsPreviewOnlyPlayback(false);
          return result;
        }
      } catch (err) {
        const status = err?.response?.status || err?.status;
        const errCode = String(err?.response?.data?.errorCode || err?.response?.data?.code || '').toUpperCase();
        const errText = String(err?.response?.data?.detail || err?.response?.data?.message || '').toLowerCase();
        const isSequentialLocked = errCode === 'LESSON_LOCKED' || errText.includes('tuần tự') || errText.includes('sequential') || errText.includes('locked');

        if (status === 409) {
          setIsPlaying(false);
          setStreamConflictModal(true);
          return null;
        }
        // Chỉ auto-enroll khi đã có metadata khóa học xác nhận miễn phí (tránh 403 trên khóa trả phí)
        const isConfirmedFreeCourse = Boolean(courseDetail) && (
          courseDetail.isFree === true ||
          (courseDetail.isFree !== false && Number(courseDetail.price || 0) === 0)
        );
        if (
          status === 403 &&
          !isSequentialLocked &&
          isConfirmedFreeCourse &&
          cid &&
          UUID_REGEX.test(cid) &&
          !hasAttemptedAutoEnrollRef.current[cid]
        ) {
          hasAttemptedAutoEnrollRef.current[cid] = true;
          try {
            await enrollmentService.enrollCourse(cid);
            setIsCourseEnrolled(true);
            const retryRes = await enrollmentService.createPlaybackSession(lessonId, { deviceId });
            const retryResult = applySessionData(retryRes);
            if (retryResult) {
              setIsPreviewOnlyPlayback(false);
              return retryResult;
            }
          } catch (retryErr) {
            console.warn('[LearnPlayer] auto-enroll + createPlaybackSession retry notice:', retryErr?.message);
          }
        } else if (status === 403 && !isSequentialLocked) {
          setIsCourseEnrolled(false);
        }
      }
    }

    // 2. Fallback sang Free Preview (khách xem thử, chưa ghi danh, hoặc đã ghi danh khóa SEQUENTIAL nhưng bấm vào bài Học thử)
    if (cid && UUID_REGEX.test(cid) && (isPreviewMode || currentLesson?.isFreePreview)) {
      try {
        const prevRes = await courseService.getPreviewLesson(cid, lessonId);
        const pData = prevRes?.data || prevRes;
        const pUrl = pData?.videoUrl || pData?.streamingUrl;
        if (pUrl && typeof pUrl === 'string') {
          setIsPreviewOnlyPlayback(true);
          if (pData?.durationSeconds) setDuration(pData.durationSeconds);
          return {
            videoUrl: pUrl,
            videoSourceType: pData?.videoSourceType || 'YOUTUBE',
            durationSeconds: pData?.durationSeconds
          };
        }
      } catch (err) {
        console.warn('[LearnPlayer] getPreviewLesson notice:', err?.message);
      }
    }

    // 3. Fallback cho Giảng viên / Admin xem trước bài học nháp hoặc chưa publish
    if (isInstructorOrAdmin) {
      try {
        const vidRes = await courseService.getLessonVideo(lessonId, cid);
        const vData = vidRes?.data || vidRes;
        const vUrl = vData?.videoUrl || vData?.streamingUrl;
        if (vUrl && typeof vUrl === 'string') {
          setIsPreviewOnlyPlayback(true);
          if (vData?.durationSeconds) setDuration(vData.durationSeconds);
          return {
            videoUrl: vUrl,
            videoSourceType: vData?.videoSourceType || 'MINIO',
            durationSeconds: vData?.durationSeconds
          };
        }
      } catch {
        // Bỏ qua
      }
    }

    return null;
  }, [courseId, deviceId, isPreviewMode, isAuthenticated, isStudentRole, isCourseEnrolled, roles, courseDetail, currentLesson?.isFreePreview]);

  // Nạp video thật từ CSDL khi đổi bài học (chờ đề cương + trạng thái ghi danh sẵn sàng để tránh race condition)
  useEffect(() => {
    let isSubscribed = true;
    if (!authInitialized || !currentLesson?.id || !UUID_REGEX.test(currentLesson.id) || lessonMode !== 'video') {
      return;
    }
    if (courseId && UUID_REGEX.test(courseId) && !isCurriculumReady) {
      return;
    }
    if (!isPreviewMode && isAuthenticated && isStudentRole && isCourseEnrolled === null) {
      return;
    }

    const fetchKey = `${currentLesson.id}:${isPreviewMode ? 'p' : 'n'}:${isCourseEnrolled}:${currentLesson?.isFreePreview ? '1' : '0'}`;
    if (lastFetchedLessonIdRef.current === fetchKey) {
      return;
    }
    lastFetchedLessonIdRef.current = fetchKey;

    const cachedVideoUrl = lessonVideoCacheRef.current.get(String(currentLesson.id)) || '';
    const hasImmediateUrl = Boolean(currentLesson?.videoUrl || cachedVideoUrl);
    if (!currentLesson?.videoUrl && cachedVideoUrl) {
      setCurrentLesson((prev) => (prev.videoUrl === cachedVideoUrl ? prev : { ...prev, videoUrl: cachedVideoUrl }));
    }

    setVideoError(false);
    if (!hasImmediateUrl) {
      setVideoLoading(true);
    }
    fetchRealLessonVideo(currentLesson.id, courseId)
      .then((result) => {
        if (!isSubscribed) return;
        if (result?.videoUrl) {
          lessonVideoCacheRef.current.set(String(currentLesson.id), result.videoUrl);
          setVideoError(false);
          setCurrentLesson((prev) => {
            if (prev.videoUrl === result.videoUrl) return prev;
            return {
              ...prev,
              videoUrl: result.videoUrl
            };
          });
        }
      })
      .finally(() => {
        if (isSubscribed) setVideoLoading(false);
      });
    return () => {
      isSubscribed = false;
    };
  }, [authInitialized, isCurriculumReady, isPreviewMode, isAuthenticated, isStudentRole, isCourseEnrolled, currentLesson?.id, currentLesson?.isFreePreview, lessonMode, courseId, fetchRealLessonVideo]);

  // Nạp nội dung bài đọc (readingContent) và tài liệu đính kèm (attachments) thật từ Course Service
  useEffect(() => {
    let isSubscribed = true;
    const lid = currentLesson?.id ? String(currentLesson.id) : '';
    if (!authInitialized || !courseId || !UUID_REGEX.test(courseId) || !lid || !UUID_REGEX.test(lid)) {
      return undefined;
    }

    const cached = lessonContentCacheRef.current.get(lid);
    if (cached) {
      setCurrentLesson((prev) => {
        if (String(prev?.id) !== lid) return prev;
        return {
          ...prev,
          readingContent: cached.readingContent ?? prev.readingContent ?? '',
          attachments: Array.isArray(cached.attachments) ? cached.attachments : (prev.attachments || []),
          duration: cached.durationSeconds ? formatTime(cached.durationSeconds) : prev.duration
        };
      });
      return undefined;
    }

    courseService.getLessonContent(courseId, lid)
      .then((res) => {
        if (!isSubscribed) return;
        const data = res?.data || res;
        if (!data || typeof data !== 'object') return;
        lessonContentCacheRef.current.set(lid, data);
        setCurrentLesson((prev) => {
          if (String(prev?.id) !== lid) return prev;
          return {
            ...prev,
            readingContent: data.readingContent ?? prev.readingContent ?? '',
            attachments: Array.isArray(data.attachments) ? data.attachments : (prev.attachments || []),
            duration: data.durationSeconds ? formatTime(data.durationSeconds) : prev.duration
          };
        });
      })
      .catch((err) => {
        console.warn(`[LearnPlayer] getLessonContent(${lid}) notice:`, err?.message);
      });

    return () => {
      isSubscribed = false;
    };
  }, [authInitialized, courseId, currentLesson?.id]);

  // Hỗ trợ deep-link ?t=<seconds> khi mở từ Sổ tay ghi chú trên Dashboard
  useEffect(() => {
    if (initialSeekHandledRef.current || lessonMode !== 'video' || !currentLesson?.id) return;
    const tParam = Number(searchParams.get('t'));
    if (Number.isFinite(tParam) && tParam > 0) {
      initialSeekHandledRef.current = true;
      setCurrentTime(Math.floor(tParam));
      setSeekState((prev) => ({ seconds: Math.floor(tParam), trigger: prev.trigger + 1 }));
    }
  }, [lessonMode, currentLesson?.id, searchParams]);

  // Bộ đếm thời gian phát dự phòng mỗi giây cho video khi đang Play
  useEffect(() => {
    if (!isPlaying || lessonMode !== 'video') return;
    const isYt = Boolean(currentLesson?.videoUrl && (currentLesson.videoUrl.includes('youtube') || currentLesson.videoUrl.includes('youtu.be')));
    if (!isYt) return;

    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 1;
        const targetDur = duration > 0 ? duration : (currentLesson?.durationSeconds || 900);
        // Tự động kích hoạt hoàn thành khi vượt ngưỡng 90% (BR-PROGRESS-01)
        if (
          targetDur > 0 &&
          next >= targetDur * 0.9 &&
          currentLesson?.id &&
          lessonProgressMap[currentLesson.id]?.status !== 'COMPLETED'
        ) {
          markLessonCompletedOnServer(currentLesson.id);
        }
        return targetDur > 0 ? Math.min(targetDur, next) : next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, lessonMode, currentLesson?.videoUrl, currentLesson?.id, currentLesson?.durationSeconds, duration, lessonProgressMap, markLessonCompletedOnServer]);

  // Lưu tiến độ cục bộ định kỳ khi đang ngoại tuyến (để đồng bộ qua POST /progress/sync khi có mạng lại)
  useEffect(() => {
    if (isOnline || !isPlaying || lessonMode !== 'video' || !currentLesson?.id || !UUID_REGEX.test(currentLesson.id)) {
      return;
    }
    const offlineTimer = setInterval(() => {
      enqueueOfflineProgress(currentLesson.id, {
        lessonType: 'VIDEO',
        lastPositionSeconds: Math.floor(currentTimeRef.current),
        durationSeconds: Math.floor(duration || 0),
        isCompleted: duration > 0 && currentTimeRef.current >= duration * 0.9
      });
    }, 5000);
    return () => clearInterval(offlineTimer);
  }, [isOnline, isPlaying, lessonMode, currentLesson?.id, duration, enqueueOfflineProgress]);

  // Heartbeat 10s & Single Active Stream Enforcement (STT 5: POST /api/v1/courses/lessons/{id}/heartbeat)
  useEffect(() => {
    if (
      !isOnline ||
      !isPlaying ||
      lessonMode !== 'video' ||
      !currentLesson?.id ||
      !UUID_REGEX.test(currentLesson.id) ||
      !activePlaybackSessionId ||
      !UUID_REGEX.test(String(activePlaybackSessionId)) ||
      !deviceId
    ) {
      return;
    }
    const interval = setInterval(() => {
      // Ghi nhận thời gian học tích lũy và ngày hoạt động thực tế vào localStorage cho học viên
      try {
        const uid = user?.userId || user?.id || 'current';
        const currentSecs = parseInt(localStorage.getItem(`brainzone_study_seconds_${uid}`) || '0', 10);
        localStorage.setItem(`brainzone_study_seconds_${uid}`, String(currentSecs + 10));

        const today = new Date().toISOString().split('T')[0];
        const rawDates = localStorage.getItem(`brainzone_activity_dates_${uid}`);
        const dates = rawDates ? JSON.parse(rawDates) : [];
        if (!dates.includes(today)) {
          dates.push(today);
          localStorage.setItem(`brainzone_activity_dates_${uid}`, JSON.stringify(dates));
        }
      } catch {}

      enrollmentService.sendPlaybackHeartbeat(currentLesson.id, {
        sessionId: activePlaybackSessionId,
        deviceId,
        currentPositionSeconds: Math.max(0, Math.floor(currentTimeRef.current)),
        durationSeconds: Math.max(1, Math.floor(duration || 1725))
      }).then((hbRes) => {
        const hbData = hbRes?.data?.data || hbRes?.data || hbRes;

        // Cập nhật vị trí và trạng thái trong lessonProgressMap
        setLessonProgressMap((prev) => ({
          ...prev,
          [currentLesson.id]: {
            ...(prev[currentLesson.id] || {}),
            lessonId: currentLesson.id,
            status: hbData?.isCompleted ? 'COMPLETED' : (prev[currentLesson.id]?.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS'),
            lastPositionSeconds: Math.max(0, Math.floor(currentTimeRef.current)),
            watchedSeconds: Math.max(prev[currentLesson.id]?.watchedSeconds || 0, Math.floor(currentTimeRef.current)),
            durationSeconds: Math.max(1, Math.floor(duration || 1725))
          }
        }));

        if (hbData?.courseProgressPercent !== undefined) {
          setCourseProgressPercent(Number(hbData.courseProgressPercent));
        }

        if (hbData?.isCompleted) {
          setUnlockedLessonIds((prev) => new Set([...prev, currentLesson.id]));
          if (courseId && UUID_REGEX.test(courseId)) {
            enrollmentService.getCourseProgress(courseId).then((pRes) => {
              const pData = pRes?.data?.data || pRes?.data || pRes;
              if (pData?.progressPercent !== undefined) {
                setCourseProgressPercent(Number(pData.progressPercent));
              }
              if (pData?.status === 'COMPLETED') {
                setCourseCompleteModal(true);
              }
            }).catch(() => {});
          }
        }
      }).catch((err) => {
        // Nếu phát hiện phát đồng thời trên thiết bị khác (409 Conflict per BR-STREAM-01)
        if (err?.response?.status === 409 || err?.status === 409) {
          setIsPlaying(false);
          setStreamConflictModal(true);
        } else if (!err?.response || err?.code === 'ERR_NETWORK') {
          enqueueOfflineProgress(currentLesson.id, {
            lessonType: 'VIDEO',
            lastPositionSeconds: Math.floor(currentTimeRef.current),
            durationSeconds: Math.floor(duration || 0),
            isCompleted: duration > 0 && currentTimeRef.current >= duration * 0.9
          });
        }
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [isOnline, isPlaying, lessonMode, currentLesson?.id, activePlaybackSessionId, deviceId, duration, user?.userId, user?.id, courseId, enqueueOfflineProgress]);

  // Tự động giải quyết courseId thật nếu URL chưa truyền hoặc đang dùng ID mock
  useEffect(() => {
    if (isValidCourseId || hasAttemptedResolutionRef.current) return;
    hasAttemptedResolutionRef.current = true;

    let isSubscribed = true;

    const resolveRealCourse = async () => {
      const isPreview = searchParams.get('preview') === '1';
      // 1. Thử lấy từ khóa học học viên đã ghi danh
      if (isAuthenticated) {
        try {
          const res = await enrollmentService.getMyEnrollments({ size: 10 });
          const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : []);
          const validEnroll = list.find((c) => {
            const cid = c.courseId || c.id;
            return cid && cid !== '11111111-1111-1111-1111-111111111111';
          });
          const realId = validEnroll?.courseId || validEnroll?.id;
          if (realId && isSubscribed) {
            navigate(`/learn-player?courseId=${realId}${isPreview ? '&preview=1' : ''}`, { replace: true });
            return;
          }
        } catch (err) {
          console.warn('[LearnPlayer] getMyEnrollments notice:', err?.message);
        }
      }

      // 2. Thử lấy từ danh sách khóa học thực tế trên hệ thống (Public courses)
      try {
        const cRes = await courseService.getCourses({ page: 0, size: 10 });
        const cList = cRes?.content || cRes?.data?.content || cRes?.data || (Array.isArray(cRes) ? cRes : []);
        const validCourse = cList.find((c) => {
          const cid = c.id || c.courseId;
          return cid && cid !== '11111111-1111-1111-1111-111111111111';
        });
        const realId = validCourse?.id || validCourse?.courseId;
        if (realId && isSubscribed) {
          navigate(`/learn-player?courseId=${realId}${isPreview ? '&preview=1' : ''}`, { replace: true });
        }
      } catch (err) {
        console.warn('[LearnPlayer] getCourses fallback notice:', err?.message);
      }
    };

    resolveRealCourse();

    return () => {
      isSubscribed = false;
    };
  }, [isValidCourseId, isAuthenticated, navigate, searchParams]);

  // 1. Tải chi tiết khóa học & Đề cương từ Course Service (mục 5.1 GET /api/v1/courses/{id})
  useEffect(() => {
    let isMounted = true;
    if (!courseId) {
      setCurriculumLoading(false);
      return;
    }

    // Chống tải lại liên tục nếu đã tải xong khóa học này
    if (hasLoadedCourseIdRef.current === courseId) {
      return;
    }
    hasLoadedCourseIdRef.current = courseId;

    setCurriculumLoading(true);
    setIsCurriculumReady(false);

    const loadData = async () => {
      try {
        // Tải chi tiết khóa học công khai từ Course Service
        const courseRes = await courseService.getCourseById(courseId);
        const cData = courseRes?.data || courseRes;
        if (!isMounted) return;

        if (cData && typeof cData === 'object') {
          setCourseDetail(cData);
          if (cData.learningMode) {
            setIsSequentialMode(String(cData.learningMode).toUpperCase() === 'SEQUENTIAL');
          }
        }

        // Trích xuất đề cương (chapters) từ courseDetail hoặc gọi getCurriculum
        let rawModules = cData?.chapters || cData?.modules;
        if (!Array.isArray(rawModules) || rawModules.length === 0) {
          const curRes = await courseService.getCurriculum(courseId);
          const curData = curRes?.data || curRes;
          rawModules = Array.isArray(curData) ? curData : curData?.chapters || curData?.modules || [];
        }

        if (!isMounted) return;

        let modulesList = Array.isArray(rawModules) ? rawModules : [];

        // Nạp và bổ sung danh sách quiz từ Course Service (OpenFeign / Assessment Service) nếu chapter chưa có
        try {
          const enrichedModules = await Promise.all(
            modulesList.map(async (m) => {
              const chId = m.id || m.chapterId;
              let existingQuizzes = Array.isArray(m?.quizzes) && m.quizzes.length > 0 ? [...m.quizzes] : [];
              if (existingQuizzes.length === 0 && m?.quiz && (m.quiz.id || m.quiz.quizId)) {
                existingQuizzes.push(m.quiz);
              }
              if (!Array.isArray(m?.quizzes) && chId && UUID_REGEX.test(chId)) {
                try {
                  const qRes = await courseService.getChapterQuizzes(chId);
                  const qList = Array.isArray(qRes) ? qRes : qRes?.quizzes || qRes?.data || [];
                  if (Array.isArray(qList) && qList.length > 0) {
                    // Ưu tiên bài quiz được gán trong draft (m.quiz) nếu có
                    const assignedId = m?.quiz?.id || m?.quiz?.quizId;
                    if (assignedId) {
                      const matchIdx = qList.findIndex((q) => (q.id || q.quizId) === assignedId);
                      if (matchIdx > 0) {
                        const matched = qList.splice(matchIdx, 1)[0];
                        qList.unshift(matched);
                      }
                    }
                    return { ...m, quizzes: qList, quiz: qList[0] };
                  }
                } catch (e) {
                  // Bỏ qua nếu chương không có bài quiz
                }
              }
              return existingQuizzes.length > 0 ? { ...m, quizzes: existingQuizzes, quiz: existingQuizzes[0] } : m;
            })
          );
          modulesList = enrichedModules;
        } catch (e) {}

        if (!isMounted) return;
        setCurriculumModules(modulesList);

        // Phân giải bài thi trắc nghiệm của khóa học (Assessment Service)
        const urlQuizId =
          searchParams.get('quizId') ||
          searchParams.get('quiz_id') ||
          searchParams.get('quizz_id') ||
          searchParams.get('quizzId') ||
          null;

        let savedCourseQuizId = null;
        try {
          savedCourseQuizId = localStorage.getItem(`quiz_course_${courseId}`);
        } catch (e) {}

        let resolvedQuizId = null;

        // Ưu tiên 1: Tham số từ URL nếu hợp lệ
        if (urlQuizId && UUID_REGEX.test(urlQuizId)) {
          resolvedQuizId = urlQuizId;
        }

        // Ưu tiên 2: savedCourseQuizId nếu đã lưu và có trong đề cương
        if (!resolvedQuizId && savedCourseQuizId) {
          const matchInModules = modulesList.some(
            (m) =>
              (m?.quiz && (m.quiz.id === savedCourseQuizId || m.quiz.quizId === savedCourseQuizId)) ||
              (Array.isArray(m?.quizzes) && m.quizzes.some((q) => (q.id || q.quizId) === savedCourseQuizId))
          );
          if (matchInModules) {
            resolvedQuizId = savedCourseQuizId;
          }
        }

        // Ưu tiên 3: Module có quiz gán trực tiếp (m.quiz) hoặc m.quizzes[0]
        if (!resolvedQuizId) {
          for (const m of modulesList) {
            if (m?.quiz && (m.quiz.id || m.quiz.quizId)) {
              resolvedQuizId = m.quiz.id || m.quiz.quizId;
              break;
            }
            if (Array.isArray(m?.quizzes) && m.quizzes.length > 0) {
              resolvedQuizId = m.quizzes[0].id || m.quizzes[0].quizId;
              break;
            }
          }
        }

        // Ưu tiên 4: savedCourseQuizId kể cả chưa map trong modules
        if (!resolvedQuizId && savedCourseQuizId) {
          resolvedQuizId = savedCourseQuizId;
        }

        // Ưu tiên 5: Cache theo chapter
        if (!resolvedQuizId) {
          try {
            for (const m of modulesList) {
              const chId = m.id || m.chapterId;
              const cached = localStorage.getItem(`quiz_chapter_${chId}`);
              if (cached && UUID_REGEX.test(cached)) {
                resolvedQuizId = cached;
                break;
              }
            }
          } catch (e) {}
        }

        if (resolvedQuizId && isMounted) {
          try {
            try {
              localStorage.setItem(`quiz_course_${courseId}`, resolvedQuizId);
            } catch (e) {}

            // Gọi GET /api/v1/quizzes/{id}/overview (UC-STU-07) để lấy tiêu đề & thông số bài thi hiển thị trên UI
            const ovRes = await assessmentService.getQuizOverview(resolvedQuizId);
            const ovData = ovRes?.data || ovRes;
            if (ovData && isMounted) {
              setQuizOverviewData(ovData);

              // Tự động đính kèm quiz vào chương nếu đề cương chưa có
              setCurriculumModules((prev) => {
                const hasQuizAlready = prev.some((mod) =>
                  Array.isArray(mod.quizzes) && mod.quizzes.some((q) => (q.id || q.quizId) === ovData.quizId)
                );
                if (!hasQuizAlready && prev.length > 0) {
                  return prev.map((mod, idx) => {
                    if (idx === 0) {
                      const existingQuizzes = Array.isArray(mod.quizzes) ? mod.quizzes : [];
                      return {
                        ...mod,
                        quizzes: [
                          {
                            id: ovData.quizId,
                            quizId: ovData.quizId,
                            title: ovData.title,
                            durationMinutes: ovData.durationMinutes,
                            totalQuestions: ovData.totalQuestions,
                            passingScorePercent: ovData.passingScorePercent
                          },
                          ...existingQuizzes
                        ]
                      };
                    }
                    return mod;
                  });
                }
                return prev;
              });
            }
          } catch (quizErr) {
            console.warn('[LearnPlayer] getQuizOverview notice:', quizErr?.message);
          }
        }

        // Chuẩn hóa và tự động chọn bài học ban đầu
        if (modulesList.length > 0) {
          const targetLessonId = searchParams.get('lessonId');
          let matchedLesson = null;
          let firstLesson = null;
          let firstFreePreviewLesson = null;

          for (const m of modulesList) {
            const lessons = Array.isArray(m?.lessons) ? m.lessons : [];
            for (const l of lessons) {
              if (!firstLesson) firstLesson = l;
              if (!firstFreePreviewLesson && Boolean(l.isFreePreview || l.freePreview || l.isPreview)) {
                firstFreePreviewLesson = l;
              }
              if (targetLessonId && String(l.id || l.lessonId) === String(targetLessonId)) {
                matchedLesson = l;
                break;
              }
            }
            if (matchedLesson) break;
          }

          const activeLes = matchedLesson || (isPreviewMode ? (firstFreePreviewLesson || firstLesson) : firstLesson);
          if (activeLes) {
            const activeId = activeLes.id || activeLes.lessonId;
            const isReading = String(activeLes.lessonType || activeLes.type || '').toLowerCase() === 'reading';
            const cachedContent = activeId ? lessonContentCacheRef.current.get(String(activeId)) : null;
            activeLessonIdRef.current = activeId || null;
            setCurrentLesson((prev) => ({
              id: activeId,
              title: activeLes.title || 'Bài giảng',
              type: isReading ? 'reading' : 'video',
              duration: activeLes.durationSeconds ? formatTime(activeLes.durationSeconds) : (activeLes.duration || '25:00'),
              readingContent:
                cachedContent?.readingContent ||
                activeLes.readingContent ||
                activeLes.content ||
                (String(prev?.id) === String(activeId) ? prev?.readingContent || '' : ''),
              attachments:
                (Array.isArray(cachedContent?.attachments) && cachedContent.attachments.length > 0)
                  ? cachedContent.attachments
                  : (activeLes.attachments || (String(prev?.id) === String(activeId) ? prev?.attachments || [] : [])),
              videoUrl: activeLes.videoUrl || activeLes.video_url || activeLes.mediaUrl || activeLes.media_url || (String(prev?.id) === String(activeId) ? prev?.videoUrl || '' : ''),
              isFreePreview: Boolean(activeLes.isFreePreview || activeLes.freePreview || activeLes.isPreview)
            }));
            setLessonMode(isReading ? 'reading' : 'video');
          }
        }
      } catch (err) {
        console.warn(`[LearnPlayer] Tải dữ liệu khóa học (${courseId}) thất bại:`, err?.message);
      } finally {
        if (isMounted) {
          setCurriculumLoading(false);
          setIsCurriculumReady(true);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [courseId]);

  // Đồng bộ bài học khi tham số lessonId trên URL thay đổi (Back / Forward / Link)
  // Chỉ phụ thuộc [urlLessonId, curriculumModules] và kiểm tra activeLessonIdRef
  // để tránh ping-pong về bài cũ trong nhịp render giữa setCurrentLesson và navigate().
  const urlLessonId = searchParams.get('lessonId');
  useEffect(() => {
    if (!urlLessonId || !curriculumModules.length) return;
    if (String(activeLessonIdRef.current) === String(urlLessonId)) return;

    for (const m of curriculumModules) {
      const found = (m.lessons || []).find((l) => String(l.id || l.lessonId) === String(urlLessonId));
      if (found) {
        const isReading = String(found.lessonType || found.type || '').toLowerCase() === 'reading';
        const foundId = found.id || found.lessonId;
        const rawUrl = found.videoUrl || found.video_url || found.mediaUrl || found.media_url || '';
        const resolvedUrl = rawUrl || (foundId ? lessonVideoCacheRef.current.get(String(foundId)) || '' : '');
        activeLessonIdRef.current = foundId || null;
        setVideoError(false);
        setVideoLoading(!isReading && !resolvedUrl);
        setCurrentLesson({
          id: foundId,
          title: found.title || 'Bài giảng',
          type: isReading ? 'reading' : 'video',
          duration: found.durationSeconds ? formatTime(found.durationSeconds) : (found.duration || '25:00'),
          readingContent: found.readingContent || found.content || '',
          attachments: found.attachments || [],
          videoUrl: resolvedUrl,
          isFreePreview: Boolean(found.isFreePreview || found.freePreview || found.isPreview)
        });
        setLessonMode(isReading ? 'reading' : 'video');
        break;
      }
    }
  }, [urlLessonId, curriculumModules]);

  // 2. Tải tiến độ học tập toàn diện từ Enrollment Service (mục 5.1 GET /api/v1/courses/{id}/progress)
  const applyCourseProgressPayload = useCallback((res) => {
    const data = res?.data?.data || res?.data || res;
    if (!data || typeof data !== 'object') return;

    if (data.isSequential !== undefined) {
      setIsSequentialMode(data.isSequential);
    }
    if (data.progressPercent !== undefined) {
      setCourseProgressPercent(Number(data.progressPercent));
    }
    if (Array.isArray(data.lessons)) {
      const unlocked = new Set();
      const pMap = {};
      data.lessons.forEach((l, idx) => {
        const lid = l.lessonId || l.id;
        if (lid) {
          pMap[lid] = l;
          const prevCompleted = idx > 0 && data.lessons[idx - 1]?.status === 'COMPLETED';
          if (idx === 0 || l.status === 'COMPLETED' || l.status === 'IN_PROGRESS' || !data.isSequential || l.isUnlocked || prevCompleted) {
            unlocked.add(lid);
          }
        }
      });
      setLessonProgressMap(pMap);
      if (unlocked.size > 0) {
        setUnlockedLessonIds((prev) => new Set([...prev, ...unlocked]));
      }
    }
  }, []);

  useEffect(() => {
    if (!authInitialized) return;
    if (!courseId || !UUID_REGEX.test(courseId) || !isAuthenticated || !isStudentRole || isPreviewMode) {
      setIsCourseEnrolled(false);
      return;
    }
    let isMounted = true;

    enrollmentService.getCourseProgress(courseId)
      .then((res) => {
        if (isMounted) {
          setIsCourseEnrolled(true);
          applyCourseProgressPayload(res);
        }
      })
      .catch(async (err) => {
        const status = err?.response?.status || err?.status;
        const isConfirmedFreeCourse = Boolean(courseDetail) && (
          courseDetail.isFree === true ||
          (courseDetail.isFree !== false && Number(courseDetail.price || 0) === 0)
        );
        if (status === 403 && isConfirmedFreeCourse && !hasAttemptedAutoEnrollRef.current[courseId]) {
          hasAttemptedAutoEnrollRef.current[courseId] = true;
          try {
            await enrollmentService.enrollCourse(courseId);
            const retryRes = await enrollmentService.getCourseProgress(courseId);
            if (isMounted) {
              setIsCourseEnrolled(true);
              applyCourseProgressPayload(retryRes);
            }
            return;
          } catch (retryErr) {
            console.warn('[getCourseProgress] auto-enroll retry notice:', retryErr?.message);
          }
        }
        if (isMounted && status === 403) {
          setIsCourseEnrolled(false);
        } else if (isMounted) {
          console.warn('[getCourseProgress] fallback:', err?.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [authInitialized, courseId, isAuthenticated, isStudentRole, isPreviewMode, courseDetail, applyCourseProgressPayload]);

  // 3. Quản lý ghi chú cá nhân qua Backend API (GET/POST/PUT/DELETE /api/v1/me/notes)
  const normalizeNoteRecord = useCallback((raw) => {
    if (!raw || typeof raw !== 'object') return null;
    const rawType = String(raw.lessonType || raw.lesson_type || 'VIDEO').toUpperCase();
    const isReadingNote = rawType === 'READING';
    const ts = isReadingNote
      ? null
      : (typeof raw.timestampSeconds === 'number' && !Number.isNaN(raw.timestampSeconds) ? raw.timestampSeconds : 0);
    return {
      id: raw.id,
      studentId: raw.studentId,
      courseId: raw.courseId || courseId,
      lessonId: raw.lessonId || null,
      lessonType: isReadingNote ? 'READING' : 'VIDEO',
      timestampSeconds: ts,
      time: isReadingNote ? null : formatTime(ts),
      seconds: ts,
      text: raw.content || raw.text || '',
      courseTitle: raw.courseTitle || courseDetail?.title || 'Khóa học',
      lessonTitle: raw.lessonTitle || 'Bài học',
      createdAt: raw.createdAt || null,
      updatedAt: raw.updatedAt || null
    };
  }, [courseId, courseDetail?.title]);

  const notesMutationSeqRef = useRef(0);
  const recentCreatedNoteIdsRef = useRef(new Set());

  useEffect(() => {
    let active = true;
    if (!authInitialized) return undefined;
    if (!isAuthenticated || !courseId || !UUID_REGEX.test(courseId)) {
      setNotes([]);
      return undefined;
    }

    const startSeq = notesMutationSeqRef.current;
    setNotesLoading(true);
    enrollmentService.getMyNotes({ courseId })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
        const fetched = list.map(normalizeNoteRecord).filter(Boolean);
        setNotes((prev) => {
          if (notesMutationSeqRef.current === startSeq) {
            return fetched;
          }
          // Giữ lại ghi chú vừa được tạo cục bộ trong lúc request GET đang chạy (tránh race condition)
          const fetchedIds = new Set(fetched.map((n) => n.id));
          const pendingLocal = prev.filter(
            (n) => n?.id && !fetchedIds.has(n.id) && recentCreatedNoteIdsRef.current.has(n.id)
          );
          return [...pendingLocal, ...fetched];
        });
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[LearnPlayer] getMyNotes notice:', err?.message);
        setNotes([]);
      })
      .finally(() => {
        if (active) setNotesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authInitialized, isAuthenticated, user?.userId, courseId, normalizeNoteRecord]);

  // Danh sách ghi chú thuộc bài học hiện tại & danh sách hiển thị theo bộ lọc
  const currentLessonNotes = useMemo(() => {
    const activeId = currentLesson?.id ? String(currentLesson.id) : '';
    if (!activeId) return [];
    return notes.filter((n) => String(n.lessonId || '') === activeId);
  }, [notes, currentLesson?.id]);

  const displayedNotes = useMemo(() => {
    const base = notesScope === 'current' ? currentLessonNotes : notes;
    if (notesTypeFilter === 'video') return base.filter((n) => n.lessonType === 'VIDEO');
    if (notesTypeFilter === 'reading') return base.filter((n) => n.lessonType === 'READING');
    return base;
  }, [notes, currentLessonNotes, notesScope, notesTypeFilter]);

  // Mở tab ghi chú và focus vào ô nhập thay vì tự tạo ghi chú rỗng
  const handleFocusNoteInput = () => {
    setActiveTab('notes');
    requestAnimationFrame(() => {
      noteInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      noteInputRef.current?.focus();
    });
  };

  // Handle note addition (phân biệt rõ VIDEO có mốc thời gian vs READING không có mốc 00:00)
  const handleAddNote = async (textToAdd) => {
    const rawText = typeof textToAdd === 'string' ? textToAdd : newNoteInput;
    const noteText = String(rawText || '').trim();
    if (!noteText) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu nội dung', 'Vui lòng nhập nội dung ghi chú trước khi lưu.', 'warning');
      }
      noteInputRef.current?.focus();
      return;
    }
    if (!isAuthenticated) {
      if (typeof window.showToast === 'function') {
        window.showToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để lưu ghi chú cá nhân.', 'warning');
      }
      return;
    }
    const activeLessonId = currentLesson?.id;
    if (!courseId || !UUID_REGEX.test(courseId) || !activeLessonId || !UUID_REGEX.test(String(activeLessonId))) {
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể lưu ghi chú', 'Bài học hiện tại chưa sẵn sàng để gắn ghi chú.', 'warning');
      }
      return;
    }

    const isReadingLesson = lessonMode === 'reading' || String(currentLesson?.type || '').toLowerCase() === 'reading';
    const capturedSeconds = isReadingLesson ? null : Math.max(0, Math.floor(Number(currentTime || 0)));

    try {
      const res = await enrollmentService.createNote({
        courseId,
        lessonId: activeLessonId,
        lessonType: isReadingLesson ? 'READING' : 'VIDEO',
        timestampSeconds: capturedSeconds,
        content: noteText,
        courseTitle: courseDetail?.title || 'Khóa học',
        lessonTitle: currentLesson?.title || 'Bài học'
      });
      const created = normalizeNoteRecord(res?.data || res);
      if (created) {
        notesMutationSeqRef.current += 1;
        if (created.id) recentCreatedNoteIdsRef.current.add(created.id);
        setNotes((prev) => [created, ...prev.filter((n) => n.id !== created.id)]);
      }
      setNewNoteInput('');
      if (typeof window.showToast === 'function') {
        window.showToast(
          'Ghi chú thành công',
          isReadingLesson
            ? 'Đã lưu ghi chú cho bài đọc này.'
            : `Đã lưu ghi chú tại mốc ${formatTime(capturedSeconds)}`,
          'success'
        );
      }
    } catch (err) {
      const msg = extractProblemMessage(err, 'Không thể lưu ghi chú lúc này.');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi lưu ghi chú', msg, 'error');
      }
    }
  };

  const handleSaveEditNote = async (noteId) => {
    const trimmed = String(editingNoteText || '').trim();
    if (!trimmed) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu nội dung', 'Nội dung ghi chú không được để trống.', 'warning');
      }
      return;
    }
    try {
      const res = await enrollmentService.updateNote(noteId, { content: trimmed });
      const updated = normalizeNoteRecord(res?.data || res);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? (updated || { ...n, text: trimmed }) : n)));
      setEditingNoteId(null);
      setEditingNoteText('');
      if (typeof window.showToast === 'function') {
        window.showToast('Đã cập nhật ghi chú', 'Nội dung ghi chú đã được lưu.', 'success');
      }
    } catch (err) {
      const msg = extractProblemMessage(err, 'Không thể cập nhật ghi chú.');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi cập nhật ghi chú', msg, 'error');
      }
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await enrollmentService.deleteNote(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (editingNoteId === noteId) {
        setEditingNoteId(null);
        setEditingNoteText('');
      }
      if (typeof window.showToast === 'function') {
        window.showToast('Đã xóa ghi chú', 'Ghi chú đã được gỡ khỏi sổ tay của bạn.', 'info');
      }
    } catch (err) {
      const msg = extractProblemMessage(err, 'Không thể xóa ghi chú.');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi xóa ghi chú', msg, 'error');
      }
    }
  };

  // Nhảy tới đúng bài học (và đúng mốc giây nếu là VIDEO) khi bấm vào một ghi chú
  const handleJumpToNote = (note) => {
    if (!note) return;
    const isSameLesson = !note.lessonId || String(note.lessonId) === String(currentLesson?.id);

    if (!isSameLesson && note.lessonId) {
      const targetLesson = allLessons.find((l) => String(l.id || l.lessonId) === String(note.lessonId));
      if (targetLesson) {
        const targetIsReading = String(targetLesson.lessonType || targetLesson.type || '').toLowerCase() === 'reading';
        const rawUrl = targetLesson.videoUrl || targetLesson.video_url || targetLesson.mediaUrl || targetLesson.media_url || '';
        const resolvedUrl = rawUrl || lessonVideoCacheRef.current.get(String(note.lessonId)) || '';
        const cachedContent = lessonContentCacheRef.current.get(String(note.lessonId));
        activeLessonIdRef.current = String(note.lessonId);
        setVideoError(false);
        setVideoLoading(!targetIsReading && !resolvedUrl);
        setCurrentLesson({
          id: note.lessonId,
          title: targetLesson.title || note.lessonTitle || 'Bài giảng',
          type: targetIsReading ? 'reading' : 'video',
          duration: targetLesson.durationSeconds ? formatTime(targetLesson.durationSeconds) : (targetLesson.duration || '--:--'),
          readingContent: cachedContent?.readingContent || targetLesson.readingContent || targetLesson.content || '',
          attachments: cachedContent?.attachments || targetLesson.attachments || [],
          videoUrl: resolvedUrl,
          isFreePreview: Boolean(targetLesson.isFreePreview || targetLesson.freePreview || targetLesson.isPreview)
        });
        setLessonMode(targetIsReading ? 'reading' : 'video');

        const params = new URLSearchParams(searchParams);
        params.set('lessonId', String(note.lessonId));
        if (!targetIsReading && typeof note.timestampSeconds === 'number') {
          params.set('t', String(note.timestampSeconds));
          setCurrentTime(note.timestampSeconds);
          setSeekState((prev) => ({ seconds: note.timestampSeconds, trigger: prev.trigger + 1 }));
          setAutoPlayVideo(true);
          setIsPlaying(true);
        } else {
          params.delete('t');
          setCurrentTime(0);
          setAutoPlayVideo(false);
          setIsPlaying(false);
        }
        navigate(`?${params.toString()}`, { replace: true });
        return;
      }
    }

    // Cùng bài học hiện tại: chỉ tua video khi là ghi chú VIDEO
    if (note.lessonType === 'VIDEO' && typeof note.timestampSeconds === 'number') {
      setCurrentTime(note.timestampSeconds);
      setSeekState((prev) => ({ seconds: note.timestampSeconds, trigger: prev.trigger + 1 }));
      setAutoPlayVideo(true);
      setIsPlaying(true);
    }
  };

  // Đồng bộ danh sách Q&A với state và bộ nhớ đệm theo lessonId
  const updateQaThreadsWithCache = useCallback((lessonId, updater) => {
    setQaThreads((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (lessonId && UUID_REGEX.test(String(lessonId))) {
        qaThreadsCacheRef.current.set(String(lessonId), next);
      }
      return next;
    });
  }, []);

  // Tải danh sách câu hỏi Q&A từ Community Service (mục 5.1 GET /api/v1/lessons/{id}/qa/threads)
  useEffect(() => {
    let isMounted = true;
    const lessonId = currentLesson?.id ? String(currentLesson.id) : '';
    activeLessonIdRef.current = lessonId || null;

    if (!authInitialized || !lessonId || !UUID_REGEX.test(lessonId)) {
      return undefined;
    }

    const qaFetchKey = `${lessonId}:${user?.userId || 'anon'}`;
    if (qaThreadsCacheRef.current.has(lessonId)) {
      setQaThreads(qaThreadsCacheRef.current.get(lessonId));
      lastFetchedQaKeyRef.current = qaFetchKey;
      return undefined;
    }

    if (lastFetchedQaKeyRef.current === qaFetchKey) {
      return undefined;
    }
    lastFetchedQaKeyRef.current = qaFetchKey;

    communityService.getLessonQaThreads(lessonId, {}, { includeAnswers: true })
      .then((res) => {
        const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
        if (!isMounted || activeLessonIdRef.current !== lessonId) return;

        if (Array.isArray(list)) {
          const currentUser = userRef.current;
          const mapped = list.length > 0
            ? list.map((t) => ({
                id: t.id || t.threadId,
                isPinned: Boolean(t.isPinned),
                author: t.authorName || t.studentName || (currentUser?.userId && t.studentId === currentUser.userId ? (currentUser.fullName || 'Bạn') : 'Học viên'),
                authorRole: t.authorRole || 'Học viên',
                avatarBg: 'bg-[#E5382E]',
                avatarText: (t.authorName || t.studentName || 'HV').slice(0, 2).toUpperCase(),
                time: t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                title: t.title || 'Câu hỏi thảo luận',
                body: t.content || '',
                timestamp: t.videoTimestampSeconds ? formatTime(t.videoTimestampSeconds) : '00:00',
                status: t.isResolved ? 'resolved' : 'unresolved',
                isMine: currentUser?.userId ? t.studentId === currentUser.userId : false,
                replies: (t.answers || []).map((a) => ({
                  id: a.id || a.answerId,
                  author: a.authorName || (a.isInstructorAnswer ? 'Giảng viên' : 'Thành viên'),
                  role: a.authorRole || (a.isInstructorAnswer ? 'Giảng viên' : 'Học viên'),
                  time: a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                  body: a.content || ''
                }))
              }))
            : (!isDemo ? [] : null);

          if (mapped !== null) {
            qaThreadsCacheRef.current.set(lessonId, mapped);
            setQaThreads(mapped);
          }
        }
      })
      .catch((err) => {
        if (lastFetchedQaKeyRef.current === qaFetchKey) {
          lastFetchedQaKeyRef.current = null;
        }
        console.warn(`[LearnPlayer] getLessonQaThreads(${lessonId}) notice:`, err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [authInitialized, currentLesson?.id, user?.userId, isDemo]);

  // Handle QA Submit (mục 5.1 POST /api/v1/lessons/{lessonId}/qa/threads)
  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestionForm.title.trim() || !newQuestionForm.body.trim()) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu thông tin', 'Vui lòng nhập đầy đủ tiêu đề và nội dung câu hỏi.', 'warning');
      }
      return;
    }

    // Tìm UUID thật của bài học
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const lessonId = currentLesson?.id || currentLesson?.lessonId;
    if (!UUID_REGEX.test(lessonId || '')) {
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể đăng câu hỏi', 'ID bài học hiện tại không phải UUID hợp lệ trên hệ thống.', 'error');
      }
      return;
    }

    const resolvedCourseId = courseId || currentLesson?.courseId || courseDetail?.id;
    if (!resolvedCourseId || !UUID_REGEX.test(resolvedCourseId)) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu thông tin', 'Không tìm thấy ID khóa học hợp lệ để liên kết câu hỏi.', 'warning');
      }
      return;
    }

    try {
      const created = await communityService.createQaThread(lessonId, {
        courseId: resolvedCourseId,
        title: newQuestionForm.title.trim(),
        content: newQuestionForm.body.trim(),
        videoTimestampSeconds: Math.floor(currentTime)
      });
      const newThread = {
        ...created,
        id: created?.id || `qa-${Date.now()}`,
        isPinned: false,
        author: user?.fullName || 'Bạn',
        authorRole: 'Học viên',
        avatarBg: 'bg-[#E5382E]',
        avatarText: (user?.fullName || 'HV').slice(0, 2).toUpperCase(),
        time: 'Vừa xong',
        title: newQuestionForm.title.trim(),
        body: newQuestionForm.body.trim(),
        timestamp: newQuestionForm.timestamp || formatTime(currentTime),
        status: 'unresolved',
        isMine: true,
        replies: []
      };
      updateQaThreadsWithCache(lessonId, prev => [newThread, ...prev]);
      if (typeof window.showToast === 'function') {
        window.showToast('Đã đăng thảo luận', 'Câu hỏi của bạn đã được gửi lên diễn đàn bài giảng.', 'success');
      }
      setNewQuestionForm({ title: '', body: '', timestamp: formatTime(currentTime) });
    } catch (err) {
      console.warn('[handleAskQuestion] Lỗi tạo thread:', err.message);

      // Tự động xử lý trường hợp học viên chưa có bản ghi ghi danh trên enrollment-service (HTTP 403 NOT_ENROLLED)
      const errDetail = String(err.response?.data?.detail || err.response?.data?.message || err.message || '').toLowerCase();
      const isNotEnrolled = err.response?.status === 403 && (errDetail.includes('enrolled') || errDetail.includes('enrollment'));

      if (isNotEnrolled && resolvedCourseId) {
        try {
          await enrollmentService.enrollCourse(resolvedCourseId);
          const retried = await communityService.createQaThread(lessonId, {
            courseId: resolvedCourseId,
            title: newQuestionForm.title.trim(),
            content: newQuestionForm.body.trim(),
            videoTimestampSeconds: Math.floor(currentTime)
          });
          const newThread = {
            ...retried,
            id: retried?.id || `qa-${Date.now()}`,
            isPinned: false,
            author: user?.fullName || 'Bạn',
            authorRole: 'Học viên',
            avatarBg: 'bg-[#E5382E]',
            avatarText: (user?.fullName || 'HV').slice(0, 2).toUpperCase(),
            time: 'Vừa xong',
            title: newQuestionForm.title.trim(),
            body: newQuestionForm.body.trim(),
            timestamp: newQuestionForm.timestamp || formatTime(currentTime),
            status: 'unresolved',
            isMine: true,
            replies: []
          };
          updateQaThreadsWithCache(lessonId, prev => [newThread, ...prev]);
          if (typeof window.showToast === 'function') {
            window.showToast('Đã đăng thảo luận', 'Đã kích hoạt ghi danh và đăng câu hỏi thảo luận thành công!', 'success');
          }
          setNewQuestionForm({ title: '', body: '', timestamp: formatTime(currentTime) });
          return;
        } catch (retryErr) {
          console.warn('[handleAskQuestion] Thử kích hoạt ghi danh tự động thất bại:', retryErr.message);
        }
      }

      const msg = extractProblemMessage(err, 'Không thể gửi câu hỏi thảo luận');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi gửi câu hỏi', msg, 'error');
      }
    }
  };

  // Handle Reply Submit (mục 5.1 POST /api/v1/qa/threads/{threadId}/answers)
  const handleReplySubmit = async (threadId) => {
    if (!replyInput.trim()) return;
    const contentText = replyInput.trim();
    try {
      const created = await communityService.addQaAnswer(threadId, {
        content: contentText
      });
      const newRep = {
        id: created?.id || `rep-${Date.now()}`,
        author: user?.fullName || 'Bạn',
        role: user?.roles?.includes('ROLE_INSTRUCTOR') ? 'Giảng viên' : 'Học viên',
        time: 'Vừa xong',
        body: created?.content || contentText
      };
      updateQaThreadsWithCache(currentLesson?.id, prev => prev.map(t => t.id === threadId ? {
        ...t,
        replies: [...(t.replies || []), newRep]
      } : t));
      setReplyInput('');
      setActiveReplyId(null);
      if (typeof window.showToast === 'function') {
        window.showToast('Đã gửi phản hồi', 'Phản hồi của bạn đã được ghi nhận.', 'success');
      }
    } catch (err) {
      console.warn('[handleReplySubmit] Lỗi phản hồi:', err.message);
      const msg = extractProblemMessage(err, 'Lỗi gửi phản hồi');
      if (typeof window.showToast === 'function') {
        window.showToast('Không thể phản hồi', msg, 'error');
      }
    }
  };

  // Handle Delete QA (mục 5.1 DELETE /api/v1/qa/threads/{threadId})
  const handleDeleteQa = async (id) => {
    try {
      await communityService.deleteQaThread(id);
      updateQaThreadsWithCache(currentLesson?.id, prev => prev.filter(t => t.id !== id));
      if (typeof window.showToast === 'function') {
        window.showToast('Đã xóa', 'Thảo luận đã được gỡ bỏ.', 'info');
      }
    } catch (err) {
      console.warn('[handleDeleteQa] Lỗi xóa câu hỏi:', err.message);
      const msg = extractProblemMessage(err, 'Lỗi khi xóa thảo luận');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi thao tác', msg, 'error');
      }
    }
  };

  // Handle Resolve QA (mục 5.1 PATCH /api/v1/qa/threads/{threadId}/resolve)
  const handleResolveQa = async (threadId) => {
    try {
      await communityService.resolveQaThread(threadId, { isResolved: true });
      updateQaThreadsWithCache(currentLesson?.id, prev => prev.map(t => t.id === threadId ? { ...t, status: 'resolved' } : t));
      if (typeof window.showToast === 'function') {
        window.showToast('Đã giải quyết', 'Chủ đề thảo luận đã được đánh dấu hoàn tất.', 'success');
      }
    } catch (err) {
      console.warn('[handleResolveQa] Lỗi resolve thread:', err.message);
      const msg = extractProblemMessage(err, 'Lỗi cập nhật trạng thái');
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi thao tác', msg, 'error');
      }
    }
  };

  // Filter QA threads
  const filteredQa = useMemo(() => {
    return qaThreads.filter(t => {
      if (qaFilter === 'mine') return t.isMine;
      if (qaFilter === 'resolved') return t.status === 'resolved';
      if (qaFilter === 'unresolved') return t.status === 'unresolved';
      return true;
    });
  }, [qaThreads, qaFilter]);

  const handleLessonClick = (title, type, isLocked, lessonId, readingContent = '', attachments = [], videoUrl = '', isFreePreview = false, isPreviewAccess = false, durationSeconds = 0) => {
    if (isLocked) {
      setLockedLessonModal({ isOpen: true, title });
      return;
    }
    const targetId = lessonId || `les-${Date.now()}`;
    const nextType = type || 'video';
    const isReading = nextType === 'reading';
    const resolvedVideoUrl = videoUrl || (lessonId ? lessonVideoCacheRef.current.get(String(lessonId)) || '' : '');
    const cachedContent = lessonId ? lessonContentCacheRef.current.get(String(lessonId)) : null;
    if (String(currentLesson?.id) === String(targetId)) {
      return;
    }

    activeLessonIdRef.current = targetId;
    setIsPreviewOnlyPlayback(Boolean(isPreviewMode || isPreviewAccess || isCourseEnrolled !== true));
    setVideoError(false);
    setVideoLoading(!isReading && !resolvedVideoUrl);
    setCurrentLesson({
      id: targetId,
      title,
      type: nextType,
      duration: durationSeconds > 0 ? formatTime(durationSeconds) : '--:--',
      readingContent: cachedContent?.readingContent || readingContent || '',
      attachments: cachedContent?.attachments || attachments || [],
      videoUrl: resolvedVideoUrl,
      isFreePreview: Boolean(isFreePreview)
    });
    setLessonMode(nextType);
    setCurrentTime(0);
    setSeekState({ seconds: 0, trigger: 0 });
    setAutoPlayVideo(nextType === 'video');
    setIsPlaying(nextType === 'video');
    if (targetId) {
      const params = new URLSearchParams(searchParams);
      if (params.get('lessonId') !== targetId) {
        params.set('lessonId', targetId);
        navigate(`?${params.toString()}`, { replace: true });
      }
    }
  };

  return (
    <div className="learnplayerpage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-sm text-[#17171C]">
        <div className="wrap h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <Link
              to={courseId ? `/course-detail?id=${courseId}` : '/course-detail'}
              className="tactile-btn w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title="Trở lại trang khóa học"
            >
              <span className="material-symbols-outlined text-2xl text-[#17171C]">arrow_back</span>
            </Link>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm text-[#6E6E7A] uppercase font-mono font-medium tracking-wider truncate">
                {courseDetail?.title || (curriculumLoading ? 'Đang tải thông tin khóa học...' : 'Khóa học')}
              </div>
              <div className="text-sm sm:text-base lg:text-lg font-extrabold text-[#0E1424] truncate flex items-center gap-2.5 mt-0.5">
                <span>{currentLesson?.title || 'Đang tải bài giảng...'}</span>
                <span className="badge badge-red font-mono text-[10px] sm:text-xs px-2.5 py-0.5 shrink-0">
                  {lessonMode === 'video' ? 'VIDEO VOD' : 'BÀI ĐỌC READING'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {!isOnline && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                Ngoại tuyến — lưu cục bộ
              </span>
            )}
            {isAuthenticated && (
              <div className="hidden md:flex items-center gap-3 text-xs sm:text-sm font-mono">
                <span className="text-[#6E6E7A]">Tiến độ khóa học:</span>
                <div className="w-32 lg:w-44 h-2.5 rounded-full bg-slate-100 border border-[#ECECF1] overflow-hidden">
                  <div
                    className="h-full bg-[#E5382E] rounded-full transition-all duration-500"
                    style={{ width: `${displayCourseProgress}%` }}
                  ></div>
                </div>
                <span className="text-[#E5382E] font-bold text-sm sm:text-base">{displayCourseProgress}%</span>
              </div>
            )}

            {isAuthenticated ? (
              <>
                <NotificationCenter
                  variant="default"
                  buttonClassName="tactile-btn relative w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center"
                  iconClassName="text-2xl text-[#6E6E7A]"
                  badgeSizeClassName="min-w-[20px] h-[20px] text-[11px]"
                />

                <RoleSwitcher
                  currentRole={SYSTEM_ROLES.STUDENT}
                  displayName={user?.fullName || user?.userName || 'Học viên'}
                  subtitle="Học viên"
                  buttonClassName="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer"
                />
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="tactile-btn px-3.5 py-2 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] font-bold text-xs sm:text-sm transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex tactile-btn px-3.5 py-2 rounded-xl bg-[#0B4B52] hover:bg-[#093A40] text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  Đăng ký miễn phí
                </Link>
              </div>
            )}

            <Link
              to={backHomePath}
              className="tactile-btn px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md transition-all"
            >
              Quay lại
            </Link>
          </div>
        </div>
      </header>

      {/* Resume Playback Banner */}
      {showResumeBanner && resumePositionSeconds > 0 && (
        <div className="bg-blue-50 text-blue-950 border-b border-blue-200 py-3.5 sm:py-4 text-sm sm:text-base transition-all">
          <div className="wrap flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-xl sm:text-2xl text-blue-600">history</span>
              <span className="font-medium text-blue-900">
                Hệ thống đồng bộ: Bạn đã xem đến mốc <strong className="font-mono text-[#E5382E] font-bold text-base sm:text-lg">{formatTime(resumePositionSeconds)}</strong> trong lần học gần nhất.
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(resumePositionSeconds);
                  setSeekState((prev) => ({ seconds: resumePositionSeconds, trigger: prev.trigger + 1 }));
                  setAutoPlayVideo(true);
                  setIsPlaying(true);
                  setShowResumeBanner(false);
                }}
                className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-sm hover:bg-[#CC2E25] cursor-pointer shadow-sm"
              >
                ▶ Tiếp tục từ {formatTime(resumePositionSeconds)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
                  setSeekState((prev) => ({ seconds: 0, trigger: prev.trigger + 1 }));
                  setAutoPlayVideo(true);
                  setIsPlaying(true);
                  setShowResumeBanner(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-blue-900 text-sm font-semibold cursor-pointer transition-colors border border-blue-200"
              >
                Xem lại từ đầu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview-Only Playback Notice Banner */}
      {(isPreviewMode || isPreviewOnlyPlayback) && (
        <div className="bg-emerald-50 text-emerald-950 border-b border-emerald-200 py-2.5 text-xs sm:text-sm">
          <div className="wrap flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-emerald-600 shrink-0">visibility</span>
              <span>
                {isCourseEnrolled === true
                  ? 'Đang xem bài học thử (chưa tính tiến độ). Hãy hoàn thành các bài trước để mở khóa ghi nhận tiến độ.'
                  : 'Bạn đang xem ở chế độ Học thử miễn phí. Ghi danh khóa học để mở toàn bộ bài giảng và lưu tiến độ.'}
              </span>
            </div>
            {isCourseEnrolled !== true && courseId && (
              <Link
                to={`/course-detail?id=${courseId}`}
                className="font-bold text-[#E5382E] hover:underline shrink-0"
              >
                Xem thông tin ghi danh →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 wrap py-8 lg:py-10 flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        {/* Left Column: Player & Tabs */}
        <div className="w-full lg:w-8/12 xl:w-8/12 space-y-7 min-w-0">
          {lessonMode === 'video' ? (
            /* Mode Video */
            <div className="space-y-4">
              <div 
                className="relative aspect-video rounded-2xl lg:rounded-3xl overflow-hidden bg-[#0A0E17] shadow-2xl border border-slate-800 cursor-pointer"
                onClick={() => {
                  if (!isPlaying) setIsPlaying(true);
                }}
              >
                {videoLoading && (
                  <div
                    role="status"
                    aria-label="Đang tải video bài giảng"
                    className="absolute inset-0 z-20 bg-[#0A0E17]/75 flex items-center justify-center select-none"
                  >
                    <div className="w-9 h-9 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                  </div>
                )}

                {streamConflictModal ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-950 text-slate-300 text-xs p-6 text-center select-none">
                    <span className="material-symbols-outlined text-3xl text-rose-400">cast_connected</span>
                    <span>Phiên phát video đã tạm dừng do tài khoản đang phát trên thiết bị khác.</span>
                  </div>
                ) : (
                  <VideoPlayerEmbed
                    url={currentLesson?.videoUrl || ''}
                    title={currentLesson?.title || 'Video bài giảng'}
                    isLoading={videoLoading}
                    autoPlay={autoPlayVideo}
                    playbackRate={playbackSpeed}
                    startAtSeconds={seekState.seconds}
                    seekTrigger={seekState.trigger}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => {
                      setIsPlaying(false);
                      if (!isOnline && currentLesson?.id && UUID_REGEX.test(currentLesson.id)) {
                        enqueueOfflineProgress(currentLesson.id, {
                          lessonType: 'VIDEO',
                          lastPositionSeconds: Math.floor(currentTimeRef.current),
                          durationSeconds: Math.floor(duration || 0),
                          isCompleted: duration > 0 && currentTimeRef.current >= duration * 0.9
                        });
                      }
                    }}
                    onTimeUpdate={(t, dur) => {
                      if (typeof t === 'number' && !Number.isNaN(t)) setCurrentTime(t);
                      if (typeof dur === 'number' && !Number.isNaN(dur) && dur > 0) setDuration(Math.floor(dur));
                    }}
                    onLoadedMetadata={(dur) => {
                      if (typeof dur === 'number' && !Number.isNaN(dur) && dur > 0) setDuration(Math.floor(dur));
                    }}
                    onEnded={() => {
                      setIsPlaying(false);
                      if (currentLesson?.id) {
                        markLessonCompletedOnServer(currentLesson.id);
                      }
                      setAutoNextCountdown(5);
                    }}
                    onError={() => setVideoError(true)}
                    className="w-full h-full"
                    aspectRatio="aspect-video"
                  />
                )}

                {/* Video Error Overlay */}
                {videoError && (
                  <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-6 text-center z-20">
                    <div className="space-y-4 max-w-md">
                      <span className="material-symbols-outlined text-5xl text-rose-500">wifi_off</span>
                      <div className="text-white font-bold text-lg sm:text-xl">Sự cố đường truyền video (Timeout)</div>
                      <p className="text-sm text-slate-300 leading-relaxed">Không thể kết nối máy chủ CDN.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoError(false);
                          lastFetchedLessonIdRef.current = null;
                          if (currentLesson?.id && UUID_REGEX.test(currentLesson.id)) {
                            setVideoLoading(true);
                            fetchRealLessonVideo(currentLesson.id, courseId)
                              .then((result) => {
                                if (result?.videoUrl) {
                                  setVideoError(false);
                                  setCurrentLesson((prev) => ({ ...prev, videoUrl: result.videoUrl }));
                                }
                              })
                              .finally(() => setVideoLoading(false));
                          }
                        }}
                        className="tactile-btn px-6 py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm shadow-md cursor-pointer"
                      >
                        Tải Lại Video Ngay
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Video Info & Quick Note Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-[#ECECF1] shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#0E1424] truncate">
                      {currentLesson?.title || 'Bài giảng'}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-[#6E6E7A] mt-0.5">
                      <span className="badge badge-red font-mono text-[10px] font-bold px-2 py-0.5">
                        {currentLesson?.videoUrl?.includes('youtube') || currentLesson?.videoUrl?.includes('youtu.be')
                          ? 'YOUTUBE STREAM'
                          : 'DIRECT VOD'}
                      </span>
                      <span>•</span>
                      <span>Thời lượng: {currentLesson?.duration || '25:00'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  {!isPreviewMode && !isPreviewOnlyPlayback && isCourseEnrolled === true && currentLesson?.id && UUID_REGEX.test(currentLesson.id) && (
                    <button
                      type="button"
                      onClick={() => markLessonCompletedOnServer(currentLesson.id)}
                      disabled={lessonProgressMap[currentLesson.id]?.status === 'COMPLETED'}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
                        lessonProgressMap[currentLesson.id]?.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
                          : 'bg-white hover:bg-emerald-50 text-[#3F3F49] hover:text-emerald-700 border-[#ECECF1] hover:border-emerald-200 cursor-pointer'
                      }`}
                    >
                      <span className="material-symbols-outlined text-base">check_circle</span>
                      <span>{lessonProgressMap[currentLesson.id]?.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Hoàn thành bài'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleChangeSpeed}
                    className="font-mono px-3 py-1.5 rounded-xl border border-[#ECECF1] bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#3F3F49] cursor-pointer transition-colors"
                    title="Tốc độ phát"
                  >
                    {playbackSpeed.toFixed(2).replace(/\.00$/, '.0')}x
                  </button>
                  <button
                    type="button"
                    onClick={handleFocusNoteInput}
                    className="px-3.5 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">bookmark_add</span>
                    <span>Thêm ghi chú</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Mode Reading */
            <div
              key={currentLesson?.id || 'reading'}
              className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6 transition-opacity duration-150"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECECF1] flex-wrap">
                <div className="flex items-center gap-2.5 text-blue-600">
                  <span className="material-symbols-outlined text-2xl sm:text-3xl">article</span>
                  <span className="badge badge-blue font-mono text-xs font-bold px-3 py-1.5">TÀI LIỆU HƯỚNG DẪN KỸ THUẬT</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFocusNoteInput}
                    className="px-3.5 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">bookmark_add</span>
                    <span>Thêm ghi chú</span>
                  </button>
                  {!isPreviewMode && !isPreviewOnlyPlayback && isCourseEnrolled === true && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (currentLesson?.id) {
                        await markLessonCompletedOnServer(currentLesson.id);
                      }
                      if (typeof window.showToast === 'function') {
                        window.showToast('Hoàn thành bài đọc', 'Đã lưu tiến độ hoàn thành bài đọc lên hệ thống!', 'success');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>Đánh dấu đã đọc</span>
                  </button>
                  )}
                </div>
              </div>

              <div className="prose max-w-none text-base sm:text-lg text-[#3F3F49] space-y-5 leading-relaxed">
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1424]">
                  {currentLesson?.title || 'Bài đọc chuyên đề'}
                </h2>
                {currentLesson?.readingContent ? (
                  <div className="whitespace-pre-wrap">{currentLesson.readingContent}</div>
                ) : (
                  <p>
                    {currentLesson?.description || courseDetail?.description || 'Nội dung chi tiết của bài đọc đang được cập nhật từ giảng viên.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Interactive Tabs */}
          <div className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center gap-2 border-b border-[#ECECF1] pb-3 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'overview' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Tổng quan bài học
              </button>
              <button
                type="button"
                data-testid="learn-tab-qa"
                onClick={() => setActiveTab('qa')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'qa' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Hỏi đáp Q&amp;A ({qaThreads.length})
              </button>
              <button
                type="button"
                data-testid="learn-tab-notes"
                onClick={() => setActiveTab('notes')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'notes' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Ghi chú ({currentLessonNotes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('attachments')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'attachments' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Tài liệu kèm theo
              </button>
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4 text-sm sm:text-base text-[#3F3F49] leading-relaxed">
                <h3 className="font-extrabold text-lg text-[#0E1424]">Nội dung trọng tâm bài học</h3>
                <p>
                  {currentLesson?.description || courseDetail?.description || 'Bài học cung cấp kiến thức thực chiến và phương pháp thực hành chuyên sâu theo tiến độ khóa học.'}
                </p>
                {courseDetail?.learningOutcomes && courseDetail.learningOutcomes.length > 0 && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                    <div className="font-bold text-[#0E1424]">Mục tiêu bài học / khóa học:</div>
                    <ul className="list-disc pl-5 space-y-1 text-[#555562]">
                      {courseDetail.learningOutcomes.map((out, idx) => (
                        <li key={idx}>{typeof out === 'string' ? out : out.text || out.title}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: QA FORUM */}
            {activeTab === 'qa' && (
              <div className="space-y-6">
                {/* Ask Form */}
                <form onSubmit={handleAskQuestion} data-testid="qa-ask-form" className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] space-y-3">
                  <div className="font-bold text-sm text-[#0E1424]">Đặt câu hỏi mới cho bài giảng</div>
                  <input
                    type="text"
                    data-testid="qa-title-input"
                    value={newQuestionForm.title}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Tiêu đề câu hỏi ngắn gọn..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECECF1] bg-white text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <textarea
                    rows="3"
                    data-testid="qa-body-input"
                    value={newQuestionForm.body}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, body: e.target.value }))}
                    placeholder="Mô tả chi tiết thắc mắc của bạn..."
                    className="w-full p-3.5 rounded-xl border border-[#ECECF1] bg-white text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#6E6E7A] font-mono">Gắn mốc bài giảng: {formatTime(currentTime)}</span>
                    <button
                      type="submit"
                      data-testid="qa-submit-btn"
                      className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs sm:text-sm shadow-xs hover:bg-[#CC2E25] cursor-pointer"
                    >
                      Đăng Câu Hỏi
                    </button>
                  </div>
                </form>

                {/* Filter pills */}
                <div className="flex items-center gap-2 flex-wrap">
                  {['all', 'mine', 'resolved', 'unresolved'].map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setQaFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        qaFilter === f ? 'bg-[#E5382E] text-white' : 'bg-slate-100 text-[#0E1424] hover:bg-slate-200'
                      }`}
                    >
                      {f === 'all' && 'Tất cả'}
                      {f === 'mine' && 'Câu hỏi của tôi'}
                      {f === 'resolved' && 'Đã giải quyết'}
                      {f === 'unresolved' && 'Chưa giải quyết'}
                    </button>
                  ))}
                </div>

                {/* Threads list */}
                <div className="space-y-4">
                  {filteredQa.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                      Chưa có câu hỏi thảo luận nào cho bài học này. Hãy là người đầu tiên đặt câu hỏi!
                    </div>
                  ) : (
                    filteredQa.map(thread => (
                    <div key={thread.id} data-testid="qa-thread-card" className="p-4 sm:p-5 rounded-2xl border border-[#ECECF1] bg-white space-y-3 shadow-2xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-9 h-9 rounded-xl ${thread.avatarBg} text-white flex items-center justify-center font-bold text-xs shrink-0`}>
                            {thread.avatarText}
                          </div>
                          <div>
                            <div className="font-bold text-xs sm:text-sm text-[#0E1424]">{thread.author}</div>
                            <div className="text-[11px] text-[#6E6E7A]">{thread.authorRole} • {thread.time}</div>
                          </div>
                        </div>
                        {thread.isMine && (
                          <button
                            type="button"
                            onClick={() => handleDeleteQa(thread.id)}
                            className="text-slate-400 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                          >
                            Xóa
                          </button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h4 className="font-bold text-sm sm:text-base text-[#0E1424]">{thread.title}</h4>
                        <p className="text-xs sm:text-sm text-[#3F3F49] leading-relaxed">{thread.body}</p>
                      </div>

                      {/* Replies */}
                      {thread.replies && thread.replies.length > 0 && (
                        <div className="pl-4 border-l-2 border-[#ECECF1] space-y-2.5 pt-2">
                          {thread.replies.map(rep => (
                            <div key={rep.id} className="p-3 rounded-xl bg-[#F8FAFC] text-xs space-y-1">
                              <div className="flex items-center justify-between text-[#6E6E7A]">
                                <span className="font-bold text-[#0E1424]">{rep.author}</span>
                                <span>{rep.time}</span>
                              </div>
                              <p className="text-[#3F3F49] leading-relaxed">{rep.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Reply form trigger */}
                      {activeReplyId === thread.id ? (
                        <div className="pt-2 flex gap-2">
                          <input
                            type="text"
                            value={replyInput}
                            onChange={(e) => setReplyInput(e.target.value)}
                            placeholder="Nhập câu trả lời..."
                            className="flex-1 px-3 py-1.5 rounded-lg border border-[#ECECF1] text-xs text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                          />
                          <button
                            type="button"
                            onClick={() => handleReplySubmit(thread.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#E5382E] text-white text-xs font-bold cursor-pointer"
                          >
                            Gửi
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveReplyId(thread.id)}
                          className="text-xs font-bold text-[#E5382E] hover:underline cursor-pointer"
                        >
                          + Trả lời
                        </button>
                      )}
                    </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: NOTES */}
            {activeTab === 'notes' && (
              <div className="space-y-5">
                {/* Scope & Type Filters */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="notes-scope-current"
                      onClick={() => setNotesScope('current')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        notesScope === 'current'
                          ? 'bg-[#0E1424] text-white'
                          : 'bg-slate-100 text-[#3F3F49] hover:bg-slate-200'
                      }`}
                    >
                      Bài hiện tại ({currentLessonNotes.length})
                    </button>
                    <button
                      type="button"
                      data-testid="notes-scope-all"
                      onClick={() => setNotesScope('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        notesScope === 'all'
                          ? 'bg-[#0E1424] text-white'
                          : 'bg-slate-100 text-[#3F3F49] hover:bg-slate-200'
                      }`}
                    >
                      Tất cả bài trong khóa ({notes.length})
                    </button>
                  </div>

                  {notesScope === 'all' && (
                    <div className="flex items-center gap-1.5">
                      {[
                        { id: 'all', label: 'Tất cả' },
                        { id: 'video', label: 'Video' },
                        { id: 'reading', label: 'Bài đọc' }
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          data-testid={`notes-filter-${f.id}`}
                          onClick={() => setNotesTypeFilter(f.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                            notesTypeFilter === f.id
                              ? 'bg-[#FDECEB] text-[#E5382E] border border-[#FBD8D6]'
                              : 'bg-slate-50 text-[#6E6E7A] border border-[#ECECF1] hover:bg-slate-100'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add Note Input */}
                <div className="flex gap-2">
                  <input
                    ref={noteInputRef}
                    type="text"
                    data-testid="note-input"
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNote();
                      }
                    }}
                    placeholder={
                      lessonMode === 'reading'
                        ? 'Nhập ghi chú cho bài đọc này...'
                        : `Nhập ghi chú tại mốc ${formatTime(currentTime)}...`
                    }
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <button
                    type="button"
                    data-testid="note-submit-btn"
                    onClick={() => handleAddNote()}
                    disabled={!newNoteInput.trim()}
                    className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs sm:text-sm cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Lưu Ghi Chú
                  </button>
                </div>

                {/* Notes List */}
                <div className="space-y-3">
                  {notesLoading ? (
                    <div className="py-6 text-center text-xs text-[#6E6E7A]">
                      Đang tải ghi chú cá nhân...
                    </div>
                  ) : displayedNotes.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                      {notesScope === 'current'
                        ? `Bạn chưa tạo ghi chú nào cho ${lessonMode === 'reading' ? 'bài đọc' : 'bài video'} này. Nhập nội dung bên trên để lưu ghi chú cá nhân!`
                        : 'Chưa có ghi chú nào khớp bộ lọc trong khóa học này.'}
                    </div>
                  ) : (
                    displayedNotes.map((note) => {
                      const isReadingNote = note.lessonType === 'READING';
                      const isOtherLesson = note.lessonId && String(note.lessonId) !== String(currentLesson?.id);
                      const isEditing = editingNoteId === note.id;
                      return (
                        <div
                          key={note.id}
                          data-testid="note-card"
                          data-lesson-type={note.lessonType}
                          data-lesson-id={note.lessonId || ''}
                          className="p-3.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] flex items-start justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {isReadingNote ? (
                                <button
                                  type="button"
                                  data-testid="note-reading-badge"
                                  onClick={() => isOtherLesson && handleJumpToNote(note)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px] ${
                                    isOtherLesson ? 'cursor-pointer hover:bg-blue-100' : 'cursor-default'
                                  }`}
                                >
                                  <span className="material-symbols-outlined text-xs">article</span>
                                  <span>Bài đọc</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-testid="note-timestamp-btn"
                                  onClick={() => handleJumpToNote(note)}
                                  className="font-mono font-bold text-[#E5382E] hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-sm">play_circle</span>
                                  <span>{note.time}</span>
                                </button>
                              )}

                              {(notesScope === 'all' || isOtherLesson) && note.lessonTitle && (
                                <button
                                  type="button"
                                  onClick={() => handleJumpToNote(note)}
                                  className="text-[11px] font-semibold text-[#6E6E7A] hover:text-[#0E1424] truncate max-w-[260px] cursor-pointer"
                                  title={note.lessonTitle}
                                >
                                  • {note.lessonTitle}
                                </button>
                              )}
                            </div>

                            {isEditing ? (
                              <div className="flex items-center gap-2 pt-1">
                                <input
                                  type="text"
                                  data-testid="note-edit-input"
                                  value={editingNoteText}
                                  onChange={(e) => setEditingNoteText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveEditNote(note.id);
                                    } else if (e.key === 'Escape') {
                                      setEditingNoteId(null);
                                      setEditingNoteText('');
                                    }
                                  }}
                                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                                />
                                <button
                                  type="button"
                                  data-testid="note-edit-save-btn"
                                  onClick={() => handleSaveEditNote(note.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#E5382E] text-white text-xs font-bold cursor-pointer"
                                >
                                  Lưu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingNoteId(null);
                                    setEditingNoteText('');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#ECECF1] bg-white text-xs text-[#6E6E7A] cursor-pointer"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <p className="text-[#3F3F49] break-words">{note.text}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isEditing && (
                              <button
                                type="button"
                                data-testid="note-edit-btn"
                                onClick={() => {
                                  setEditingNoteId(note.id);
                                  setEditingNoteText(note.text);
                                }}
                                title="Sửa ghi chú"
                                className="text-slate-400 hover:text-[#0E1424] cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-base">edit</span>
                              </button>
                            )}
                            <button
                              type="button"
                              data-testid="note-delete-btn"
                              onClick={() => handleDeleteNote(note.id)}
                              title="Xóa ghi chú"
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: ATTACHMENTS */}
            {activeTab === 'attachments' && (
              <div className="space-y-3 text-xs sm:text-sm">
                {currentLesson?.attachments && currentLesson.attachments.length > 0 ? (
                  currentLesson.attachments.map((att, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-[#E5382E] text-xl">attach_file</span>
                        <div>
                          <div className="font-bold text-[#0E1424]">{att.name || att.fileName || att.title || `Tài liệu đính kèm ${idx + 1}`}</div>
                          <div className="text-slate-500 text-xs">{att.size || (att.fileSizeBytes ? `${Math.round(att.fileSizeBytes / 1024)} KB` : 'Tài liệu tham khảo')}</div>
                        </div>
                      </div>
                      <a
                        href={att.url || att.downloadUrl || att.storagePath || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-1.5 rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs cursor-pointer shadow-xs inline-flex items-center gap-1 text-[#0E1424]"
                      >
                        <span className="material-symbols-outlined text-sm">download</span>
                        <span>Tải về</span>
                      </a>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                    Không có tài liệu đính kèm cho bài học này.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Curriculum Syllabus Tree */}
        <div className="w-full lg:w-4/12 xl:w-4/12 space-y-6 shrink-0 lg:sticky lg:top-24 lg:self-start">
          <div className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1]">
              <h3 className="font-extrabold text-base sm:text-lg text-[#0E1424]">Đề Cương Bài Giảng</h3>
              <span className="badge badge-navy font-mono text-[10px] sm:text-xs font-bold px-2.5 py-1">
                {isSequentialMode ? 'MỞ KHÓA TUẦN TỰ' : 'TỰ DO (FLEXIBLE)'}
              </span>
            </div>

            <div className="space-y-4 text-sm max-h-[calc(100vh-14rem)] overflow-y-auto custom-scrollbar pr-1">
              {curriculumLoading ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <div className="material-symbols-outlined animate-spin text-xl text-[#E5382E] mb-1">
                    progress_activity
                  </div>
                  <div>Đang tải đề cương bài giảng từ Course Service...</div>
                </div>
              ) : curriculumModules.length > 0 ? (
                curriculumModules.map((mod, mIdx) => {
                  const modLessons = mod.lessons || [];
                  const modCompletedCount = modLessons.filter((l) => {
                    const lid = l.id || l.lessonId;
                    return lessonProgressMap[lid]?.status === 'COMPLETED' || l.status === 'COMPLETED';
                  }).length;
                  const modPercent = modLessons.length > 0 ? Math.round((modCompletedCount / modLessons.length) * 100) : 0;
                  const hasActiveLesson = modLessons.some((l) => String(l.id || l.lessonId) === String(currentLesson?.id));

                  return (
                    <div
                      key={mod.id || mIdx}
                      className={`rounded-2xl p-4 sm:p-5 space-y-3 transition-all ${
                        hasActiveLesson
                          ? 'border-2 border-[#E5382E] bg-[#FDECEB]/30'
                          : modPercent === 100
                          ? 'border border-emerald-200 bg-emerald-50/30'
                          : 'border border-[#ECECF1] bg-white'
                      }`}
                    >
                      <div className="font-extrabold text-sm sm:text-base text-[#0E1424] flex items-center justify-between gap-2">
                        <span className="min-w-0">{formatChapterTitle(mod.title, mIdx)}</span>
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                            hasActiveLesson
                              ? 'badge badge-red'
                              : modPercent === 100
                              ? 'text-emerald-700 bg-emerald-100/60'
                              : 'text-slate-600 bg-slate-100'
                          }`}
                        >
                          {hasActiveLesson ? 'ĐANG HỌC' : `${modPercent}%`}
                        </span>
                      </div>

                      <div className="space-y-2 text-[#17171C] pl-3 border-l-2 border-[#E5382E] text-xs sm:text-sm">
                        {modLessons.map((les, lIdx) => {
                          const lessonKey = les.id || les.lessonId;
                          const isActive = String(lessonKey) === String(currentLesson?.id);
                          const prog = lessonProgressMap[lessonKey];
                          const isCompleted = prog?.status === 'COMPLETED' || les.status === 'COMPLETED';
                          const isFreePreview = Boolean(les.isFreePreview || les.freePreview || les.isPreview);
                          const isFirstLessonOfCourse = mIdx === 0 && lIdx === 0;
                          const isStaffRole = roles.includes(SYSTEM_ROLES.INSTRUCTOR) || roles.includes(SYSTEM_ROLES.ADMIN);

                          // Chưa ghi danh / xem thử: chỉ mở bài isFreePreview (không hở Bài 1 nếu Bài 1 không bật học thử).
                          // Đã ghi danh: mở theo tiến độ tuần tự; nếu bài bật isFreePreview vẫn cho xem ở chế độ học thử (không tính tiến độ).
                          const isProgressUnlocked = isStaffRole || (
                            !isPreviewMode &&
                            isCourseEnrolled === true && (
                              !isSequentialMode ||
                              isFirstLessonOfCourse ||
                              isCompleted ||
                              prog?.status === 'IN_PROGRESS' ||
                              Boolean(prog?.isUnlocked) ||
                              unlockedLessonIds.has(lessonKey)
                            )
                          );
                          const isPreviewOnlyItem = !isProgressUnlocked && isFreePreview;
                          const isUnlocked = isProgressUnlocked || isFreePreview;
                          const isLocked = !isUnlocked;
                          const isReading = String(les.lessonType || les.type || '').toLowerCase() === 'reading';

                          return (
                            <div
                              key={lessonKey || lIdx}
                              onClick={() =>
                                handleLessonClick(
                                  les.title,
                                  isReading ? 'reading' : 'video',
                                  isLocked,
                                  lessonKey,
                                  les.readingContent || les.content,
                                  les.attachments,
                                  les.videoUrl || les.video_url || les.mediaUrl || les.media_url || '',
                                  isFreePreview,
                                  isPreviewOnlyItem,
                                  Number(les.durationSeconds || 0)
                                )
                              }
                              className={`flex items-center justify-between gap-2 py-2 px-3 rounded-xl cursor-pointer border transition-colors ${
                                isActive
                                  ? 'bg-white border-[#FBD8D6] font-bold text-[#E5382E] shadow-xs'
                                  : isLocked
                                  ? 'border-transparent text-[#6E6E7A] opacity-60 hover:opacity-100'
                                  : 'border-transparent hover:text-[#E5382E]'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className={`material-symbols-outlined text-sm shrink-0 ${
                                    isActive
                                      ? 'text-[#E5382E]'
                                      : isCompleted
                                      ? 'text-emerald-600'
                                      : isLocked
                                      ? 'text-slate-400'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {isActive ? (isReading ? 'article' : 'play_arrow') : isCompleted ? 'check_circle' : isLocked ? 'lock' : (isReading ? 'article' : 'play_circle')}
                                </span>
                                <span className="truncate">{les.title}</span>
                                {isFreePreview && (
                                  <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 shrink-0">
                                    HỌC THỬ
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-xs text-slate-400 shrink-0">
                                {les.durationSeconds ? formatTime(les.durationSeconds) : (les.duration || '20:00')}
                              </span>
                            </div>
                          );
                        })}

                        {/* Quizzes theo chương mục (Assessment Service) */}
                        {(() => {
                          const chapterQuizzes = Array.isArray(mod.quizzes) && mod.quizzes.length > 0
                            ? mod.quizzes
                            : (mod.quiz && (mod.quiz.id || mod.quiz.quizId) ? [mod.quiz] : []);
                          return chapterQuizzes.map((q, qIdx) => {
                            const quizKey = q.id || q.quizId || q.quiz_id || q.quizz_id;
                            const chId = mod.id || mod.chapterId || '';
                            return (
                              <Link
                                key={quizKey || qIdx}
                                to={`/quiz-room?quizId=${quizKey}&quiz_id=${quizKey}&quizz_id=${quizKey}&courseId=${courseId}${chId ? `&chapterId=${chId}` : ''}`}
                                className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl cursor-pointer transition-colors bg-amber-50/70 hover:bg-amber-100/80 border border-amber-200/90 text-[#0E1424] font-medium"
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  <span className="material-symbols-outlined text-sm shrink-0 text-amber-700">quiz</span>
                                  <span className="truncate">{q.title || `Bài kiểm tra trắc nghiệm`}</span>
                                  <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold border border-amber-300 shrink-0">
                                    QUIZ
                                  </span>
                                </span>
                                <span className="font-mono text-xs text-amber-900 shrink-0">
                                  {q.totalQuestions ? `${q.totalQuestions} câu` : ''} {q.durationMinutes ? `• ${q.durationMinutes}p` : ''}
                                </span>
                              </Link>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  );
                })
              ) : curriculumLoading ? (
                <div className="py-12 px-4 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1] flex flex-col items-center justify-center gap-2">
                  <span className="material-symbols-outlined animate-spin text-[#E5382E] text-2xl">progress_activity</span>
                  <span>Đang tải danh sách bài giảng...</span>
                </div>
              ) : (
                <div className="py-12 px-4 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                  Khóa học chưa có bài giảng nào được tải lên.
                </div>
              )}

              {/* Assessment Exam Link */}
              {(finalQuiz || quizOverviewData) ? (
                <div className="rounded-2xl border border-amber-300/80 bg-amber-50/40 p-5 text-center space-y-3 shadow-xs animate-pop-in">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto border border-amber-200">
                    <span className="material-symbols-outlined text-2xl">quiz</span>
                  </div>
                  <div className="font-bold text-sm text-[#0E1424]">
                    {quizOverviewData?.title || finalQuiz?.title || 'Bài Thi Trắc Nghiệm Khảo Thí'}
                  </div>
                  <p className="text-xs text-[#6E6E7A]">
                    {(quizOverviewData?.totalQuestions ?? finalQuiz?.totalQuestions) ? `${quizOverviewData?.totalQuestions ?? finalQuiz?.totalQuestions} câu hỏi • ` : ''}
                    {(quizOverviewData?.durationMinutes ?? finalQuiz?.durationMinutes) ? `${quizOverviewData?.durationMinutes ?? finalQuiz?.durationMinutes} phút • ` : ''}
                    Đạt chuẩn ≥ {quizOverviewData?.passingScorePercent ?? 80}% để nhận Chứng chỉ số cấp bởi BrainZone LMS.
                  </p>
                  {(() => {
                    const targetQuizId = quizOverviewData?.quizId || finalQuiz?.id || finalQuiz?.quizId;
                    return (
                      <Link
                        to={`/quiz-room?quizId=${targetQuizId}&quiz_id=${targetQuizId}&quizz_id=${targetQuizId}&courseId=${courseId}`}
                        className="tactile-btn inline-block px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-sm cursor-pointer"
                      >
                        Vào Phòng Thi Đánh Giá
                      </Link>
                    );
                  })()}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#ECECF1] bg-[#F8FAFC] p-5 text-center space-y-2">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-xl">assignment_late</span>
                  </div>
                  <div className="font-bold text-xs text-[#0E1424]">Chưa có bài thi trắc nghiệm</div>
                  <p className="text-[11px] text-[#6E6E7A]">Khóa học này hiện chưa có bài thi khảo thí nào được công bố.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Auto-Next 5-second Overlay */}
      {autoNextCountdown !== null && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[150] bg-[#0E1424] text-white px-6 py-4 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 animate-pop-in">
          <div className="w-11 h-11 rounded-full bg-[#E5382E] text-white flex items-center justify-center font-mono font-bold text-base shrink-0">
            {autoNextCountdown}
          </div>
          <div className="text-xs sm:text-sm space-y-0.5">
            <div className="font-bold text-sm">Đã hoàn thành bài học (≥ 90%)!</div>
            <div className="text-slate-300">Tự động chuyển sang bài tiếp theo sau vài giây nữa...</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoNextCountdown(null)}
              className="px-3.5 py-2 rounded-xl border border-slate-600 bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Hủy Bỏ
            </button>
            <button
              type="button"
              onClick={handleGoToNextLesson}
              className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs cursor-pointer shadow-md"
            >
              Chuyển Ngay
            </button>
          </div>
        </div>
      )}

      {/* Locked Lesson Warning Modal */}
      {lockedLessonModal.isOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-amber-300 shadow-2xl w-full max-w-md p-7 space-y-4 animate-pop-in text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
              <span className="material-symbols-outlined text-3xl">lock</span>
            </div>
            <div className="space-y-1">
              <span className="badge badge-amber font-mono text-[10px] font-bold px-2.5 py-1">CHẾ ĐỘ HỌC TUẦN TỰ</span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0E1424]">Nội Dung Này Đang Bị Khóa</h3>
              <p className="text-xs text-[#6E6E7A] leading-relaxed">
                Vui lòng hoàn thành các bài học trước đó (đạt ≥ 90% thời lượng xem) để tự động mở khóa nội dung <strong>{lockedLessonModal.title}</strong>.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setLockedLessonModal({ isOpen: false, title: '' })}
                className="tactile-btn w-full py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs cursor-pointer"
              >
                Quay Lại Học Tiếp Bài Hiện Tại
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stream Conflict Modal */}
      {streamConflictModal && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-rose-300 shadow-2xl w-full max-w-md p-7 space-y-4 animate-pop-in text-center">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto border border-rose-200">
              <span className="material-symbols-outlined text-3xl">cast_connected</span>
            </div>
            <div className="space-y-1">
              <div className="badge badge-red font-mono text-[10px] font-bold px-2 py-0.5">PHÁT HIỆN TRÙNG LẶP PHIÊN HỌC</div>
              <h3 className="text-base font-extrabold text-[#0E1424]">Phiên Phát Video Bị Tạm Dừng</h3>
              <p className="text-xs text-[#6E6E7A] leading-relaxed">
                Tài khoản của bạn vừa bắt đầu xem video trên một thiết bị hoặc trình duyệt khác. Hệ thống chỉ cho phép 1 luồng phát hoạt động đồng thời.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStreamConflictModal(false);
                  navigate('/student-dashboard');
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
              >
                Về Góc Học Tập
              </button>
              <button
                type="button"
                onClick={async () => {
                  const lid = currentLesson?.id;
                  if (lid && UUID_REGEX.test(String(lid))) {
                    try {
                      const sessionRes = await enrollmentService.createPlaybackSession(lid, { deviceId });
                      const sData = sessionRes?.data?.sessionId
                        ? sessionRes.data
                        : sessionRes?.sessionId
                        ? sessionRes
                        : null;
                      if (sData?.sessionId && UUID_REGEX.test(String(sData.sessionId))) {
                        playbackSessionIdRef.current = sData.sessionId;
                        setActivePlaybackSessionId(sData.sessionId);
                      }
                      const resumeSec = Math.max(
                        Math.floor(currentTimeRef.current || 0),
                        Math.floor(sData?.lastPositionSeconds || 0)
                      );
                      if (resumeSec > 0) {
                        setSeekState((prev) => ({ seconds: resumeSec, trigger: prev.trigger + 1 }));
                      }
                    } catch (err) {
                      console.warn('[LearnPlayer] reclaim playback session notice:', err?.message);
                      const fallbackSec = Math.floor(currentTimeRef.current || 0);
                      if (fallbackSec > 0) {
                        setSeekState((prev) => ({ seconds: fallbackSec, trigger: prev.trigger + 1 }));
                      }
                    }
                  }
                  setStreamConflictModal(false);
                }}
                className="tactile-btn flex-1 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs cursor-pointer"
              >
                Tiếp Tục Tại Đây
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course Completed 100% Modal */}
      {courseCompleteModal && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border-2 border-emerald-400 shadow-2xl w-full max-w-md p-7 space-y-4 animate-pop-in text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <span className="material-symbols-outlined text-4xl">workspace_premium</span>
            </div>
            <div className="space-y-1">
              <span className="badge badge-green font-mono text-[10px] font-bold px-2 py-0.5">HOÀN THÀNH 100%</span>
              <h2 className="text-lg font-extrabold text-[#0E1424]">Chúc Mừng Bạn Đã Tốt Nghiệp!</h2>
              <p className="text-xs text-[#6E6E7A] leading-relaxed">
                Bạn đã hoàn thành toàn bộ {allLessons.length} bài giảng và đạt điều kiện cấp chứng chỉ số Ed25519.
              </p>
            </div>
            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-xs font-mono text-emerald-950 text-left space-y-1">
              <div>Mã chứng nhận: <strong className="text-emerald-700">{earnedCertUuid || 'Đang cấp phát...'}</strong></div>
              <div>Trạng thái: <strong>CONFIRMED (Ed25519 Signed)</strong></div>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCourseCompleteModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
              >
                Ở Lại Phòng Học
              </button>
              <Link
                to={earnedCertUuid ? `/certificate-verify?cert=${encodeURIComponent(earnedCertUuid)}` : '/student-dashboard'}
                className="tactile-btn flex-1 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">verified</span>
                <span>Xem &amp; Tải Bằng</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
