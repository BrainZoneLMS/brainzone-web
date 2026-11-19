import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/learn-player.css';
import { useAuth, useCourses, useCommunity } from '../../hooks';
import communityService from '../../api/community-service';
import courseService from '../../api/course-service';
import enrollmentService from '../../api/enrollment-service';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import { getRoleRedirectPath, SYSTEM_ROLES } from '../../utils/roleRouting';

const INITIAL_QA_THREADS = [
  {
    id: 'qa-pinned',
    isPinned: true,
    author: 'TS. Nguyễn Hoàng Nam',
    authorRole: 'Chủ nhiệm bộ môn & Giảng viên',
    avatarBg: 'bg-[#E5382E]',
    avatarText: 'HN',
    time: '3 ngày trước',
    title: 'Lưu ý cốt lõi khi thiết kế giao tiếp Event-Driven trong Microservices',
    body: 'Khi chuyển đổi từ Monolith sang Microservices, tuyệt đối không dùng HTTP/REST đồng bộ cho chuỗi nghiệp vụ dài (Chained Calls) để tránh rủi ro Cascading Failure. Hãy ưu tiên Publish/Subscribe qua Apache Kafka kết hợp Transactional Outbox Pattern!',
    timestamp: '03:40',
    status: 'resolved',
    isMine: false,
    replies: [
      {
        id: 'rep-1',
        author: 'Lê Quốc Bảo (Bạn)',
        role: 'Học viên',
        time: '2 ngày trước',
        body: 'Thầy cho em hỏi khi một Microservice cần query dữ liệu kết hợp từ nhiều service khác thì nên áp dụng API Gateway Aggregation hay dựng mô hình CQRS Read Model ạ?'
      },
      {
        id: 'rep-2',
        author: 'TS. Nguyễn Hoàng Nam',
        role: 'Giảng viên',
        time: '1 ngày trước',
        body: 'Với các màn hình Dashboard phức tạp hoặc truy vấn tần suất cao, CQRS + Kafka Consumer cập nhật View DB chuyên biệt là giải pháp tối ưu nhất để giảm tải cho các core service em nhé!'
      }
    ]
  },
  {
    id: 'qa-1',
    isPinned: false,
    author: 'Lê Quốc Bảo (Bạn)',
    authorRole: 'Học viên',
    avatarBg: 'bg-emerald-600',
    avatarText: 'LB',
    time: '2 giờ trước',
    title: 'Nếu một Microservice bị sập thì làm sao đảm bảo không ảnh hưởng toàn hệ thống?',
    body: 'Trong kiến trúc Microservices phân tán, làm sao để cô lập sự cố (Fault Isolation) khi một downstream service bị timeout hoặc crash kéo dài?',
    timestamp: '07:12',
    status: 'resolved',
    isMine: true,
    replies: [
      {
        id: 'rep-3',
        author: 'TS. Nguyễn Hoàng Nam',
        role: 'Giảng viên',
        time: '1 giờ trước',
        body: 'Cần cấu hình Circuit Breaker (Resilience4j) với Fallback method, kết hợp Rate Limiting và Bulkhead Pattern tại API Gateway để ngắt mạch ngay khi tỷ lệ lỗi vượt ngưỡng cho phép!'
      }
    ]
  },
  {
    id: 'qa-2',
    isPinned: false,
    author: 'Trần Minh Đức',
    authorRole: 'Học viên',
    avatarBg: 'bg-blue-600',
    avatarText: 'MD',
    time: '5 giờ trước',
    title: 'Khi nào nên dùng gRPC thay thế hoàn toàn RESTful API trong Microservices?',
    body: 'gRPC hiệu năng cao nhờ HTTP/2 và Protobuf, vậy có nên chuyển toàn bộ inter-service communication sang gRPC thay cho REST không ạ?',
    timestamp: '14:20',
    status: 'unresolved',
    isMine: false,
    replies: []
  }
];

const INITIAL_NOTES = [
  { id: 'n-1', time: '04:15', seconds: 255, text: 'Saga Orchestration: Bắt buộc cung cấp Compensating Transaction khi có bước thất bại.' },
  { id: 'n-2', time: '07:12', seconds: 432, text: 'Debezium CDC: Bắt buộc kích hoạt cờ logical decoding pgoutput trên PostgreSQL.' }
];

