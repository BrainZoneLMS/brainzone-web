import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/instructor-studio.css';
import { useAuth, useCourses } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import { resolveAvatarUrl } from '../../api/auth-service';
import courseService from '../../api/course-service';
import communityService from '../../api/community-service';
import assessmentService from '../../api/assessment-service';
import ProfileModal from '../../components/common/ProfileModal';
import NotificationCenter from '../../components/common/NotificationCenter';
import RoleSwitcher from '../../components/common/RoleSwitcher';
import QuestionCsvUploadModal from '../../components/instructor/QuestionCsvUploadModal';
import {
  extractRolesFromToken,
  getRoleRedirectPath,
  hasRequiredRole,
  SYSTEM_ROLES,
} from '../../utils/roleRouting';

// Subcomponents & Tabs
import InstructorHomeTab from '../../components/instructor/tabs/InstructorHomeTab';
import InstructorCurriculumTab from '../../components/instructor/tabs/InstructorCurriculumTab';
import InstructorMediaTab from '../../components/instructor/tabs/InstructorMediaTab';
import InstructorQuizBankTab from '../../components/instructor/tabs/InstructorQuizBankTab';
import InstructorQaTab from '../../components/instructor/tabs/InstructorQaTab';
import InstructorAnnouncementsTab from '../../components/instructor/tabs/InstructorAnnouncementsTab';
import InstructorAnalyticsTab from '../../components/instructor/tabs/InstructorAnalyticsTab';

// Modals
import AllCoursesModal from '../../components/instructor/modals/AllCoursesModal';
import NewCourseModal from '../../components/instructor/modals/NewCourseModal';
import AddModuleModal from '../../components/instructor/modals/AddModuleModal';
import AddLessonModal from '../../components/instructor/modals/AddLessonModal';
import QuestionModal from '../../components/instructor/modals/QuestionModal';
import AssignQuestionsModal from '../../components/instructor/modals/AssignQuestionsModal';
import QuizScoreModal from '../../components/instructor/modals/QuizScoreModal';
import AnnouncementModal from '../../components/instructor/modals/AnnouncementModal';
import SubmitReviewModal from '../../components/instructor/modals/SubmitReviewModal';
import ChangeLogModal from '../../components/instructor/modals/ChangeLogModal';
import ConfirmModal from '../../components/instructor/modals/ConfirmModal';

// Mock Data
import {
  INITIAL_INSTRUCTOR_COURSES,
  INITIAL_COURSE_DATA,
  INITIAL_QUESTION_BANK,
  INITIAL_QA_THREADS,
  INITIAL_QA_ITEMS,
  INITIAL_ANNOUNCEMENTS
} from '../../components/instructor/instructorMockData';