export default function LearnPlayerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('courseId') || '11111111-1111-1111-1111-111111111111';

  const { isAuthenticated, roles, user } = useAuth();
  const isDemo = Boolean(user?.isDemo);
  const backHomePath = isAuthenticated ? getRoleRedirectPath(roles) : '/';

  // Dynamic Course & Curriculum State
  const [courseDetail, setCourseDetail] = useState(null);
  const [curriculumModules, setCurriculumModules] = useState([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);
  const [courseProgressPercent, setCourseProgressPercent] = useState(isDemo ? 65 : 0);
  const [unlockedLessonIds, setUnlockedLessonIds] = useState(isDemo ? new Set(['les-3-1', 'les-3-2']) : new Set());

  // Video & Playback State
  const [lessonMode, setLessonMode] = useState('video'); // 'video' | 'reading'
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(isDemo ? 432 : 0); // 07:12
  const duration = 1725; // 28:45
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showResumeBanner, setShowResumeBanner] = useState(true);
  const [videoError, setVideoError] = useState(false);

  // Lesson & Curriculum State
  const [currentLesson, setCurrentLesson] = useState({
    id: 'les-3-2',
    title: 'Bài 3.2: Kiến Trúc Microservices Phân Tán Chịu Tải Cao',
    type: 'video',
    duration: '28:45',
    readingContent: '',
    attachments: []
  });
  const [isSequentialMode, setIsSequentialMode] = useState(true);
  const [isLesson33Unlocked, setIsLesson33Unlocked] = useState(false);

  // Auto-next & Scenario Simulation State
  const [autoNextCountdown, setAutoNextCountdown] = useState(null);
  const [streamConflictModal, setStreamConflictModal] = useState(false);
  const [courseCompleteModal, setCourseCompleteModal] = useState(false);
  const [lockedLessonModal, setLockedLessonModal] = useState({ isOpen: false, title: '' });

  // Interactive Tabs State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'qa' | 'notes' | 'attachments'

  // Notes State
  const [notes, setNotes] = useState(isDemo ? INITIAL_NOTES : []);
  const [newNoteInput, setNewNoteInput] = useState('');

  // QA Forum State
  const [qaThreads, setQaThreads] = useState(isDemo ? INITIAL_QA_THREADS : []);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'mine' | 'resolved' | 'unresolved'
  const [newQuestionForm, setNewQuestionForm] = useState({ title: '', body: '', timestamp: '07:12' });
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyInput, setReplyInput] = useState('');

  // Format seconds to mm:ss
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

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

  // Auto next countdown effect & Complete Lesson (mục 5.1 POST /api/v1/lessons/{lessonId}/complete)
  useEffect(() => {
    if (autoNextCountdown === null) return;
    if (autoNextCountdown <= 0) {
      setAutoNextCountdown(null);

      // Gọi API hoàn thành bài học
      if (currentLesson?.id) {
        enrollmentService.completeLesson(currentLesson.id)
          .then((res) => {
            const data = res?.data || res;
            if (data?.isCourseCompleted) {
              setCourseCompleteModal(true);
            }
          })
          .catch((err) => console.warn('[completeLesson] fallback:', err.message));
      }

      setCurrentLesson({
        id: 'les-3-3',
        title: 'Bài 3.3: Event-Driven Microservices với Kafka',
        type: 'video',
        duration: '32:10'
      });
      setIsLesson33Unlocked(true);
      setCurrentTime(0);
      setIsPlaying(true);
      return;
    }
    const timer = setTimeout(() => {
      setAutoNextCountdown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoNextCountdown, currentLesson?.id]);

  // Heartbeat 10s & Single Active Stream Enforcement (mục 5.1 POST /api/v1/lessons/{id}/heartbeat)
  useEffect(() => {
    if (!isPlaying || lessonMode !== 'video' || !currentLesson?.id) return;
    const interval = setInterval(() => {
      enrollmentService.sendPlaybackHeartbeat(currentLesson.id, {
        currentPositionSeconds: Math.floor(currentTime),
        watchedIncrementSeconds: 10
      }).catch((err) => {
        // Nếu phát hiện phát đồng thời trên thiết bị khác (409 Conflict per BR-STREAM-01)
        if (err?.response?.status === 409 || err?.status === 409) {
          setIsPlaying(false);
          setStreamConflictModal(true);
        }
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [isPlaying, lessonMode, currentLesson?.id, currentTime]);

  // 1. Tải chi tiết khóa học & Đề cương từ Course Service (mục 5.1 GET /api/v1/courses/{id})
  useEffect(() => {
    let isMounted = true;
    setCurriculumLoading(true);

    courseService.getCourseById(courseId)
      .then((res) => {
        const data = res?.data || res;
        if (isMounted && data?.title) {
          setCourseDetail(data);
        }
      })
      .catch((err) => console.warn('[LearnPlayer] getCourseById fallback:', err.message));

    courseService.getCurriculum(courseId)
      .then((res) => {
        const data = res?.data || res;
        const modulesList = Array.isArray(data)
          ? data
          : data?.chapters || data?.modules || [];
        if (isMounted && modulesList.length > 0) {
          setCurriculumModules(modulesList);
          // Auto-select first lesson if URL does not specify
          const firstMod = modulesList[0];
          const firstLes = firstMod?.lessons?.[0];
          if (firstLes && !searchParams.get('lessonId')) {
            setCurrentLesson({
              id: firstLes.id,
              title: firstLes.title,
              type: firstLes.lessonType?.toLowerCase() === 'reading' ? 'reading' : 'video',
              duration: firstLes.durationSeconds ? formatTime(firstLes.durationSeconds) : '25:00',
              readingContent: firstLes.readingContent || firstLes.content || '',
              attachments: firstLes.attachments || []
            });
            if (firstLes.lessonType?.toLowerCase() === 'reading') {
              setLessonMode('reading');
            }
          }
        }
      })
      .catch((err) => console.warn('[LearnPlayer] getCurriculum fallback:', err.message))
      .finally(() => {
        if (isMounted) setCurriculumLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [courseId, searchParams]);

  // 2. Tải tiến độ học tập toàn diện từ Enrollment Service (mục 5.1 GET /api/v1/courses/{id}/progress)
  useEffect(() => {
    enrollmentService.getCourseProgress(courseId)
      .then((res) => {
        const data = res?.data || res;
        if (data?.isSequential !== undefined) {
          setIsSequentialMode(data.isSequential);
        }
        if (data?.progressPercent !== undefined) {
          setCourseProgressPercent(data.progressPercent);
        }
        if (Array.isArray(data?.lessons)) {
          const unlocked = new Set();
          data.lessons.forEach((l) => {
            if (l.status === 'COMPLETED' || l.status === 'IN_PROGRESS' || !data.isSequential) {
              unlocked.add(l.lessonId);
            }
          });
          if (unlocked.size > 0) {
            setUnlockedLessonIds(unlocked);
          }
        }
      })
      .catch((err) => console.warn('[getCourseProgress] fallback:', err.message));
  }, [courseId]);

  // 3. Quản lý ghi chú cá nhân (Đồng bộ với localStorage)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`brainzone_notes_${courseId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotes(parsed);
        }
      }
    } catch {
      // Fallback nếu storage lỗi
    }
  }, [courseId]);

  // Handle note addition
  const handleAddNote = (textToAdd) => {
    const noteText = textToAdd || newNoteInput || `Ghi chú tại mốc ${formatTime(currentTime)}`;
    const newNote = {
      id: `n-${Date.now()}`,
      time: formatTime(currentTime),
      seconds: currentTime,
      text: noteText,
      courseId,
      courseTitle: courseDetail?.title || 'Thiết Kế Kiến Trúc Microservices',
      lessonTitle: currentLesson?.title || 'Bài học'
    };
    setNotes((prev) => {
      const updated = [newNote, ...prev];
      try {
        localStorage.setItem(`brainzone_notes_${courseId}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setNewNoteInput('');
    if (typeof window.showToast === 'function') {
      window.showToast('Ghi chú thành công', `Đã lưu ghi chú tại mốc ${formatTime(currentTime)}`, 'success');
    }
  };

  // Tải danh sách câu hỏi Q&A từ Community Service (mục 5.1 GET /api/v1/lessons/{id}/qa/threads)
  useEffect(() => {
    let isMounted = true;
    if (currentLesson?.id) {
      communityService.getLessonQaThreads(currentLesson.id)
        .then((res) => {
          const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
          if (isMounted) {
            if (Array.isArray(list)) {
              if (list.length > 0) {
                const mapped = list.map((t) => ({
                  id: t.id || t.threadId,
                  isPinned: Boolean(t.isPinned),
                  author: t.authorName || t.studentName || 'Học viên',
                  authorRole: t.authorRole || 'Học viên',
                  avatarBg: 'bg-[#E5382E]',
                  avatarText: (t.authorName || 'HV').slice(0, 2).toUpperCase(),
                  time: t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                  title: t.title || 'Câu hỏi thảo luận',
                  body: t.content || '',
                  timestamp: t.videoTimestampSeconds ? formatTime(t.videoTimestampSeconds) : '00:00',
                  status: t.isResolved ? 'resolved' : 'unresolved',
                  isMine: user?.userId ? t.studentId === user.userId : false,
                  replies: (t.answers || []).map((a) => ({
                    id: a.id || a.answerId,
                    author: a.authorName || 'Người phản hồi',
                    role: a.authorRole || 'Thành viên',
                    time: a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                    body: a.content || ''
                  }))
                }));
                setQaThreads(mapped);
              } else if (!isDemo) {
                setQaThreads([]);
              }
            }
          }
        })
        .catch((err) => {
          console.warn(`[LearnPlayer] getLessonQaThreads(${currentLesson.id}) fallback:`, err.message);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [currentLesson?.id, user]);

  // Handle QA Submit (mục 5.1 POST /api/v1/lessons/{lessonId}/qa/threads)
  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestionForm.title.trim() || !newQuestionForm.body.trim()) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu thông tin', 'Vui lòng nhập đầy đủ tiêu đề và nội dung câu hỏi.', 'warning');
      }
      return;
    }

    const lessonId = currentLesson?.id || '00000000-0000-0000-0000-000000000000';
    try {
      const res = await communityService.createQaThread(lessonId, {
        title: newQuestionForm.title.trim(),
        content: newQuestionForm.body.trim(),
        videoTimestampSeconds: Math.floor(currentTime)
      });
      const created = res?.data || res;
      const newThread = {
        id: created?.id || `qa-${Date.now()}`,
        isPinned: false,
        author: user?.fullName || 'Bạn',
        authorRole: 'Học viên',
        avatarBg: 'bg-[#E5382E]',
        avatarText: (user?.fullName || 'HV').slice(0, 2).toUpperCase(),
        time: 'Vừa xong',
        title: newQuestionForm.title,
        body: newQuestionForm.body,
        timestamp: newQuestionForm.timestamp || formatTime(currentTime),
        status: 'unresolved',
        isMine: true,
        replies: []
      };
      setQaThreads(prev => [newThread, ...prev]);
      if (typeof window.showToast === 'function') {
        window.showToast('Đã đăng thảo luận', 'Câu hỏi của bạn đã được gửi lên diễn đàn bài giảng.', 'success');
      }
    } catch (err) {
      console.warn('[handleAskQuestion] Fallback local insertion:', err.message);
      const newThread = {
        id: `qa-${Date.now()}`,
        isPinned: false,
        author: user?.fullName || 'Bạn',
        authorRole: 'Học viên',
        avatarBg: 'bg-[#E5382E]',
        avatarText: (user?.fullName || 'HV').slice(0, 2).toUpperCase(),
        time: 'Vừa xong',
        title: newQuestionForm.title,
        body: newQuestionForm.body,
        timestamp: newQuestionForm.timestamp || formatTime(currentTime),
        status: 'unresolved',
        isMine: true,
        replies: []
      };
      setQaThreads(prev => [newThread, ...prev]);
      if (typeof window.showToast === 'function') {
        window.showToast('Đã đăng thảo luận', 'Câu hỏi đã được lưu tạm.', 'info');
      }
    }
    setNewQuestionForm({ title: '', body: '', timestamp: formatTime(currentTime) });
  };

  // Handle Reply Submit (mục 5.1 POST /api/v1/qa/threads/{threadId}/answers)
  const handleReplySubmit = async (threadId) => {
    if (!replyInput.trim()) return;
    try {
      const res = await communityService.addQaAnswer(threadId, {
        content: replyInput.trim()
      });
      const created = res?.data || res;
      const newRep = {
        id: created?.id || `rep-${Date.now()}`,
        author: user?.fullName || 'Bạn',
        role: 'Học viên',
        time: 'Vừa xong',
        body: replyInput
      };
      setQaThreads(prev => prev.map(t => t.id === threadId ? {
        ...t,
        replies: [...t.replies, newRep]
      } : t));
    } catch (err) {
      console.warn('[handleReplySubmit] Fallback local insertion:', err.message);
      const newRep = {
        id: `rep-${Date.now()}`,
        author: user?.fullName || 'Bạn',
        role: 'Học viên',
        time: 'Vừa xong',
        body: replyInput
      };
      setQaThreads(prev => prev.map(t => t.id === threadId ? {
        ...t,
        replies: [...t.replies, newRep]
      } : t));
    }
    setReplyInput('');
    setActiveReplyId(null);
  };

  // Handle Delete QA (mục 5.1 DELETE /api/v1/qa/threads/{threadId})
  const handleDeleteQa = async (id) => {
    try {
      await communityService.deleteQaThread(id);
    } catch (err) {
      console.warn('[handleDeleteQa] Fallback local removal:', err.message);
    }
    setQaThreads(prev => prev.filter(t => t.id !== id));
    if (typeof window.showToast === 'function') {
      window.showToast('Đã xóa', 'Thảo luận đã được gỡ bỏ.', 'info');
    }
  };

  // Handle Resolve QA (mục 5.1 PATCH /api/v1/qa/threads/{threadId}/resolve)
  const handleResolveQa = async (threadId) => {
    try {
      await communityService.resolveQaThread(threadId, { isResolved: true });
    } catch (err) {
      console.warn('[handleResolveQa] Fallback:', err.message);
    }
    setQaThreads(prev => prev.map(t => t.id === threadId ? { ...t, status: 'resolved' } : t));
    if (typeof window.showToast === 'function') {
      window.showToast('Đã giải quyết', 'Chủ đề thảo luận đã được đánh dấu hoàn tất.', 'success');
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

  const handleLessonClick = async (title, type, isLocked, lessonId, readingContent = '', attachments = []) => {
    if (isLocked) {
      setLockedLessonModal({ isOpen: true, title });
      return;
    }
    const targetId = lessonId || `les-${Date.now()}`;
    setCurrentLesson({
      id: targetId,
      title,
      type: type || 'video',
      duration: '25:00',
      readingContent: readingContent || '',
      attachments: attachments || []
    });
    setLessonMode(type || 'video');
    setCurrentTime(0);
    setIsPlaying(type === 'video');

    // Khởi tạo phiên phát video & kiểm tra xung đột đa thiết bị (mục 5.1 POST /api/v1/lessons/{id}/playback-session)
    if (type === 'video' && targetId) {
      try {
        const res = await enrollmentService.createPlaybackSession(targetId);
        const data = res?.data || res;
        if (data?.lastPositionSeconds) {
          setCurrentTime(data.lastPositionSeconds);
        }
      } catch (err) {
        if (err?.response?.status === 409 || err?.status === 409) {
          setIsPlaying(false);
          setStreamConflictModal(true);
        }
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
              to="/course-detail"
              className="tactile-btn w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title="Trở lại trang khóa học"
            >
              <span className="material-symbols-outlined text-2xl text-[#17171C]">arrow_back</span>
            </Link>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm text-[#6E6E7A] uppercase font-mono font-medium tracking-wider truncate">
                {courseDetail?.title || 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao'}
              </div>
              <div className="text-sm sm:text-base lg:text-lg font-extrabold text-[#0E1424] truncate flex items-center gap-2.5 mt-0.5">
                <span>{currentLesson.title}</span>
                <span className="badge badge-red font-mono text-[10px] sm:text-xs px-2.5 py-0.5 shrink-0">
                  {lessonMode === 'video' ? 'VIDEO VOD' : 'BÀI ĐỌC READING'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-3 text-xs sm:text-sm font-mono">
              <span className="text-[#6E6E7A]">Tiến độ khóa học:</span>
              <div className="w-32 lg:w-44 h-2.5 rounded-full bg-slate-100 border border-[#ECECF1] overflow-hidden">
                <div
                  className="h-full bg-[#E5382E] rounded-full transition-all duration-500"
                  style={{ width: `${courseProgressPercent}%` }}
                ></div>
              </div>
              <span className="text-[#E5382E] font-bold text-sm sm:text-base">{courseProgressPercent}%</span>
            </div>

            <NotificationCenter
              variant="default"
              buttonClassName="tactile-btn relative w-11 h-11 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center"
              iconClassName="text-2xl text-[#6E6E7A]"
              badgeSizeClassName="min-w-[20px] h-[20px] text-[11px]"
            />

            <RoleSwitcher
              currentRole={SYSTEM_ROLES.STUDENT}
              buttonLabel="Học viên"
              buttonClassName="tactile-btn flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] transition-colors cursor-pointer"
            />

            <Link
              to={backHomePath}
              className="tactile-btn px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md transition-all"
            >
              Rời Studio
            </Link>
          </div>
        </div>
      </header>

      {/* Simulator Toolbar */}
      <div className="bg-[#F6F8FB] border-b border-[#ECECF1] py-3.5 sm:py-4 text-sm text-[#6E6E7A]">
        <div className="wrap flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E]">tune</span>
            <span className="font-bold text-[#0E1424] text-sm sm:text-base">Kiểm thử kịch bản học tập:</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs sm:text-sm flex-wrap">
            <button
              type="button"
              onClick={() => setLessonMode(prev => prev === 'video' ? 'reading' : 'video')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#17171C] border border-[#ECECF1] font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
            >
              <span className="material-symbols-outlined text-base text-[#6E6E7A]">
                {lessonMode === 'video' ? 'article' : 'play_circle'}
              </span>
              <span>{lessonMode === 'video' ? 'Chuyển sang Bài Đọc (Reading)' : 'Chuyển sang Video VOD'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSequentialMode(prev => !prev)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#17171C] border border-[#ECECF1] font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
            >
              <span className="material-symbols-outlined text-base text-[#6E6E7A]">
                {isSequentialMode ? 'lock' : 'lock_open'}
              </span>
              <span>{isSequentialMode ? 'Chế độ: Học Tuần Tự (Sequential)' : 'Chế độ: Tự Do (Flexible)'}</span>
            </button>

            <span className="text-slate-300 hidden sm:inline">|</span>

            <button
              type="button"
              onClick={() => setAutoNextCountdown(5)}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-lg">check_circle</span>
              <span>Đạt ≥ 90% (Auto-next 5s)</span>
            </button>

            <button
              type="button"
              onClick={() => setStreamConflictModal(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-lg">devices</span>
              <span>Phát 2 thiết bị</span>
            </button>

            <button
              type="button"
              onClick={() => setCourseCompleteModal(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-lg">workspace_premium</span>
              <span>Hoàn Thành 100%</span>
            </button>
          </div>
        </div>
      </div>

      {/* Resume Playback Banner */}
      {showResumeBanner && (
        <div className="bg-blue-50 text-blue-950 border-b border-blue-200 py-3.5 sm:py-4 text-sm sm:text-base transition-all">
          <div className="wrap flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-xl sm:text-2xl text-blue-600">history</span>
              <span className="font-medium text-blue-900">
                Hệ thống đồng bộ: Bạn đã xem đến mốc <strong className="font-mono text-[#E5382E] font-bold text-base sm:text-lg">07:12</strong> trong lần học gần nhất.
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(432);
                  setIsPlaying(true);
                  setShowResumeBanner(false);
                }}
                className="tactile-btn px-5 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-sm hover:bg-[#CC2E25] cursor-pointer shadow-sm"
              >
                ▶ Tiếp tục từ 07:12
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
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

      {/* Main Workspace */}
      <main className="flex-1 wrap py-8 lg:py-10 flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        {/* Left Column: Player & Tabs */}
        <div className="w-full lg:w-8/12 xl:w-8/12 space-y-7 min-w-0">
          {lessonMode === 'video' ? (
            /* Mode Video */
            <div className="relative aspect-video rounded-2xl lg:rounded-3xl overflow-hidden bg-[#0A0E17] shadow-2xl border border-slate-800 group">
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png"
                alt="Kiến Trúc Microservices Chịu Tải Cao"
                className="absolute inset-0 w-full h-full object-cover opacity-35 filter brightness-75 select-none pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E17] via-[#0A0E17]/60 to-transparent"></div>

              {/* Video Play Overlay */}
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center select-none">
                <div className="space-y-4">
                  <div
                    onClick={handleTogglePlay}
                    className="w-24 h-24 rounded-3xl bg-white/15 hover:bg-[#E5382E] text-white flex items-center justify-center mx-auto border-2 border-white/25 shadow-2xl backdrop-blur-md cursor-pointer transition-all transform hover:scale-110"
                  >
                    <span className="material-symbols-outlined text-5xl">
                      {isPlaying ? 'pause' : 'play_arrow'}
                    </span>
                  </div>
                  <div className="text-white text-lg sm:text-xl lg:text-2xl font-black font-mono tracking-wider drop-shadow-md">
                    MICROSERVICES CORE ARCHITECTURE • 1080p 60FPS
                  </div>
                  <div className="text-xs sm:text-sm text-slate-300 font-mono flex items-center justify-center gap-3">
                    <span className="badge badge-red font-mono font-bold text-xs px-2.5 py-1">HLS STREAM</span>
                    <span>Phiên mã hóa: HLS_4500K_ENC_AES128 • Buffer: 12.4s</span>
                  </div>
                </div>
              </div>

              {/* Video Error Overlay */}
              {videoError && (
                <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-6 text-center z-20">
                  <div className="space-y-4 max-w-md">
                    <span className="material-symbols-outlined text-5xl text-rose-500">wifi_off</span>
                    <div className="text-white font-bold text-lg sm:text-xl">Sự cố đường truyền video (Timeout)</div>
                    <p className="text-sm text-slate-300 leading-relaxed">Không thể kết nối máy chủ CDN.</p>
                    <button
                      type="button"
                      onClick={() => setVideoError(false)}
                      className="tactile-btn px-6 py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm shadow-md cursor-pointer"
                    >
                      Tải Lại Video Ngay
                    </button>
                  </div>
                </div>
              )}

              {/* Video HUD Controls */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-5 sm:p-7 space-y-3.5 z-10">
                {/* Progress bar */}
                <div
                  onClick={handleScrubberClick}
                  className="relative w-full h-2.5 hover:h-3.5 bg-white/30 rounded-full cursor-pointer overflow-hidden transition-all"
                >
                  <div
                    className="h-full bg-[#E5382E] rounded-full transition-all duration-200"
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-white text-sm sm:text-base">
                  <div className="flex items-center gap-3.5 sm:gap-5">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="p-1 hover:text-[#E5382E] transition-colors cursor-pointer"
                      title={isPlaying ? 'Dừng' : 'Phát'}
                    >
                      <span className="material-symbols-outlined text-3xl sm:text-4xl">
                        {isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <div className="font-mono text-xs sm:text-sm text-slate-300">
                      <span className="text-white font-bold text-sm sm:text-base">{formatTime(currentTime)}</span> / {formatTime(duration)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={handleChangeSpeed}
                      className="font-mono px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                    >
                      {playbackSpeed.toFixed(2).replace(/\.00$/, '.0')}x
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddNote()}
                      className="px-4 py-2 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">bookmark_add</span>
                      <span>Ghi chú mốc {formatTime(currentTime)}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Mode Reading */
            <div className="bg-white rounded-2xl lg:rounded-3xl border border-[#ECECF1] p-6 sm:p-8 shadow-xs space-y-6 animate-pop-in">
              <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1]">
                <div className="flex items-center gap-2.5 text-blue-600">
                  <span className="material-symbols-outlined text-2xl sm:text-3xl">article</span>
                  <span className="badge badge-blue font-mono text-xs font-bold px-3 py-1.5">TÀI LIỆU HƯỚNG DẪN KỸ THUẬT</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window.showToast === 'function') {
                      window.showToast('Hoàn thành bài đọc', 'Đã lưu tiến độ hoàn thành bài viết!', 'success');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  <span>Đánh dấu đã đọc</span>
                </button>
              </div>

              <div className="prose max-w-none text-base sm:text-lg text-[#3F3F49] space-y-5 leading-relaxed">
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1424]">
                  Kiến Trúc Microservices: Phân Rã Dịch Vụ &amp; Quản Trị Hệ Thống Phân Tán
                </h2>
                <p>
                  Khi chuyển đổi hệ sinh thái từ nguyên khối (Monolithic) sang kiến trúc <strong>Microservices</strong>, mục tiêu tối thượng là tối ưu hóa tốc độ phân phối tính năng độc lập, đồng thời giới hạn bán kính chịu ảnh hưởng (Blast Radius).
                </p>
                <div className="p-4 rounded-2xl bg-[#0E1424] text-slate-200 font-mono text-xs sm:text-sm overflow-x-auto">
                  <p className="text-emerald-400">// Database-per-service isolation boundary</p>
                  <p>Datasource paymentDS = createHikariDataSource("jdbc:postgresql://db-payment:5432/payment");</p>
                  <p>Datasource orderDS = createHikariDataSource("jdbc:postgresql://db-order:5432/order");</p>
                </div>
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
                onClick={() => setActiveTab('qa')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'qa' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Hỏi đáp Q&amp;A ({qaThreads.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'notes' ? 'bg-[#E5382E] text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-50'
                }`}
              >
                Ghi chú ({notes.length})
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
                  Bài học này đi sâu vào cách thiết kế giao tiếp giữa các Microservices độc lập, sự khác nhau giữa Saga Orchestration và Saga Choreography, và ứng dụng Outbox Pattern để bảo đảm gửi event tin cậy.
                </p>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                  <div className="font-bold text-[#0E1424]">Yêu cầu cần đạt sau bài học:</div>
                  <ul className="list-disc pl-5 space-y-1 text-[#555562]">
                    <li>Hiểu rõ vì sao 2-Phase Commit (2PC) không thể mở rộng ở quy mô lớn.</li>
                    <li>Triển khai thành công Saga Coordinator với máy trạng thái bền vững.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* TAB 2: QA FORUM */}
            {activeTab === 'qa' && (
              <div className="space-y-6">
                {/* Ask Form */}
                <form onSubmit={handleAskQuestion} className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] space-y-3">
                  <div className="font-bold text-sm text-[#0E1424]">Đặt câu hỏi mới cho bài giảng</div>
                  <input
                    type="text"
                    value={newQuestionForm.title}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Tiêu đề câu hỏi ngắn gọn..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECECF1] bg-white text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <textarea
                    rows="3"
                    value={newQuestionForm.body}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, body: e.target.value }))}
                    placeholder="Mô tả chi tiết thắc mắc của bạn..."
                    className="w-full p-3.5 rounded-xl border border-[#ECECF1] bg-white text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#6E6E7A] font-mono">Gắn mốc bài giảng: {formatTime(currentTime)}</span>
                    <button
                      type="submit"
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
                    <div key={thread.id} className="p-4 sm:p-5 rounded-2xl border border-[#ECECF1] bg-white space-y-3 shadow-2xs">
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
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    placeholder={`Nhập ghi chú tại mốc ${formatTime(currentTime)}...`}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm text-[#0E1424] focus:outline-none focus:border-[#E5382E]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddNote()}
                    className="tactile-btn px-4 py-2 rounded-xl bg-[#E5382E] text-white font-bold text-xs sm:text-sm cursor-pointer shadow-xs"
                  >
                    Lưu Ghi Chú
                  </button>
                </div>

                <div className="space-y-3">
                  {notes.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                      Bạn chưa tạo ghi chú nào cho bài học này. Nhập nội dung bên trên để lưu ghi chú cá nhân!
                    </div>
                  ) : (
                    notes.map(note => (
                      <div key={note.id} className="p-3.5 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] flex items-start justify-between gap-3 text-xs sm:text-sm">
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentTime(note.seconds);
                              setIsPlaying(true);
                            }}
                            className="font-mono font-bold text-[#E5382E] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">play_circle</span>
                            <span>{note.time}</span>
                          </button>
                          <p className="text-[#3F3F49]">{note.text}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNotes(prev => prev.filter(n => n.id !== note.id))}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: ATTACHMENTS */}
            {activeTab === 'attachments' && (
              <div className="space-y-3 text-xs sm:text-sm">
                {[
                  { name: 'Slide_Microservices_Architecture_Ch3.pdf', size: '14.8 MB' },
                  { name: 'CheatSheet_Distributed_Transactions.pdf', size: '2.4 MB' },
                  { name: 'Docker_Compose_Kafka_Cluster.yml', size: '48 KB' }
                ].map((att, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[#E5382E] text-xl">attach_file</span>
                      <div>
                        <div className="font-bold text-[#0E1424]">{att.name}</div>
                        <div className="text-slate-500 text-xs">{att.size}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window.showToast === 'function') {
                          window.showToast('Tải tài liệu', `Đang tải ${att.name}...`, 'success');
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 font-bold text-xs cursor-pointer shadow-xs"
                    >
                      Tải về
                    </button>
                  </div>
                ))}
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
                  const modCompletedCount = modLessons.filter((l) => l.status === 'COMPLETED').length;
                  const modPercent = modLessons.length > 0 ? Math.round((modCompletedCount / modLessons.length) * 100) : 0;
                  const hasActiveLesson = modLessons.some((l) => l.id === currentLesson.id);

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
                      <div className="font-extrabold text-sm sm:text-base text-[#0E1424] flex items-center justify-between">
                        <span>{mod.title || `Chương ${mIdx + 1}`}</span>
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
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
                        {modLessons.map((les) => {
                          const isActive = les.id === currentLesson.id;
                          const isLocked = isSequentialMode && !unlockedLessonIds.has(les.id) && !isActive && les.status !== 'COMPLETED';
                          const isCompleted = les.status === 'COMPLETED';

                          return (
                            <div
                              key={les.id}
                              onClick={() =>
                                handleLessonClick(
                                  les.title,
                                  les.lessonType?.toLowerCase() === 'reading' ? 'reading' : 'video',
                                  isLocked,
                                  les.id,
                                  les.readingContent || les.content,
                                  les.attachments
                                )
                              }
                              className={`flex items-center justify-between gap-2 py-2 px-3 rounded-xl cursor-pointer transition-colors ${
                                isActive
                                  ? 'bg-white rounded-xl border border-[#FBD8D6] font-bold text-[#E5382E] shadow-xs'
                                  : isLocked
                                  ? 'text-[#6E6E7A] opacity-60 hover:opacity-100'
                                  : 'hover:text-[#E5382E]'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className={`material-symbols-outlined text-sm ${
                                    isActive
                                      ? 'text-[#E5382E]'
                                      : isCompleted
                                      ? 'text-emerald-600'
                                      : isLocked
                                      ? 'text-slate-400'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {isActive ? 'play_arrow' : isCompleted ? 'check_circle' : isLocked ? 'lock' : 'play_circle'}
                                </span>
                                <span className="truncate">{les.title}</span>
                              </span>
                              <span className="font-mono text-xs text-slate-400 shrink-0">
                                {les.durationSeconds ? formatTime(les.durationSeconds) : '20:00'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              ) : isDemo ? (
                <>
                  {/* Module 1 */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 sm:p-5 space-y-3">
                    <div className="font-extrabold text-sm sm:text-base text-emerald-900 flex items-center justify-between">
                      <span>Module 1: Phân Rã Domain DDD</span>
                      <span className="text-emerald-600 font-mono font-bold">100%</span>
                    </div>
                    <div className="space-y-2 text-[#3F3F49] pl-3 border-l-2 border-emerald-400 font-medium text-xs sm:text-sm">
                      <div
                        onClick={() => handleLessonClick('1.1 Bounded Contexts', 'video', false)}
                        className="flex items-center justify-between gap-2 py-1 hover:text-[#0E1424] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                          <span className="truncate">1.1 Bounded Contexts</span>
                        </span>
                        <span className="font-mono text-slate-400">15:00</span>
                      </div>
                      <div
                        onClick={() => handleLessonClick('1.2 Aggregate Roots', 'video', false)}
                        className="flex items-center justify-between gap-2 py-1 hover:text-[#0E1424] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                          <span className="truncate">1.2 Aggregate Roots</span>
                        </span>
                        <span className="font-mono text-slate-400">22:00</span>
                      </div>
                    </div>
                  </div>

                  {/* Module 3: Active */}
                  <div className="rounded-2xl border-2 border-[#E5382E] bg-[#FDECEB]/30 p-4 sm:p-5 space-y-3">
                    <div className="font-extrabold text-sm sm:text-base text-[#0E1424] flex items-center justify-between">
                      <span>Module 3: Kiến Trúc Microservices</span>
                      <span className="badge badge-red font-mono text-[10px] font-bold px-2 py-0.5">ĐANG HỌC</span>
                    </div>
                    <div className="space-y-2 text-[#17171C] pl-3 border-l-2 border-[#E5382E] text-xs sm:text-sm">
                      <div
                        onClick={() => handleLessonClick('3.1 Database-per-Service', 'video', false)}
                        className="flex items-center justify-between gap-2 py-1 hover:text-[#E5382E] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="material-symbols-outlined text-emerald-600 text-sm">check_circle</span>
                          <span className="truncate">3.1 Database-per-Service</span>
                        </span>
                        <span className="font-mono text-slate-400">18:30</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 py-2 px-3 bg-white rounded-xl border border-[#FBD8D6] font-bold text-[#E5382E] shadow-xs">
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="material-symbols-outlined text-[#E5382E] text-sm">play_arrow</span>
                          <span className="truncate">3.2 Kiến Trúc Microservices</span>
                        </span>
                        <span className="font-mono text-xs">{formatTime(duration)}</span>
                      </div>
                      <div
                        onClick={() => handleLessonClick('3.3 Event-Driven Microservices với Kafka', 'video', isSequentialMode && !isLesson33Unlocked)}
                        className="flex items-center justify-between gap-2 py-1 text-[#6E6E7A] hover:text-[#0E1424] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="material-symbols-outlined text-slate-400 text-sm">
                            {isSequentialMode && !isLesson33Unlocked ? 'lock' : 'play_circle'}
                          </span>
                          <span className="truncate">3.3 Event-Driven Kafka</span>
                        </span>
                        <span className="font-mono text-slate-400">32:10</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 px-4 text-center text-xs text-[#6E6E7A] bg-slate-50/50 rounded-2xl border border-dashed border-[#ECECF1]">
                  Khóa học chưa có bài giảng nào được tải lên.
                </div>
              )}

              {/* Assessment Exam Link */}
              <div className="rounded-2xl border border-dashed border-[#E5382E] bg-white p-5 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-2xl">quiz</span>
                </div>
                <div className="font-bold text-sm text-[#0E1424]">Bài Thi Trắc Nghiệm Cuối Khóa</div>
                <p className="text-xs text-[#6E6E7A]">Đạt 80% để nhận Chứng chỉ số Ed25519 cấp bởi BrainZone LMS.</p>
                <Link
                  to="/quiz-room"
                  className="tactile-btn inline-block px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-sm cursor-pointer"
                >
                  Vào Phòng Thi Đánh Giá
                </Link>
              </div>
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
            <div className="text-slate-300">Tự động chuyển sang bài 3.3 sau vài giây nữa...</div>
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
              onClick={() => {
                setAutoNextCountdown(null);
                setCurrentLesson({
                  id: 'les-3-3',
                  title: 'Bài 3.3: Event-Driven Microservices với Kafka',
                  type: 'video',
                  duration: '32:10'
                });
                setIsLesson33Unlocked(true);
              }}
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
                Vui lòng hoàn thành bài 3.2 (đạt ≥ 90% thời lượng xem) để tự động mở khóa nội dung <strong>{lockedLessonModal.title}</strong>.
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
                Tài khoản của bạn vừa bắt đầu xem video trên một thiết bị khác (IP: 14.232.88.19 • Safari macOS). Hệ thống chỉ cho phép 1 luồng phát hoạt động đồng thời.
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
                onClick={() => setStreamConflictModal(false)}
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
                Bạn đã hoàn thành toàn bộ 24 bài giảng và đạt điều kiện cấp chứng chỉ số Ed25519.
              </p>
            </div>
            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-xs font-mono text-emerald-950 text-left space-y-1">
              <div>Mã chứng nhận: <strong className="text-emerald-700">LMS-CERT-2026-8821</strong></div>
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
                to="/certificate-verify?cert=LMS-CERT-2026-8821"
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