export default function InstructorStudioPage() {
  const navigate = useNavigate();
  const { user, fetchMe, logout } = useAuth();
  const { courses } = useCourses();

  // Bắt buộc xác thực & Phân quyền ROLE_INSTRUCTOR
  const hasFetchedRef = useRef(false);
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      if (window.showToast) {
        window.showToast('Yêu cầu xác thực', 'Vui lòng đăng nhập bằng tài khoản Giảng viên để truy cập Studio.', 'warning');
      }
      navigate('/login', { replace: true });
      return;
    }
    const currentRoles = extractRolesFromToken(token, user || tokenStorage.getCurrentUser());
    if (currentRoles.length > 0 && !hasRequiredRole(currentRoles, [SYSTEM_ROLES.INSTRUCTOR])) {
      if (window.showToast) {
        window.showToast('Từ chối quyền hạn', 'Tài khoản của bạn không có vai trò Giảng viên (ROLE_INSTRUCTOR).', 'error');
      }
      navigate(getRoleRedirectPath(currentRoles), { replace: true });
      return;
    }
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchMe();
    }
  }, [fetchMe, navigate]);

  // Thông tin Giảng viên
  const instructorName = user?.fullName || 'TS. Nguyễn Hoàng Nam';
  const instructorEmail = user?.email || 'instructor@brainzone.vn';
  const instructorCode = user?.userId ? '#' + user.userId.slice(0, 8).toUpperCase() : '#INS-8821';
  const instructorBio = user?.bio || 'Lead Solution Architect & Giảng viên • BrainZone';
  const instructorInitials = instructorName.split(' ').filter(Boolean).map((w) => w[0]).slice(-2).join('').toUpperCase() || 'HN';
  const isDemo = Boolean(user?.isDemo);

  // Hệ thống Toasts thông báo mượt mà
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((title, text, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, title, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    window.showToast = (title, text, type) => addToast(title, text, type);
    return () => {
      window.showToast = null;
    };
  }, [addToast]);

  // Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('info');

  // Navigation & Workspace State
  const [activeTab, setActiveTab] = useState('home');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const mainContentRef = useRef(null);

  const handleNavTab = useCallback((tabKey) => {
    setActiveTab(tabKey);
    setIsMobileSidebarOpen(false);
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, []);

  // Course Management State
  const [instructorCourses, setInstructorCourses] = useState(isDemo ? INITIAL_INSTRUCTOR_COURSES : []);
  const [currentSelectedCourseId, setCurrentSelectedCourseId] = useState(isDemo ? 'CRS-8821' : '');
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const [currentVersionMode, setCurrentVersionMode] = useState('draft'); // 'live' | 'draft'
  const [currentCourseStatus, setCurrentCourseStatus] = useState('published'); // 'draft' | 'pending_review' | 'published' | 'rejected'
  const [hasRejectedFeedback, setHasRejectedFeedback] = useState(false);

  const fallbackCourse = useMemo(() => ({
    id: 'NONE',
    title: 'Chưa có khóa học',
    code: '#CRS-0000',
    status: 'draft',
    statusLabel: 'BẢN NHÁP',
    statusBadgeClass: 'bg-slate-100 text-slate-700',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    statusText: 'BẢN NHÁP',
    studentsCount: 0,
    studentsLabel: '0 học viên',
    rating: '5.0',
    reviewCount: 0,
    lessonsCount: 0,
    durationHours: '0h',
    lastUpdated: 'Chưa có'
  }), []);

  const currentCourse = useMemo(() => {
    return instructorCourses.find((c) => c.id === currentSelectedCourseId) || instructorCourses[0] || fallbackCourse;
  }, [instructorCourses, currentSelectedCourseId, fallbackCourse]);

  // Curriculum Data State
  const [courseData, setCourseData] = useState(isDemo ? INITIAL_COURSE_DATA : { title: '', modules: [] });
  const [expandedModules, setExpandedModules] = useState({ 'mod-1': true, 'mod-2': true, 'mod-3': true });

  // Question Bank State
  const [questionBank, setQuestionBank] = useState(isDemo ? INITIAL_QUESTION_BANK : []);
  const [qBankModuleFilter, setQBankModuleFilter] = useState('all');
  const [qBankDiffFilter, setQBankDiffFilter] = useState('all');
  const [qBankSearch, setQBankSearch] = useState('');

  // Q&A State
  const [qaThreads, setQaThreads] = useState(isDemo ? INITIAL_QA_THREADS : []);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'unresolved' | 'pinned'
  const [qaReplyInputs, setQaReplyInputs] = useState({});

  // Announcements State
  const [announcements, setAnnouncements] = useState(isDemo ? INITIAL_ANNOUNCEMENTS : []);

  // Media Tab State
  const [activeMediaLessonId, setActiveMediaLessonId] = useState('les-1-1');
  const [activeVideoTab, setActiveVideoTab] = useState('minio'); // 'minio' | 's3' | 'youtube'
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [youtubeInputUrl, setYoutubeInputUrl] = useState('');
  const [readingContentDraft, setReadingContentDraft] = useState('');

  // All Courses Modal State
  const [isAllCoursesModalOpen, setIsAllCoursesModalOpen] = useState(false);
  const [allCoursesFilterStatus, setAllCoursesFilterStatus] = useState('all');
  const [allCoursesSearch, setAllCoursesSearch] = useState('');

  // New Course Modal State
  const [isNewCourseModalOpen, setIsNewCourseModalOpen] = useState(false);
  const [newCourseForm, setNewCourseForm] = useState({
    title: '',
    code: 'CRS-' + Math.floor(1000 + Math.random() * 9000),
    category: 'Backend & Distributed Systems',
    price: '1,490,000 đ',
    level: 'Chuyên sâu (Senior/Architect)',
    description: '',
    thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'
  });

  // Module Modal State
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [editingModuleIndex, setEditingModuleIndex] = useState(null);
  const [moduleTitleInput, setModuleTitleInput] = useState('');

  // Lesson Modal State
  const [isAddLessonModalOpen, setIsAddLessonModalOpen] = useState(false);
  const [targetModuleIndex, setTargetModuleIndex] = useState(0);
  const [editingLessonIndex, setEditingLessonIndex] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    type: 'video',
    duration: '15:00',
    freePreview: false
  });

  // Question Modal State
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [isCsvUploadModalOpen, setIsCsvUploadModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState({
    module: 'Module 1',
    type: 'single',
    difficulty: 'medium',
    content: '',
    explanation: '',
    options: [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false }
    ]
  });

  // Assign Questions to Quiz Modal State
  const [isAssignQuestionsModalOpen, setIsAssignQuestionsModalOpen] = useState(false);
  const [assignQuizModuleIndex, setAssignQuizModuleIndex] = useState(null);
  const [selectedQuestionIdsForQuiz, setSelectedQuestionIdsForQuiz] = useState(['Q-DDD-01', 'Q-DDD-02']);

  // Quiz Score Detail Modal State
  const [isQuizScoreModalOpen, setIsQuizScoreModalOpen] = useState(false);
  const [selectedQuizDetail, setSelectedQuizDetail] = useState(null);

  // Announcement Modal State
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [editingAnnouncementIndex, setEditingAnnouncementIndex] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    sendInApp: true,
    sendEmail: true
  });

  // Submit Review & Change Log Modal State
  const [isSubmitReviewModalOpen, setIsSubmitReviewModalOpen] = useState(false);
  const [isChangeLogModalOpen, setIsChangeLogModalOpen] = useState(false);

  // Generic Confirm Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    confirmClass: 'bg-[#E5382E] hover:bg-[#CC2E25] text-white',
    onConfirm: () => {}
  });

  // Analytics Filter State
  const [analyticsRange, setAnalyticsRange] = useState('30d');

  // Đóng dropdown khi click ngoài
  const dropdownRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsCourseDropdownOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  // Sync Reading Lesson content when lesson changes
  const activeLesson = useMemo(() => {
    for (const mod of courseData.modules) {
      for (const les of mod.lessons) {
        if (les.id === activeMediaLessonId) return les;
      }
    }
    return courseData.modules[0]?.lessons[0] || null;
  }, [courseData, activeMediaLessonId]);

  useEffect(() => {
    if (activeLesson) {
      setReadingContentDraft(activeLesson.content || '');
      setYoutubeInputUrl(activeLesson.videoUrl || '');
    }
  }, [activeLesson]);

  // 1. Đồng bộ Danh sách Khóa học của Giảng viên qua Course Service (mục 5.1 GET /api/v1/courses)
  useEffect(() => {
    courseService.getCourses({ size: 50 })
      .then((res) => {
        const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
        if (Array.isArray(list)) {
          if (list.length > 0) {
            const mapped = list.map((c, idx) => ({
              id: c.id || `CRS-${1000 + idx}`,
              title: c.title,
              code: '#' + (c.code || (c.id ? String(c.id).slice(0, 8).toUpperCase() : `CRS-${1000 + idx}`)),
              status: (c.status || 'draft').toLowerCase(),
              statusLabel: c.status === 'PUBLISHED' ? 'ĐANG CHẠY' : (c.status === 'PENDING_REVIEW' ? 'ĐANG DUYỆT' : 'BẢN NHÁP'),
              statusBadgeClass: c.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700',
              studentsCount: c.enrolledCount || 0,
              studentsLabel: `${(c.enrolledCount || 0).toLocaleString()} học viên`,
              rating: c.ratingAverage ? Number(c.ratingAverage).toFixed(1) : '5.0',
              reviewCount: c.reviewCount || 0,
              lessonsCount: c.totalLessons || 0,
              durationHours: c.totalDuration ? `${Math.round(c.totalDuration / 60)}h` : '24h',
              lastUpdated: c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('vi-VN') : 'Gần đây',
              version: `v${c.version || '1.0'}`,
              raw: c
            }));
            setInstructorCourses(mapped);
            if (!currentSelectedCourseId || currentSelectedCourseId === 'CRS-8821') {
              setCurrentSelectedCourseId(mapped[0].id);
            }
          } else if (!isDemo) {
            setInstructorCourses([]);
          }
        }
      })
      .catch((err) => console.warn('[InstructorStudio] getCourses error fallback:', err.message));
  }, [isDemo, currentSelectedCourseId]);

  // 2. Đồng bộ Đề cương bài giảng chi tiết của khóa học đang chọn
  useEffect(() => {
    if (!currentSelectedCourseId || currentSelectedCourseId === 'NONE') return;
    courseService.getCurriculum(currentSelectedCourseId)
      .then((res) => {
        const data = res?.data || res;
        const mods = Array.isArray(data) ? data : (data?.chapters || data?.modules || null);
        if (Array.isArray(mods)) {
          if (mods.length > 0) {
            setCourseData((prev) => ({
              ...prev,
              modules: mods.map((m, mIdx) => ({
                id: m.id || `mod-${mIdx + 1}`,
                title: m.title || `Module ${mIdx + 1}`,
                isNewInDraft: Boolean(m.isNewInDraft),
                lessons: (m.lessons || []).map((l, lIdx) => ({
                  id: l.id || `les-${mIdx + 1}-${lIdx + 1}`,
                  title: l.title,
                  type: l.lessonType?.toLowerCase() === 'reading' ? 'reading' : 'video',
                  videoSource: l.videoSource || 'minio',
                  videoUrl: l.videoUrl || '',
                  duration: l.durationSeconds
                    ? `${Math.floor(l.durationSeconds / 60)}:${String(l.durationSeconds % 60).padStart(2, '0')}`
                    : '20:00',
                  content: l.content || l.readingContent || '',
                  attachments: l.attachments || []
                }))
              }))
            }));
          } else if (!isDemo) {
            setCourseData((prev) => ({ ...prev, modules: [] }));
          }
        }
      })
      .catch((err) => console.warn('[InstructorStudio] getCurriculum fallback:', err.message));
  }, [currentSelectedCourseId, isDemo]);

  // 3. Đồng bộ Danh sách Thảo luận Q&A từ Community Service (mục 5.1)
  useEffect(() => {
    if (activeTab === 'qa' && currentSelectedCourseId && currentSelectedCourseId !== 'NONE') {
      communityService.getCourseDiscussions(currentSelectedCourseId)
        .then((res) => {
          const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
          if (Array.isArray(list)) {
            if (list.length > 0) {
              const mapped = list.map((t) => ({
                id: t.id || t.threadId,
                lessonId: t.lessonId || 'les-1-1',
                lessonTitle: t.lessonTitle || 'Bài giảng',
                studentName: t.authorName || t.studentName || 'Học viên',
                studentInitials: (t.authorName || 'HV').slice(0, 2).toUpperCase(),
                time: t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                title: t.title || 'Câu hỏi thảo luận',
                content: t.content || '',
                videoTimestamp: t.videoTimestampSeconds
                  ? `${Math.floor(t.videoTimestampSeconds / 60)}:${String(t.videoTimestampSeconds % 60).padStart(2, '0')}`
                  : '00:00',
                isResolved: Boolean(t.isResolved),
                isPinned: Boolean(t.isPinned),
                replies: (t.answers || []).map((a) => ({
                  id: a.id || a.answerId,
                  author: a.authorName || 'Giảng viên',
                  role: a.authorRole || 'Giảng viên',
                  time: a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                  content: a.content || ''
                }))
              }));
              setQaThreads(mapped);
            } else if (!isDemo) {
              setQaThreads([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getCourseDiscussions fallback:', err.message));
    }
  }, [activeTab, currentSelectedCourseId, isDemo]);

  // 4. Đồng bộ Danh sách Bản tin thông báo từ Community Service (mục 5.1)
  useEffect(() => {
    if (activeTab === 'announcements' && currentSelectedCourseId && currentSelectedCourseId !== 'NONE') {
      communityService.getCourseAnnouncements(currentSelectedCourseId)
        .then((res) => {
          const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
          if (Array.isArray(list)) {
            if (list.length > 0) {
              const mapped = list.map((a) => ({
                id: a.id || a.announcementId,
                title: a.title,
                content: a.content,
                time: a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : 'Gần đây',
                inAppSent: a.inAppSentCount || 0,
                emailSent: a.emailSentCount || 0,
                isEdited: Boolean(a.updatedAt && a.updatedAt !== a.createdAt)
              }));
              setAnnouncements(mapped);
            } else if (!isDemo) {
              setAnnouncements([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getCourseAnnouncements fallback:', err.message));
    }
  }, [activeTab, currentSelectedCourseId, isDemo]);

  // 5. Đồng bộ Ngân hàng câu hỏi từ Assessment Service (mục 5.1 GET /api/v1/instructor/question-banks)
  useEffect(() => {
    if (activeTab === 'quizBank') {
      assessmentService.getQuestionBanks()
        .then((res) => {
          const list = res?.content || res?.data || (Array.isArray(res) ? res : null);
          if (Array.isArray(list)) {
            if (list.length > 0 && Array.isArray(list[0]?.questions)) {
              setQuestionBank(list[0].questions);
            } else if (!isDemo) {
              setQuestionBank([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getQuestionBanks fallback:', err.message));
    }
  }, [activeTab, isDemo]);

  // =========================================================================
  // ACTIONS & HANDLERS
  // =========================================================================

  const handleSelectCourse = useCallback((courseId) => {
    setCurrentSelectedCourseId(courseId);
    setIsCourseDropdownOpen(false);
    setIsAllCoursesModalOpen(false);
    const found = instructorCourses.find((c) => c.id === courseId);
    if (found) {
      addToast('Chuyển đổi khóa học', `Đang quản trị: ${found.title} (#${found.id})`, 'info');
    }
  }, [instructorCourses, addToast]);

  const handleToggleModuleExpand = useCallback((modId) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  }, []);

  const handleExpandAllModules = useCallback((expand = true) => {
    const updated = {};
    courseData.modules.forEach((m) => {
      updated[m.id] = expand;
    });
    setExpandedModules(updated);
  }, [courseData.modules]);

  // Module Add / Edit
  const handleOpenAddModule = useCallback(() => {
    setEditingModuleIndex(null);
    setModuleTitleInput('');
    setIsAddModuleModalOpen(true);
  }, []);

  const handleOpenEditModule = useCallback((index) => {
    setEditingModuleIndex(index);
    setModuleTitleInput(courseData.modules[index]?.title || '');
    setIsAddModuleModalOpen(true);
  }, [courseData.modules]);

  const handleSaveModule = useCallback(async (e) => {
    e.preventDefault();
    if (!moduleTitleInput.trim()) return;

    const courseId = currentSelectedCourseId || '11111111-1111-1111-1111-111111111111';

    try {
      if (editingModuleIndex !== null) {
        const mod = courseData.modules[editingModuleIndex];
        // PUT /api/v1/instructor/chapters/{id} (mục 5.1 course-service)
        await courseService.updateChapter(mod.id, {
          title: moduleTitleInput.trim()
        });
      } else {
        // POST /api/v1/instructor/courses/{id}/chapters (mục 5.1 course-service)
        await courseService.addChapter(courseId, {
          title: moduleTitleInput.trim(),
          sortOrder: courseData.modules.length + 1
        });
      }
    } catch (err) {
      console.warn('[handleSaveModule] Fallback local state:', err.message);
    }

    setCourseData((prev) => {
      const newModules = [...prev.modules];
      if (editingModuleIndex !== null) {
        newModules[editingModuleIndex] = {
          ...newModules[editingModuleIndex],
          title: moduleTitleInput.trim(),
          hasDraftEdits: true
        };
      } else {
        const newId = `mod-${newModules.length + 1}`;
        newModules.push({
          id: newId,
          title: moduleTitleInput.trim(),
          isLive: false,
          hasDraftEdits: true,
          lessons: [],
          quiz: null
        });
        setExpandedModules((exp) => ({ ...exp, [newId]: true }));
      }
      return { ...prev, modules: newModules };
    });

    setIsAddModuleModalOpen(false);
    addToast(
      editingModuleIndex !== null ? 'Cập nhật Module' : 'Thêm Module mới',
      `Đã lưu: ${moduleTitleInput.trim()}`,
      'success'
    );
  }, [moduleTitleInput, editingModuleIndex, currentSelectedCourseId, courseData.modules, addToast]);

  const handleMoveModule = useCallback(async (index, direction) => {
    let reorderedList = null;
    setCourseData((prev) => {
      const newModules = [...prev.modules];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= newModules.length) return prev;
      const temp = newModules[index];
      newModules[index] = newModules[targetIndex];
      newModules[targetIndex] = temp;
      reorderedList = newModules;
      return { ...prev, modules: newModules };
    });

    if (reorderedList && currentSelectedCourseId && /^[0-9a-fA-F-]{36}$/.test(currentSelectedCourseId)) {
      try {
        const chapterIds = reorderedList.map((m) => m.id).filter((id) => /^[0-9a-fA-F-]{36}$/.test(id));
        if (chapterIds.length > 0) {
          // PUT /api/v1/instructor/courses/{id}/chapters/reorder (mục 5.1 course-service)
          await courseService.reorderChapters(currentSelectedCourseId, { chapterIds });
        }
      } catch (err) {
        console.warn('[handleMoveModule] Reorder API error:', err.message);
      }
    }
    addToast('Sắp xếp đề cương', 'Đã thay đổi thứ tự module thành công.', 'info');
  }, [currentSelectedCourseId, addToast]);

  const handleDeleteModule = useCallback((index) => {
    const mod = courseData.modules[index];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Module Đề Cương',
      message: `Bạn có chắc muốn xóa "${mod.title}" và toàn bộ bài học bên trong không?`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          // DELETE /api/v1/instructor/chapters/{id} (mục 5.1 course-service)
          if (mod.id && /^[0-9a-fA-F-]{36}$/.test(mod.id)) {
            await courseService.deleteChapter(mod.id);
          }
        } catch (err) {
          console.warn('[handleDeleteModule] Fallback local deletion:', err.message);
        }

        setCourseData((prev) => ({
          ...prev,
          modules: prev.modules.filter((_, i) => i !== index)
        }));
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa Module', `Đã xóa module ${mod.title}`, 'info');
      }
    });
  }, [courseData.modules, addToast]);

  // Lesson Add / Edit
  const handleOpenAddLesson = useCallback((modIdx) => {
    setTargetModuleIndex(modIdx);
    setEditingLessonIndex(null);
    setLessonForm({
      title: '',
      type: 'video',
      duration: '15:00',
      freePreview: false
    });
    setIsAddLessonModalOpen(true);
  }, []);

  const handleOpenEditLesson = useCallback((modIdx, lesIdx) => {
    setTargetModuleIndex(modIdx);
    setEditingLessonIndex(lesIdx);
    const les = courseData.modules[modIdx].lessons[lesIdx];
    setLessonForm({
      title: les.title,
      type: les.type,
      duration: les.duration,
      freePreview: les.freePreview
    });
    setIsAddLessonModalOpen(true);
  }, [courseData.modules]);

  const handleSaveLesson = useCallback(async (e) => {
    e.preventDefault();
    if (!lessonForm.title.trim()) return;

    const currentMod = courseData.modules[targetModuleIndex];
    const chapterId = currentMod?.id || '22222222-2222-2222-2222-222222222222';

    try {
      if (editingLessonIndex !== null) {
        const les = currentMod.lessons[editingLessonIndex];
        // PUT /api/v1/instructor/lessons/{id} (mục 5.1 course-service)
        if (les?.id && /^[0-9a-fA-F-]{36}$/.test(les.id)) {
          await courseService.updateLesson(les.id, {
            title: lessonForm.title.trim(),
            lessonType: lessonForm.type === 'video' ? 'VIDEO' : 'READING',
            isFreePreview: lessonForm.freePreview
          });
        }
      } else {
        // POST /api/v1/instructor/chapters/{id}/lessons (mục 5.1 course-service)
        if (chapterId && /^[0-9a-fA-F-]{36}$/.test(chapterId)) {
          await courseService.addLesson(chapterId, {
            title: lessonForm.title.trim(),
            lessonType: lessonForm.type === 'video' ? 'VIDEO' : 'READING',
            isFreePreview: lessonForm.freePreview,
            sortOrder: (currentMod.lessons?.length || 0) + 1
          });
        }
      }
    } catch (err) {
      console.warn('[handleSaveLesson] Fallback local state:', err.message);
    }

    setCourseData((prev) => {
      const newModules = [...prev.modules];
      const lessons = [...newModules[targetModuleIndex].lessons];

      if (editingLessonIndex !== null) {
        lessons[editingLessonIndex] = {
          ...lessons[editingLessonIndex],
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          duration: lessonForm.duration,
          freePreview: lessonForm.freePreview,
          isNewInDraft: true
        };
      } else {
        const newLesson = {
          id: `les-${targetModuleIndex + 1}-${lessons.length + 1}`,
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          duration: lessonForm.duration,
          freePreview: lessonForm.freePreview,
          isNewInDraft: true,
          videoSource: 'minio',
          videoStatus: 'ready',
          attachments: []
        };
        lessons.push(newLesson);
      }

      newModules[targetModuleIndex] = {
        ...newModules[targetModuleIndex],
        lessons,
        hasDraftEdits: true
      };
      return { ...prev, modules: newModules };
    });

    setIsAddLessonModalOpen(false);
    addToast(
      editingLessonIndex !== null ? 'Cập nhật Bài học' : 'Thêm Bài học mới',
      `Đã lưu: ${lessonForm.title.trim()}`,
      'success'
    );
  }, [lessonForm, targetModuleIndex, editingLessonIndex, courseData.modules, addToast]);

  const handleDeleteLesson = useCallback((modIdx, lesIdx) => {
    const les = courseData.modules[modIdx].lessons[lesIdx];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Bài Học',
      message: `Bạn có chắc chắn muốn xóa bài giảng "${les.title}"?`,
      confirmText: 'Xóa bài học',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          // DELETE /api/v1/instructor/lessons/{id} (mục 5.1 course-service)
          if (les.id && /^[0-9a-fA-F-]{36}$/.test(les.id)) {
            await courseService.deleteLesson(les.id);
          }
        } catch (err) {
          console.warn('[handleDeleteLesson] Fallback local removal:', err.message);
        }

        setCourseData((prev) => {
          const newModules = [...prev.modules];
          newModules[modIdx] = {
            ...newModules[modIdx],
            lessons: newModules[modIdx].lessons.filter((_, i) => i !== lesIdx),
            hasDraftEdits: true
          };
          return { ...prev, modules: newModules };
        });
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa Bài học', `Đã xóa: ${les.title}`, 'info');
      }
    });
  }, [courseData.modules, addToast]);

  const handleToggleLessonFreePreview = useCallback((modIdx, lesIdx, isChecked) => {
    setCourseData((prev) => {
      const newModules = [...prev.modules];
      const lessons = [...newModules[modIdx].lessons];
      lessons[lesIdx] = { ...lessons[lesIdx], freePreview: isChecked, isNewInDraft: true };
      newModules[modIdx] = { ...newModules[modIdx], lessons, hasDraftEdits: true };
      return { ...prev, modules: newModules };
    });
    addToast(
      'Học thử miễn phí',
      isChecked ? 'Đã bật chế độ xem thử trước cho học viên chưa ghi danh.' : 'Đã khóa bài học vào chương trình trả phí.',
      'info'
    );
  }, [addToast]);

  // Media Management
  const handleQuickManageMedia = useCallback((lessonId) => {
    setActiveMediaLessonId(lessonId);
    setActiveTab('media');
    addToast('Quản lý Media', `Đang chỉnh sửa media cho bài học #${lessonId}`, 'info');
  }, [addToast]);

  const handleSimulateVideoUpload = useCallback(async () => {
    setIsUploadingVideo(true);
    setUploadProgress(0);

    // Call initiate video upload if valid UUID lessonId (mục 5.1 course-service)
    let uploadSession = null;
    if (activeMediaLessonId && /^[0-9a-fA-F-]{36}$/.test(activeMediaLessonId)) {
      try {
        uploadSession = await courseService.initiateVideoUpload(activeMediaLessonId, {
          fileName: 'lesson-video.mp4',
          fileSize: 104857600,
          contentType: 'video/mp4'
        });
      } catch (err) {
        console.warn('[handleSimulateVideoUpload] initiateVideoUpload error:', err.message);
      }
    }

    const interval = setInterval(async () => {
      setUploadProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setIsUploadingVideo(false);

          if (activeMediaLessonId && /^[0-9a-fA-F-]{36}$/.test(activeMediaLessonId) && uploadSession) {
            courseService.confirmVideoUpload(activeMediaLessonId, {
              uploadId: uploadSession.uploadId || 'up-session-1',
              s3Key: uploadSession.s3Key || 'videos/lesson-video.mp4'
            }).catch((err) => console.warn('[handleSimulateVideoUpload] confirmVideoUpload error:', err.message));
          }

          addToast('Tải video thành công', 'File video đã lưu trữ an toàn trên MinIO S3 nội bộ và hoàn tất mã hóa 1080p.', 'success');
          return 100;
        }
        return p + 20;
      });
    }, 400);
  }, [activeMediaLessonId, addToast]);

  const handleSaveYoutubeUrl = useCallback(async (e) => {
    e.preventDefault();
    if (!youtubeInputUrl.trim()) return;

    if (activeMediaLessonId && /^[0-9a-fA-F-]{36}$/.test(activeMediaLessonId)) {
      try {
        await courseService.updateLesson(activeMediaLessonId, {
          videoUrl: youtubeInputUrl.trim(),
          videoSource: 'youtube'
        });
      } catch (err) {
        console.warn('[handleSaveYoutubeUrl] Backend update error:', err.message);
      }
    }

    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          les.id === activeMediaLessonId
            ? { ...les, videoUrl: youtubeInputUrl.trim(), videoSource: 'youtube', isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Lưu liên kết YouTube', 'Đã gắn URL video bài giảng thành công.', 'success');
  }, [youtubeInputUrl, activeMediaLessonId, addToast]);

  const handleSaveReadingContent = useCallback(async () => {
    if (activeMediaLessonId && /^[0-9a-fA-F-]{36}$/.test(activeMediaLessonId)) {
      try {
        await courseService.updateLesson(activeMediaLessonId, {
          content: readingContentDraft
        });
      } catch (err) {
        console.warn('[handleSaveReadingContent] Backend update error:', err.message);
      }
    }

    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          les.id === activeMediaLessonId
            ? { ...les, content: readingContentDraft, isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Đã lưu nội dung bài đọc', 'Nội dung bài viết giáo trình đã được lưu vào bản nháp.', 'success');
  }, [readingContentDraft, activeMediaLessonId, addToast]);

  const handleAddAttachmentDemo = useCallback(async () => {
    const fileName = prompt('Nhập tên tài liệu đính kèm mới (ví dụ: Bai-tap-DDD.pdf):');
    if (!fileName) return;

    let uploadedAtt = null;
    if (activeMediaLessonId && /^[0-9a-fA-F-]{36}$/.test(activeMediaLessonId)) {
      try {
        const formData = new FormData();
        const dummyBlob = new Blob(['sample content'], { type: 'application/pdf' });
        formData.append('file', dummyBlob, fileName.trim());
        const res = await courseService.uploadAttachment(activeMediaLessonId, formData);
        uploadedAtt = res?.data || res;
      } catch (err) {
        console.warn('[handleAddAttachmentDemo] uploadAttachment error:', err.message);
      }
    }

    const newAtt = {
      id: uploadedAtt?.id || `att-${Date.now()}`,
      name: uploadedAtt?.fileName || fileName.trim(),
      size: uploadedAtt?.fileSize ? `${Math.round(uploadedAtt.fileSize / 1024)} KB` : '5.2 MB',
      ext: fileName.split('.').pop() || 'pdf'
    };
    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          les.id === activeMediaLessonId
            ? { ...les, attachments: [...les.attachments, newAtt], isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Đính kèm tài liệu', `Đã thêm tài liệu: ${newAtt.name}`, 'success');
  }, [activeMediaLessonId, addToast]);

  const handleDeleteAttachment = useCallback(async (attId) => {
    if (attId && /^[0-9a-fA-F-]{36}$/.test(attId)) {
      try {
        await courseService.deleteAttachment(attId);
      } catch (err) {
        console.warn('[handleDeleteAttachment] deleteAttachment error:', err.message);
      }
    }
    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          les.id === activeMediaLessonId
            ? { ...les, attachments: les.attachments.filter((a) => a.id !== attId), isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Xóa tài liệu', 'Đã gỡ tài liệu đính kèm khỏi bài giảng.', 'info');
  }, [activeMediaLessonId, addToast]);

  // Question Bank
  const filteredQuestionBank = useMemo(() => {
    const q = qBankSearch.trim().toLowerCase();
    return questionBank.filter((item) => {
      const matchMod = qBankModuleFilter === 'all' || item.module === qBankModuleFilter;
      const matchDiff = qBankDiffFilter === 'all' || item.difficulty === qBankDiffFilter;
      const matchQ =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.options.some((opt) => opt.text.toLowerCase().includes(q));
      return matchMod && matchDiff && matchQ;
    });
  }, [questionBank, qBankModuleFilter, qBankDiffFilter, qBankSearch]);

  const handleOpenAddQuestion = useCallback(() => {
    setEditingQuestionId(null);
    setQuestionForm({
      module: 'Module 1',
      type: 'single',
      difficulty: 'medium',
      content: '',
      explanation: '',
      options: [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false }
      ]
    });
    setIsQuestionModalOpen(true);
  }, []);

  const handleOpenEditQuestion = useCallback((q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      module: q.module,
      type: q.type,
      difficulty: q.difficulty,
      content: q.content,
      explanation: q.explanation || '',
      options: q.options.map((opt) => ({ ...opt }))
    });
    setIsQuestionModalOpen(true);
  }, []);

  const handleSaveQuestion = useCallback(async (e) => {
    e.preventDefault();
    if (!questionForm.content.trim()) return;

    const questionType = questionForm.type === 'multiple'
      ? 'MULTIPLE_CHOICE'
      : (questionForm.type === 'true_false' ? 'TRUE_FALSE' : 'SINGLE_CHOICE');

    const backendPayload = {
      bankId: '11111111-1111-1111-1111-111111111111',
      questionText: questionForm.content,
      questionType: questionType,
      defaultPoints: 1.0,
      explanation: questionForm.explanation,
      answers: questionForm.options.map((opt, idx) => ({
        answerText: opt.text,
        isCorrect: Boolean(opt.isCorrect),
        displayOrder: idx + 1
      }))
    };

    if (editingQuestionId) {
      try {
        if (/^[0-9a-fA-F-]{36}$/.test(editingQuestionId)) {
          await assessmentService.updateQuestion(editingQuestionId, backendPayload);
        }
      } catch (err) {
        console.warn('[assessmentService.updateQuestion] fallback local:', err.message);
      }
      setQuestionBank((prev) =>
        prev.map((q) => (q.id === editingQuestionId ? { ...questionForm, id: q.id } : q))
      );
      addToast('Cập nhật câu hỏi', `Đã lưu câu hỏi #${editingQuestionId}`, 'success');
    } else {
      let createdId = `Q-${Math.floor(100 + Math.random() * 900)}`;
      try {
        const res = await assessmentService.createQuestion(backendPayload);
        const data = res?.data || res;
        if (data?.questionId || data?.id) {
          createdId = data.questionId || data.id;
        }
      } catch (err) {
        console.warn('[assessmentService.createQuestion] fallback local:', err.message);
      }
      setQuestionBank((prev) => [{ ...questionForm, id: createdId }, ...prev]);
      addToast('Thêm câu hỏi mới', `Đã tạo câu hỏi #${createdId} vào Ngân hàng đề thi`, 'success');
    }
    setIsQuestionModalOpen(false);
  }, [questionForm, editingQuestionId, addToast]);

  const handleDeleteQuestion = useCallback((qId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Câu Hỏi Khỏi Ngân Hàng',
      message: `Bạn có chắc muốn xóa câu hỏi #${qId}? Thao tác này sẽ không thể hoàn tác.`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          if (/^[0-9a-fA-F-]{36}$/.test(qId)) {
            await assessmentService.deleteQuestion(qId);
          }
        } catch (err) {
          console.warn('[assessmentService.deleteQuestion] fallback local:', err.message);
        }
        setQuestionBank((prev) => prev.filter((q) => q.id !== qId));
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa câu hỏi', `Đã xóa #${qId} khỏi ngân hàng đề thi.`, 'info');
      }
    });
  }, [addToast]);

  const handleImportCsvQuestions = useCallback(
    (newQuestions) => {
      if (!newQuestions || newQuestions.length === 0) return;
      setQuestionBank((prev) => [...newQuestions, ...prev]);
      addToast(
        'Tạo câu hỏi từ CSV',
        `Đã tạo thành công ${newQuestions.length} câu hỏi mới vào Ngân hàng đề thi theo đúng quy tắc backend.`,
        'success'
      );
    },
    [addToast]
  );

  // Q&A Handlers (mục 5.1 community-service: pin, resolve, add answer)
  const filteredQaThreads = useMemo(() => {
    return qaThreads.filter((t) => {
      if (qaFilter === 'unresolved') return !t.isResolved;
      if (qaFilter === 'pinned') return t.isPinned;
      return true;
    });
  }, [qaThreads, qaFilter]);

  const handleTogglePinQa = useCallback(async (id) => {
    const thread = qaThreads.find(t => t.id === id);
    const nextPinned = thread ? !thread.isPinned : true;
    try {
      // PATCH /api/v1/instructor/qa/threads/{threadId}/pin (ROLE_INSTRUCTOR)
      await communityService.pinQaThread(id, { isPinned: nextPinned });
    } catch (err) {
      console.warn('[handleTogglePinQa] Fallback local state:', err.message);
    }
    setQaThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isPinned: nextPinned } : t))
    );
    addToast('Ghim thảo luận', nextPinned ? 'Đã ghim câu hỏi lên đầu bài giảng.' : 'Đã bỏ ghim câu hỏi.', 'info');
  }, [qaThreads, addToast]);

  const handleToggleResolveQa = useCallback(async (id) => {
    const thread = qaThreads.find(t => t.id === id);
    const nextResolved = thread ? !thread.isResolved : true;
    try {
      // PATCH /api/v1/qa/threads/{threadId}/resolve
      await communityService.resolveQaThread(id, { isResolved: nextResolved });
    } catch (err) {
      console.warn('[handleToggleResolveQa] Fallback local state:', err.message);
    }
    setQaThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isResolved: nextResolved } : t))
    );
    addToast('Trạng thái câu hỏi', nextResolved ? 'Đã đánh dấu đã giải quyết.' : 'Đã mở lại câu hỏi thảo luận.', 'success');
  }, [qaThreads, addToast]);

  const handleSubmitQaReply = useCallback(async (threadId) => {
    const text = qaReplyInputs[threadId]?.trim();
    if (!text) return;

    try {
      // POST /api/v1/qa/threads/{threadId}/answers (mục 5.1 community-service)
      await communityService.addQaAnswer(threadId, { content: text });
    } catch (err) {
      console.warn('[handleSubmitQaReply] Fallback local answer:', err.message);
    }

    const newReply = {
      id: `rep-${Date.now()}`,
      author: `${instructorName} (Giảng viên)`,
      time: 'Vừa xong',
      content: text,
      isInstructor: true
    };

    setQaThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, isResolved: true, replies: [...t.replies, newReply] }
          : t
      )
    );

    setQaReplyInputs((prev) => ({ ...prev, [threadId]: '' }));
    addToast('Đã gửi phản hồi', 'Học viên sẽ nhận được thông báo ngay tức thì.', 'success');
  }, [qaReplyInputs, instructorName, addToast]);

  // Announcements Handlers (mục 5.1 community-service: create, update, delete)
  const handleOpenCreateAnnouncement = useCallback(() => {
    setEditingAnnouncementIndex(null);
    setAnnouncementForm({
      title: '',
      content: '',
      sendInApp: true,
      sendEmail: true
    });
    setIsAnnouncementModalOpen(true);
  }, []);

  const handleOpenEditAnnouncement = useCallback((idx) => {
    setEditingAnnouncementIndex(idx);
    const anc = announcements[idx];
    setAnnouncementForm({
      title: anc.title,
      content: anc.content,
      sendInApp: true,
      sendEmail: true
    });
    setIsAnnouncementModalOpen(true);
  }, [announcements]);

  const handleSaveAnnouncement = useCallback(async (e) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.content.trim()) return;

    const courseId = currentSelectedCourseId || '11111111-1111-1111-1111-111111111111';

    try {
      if (editingAnnouncementIndex !== null) {
        const anc = announcements[editingAnnouncementIndex];
        // PUT /api/v1/instructor/courses/{courseId}/announcements/{id} (ROLE_INSTRUCTOR)
        if (anc?.id && /^[0-9a-fA-F-]{36}$/.test(anc.id)) {
          await communityService.updateAnnouncement(courseId, anc.id, {
            title: announcementForm.title.trim(),
            content: announcementForm.content.trim()
          });
        }
      } else {
        // POST /api/v1/instructor/courses/{courseId}/announcements (ROLE_INSTRUCTOR)
        await communityService.createAnnouncement(courseId, {
          title: announcementForm.title.trim(),
          content: announcementForm.content.trim()
        });
      }
    } catch (err) {
      console.warn('[handleSaveAnnouncement] Fallback local announcement:', err.message);
    }

    if (editingAnnouncementIndex !== null) {
      setAnnouncements((prev) => {
        const next = [...prev];
        next[editingAnnouncementIndex] = {
          ...next[editingAnnouncementIndex],
          title: announcementForm.title.trim(),
          content: announcementForm.content.trim(),
          isEdited: true
        };
        return next;
      });
      addToast('Cập nhật bản tin', 'Bản tin khóa học đã được chỉnh sửa thành công.', 'success');
    } else {
      const newAnc = {
        id: `anc-${Date.now()}`,
        title: announcementForm.title.trim(),
        content: announcementForm.content.trim(),
        time: 'Vừa xong',
        inAppSent: 14820,
        emailSent: 12450,
        isEdited: false
      };
      setAnnouncements((prev) => [newAnc, ...prev]);
      addToast(
        'Phát bản tin thành công',
        'Đã gửi thông báo đến 14,820 học viên trong khóa học.',
        'success'
      );
    }
    setIsAnnouncementModalOpen(false);
  }, [announcementForm, editingAnnouncementIndex, currentSelectedCourseId, announcements, addToast]);

  const handleDeleteAnnouncement = useCallback((idx) => {
    const anc = announcements[idx];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Bản Tin Khóa Học',
      message: `Bạn có chắc chắn muốn xóa bản tin "${anc.title}"?`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          // DELETE /api/v1/instructor/courses/{courseId}/announcements/{id} (ROLE_INSTRUCTOR)
          if (anc?.id && /^[0-9a-fA-F-]{36}$/.test(anc.id)) {
            await communityService.deleteAnnouncement(currentSelectedCourseId, anc.id);
          }
        } catch (err) {
          console.warn('[handleDeleteAnnouncement] Fallback local deletion:', err.message);
        }
        setAnnouncements((prev) => prev.filter((_, i) => i !== idx));
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa bản tin', 'Bản tin đã được gỡ khỏi danh sách.', 'info');
      }
    });
  }, [announcements, currentSelectedCourseId, addToast]);

  // Version Mode & Publishing (Shadow Draft Lifecycle - mục 5.1 course-service)
  const handleSetVersionMode = useCallback(async (mode) => {
    setCurrentVersionMode(mode);
    if (mode === 'draft') {
      try {
        // POST /api/v1/instructor/courses/{id}/shadow-draft (mục 5.1 course-service)
        if (currentSelectedCourseId && /^[0-9a-fA-F-]{36}$/.test(currentSelectedCourseId)) {
          await courseService.createShadowDraft(currentSelectedCourseId);
        }
      } catch (err) {
        console.warn('[handleSetVersionMode] createShadowDraft info:', err.message);
      }
    }
    addToast(
      'Chuyển đổi phiên bản',
      mode === 'live' ? 'Đang xem Bản Trực Tiếp v1.2 (Chỉ đọc)' : 'Đang soạn thảo Bản Nháp Song Song v1.3 (Shadow Draft)',
      mode === 'live' ? 'info' : 'warning'
    );
  }, [currentSelectedCourseId, addToast]);

  const handleDiscardDraft = useCallback(() => {
    setConfirmModal({
      isOpen: true,
      title: 'Hủy Toàn Bộ Bản Nháp Song Song',
      message: 'Mọi thay đổi chưa nộp duyệt trong bản nháp v1.3 sẽ bị xóa và đồng bộ lại 100% theo bản Live v1.2. Thao tác này không thể hoàn tác.',
      confirmText: 'Hủy bản nháp',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          // DELETE /api/v1/instructor/courses/{id}/shadow-draft (mục 5.1 course-service)
          if (currentSelectedCourseId && /^[0-9a-fA-F-]{36}$/.test(currentSelectedCourseId)) {
            await courseService.discardShadowDraft(currentSelectedCourseId);
          }
        } catch (err) {
          console.warn('[handleDiscardDraft] Fallback local discard:', err.message);
        }
        setCourseData(INITIAL_COURSE_DATA);
        setCurrentVersionMode('live');
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã hủy bản nháp', 'Khóa học đã trở về nguyên trạng Bản trực tiếp v1.2.', 'info');
      }
    });
  }, [currentSelectedCourseId, addToast]);

  const handleSubmitForReview = useCallback(async () => {
    try {
      // POST /api/v1/instructor/courses/{id}/submit-review hoặc shadow-draft/submit-review (mục 5.1)
      if (currentSelectedCourseId && /^[0-9a-fA-F-]{36}$/.test(currentSelectedCourseId)) {
        if (currentVersionMode === 'draft' && currentCourseStatus === 'published') {
          await courseService.submitShadowDraftReview(currentSelectedCourseId, {
            changeSummary: 'Cập nhật bài giảng và cấu trúc đề cương v1.3'
          });
        } else {
          await courseService.submitReview(currentSelectedCourseId);
        }
      }
    } catch (err) {
      console.warn('[handleSubmitForReview] Fallback submission status:', err.message);
    }
    setCurrentCourseStatus('pending_review');
    setIsSubmitReviewModalOpen(false);
    setIsChangeLogModalOpen(false);
    addToast(
      'Đã gửi yêu cầu kiểm duyệt',
      'Đề cương và bài giảng bản v1.3 đã chuyển đến Quản trị viên (ROLE_ADMIN). Trạng thái hiện tại: Đang kiểm duyệt.',
      'success'
    );
  }, [currentSelectedCourseId, currentVersionMode, currentCourseStatus, addToast]);

  // Create New Course (mục 5.1 POST /api/v1/instructor/courses)
  const handleCreateCourseSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!newCourseForm.title.trim()) return;

    let createdId = newCourseForm.code;
    try {
      const res = await courseService.createCourse({
        title: newCourseForm.title.trim(),
        level: newCourseForm.level,
        shortDescription: newCourseForm.description,
        price: 0,
        isFree: true
      });
      const data = res?.data || res;
      if (data?.id) {
        createdId = data.id;
      }
    } catch (err) {
      console.warn('[handleCreateCourseSubmit] Fallback local course creation:', err.message);
    }

    const newCourseItem = {
      id: createdId,
      title: newCourseForm.title.trim(),
      status: 'draft',
      statusText: 'BẢN NHÁP v0.1',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      students: '0',
      modules: 1,
      videos: 0,
      completion: '0%',
      quizAttempts: '0',
      revenue: '0 đ',
      updatedAt: 'Vừa tạo'
    };

    setInstructorCourses((prev) => [newCourseItem, ...prev]);
    setCurrentSelectedCourseId(newCourseItem.id);
    setIsNewCourseModalOpen(false);
    addToast('Khởi tạo khóa học thành công', `Bắt đầu thiết kế: ${newCourseItem.title} (#${newCourseItem.id})`, 'success');
  }, [newCourseForm, addToast]);

  // Test Scenario Switcher
  const handleTestScenario = useCallback((scenario) => {
    if (scenario === 'draft_edits') {
      setCurrentVersionMode('draft');
      setCurrentCourseStatus('published');
      setHasRejectedFeedback(false);
      addToast('Scenario: Draft Edits', 'Chế độ Bản Nháp Song Song với các bài học bổ sung.', 'info');
    } else if (scenario === 'rejected_feedback') {
      setCurrentVersionMode('draft');
      setCurrentCourseStatus('rejected');
      setHasRejectedFeedback(true);
      addToast('Scenario: Rejected Feedback', 'Hiển thị banner phản hồi từ Quản trị viên kèm lý do từ chối.', 'warning');
    } else if (scenario === 'frozen_review') {
      setCurrentVersionMode('draft');
      setCurrentCourseStatus('pending_review');
      setHasRejectedFeedback(false);
      addToast('Scenario: Frozen Review', 'Khóa học đang trong hàng đợi kiểm duyệt (đóng băng đề cương).', 'info');
    } else if (scenario === 'live_only') {
      setCurrentVersionMode('live');
      setCurrentCourseStatus('published');
      setHasRejectedFeedback(false);
      addToast('Scenario: Live Only', 'Xem bản trực tiếp đã phát hành của khóa học.', 'success');
    }
  }, [addToast]);

  return (
    <div className="instructorstudiopage-wrapper h-[100dvh] max-h-[100dvh] flex flex-col font-sans antialiased text-[#101828] overflow-hidden bg-[#F8FAFC]">
      
      {/* Toast Notifications Overlay */}
      <div className="fixed top-20 right-4 z-[120] flex flex-col gap-2 pointer-events-none max-w-sm w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-xl border shadow-lg flex items-start gap-3 transition-all animate-pop-in ${
              toast.type === 'success'
                ? 'bg-white border-emerald-200 text-emerald-950'
                : toast.type === 'warning'
                ? 'bg-white border-amber-200 text-amber-950'
                : toast.type === 'error'
                ? 'bg-white border-rose-200 text-rose-950'
                : 'bg-white border-[#EAECF0] text-[#101828]'
            }`}
          >
            <span className={`material-symbols-outlined text-xl shrink-0 mt-0.5 ${
              toast.type === 'success' ? 'text-emerald-600' :
              toast.type === 'warning' ? 'text-amber-600' :
              toast.type === 'error' ? 'text-rose-600' : 'text-[#D92D20]'
            }`}>
              {toast.type === 'success' ? 'check_circle' :
               toast.type === 'warning' ? 'warning' :
               toast.type === 'error' ? 'error' : 'info'}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-[#101828]">{toast.title}</div>
              <div className="text-xs text-[#475467] mt-0.5 leading-relaxed">{toast.text}</div>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-[#98A2B3] hover:text-[#101828] text-xs cursor-pointer p-0.5"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        ))}
      </div>

      {/* Profile & Security Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        initialTab={profileModalTab}
      />

      {/* ================= TOP GLOBAL / STUDIO NAVIGATION HEADER ================= */}
      <header className="shrink-0 h-20 bg-white/95 backdrop-blur border-b border-[#EAECF0] shadow-xs flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full">
        {/* Left: Mobile Menu Toggle, Brand Logo & Course Selector Dropdown */}
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <div className="flex items-center gap-3 shrink-0">
            {/* Mobile Sidebar Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="lg:hidden p-2 rounded-xl border border-[#EAECF0] text-[#344054] hover:bg-slate-50 cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>

            {/* Brand Logo */}
            <Link to="/" className="flex items-center shrink-0" aria-label="StudioLMS">
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
                alt="BrainZone LMS"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Course Title Dropdown Selector */}
          <div className="relative min-w-0 shrink" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsCourseDropdownOpen((prev) => !prev)}
              className="group flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-transparent hover:border-[#EAECF0] hover:bg-slate-50 transition-all cursor-pointer text-left max-w-[200px] sm:max-w-[280px] lg:max-w-[340px] shrink"
              title="Bấm để chuyển đổi khóa học đang thiết kế"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-mono font-bold text-[#667085]">#{currentCourse.id}</span>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${currentCourse.badgeClass}`}>
                    {currentCourse.statusText}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <h1 className="text-sm font-bold text-[#101828] truncate tracking-tight group-hover:text-[#D92D20] transition-colors max-w-[150px] sm:max-w-[220px] lg:max-w-[280px]">
                    {currentCourse.title}
                  </h1>
                  <span className={`material-symbols-outlined text-base text-[#667085] transition-transform duration-200 shrink-0 ${isCourseDropdownOpen ? 'rotate-180 text-[#101828]' : ''}`}>
                    expand_more
                  </span>
                </div>
              </div>
            </button>

            {/* Course Dropdown Popover Menu */}
            {isCourseDropdownOpen && (
              <div className="absolute left-0 mt-3 w-[340px] sm:w-[400px] bg-white border border-[#EAECF0] rounded-2xl shadow-xl p-4 z-50 animate-pop-in space-y-3">
                <div className="px-1 py-1 flex items-center justify-between border-b border-[#F2F4F7]">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-sm text-[#D92D20]">history</span>
                    <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">3 Khóa học gần đây</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 font-mono">
                    Gần đây
                  </span>
                </div>

                {/* 3 Latest Courses List */}
                <div className="space-y-1.5">
                  {instructorCourses.slice(0, 3).map((c) => {
                    const isActive = c.id === currentSelectedCourseId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCourse(c.id)}
                        className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 group border ${
                          isActive
                            ? 'bg-red-50/60 border-red-200'
                            : 'bg-white border-transparent hover:border-[#EAECF0] hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-mono font-bold ${isActive ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                              #{c.id}
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${c.badgeClass}`}>
                              {c.status === 'live' ? 'LIVE' : c.status === 'draft' ? 'NHÁP' : 'CHỜ DUYỆT'}
                            </span>
                            <span className="text-xs text-[#667085]">{c.updatedAt}</span>
                          </div>
                          <div className="text-xs font-bold text-[#101828] truncate mt-1 group-hover:text-[#D92D20]">
                            {c.title}
                          </div>
                        </div>
                        {isActive && (
                          <span className="material-symbols-outlined text-lg text-[#D92D20] shrink-0">check_circle</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCourseDropdownOpen(false);
                      setIsAllCoursesModalOpen(true);
                    }}
                    className="text-xs font-semibold text-[#344054] hover:text-[#D92D20] flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">view_list</span>
                    <span>Tất cả {instructorCourses.length} khóa học</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCourseDropdownOpen(false);
                      setIsNewCourseModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">add</span>
                    <span>Tạo mới</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Version Switcher, Action Buttons, Role Switcher & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Dual Version Mode Switcher Pill */}
          <div className="bg-[#F2F4F7] border border-[#EAECF0] rounded-xl p-1 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => handleSetVersionMode('live')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                currentVersionMode === 'live'
                  ? 'bg-white text-emerald-800 border border-emerald-200 shadow-2xs'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <span className="material-symbols-outlined text-base text-emerald-600">verified</span>
              <span className="hidden md:inline">Bản trực tiếp</span> v1.2
            </button>
            <button
              type="button"
              onClick={() => handleSetVersionMode('draft')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                currentVersionMode === 'draft'
                  ? 'bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs'
                  : 'text-[#667085] hover:text-[#101828]'
              }`}
            >
              <span className="material-symbols-outlined text-base text-amber-700">edit_document</span>
              <span className="hidden md:inline">Bản nháp</span> v1.3
            </button>
          </div>

          {/* Action Button: Discard Draft */}
          {currentVersionMode === 'draft' && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-all flex items-center gap-1 cursor-pointer"
              title="Hủy toàn bộ bản nháp song song"
            >
              <span className="material-symbols-outlined text-base text-rose-700">delete_sweep</span>
              <span className="hidden lg:inline">Hủy Nháp</span>
            </button>
          )}

          {/* Dynamic Action Button: Submit for Review */}
          <button
            type="button"
            onClick={() => setIsSubmitReviewModalOpen(true)}
            className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-1 cursor-pointer transition-all"
          >
            <span className="material-symbols-outlined text-base">send</span>
            <span className="hidden sm:inline">Gửi Duyệt</span>
            <span className="sm:hidden">Duyệt</span>
          </button>

          {/* Notification Bell */}
          <NotificationCenter
            variant="default"
            buttonClassName="relative p-2 sm:p-2.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#101828] transition-colors cursor-pointer flex items-center justify-center shadow-2xs"
            iconClassName="text-xl text-[#667085]"
            badgeSizeClassName="min-w-[17px] h-[17px] text-[10px]"
          />

          {/* Role Switcher */}
          <RoleSwitcher
            currentRole={SYSTEM_ROLES.INSTRUCTOR}
            buttonLabel="Giảng viên"
            buttonClassName="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#101828] transition-colors cursor-pointer shadow-2xs"
            onLogout={() => {
              logout();
              navigate('/login');
            }}
            logoutLabel="Đăng xuất Giảng viên"
          />

          {/* User Profile Button */}
          <button
            type="button"
            onClick={() => {
              setProfileModalTab('info');
              setIsProfileModalOpen(true);
            }}
            className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#101828] cursor-pointer transition-colors shadow-2xs"
            title="Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật"
          >
            <div className="w-8 h-8 rounded-full bg-[#101828] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0 overflow-hidden">
              {user?.avatarUrl ? (
                <img src={resolveAvatarUrl(user.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                instructorInitials
              )}
            </div>
            <div className="hidden sm:flex flex-col text-left min-w-0">
              <span className="text-sm font-bold text-[#101828] truncate leading-tight">{instructorName}</span>
              <span className="text-xs text-[#667085] font-medium leading-none">{instructorCode}</span>
            </div>
          </button>
        </div>
      </header>

      {/* ================= WORKSPACE (SIDEBAR + MAIN CONTENT) ================= */}
      <div className="flex-1 flex w-full min-h-0 overflow-hidden relative">
        
        {/* ================= STUDIO SIDEBAR ================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-white border-r border-[#EAECF0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* 1. Instructor Info Card */}
          <div
            onClick={() => {
              setProfileModalTab('info');
              setIsProfileModalOpen(true);
            }}
            className="p-3.5 border-b border-[#EAECF0] bg-white cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 shrink-0"
            title="Mở Hồ Sơ Cá Nhân & Cài Đặt Bảo Mật"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-[#101828] text-white flex items-center justify-center font-bold text-sm shadow-2xs overflow-hidden">
                {user?.avatarUrl ? (
                  <img src={resolveAvatarUrl(user.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  instructorInitials
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#101828] truncate">{instructorName}</div>
                <div className="text-xs text-[#667085] truncate">{instructorBio}</div>
                <div className="text-xs text-[#98A2B3] font-mono truncate">{instructorCode} • {instructorEmail}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMobileSidebarOpen(false);
              }}
              className="lg:hidden p-1.5 text-[#98A2B3] hover:text-[#101828] rounded-lg cursor-pointer"
              title="Đóng menu"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* 2. Navigation Tabs */}
          <nav className="flex-1 p-3 space-y-4 overflow-y-auto custom-scrollbar" role="tablist">
            
            {/* Group 0: TỔNG QUAN STUDIO */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
                Tổng Quan Studio
              </div>
              <div className="space-y-1">
                {/* Tab 0: Home */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'home'}
                  onClick={() => handleNavTab('home')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'home'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'home' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      dashboard
                    </span>
                    <span className="truncate">Trang Chủ &amp; Ưu Tiên</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 font-mono shrink-0">
                    3 GẤP
                  </span>
                </button>
              </div>
            </div>

            {/* Group 1: NỘI DUNG & TÀI NGUYÊN */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
                Nội Dung &amp; Tài Nguyên
              </div>
              <div className="space-y-1">
                {/* Tab 1: Curriculum */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'curriculum'}
                  onClick={() => handleNavTab('curriculum')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'curriculum'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'curriculum' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      account_tree
                    </span>
                    <span className="truncate">Đề Cương &amp; Bài Học</span>
                  </div>
                </button>

                {/* Tab 2: Media */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'media'}
                  onClick={() => handleNavTab('media')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'media'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'media' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      video_library
                    </span>
                    <span className="truncate">Video &amp; Tài Liệu</span>
                  </div>
                </button>

                {/* Tab 3: Quiz Bank */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'quizbank'}
                  onClick={() => handleNavTab('quizbank')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'quizbank'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'quizbank' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      quiz
                    </span>
                    <span className="truncate">Ngân Hàng Đề Thi</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 2: TƯƠNG TÁC & HỌC VIÊN */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
                Tương Tác &amp; Học Viên
              </div>
              <div className="space-y-1">
                {/* Tab 4: Q&A */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'qa'}
                  onClick={() => handleNavTab('qa')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'qa'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'qa' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      question_answer
                    </span>
                    <span className="truncate">Hỏi Đáp Học Viên</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#D92D20] text-white text-[10px] font-bold font-mono shrink-0">
                    3
                  </span>
                </button>

                {/* Tab 5: Announcements */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'announcements'}
                  onClick={() => handleNavTab('announcements')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'announcements'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'announcements' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      campaign
                    </span>
                    <span className="truncate">Bản Tin Khóa Học</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 3: BÁO CÁO & HIỆU SUẤT */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667085] font-mono">
                Báo Cáo &amp; Hiệu Suất
              </div>
              <div className="space-y-1">
                {/* Tab 6: Analytics */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'analytics'}
                  onClick={() => handleNavTab('analytics')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    activeTab === 'analytics'
                      ? 'bg-[#D92D20]/8 text-[#D92D20] font-semibold'
                      : 'text-[#475467] hover:bg-slate-50 hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`material-symbols-outlined text-lg shrink-0 ${activeTab === 'analytics' ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                      analytics
                    </span>
                    <span className="truncate">Báo Cáo &amp; Thống Kê</span>
                  </div>
                </button>
              </div>
            </div>

          </nav>

          {/* 3. Sidebar Footer */}
          <div className="p-3 border-t border-[#EAECF0] bg-white flex items-center justify-between text-xs text-[#667085]">
            <Link
              to="/"
              className="flex items-center gap-1.5 text-xs text-[#667085] hover:text-[#D92D20] transition-colors py-1 px-2 rounded-lg hover:bg-slate-50"
              title="Trở về cổng chính"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              <span className="font-medium">Về trang chủ</span>
            </Link>
            <span className="text-[10px] font-mono">v1.2 Studio</span>
          </div>
        </aside>

        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        {/* ================= RIGHT COLUMN: MAIN WORKSPACE ================= */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          
          {/* Dynamic Notice Banners */}
          <div className="px-4 sm:px-6 lg:px-8 pt-4 w-full space-y-2.5">
            {currentVersionMode === 'draft' && currentCourseStatus !== 'pending_review' && !hasRejectedFeedback && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start justify-between gap-3 text-xs sm:text-sm text-amber-900 shadow-2xs">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-xl text-amber-700 shrink-0 mt-0.5">info</span>
                  <div>
                    <strong className="font-bold text-amber-950">Chế độ Bản Nháp Song Song (Shadow Draft v1.3)</strong>
                    <p className="mt-0.5 text-amber-800 leading-relaxed text-xs">
                      Mọi thao tác thêm mới bài giảng, sửa đề cương và đính kèm tài liệu ở chế độ này hoàn toàn độc lập và không gây gián đoạn đến 14,820 học viên đang học bản trực tiếp v1.2.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSetVersionMode('live')}
                  className="text-xs sm:text-sm font-bold text-amber-900 hover:underline shrink-0 cursor-pointer"
                >
                  Xem Bản Trực Tiếp →
                </button>
              </div>
            )}

            {hasRejectedFeedback && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-xs sm:text-sm text-rose-900 shadow-2xs">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-xl text-rose-600 shrink-0 mt-0.5">report_problem</span>
                  <div>
                    <strong className="font-bold text-rose-950">Góp ý từ chối của Quản trị viên (Kiểm duyệt trước)</strong>
                    <p className="mt-0.5 text-rose-800 leading-relaxed text-xs">
                      "Vui lòng bổ sung đầy đủ video bài giảng cho bài 3.3 và cập nhật tài liệu mẫu docker-compose.yml trước khi nộp duyệt lại."
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHasRejectedFeedback(false)}
                  className="px-3 py-1.5 rounded-xl bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 font-bold text-xs cursor-pointer shadow-2xs shrink-0"
                >
                  Đã hiểu, tiếp tục sửa
                </button>
              </div>
            )}

            {currentCourseStatus === 'pending_review' && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-3 text-xs sm:text-sm text-blue-900 shadow-2xs">
                <span className="material-symbols-outlined text-xl text-blue-600 shrink-0">lock_clock</span>
                <div>
                  <strong className="font-bold text-blue-950">Khóa học đang trong hàng đợi kiểm duyệt: </strong>
                  <span className="text-blue-800 text-xs">
                    Toàn bộ thao tác chỉnh sửa đề cương và bài giảng tạm thời bị đóng băng để Quản trị viên thẩm định chất lượng.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* ================= MAIN SCROLLABLE CONTENT ================= */}
          <main ref={mainContentRef} className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1720px] mx-auto overflow-y-auto custom-scrollbar h-full space-y-6">
            {activeTab === 'home' && (
              <InstructorHomeTab
                currentCourse={currentCourse}
                setActiveTab={setActiveTab}
                handleSetVersionMode={handleSetVersionMode}
                setIsSubmitReviewModalOpen={setIsSubmitReviewModalOpen}
                handleQuickManageMedia={handleQuickManageMedia}
                handleOpenAddModule={handleOpenAddModule}
                handleOpenAddQuestion={handleOpenAddQuestion}
                handleOpenCreateAnnouncement={handleOpenCreateAnnouncement}
              />
            )}

            {activeTab === 'curriculum' && (
              <InstructorCurriculumTab
                courseData={courseData}
                setCourseData={setCourseData}
                expandedModules={expandedModules}
                setIsAssignQuestionsModalOpen={setIsAssignQuestionsModalOpen}
                setAssignQuizModuleIndex={setAssignQuizModuleIndex}
                setIsQuizScoreModalOpen={setIsQuizScoreModalOpen}
                setSelectedQuizDetail={setSelectedQuizDetail}
                handleToggleModuleExpand={handleToggleModuleExpand}
                handleExpandAllModules={handleExpandAllModules}
                handleOpenAddModule={handleOpenAddModule}
                handleOpenEditModule={handleOpenEditModule}
                handleMoveModule={handleMoveModule}
                handleDeleteModule={handleDeleteModule}
                handleOpenAddLesson={handleOpenAddLesson}
                handleOpenEditLesson={handleOpenEditLesson}
                handleDeleteLesson={handleDeleteLesson}
                handleToggleLessonFreePreview={handleToggleLessonFreePreview}
                handleQuickManageMedia={handleQuickManageMedia}
                addToast={addToast}
              />
            )}

            {activeTab === 'media' && (
              <InstructorMediaTab
                courseData={courseData}
                activeMediaLessonId={activeMediaLessonId}
                setActiveMediaLessonId={setActiveMediaLessonId}
                activeVideoTab={activeVideoTab}
                setActiveVideoTab={setActiveVideoTab}
                isUploadingVideo={isUploadingVideo}
                uploadProgress={uploadProgress}
                youtubeInputUrl={youtubeInputUrl}
                setYoutubeInputUrl={setYoutubeInputUrl}
                readingContentDraft={readingContentDraft}
                setReadingContentDraft={setReadingContentDraft}
                activeLesson={activeLesson}
                handleSimulateVideoUpload={handleSimulateVideoUpload}
                handleSaveYoutubeUrl={handleSaveYoutubeUrl}
                handleSaveReadingContent={handleSaveReadingContent}
                handleAddAttachmentDemo={handleAddAttachmentDemo}
                handleDeleteAttachment={handleDeleteAttachment}
              />
            )}

            {activeTab === 'quizbank' && (
              <InstructorQuizBankTab
                courseData={courseData}
                questionBank={questionBank}
                qBankModuleFilter={qBankModuleFilter}
                setQBankModuleFilter={setQBankModuleFilter}
                qBankDiffFilter={qBankDiffFilter}
                setQBankDiffFilter={setQBankDiffFilter}
                qBankSearch={qBankSearch}
                setQBankSearch={setQBankSearch}
                setIsCsvUploadModalOpen={setIsCsvUploadModalOpen}
                filteredQuestionBank={filteredQuestionBank}
                handleOpenAddQuestion={handleOpenAddQuestion}
                handleOpenEditQuestion={handleOpenEditQuestion}
                handleDeleteQuestion={handleDeleteQuestion}
              />
            )}

            {activeTab === 'qa' && (
              <InstructorQaTab
                qaThreads={qaThreads}
                qaFilter={qaFilter}
                setQaFilter={setQaFilter}
                qaReplyInputs={qaReplyInputs}
                setQaReplyInputs={setQaReplyInputs}
                filteredQaThreads={filteredQaThreads}
                handleTogglePinQa={handleTogglePinQa}
                handleToggleResolveQa={handleToggleResolveQa}
                handleSubmitQaReply={handleSubmitQaReply}
              />
            )}

            {activeTab === 'announcements' && (
              <InstructorAnnouncementsTab
                announcements={announcements}
                handleOpenCreateAnnouncement={handleOpenCreateAnnouncement}
                handleOpenEditAnnouncement={handleOpenEditAnnouncement}
                handleDeleteAnnouncement={handleDeleteAnnouncement}
              />
            )}

            {activeTab === 'analytics' && (
              <InstructorAnalyticsTab
                analyticsRange={analyticsRange}
                setAnalyticsRange={setAnalyticsRange}
                addToast={addToast}
              />
            )}
          </main>
        </div>
      </div>

      {/* ================= MODALS & DIALOGS (100% PURE REACT) ================= */}

      <AllCoursesModal
        isOpen={isAllCoursesModalOpen}
        onClose={() => setIsAllCoursesModalOpen(false)}
        instructorCourses={instructorCourses}
        currentSelectedCourseId={currentSelectedCourseId}
        allCoursesFilterStatus={allCoursesFilterStatus}
        setAllCoursesFilterStatus={setAllCoursesFilterStatus}
        allCoursesSearch={allCoursesSearch}
        setAllCoursesSearch={setAllCoursesSearch}
        handleSelectCourse={handleSelectCourse}
        setIsNewCourseModalOpen={setIsNewCourseModalOpen}
      />

      <NewCourseModal
        isOpen={isNewCourseModalOpen}
        onClose={() => setIsNewCourseModalOpen(false)}
        newCourseForm={newCourseForm}
        setNewCourseForm={setNewCourseForm}
        handleCreateCourseSubmit={handleCreateCourseSubmit}
      />

      <AddModuleModal
        isOpen={isAddModuleModalOpen}
        onClose={() => setIsAddModuleModalOpen(false)}
        editingModuleIndex={editingModuleIndex}
        moduleTitleInput={moduleTitleInput}
        setModuleTitleInput={setModuleTitleInput}
        handleSaveModule={handleSaveModule}
      />

      <AddLessonModal
        isOpen={isAddLessonModalOpen}
        onClose={() => setIsAddLessonModalOpen(false)}
        editingLessonIndex={editingLessonIndex}
        lessonForm={lessonForm}
        setLessonForm={setLessonForm}
        handleSaveLesson={handleSaveLesson}
      />

      <QuestionModal
        isOpen={isQuestionModalOpen}
        onClose={() => setIsQuestionModalOpen(false)}
        editingQuestionId={editingQuestionId}
        questionForm={questionForm}
        setQuestionForm={setQuestionForm}
        handleSaveQuestion={handleSaveQuestion}
        setIsCsvUploadModalOpen={setIsCsvUploadModalOpen}
        courseData={courseData}
      />

      <AssignQuestionsModal
        isOpen={isAssignQuestionsModalOpen}
        onClose={() => setIsAssignQuestionsModalOpen(false)}
        courseId={currentSelectedCourseId}
        courseData={courseData}
        assignQuizModuleIndex={assignQuizModuleIndex}
        questionBank={questionBank}
        selectedQuestionIdsForQuiz={selectedQuestionIdsForQuiz}
        setSelectedQuestionIdsForQuiz={setSelectedQuestionIdsForQuiz}
        setCourseData={setCourseData}
        addToast={addToast}
      />

      <QuizScoreModal
        isOpen={isQuizScoreModalOpen}
        onClose={() => setIsQuizScoreModalOpen(false)}
        selectedQuizDetail={selectedQuizDetail}
      />

      <AnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        editingAnnouncementIndex={editingAnnouncementIndex}
        announcementForm={announcementForm}
        setAnnouncementForm={setAnnouncementForm}
        handleSaveAnnouncement={handleSaveAnnouncement}
      />

      <SubmitReviewModal
        isOpen={isSubmitReviewModalOpen}
        onClose={() => setIsSubmitReviewModalOpen(false)}
        handleSubmitForReview={handleSubmitForReview}
        setIsChangeLogModalOpen={setIsChangeLogModalOpen}
      />

      <ChangeLogModal
        isOpen={isChangeLogModalOpen}
        onClose={() => setIsChangeLogModalOpen(false)}
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        confirmText={confirmModal.confirmText}
        confirmClass={confirmModal.confirmClass}
      />

      {/* 12. Bulk Question CSV Upload Modal */}
      <QuestionCsvUploadModal
        isOpen={isCsvUploadModalOpen}
        onClose={() => setIsCsvUploadModalOpen(false)}
        onImportQuestions={handleImportCsvQuestions}
        currentCourseModules={courseData.modules.map((m) => m.title)}
      />

      {/* Floating Demo Scenarios Bar */}
      <aside
        aria-label="Khung thử nghiệm kịch bản Studio"
        className="shrink-0 bg-white border-t border-[#EAECF0] px-4 py-2.5 flex items-center justify-between gap-4 text-xs z-30 shadow-2xs"
      >
        <div className="flex items-center gap-2 text-[#667085]">
          <span className="material-symbols-outlined text-base text-[#D92D20]">science</span>
          <span className="font-semibold hidden sm:inline">Chuyển kịch bản kiểm thử:</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleTestScenario('draft_edits')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currentVersionMode === 'draft' && currentCourseStatus === 'published' && !hasRejectedFeedback
                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                : 'bg-slate-50 border border-[#EAECF0] text-[#344054] hover:bg-slate-100'
            }`}
          >
            1. Bản nháp v1.3
          </button>
          <button
            type="button"
            onClick={() => handleTestScenario('rejected_feedback')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              hasRejectedFeedback
                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                : 'bg-slate-50 border border-[#EAECF0] text-[#344054] hover:bg-slate-100'
            }`}
          >
            2. Bị từ chối
          </button>
          <button
            type="button"
            onClick={() => handleTestScenario('frozen_review')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currentCourseStatus === 'pending_review'
                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                : 'bg-slate-50 border border-[#EAECF0] text-[#344054] hover:bg-slate-100'
            }`}
          >
            3. Chờ duyệt
          </button>
          <button
            type="button"
            onClick={() => handleTestScenario('live_only')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              currentVersionMode === 'live'
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : 'bg-slate-50 border border-[#EAECF0] text-[#344054] hover:bg-slate-100'
            }`}
          >
            4. Bản trực tiếp Live
          </button>
        </div>
      </aside>
    </div>
  );
}
