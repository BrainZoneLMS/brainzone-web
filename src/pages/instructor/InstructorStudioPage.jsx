import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/instructor-studio.css';
import { useAuth } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import { resolveAvatarUrl } from '../../api/auth-service';
import courseService from '../../api/course-service';
import communityService from '../../api/community-service';
import assessmentService, { assessmentClient } from '../../api/assessment-service';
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
import { stripChapterPrefix } from '../../utils/curriculumFormatters';

// Subcomponents & Tabs
import InstructorHomeTab from '../../components/instructor/tabs/InstructorHomeTab';
import InstructorCourseManagementTab from '../../components/instructor/tabs/InstructorCourseManagementTab';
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
import CreateQuestionBankModal from '../../components/instructor/modals/CreateQuestionBankModal';
import AssignQuestionsModal from '../../components/instructor/modals/AssignQuestionsModal';
import QuizScoreModal from '../../components/instructor/modals/QuizScoreModal';
import AnnouncementModal from '../../components/instructor/modals/AnnouncementModal';
import SubmitReviewModal from '../../components/instructor/modals/SubmitReviewModal';
import ChangeLogModal from '../../components/instructor/modals/ChangeLogModal';
import ConfirmModal from '../../components/instructor/modals/ConfirmModal';


// Danh mục thực thể mặc định khớp chuẩn Database PostgreSQL course_db.categories (V2__seed_categories.sql)
export const DEFAULT_BACKEND_CATEGORIES = [
  { id: 'b0000000-0000-0000-0000-000000000001', name: 'Backend Engineering', slug: 'backend-engineering' },
  { id: 'b0000000-0000-0000-0000-000000000002', name: 'Frontend Development', slug: 'frontend-development' },
  { id: 'b0000000-0000-0000-0000-000000000003', name: 'Cơ sở dữ liệu', slug: 'co-so-du-lieu' },
  { id: 'b0000000-0000-0000-0000-000000000004', name: 'Trí tuệ nhân tạo', slug: 'tri-tue-nhan-tao' },
  { id: 'b0000000-0000-0000-0000-000000000005', name: 'DevOps & Hạ tầng', slug: 'devops-ha-tang' },
  { id: 'b0000000-0000-0000-0000-000000000006', name: 'Kiến trúc Phần mềm', slug: 'kien-truc-phan-mem' },
  { id: 'b0000000-0000-0000-0000-000000000007', name: 'Lập trình Di động', slug: 'lap-trinh-di-dong' },
  { id: 'b0000000-0000-0000-0000-000000000008', name: 'An toàn thông tin & Kiểm thử', slug: 'an-toan-thong-tin-kiem-thu' }
];

export const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * Chuẩn hóa cờ học thử miễn phí từ nhiều định dạng DTO của backend (Live Course / Shadow Draft)
 */
const resolveLessonFreePreview = (lesson) =>
  Boolean(lesson?.isFreePreview ?? lesson?.freePreview ?? lesson?.isPreview);

/**
 * Kiểm tra ID hợp lệ từ backend CSDL (hỗ trợ cả UUID lẫn định danh chuỗi như c-01, CRS-1001)
 * và chỉ loại trừ các ID tạm cục bộ chưa lưu vào CSDL (ví dụ mod-12345, les-1-1).
 */
export const isValidBackendId = (id) => {
  if (!id || typeof id !== 'string') return false;
  const s = id.trim();
  if (!s || s === 'NONE' || s === 'undefined' || s === 'null') return false;
  if ((s.startsWith('mod-') || s.startsWith('les-') || s.startsWith('anc-')) && !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(s)) {
    return false;
  }
  return true;
};

const normalizeModuleQuiz = (rawQuiz, fallbackTitle = 'Module') => {
  if (!rawQuiz || typeof rawQuiz !== 'object') return null;
  const quizId = rawQuiz.id || rawQuiz.quizId || rawQuiz.quiz_id || rawQuiz.quizz_id;
  if (!quizId) return null;
  const assignedQuestionIds = Array.isArray(rawQuiz.questions)
    ? rawQuiz.questions.map((q) => q.questionId || q.id).filter(Boolean)
    : (Array.isArray(rawQuiz.assignedQuestionIds) ? rawQuiz.assignedQuestionIds : []);
  const qCount =
    rawQuiz.totalQuestions ??
    rawQuiz.questionCount ??
    (assignedQuestionIds.length > 0 ? assignedQuestionIds.length : 0);
  return {
    id: quizId,
    quizId,
    title: rawQuiz.title || `Bài Kiểm Tra Đánh Giá: ${fallbackTitle}`,
    description: rawQuiz.description || '',
    duration: Number(rawQuiz.durationMinutes ?? rawQuiz.duration ?? 30),
    passScore: Number(rawQuiz.passingScorePercent ?? rawQuiz.passScore ?? 80),
    maxRetakes: Number(rawQuiz.maxRetakes ?? 3),
    shuffleQuestions: rawQuiz.shuffleQuestions !== undefined ? Boolean(rawQuiz.shuffleQuestions) : true,
    status: rawQuiz.status || 'DRAFT',
    questionCount: Number(qCount),
    assignedQuestionIds
  };
};

export default function InstructorStudioPage() {
  const navigate = useNavigate();
  const { user, fetchMe, logout } = useAuth();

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
      // AuthContext đã tự gọi fetchMe() khi khởi tạo phiên; chỉ gọi bổ sung nếu chưa có userId
      if (!user?.userId) {
        fetchMe();
      }
    }
  }, [fetchMe, navigate]);

  // Thông tin Giảng viên
  const instructorName = user?.fullName || 'Nam Master';
  const instructorBio = user?.bio || 'Developer Engineering • Giảng viên BrainZone';
  const instructorInitials = instructorName.split(' ').filter(Boolean).map((w) => w[0]).slice(-2).join('').toUpperCase() || 'NM';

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
  const [categories, setCategories] = useState(DEFAULT_BACKEND_CATEGORIES);
  const [instructorCourses, setInstructorCourses] = useState([]);
  const [currentSelectedCourseId, setCurrentSelectedCourseId] = useState('');
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const [currentVersionMode, setCurrentVersionMode] = useState('draft'); // 'live' | 'draft'
  const [hasRejectedFeedback, setHasRejectedFeedback] = useState(false);

  const fallbackCourse = useMemo(() => ({
    id: 'NONE',
    title: 'Chưa có khóa học',
    code: '#CRS-NONE',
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

  const currentCourseStatus = (currentCourse?.status || 'draft').toLowerCase(); // 'draft' | 'pending_review' | 'published' | 'rejected'
  const isCoursePendingReview = currentCourseStatus === 'pending_review' || currentCourseStatus === 'review';

  const guardPendingReviewLock = useCallback(() => {
    if (!isCoursePendingReview) return false;
    addToast(
      'Khóa học đang chờ duyệt',
      'Toàn bộ thao tác chỉnh sửa đề cương và bài giảng tạm thời bị đóng băng để Quản trị viên kiểm duyệt.',
      'warning'
    );
    return true;
  }, [isCoursePendingReview, addToast]);

  // Curriculum Data State
  const [courseData, setCourseData] = useState({ title: '', modules: [] });
  const [expandedModules, setExpandedModules] = useState({});
  const [loadingQuizModules, setLoadingQuizModules] = useState({});

  // Question Bank State
  const [questionBank, setQuestionBank] = useState([]);
  const [qBankModuleFilter, setQBankModuleFilter] = useState('all');
  const [qBankDiffFilter, setQBankDiffFilter] = useState('all');
  const [qBankSearch, setQBankSearch] = useState('');

  // Q&A State
  const [qaThreads, setQaThreads] = useState([]);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'unresolved' | 'pinned'
  const [qaReplyInputs, setQaReplyInputs] = useState({});

  // Announcements State
  const [announcements, setAnnouncements] = useState([]);

  // Media Tab State
  const [activeMediaLessonId, setActiveMediaLessonId] = useState('les-1-1');
  const [activeVideoTab, setActiveVideoTab] = useState('minio'); // 'minio' | 's3' | 'youtube'
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [attachmentUploadProgress, setAttachmentUploadProgress] = useState(0);
  const [youtubeInputUrl, setYoutubeInputUrl] = useState('');
  const [readingContentDraft, setReadingContentDraft] = useState('');

  // All Courses Modal State
  const [isAllCoursesModalOpen, setIsAllCoursesModalOpen] = useState(false);
  const [allCoursesFilterStatus, setAllCoursesFilterStatus] = useState('all');
  const [allCoursesSearch, setAllCoursesSearch] = useState('');

  // New Course Modal State (Chuẩn UC-INS-01 & Cập nhật thông tin khóa học)
  const [isNewCourseModalOpen, setIsNewCourseModalOpen] = useState(false);
  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [newCourseForm, setNewCourseForm] = useState({
    title: '',
    id: '',
    code: '',
    categoryId: DEFAULT_BACKEND_CATEGORIES[0].id,
    category: DEFAULT_BACKEND_CATEGORIES[0].name,
    price: 0,
    level: 'BEGINNER',
    learningMode: 'FREE',
    estimatedDuration: '24',
    language: 'vi',
    description: '',
    whatYouWillLearn: '',
    skillsAcquired: '',
    toolsLearned: '',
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

  // Question Banks & Question Modal State (chuẩn luồng /question-banks & /questions)
  const [questionBanks, setQuestionBanks] = useState([]);
  const [activeBankId, setActiveBankId] = useState('');
  const [isCreateBankModalOpen, setIsCreateBankModalOpen] = useState(false);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [isCsvUploadModalOpen, setIsCsvUploadModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState({
    bankId: '',
    module: 'Module 1',
    type: 'single',
    difficulty: 'medium',
    defaultPoints: 1.0,
    content: '',
    explanation: '',
    options: [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ]
  });

  // Assign Questions to Quiz Modal State
  const [isAssignQuestionsModalOpen, setIsAssignQuestionsModalOpen] = useState(false);
  const [assignQuizModuleIndex, setAssignQuizModuleIndex] = useState(null);
  const [selectedQuestionIdsForQuiz, setSelectedQuestionIdsForQuiz] = useState([]);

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
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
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
        if (les.id === activeMediaLessonId || les.lessonId === activeMediaLessonId) return les;
      }
    }
    return courseData.modules[0]?.lessons[0] || null;
  }, [courseData, activeMediaLessonId]);

  // Tự động đồng bộ activeMediaLessonId khi danh sách bài học có sẵn hoặc khi ID hiện tại không tồn tại
  useEffect(() => {
    if (!courseData.modules || courseData.modules.length === 0) return;
    const exists = courseData.modules.some((m) =>
      (m.lessons || []).some((l) => (l.lessonId || l.id) === activeMediaLessonId)
    );
    if (!exists) {
      const firstLesson = courseData.modules[0]?.lessons?.[0];
      if (firstLesson) {
        setActiveMediaLessonId(firstLesson.lessonId || firstLesson.id);
      }
    }
  }, [courseData.modules, activeMediaLessonId]);

  useEffect(() => {
    if (activeLesson) {
      setReadingContentDraft(activeLesson.content || '');
      setYoutubeInputUrl(activeLesson.videoUrl || '');
    }
  }, [activeLesson]);

  // Tự động tải danh sách tài liệu đính kèm thực tế từ backend khi chọn bài học
  useEffect(() => {
    const targetLessonId = activeLesson?.lessonId || activeLesson?.id;
    if (targetLessonId && isValidBackendId(targetLessonId)) {
      courseService.getLessonAttachments(targetLessonId)
        .then((res) => {
          const list = res?.data || res || [];
          if (Array.isArray(list) && list.length > 0) {
            const mapped = list.map((a) => {
              const ext = (a.fileName?.split('.').pop() || 'pdf').toLowerCase();
              const fileSizeBytes = Number(a.fileSizeBytes || 0);
              const formattedSize = fileSizeBytes > 1024 * 1024
                ? `${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
                : `${Math.max(1, Math.round(fileSizeBytes / 1024))} KB`;
              return {
                id: a.attachmentId,
                attachmentId: a.attachmentId,
                name: a.fileName,
                fileName: a.fileName,
                size: formattedSize,
                fileSizeBytes: fileSizeBytes,
                type: ext.toUpperCase(),
                ext: ext,
                url: a.downloadUrl || a.storagePath,
                downloadUrl: a.downloadUrl,
                storagePath: a.storagePath
              };
            });
            setCourseData((prev) => ({
              ...prev,
              modules: (prev.modules || []).map((m) => ({
                ...m,
                lessons: (m.lessons || []).map((l) =>
                  (l.lessonId || l.id) === targetLessonId
                    ? {
                        ...l,
                        attachments: [
                          ...mapped,
                          ...(l.attachments || []).filter(
                            (att) => att.isNewInDraft && !mapped.some((m) => (m.attachmentId || m.id) === (att.attachmentId || att.id))
                          )
                        ]
                      }
                    : l
                )
              }))
            }));
          }
        })
        .catch((err) => {
          console.debug('[getLessonAttachments] Note:', err?.message);
        });
    }
  }, [activeLesson?.lessonId, activeLesson?.id]);

  // 0. Đồng bộ Cây Danh mục từ Backend API thật (GET /api/v1/categories)
  useEffect(() => {
    courseService.getCategories()
      .then((res) => {
        const data = res?.data || res;
        const list = Array.isArray(data) ? data : (data?.content || (Array.isArray(res) ? res : []));
        const flattened = [];
        const extract = (items) => {
          if (!Array.isArray(items)) return;
          for (const item of items) {
            const catId = item.categoryId || item.id;
            const catName = item.name || item.title;
            if (catId && catName) {
              flattened.push({
                id: String(catId),
                categoryId: String(catId),
                name: catName,
                slug: item.slug || ''
              });
            }
            if (item.children && Array.isArray(item.children)) {
              extract(item.children);
            }
          }
        };
        extract(list);
        if (flattened.length > 0) {
          setCategories(flattened);
        }
      })
      .catch((err) => {
        console.warn('[InstructorStudio] getCategories API fallback:', err.message);
      });
  }, []);

  // Tính toán số lượng vấn đề thực tế cần giảng viên lưu ý/xử lý
  const pendingIssuesCount = useMemo(() => {
    let count = 0;
    const mods = courseData.modules || [];
    if (mods.length === 0) count++;
    const lessons = mods.flatMap((m) => m.lessons || []);
    if (lessons.length === 0 && mods.length > 0) count++;
    const emptyMedia = lessons.filter((l) => !l.videoUrl && !l.content && !l.readingContent);
    if (emptyMedia.length > 0) count++;
    const unrepliedQa = (qaThreads || []).filter((t) => !(t.isResolved ?? t.resolved));
    if (unrepliedQa.length > 0) count += unrepliedQa.length;
    return count;
  }, [courseData.modules, qaThreads]);

  const categoriesRef = useRef(categories);
  categoriesRef.current = categories;
  const selectedCourseIdRef = useRef(currentSelectedCourseId);
  selectedCourseIdRef.current = currentSelectedCourseId;

  // 1. Đồng bộ Danh sách Khóa học của Giảng viên qua Course Service (GET /api/v1/instructor/courses)
  const fetchInstructorCourses = useCallback(async () => {
    try {
      let res;
      try {
        res = await courseService.getInstructorCourses({ size: 50 });
      } catch {
        res = await courseService.getCourses({ size: 50 });
      }
      const data = res?.data || res;
      const list = Array.isArray(data)
        ? data
        : (data?.content || data?.items || (Array.isArray(res) ? res : null));

      if (Array.isArray(list) && list.length > 0) {
        const currentCats = categoriesRef.current || [];
        const mapped = list.map((c) => {
          const realId = c.courseId || c.id;
          const foundCat = currentCats.find((cat) => String(cat.id || cat.categoryId) === String(c.categoryId));
          const categoryName = c.categoryName
            || foundCat?.name
            || c.category
            || 'Chuyên đề Công nghệ';

          return {
            id: realId,
            courseId: realId,
            title: c.title,
            code: '#' + String(realId).slice(0, 8).toUpperCase(),
            status: (c.status || 'draft').toLowerCase(),
            statusLabel: c.status === 'PUBLISHED' ? 'ĐANG CHẠY' : (c.status === 'PENDING_REVIEW' ? 'ĐANG DUYỆT' : 'BẢN NHÁP'),
            statusBadgeClass: c.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700',
            badgeClass: c.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700',
            statusText: c.status === 'PUBLISHED' ? 'ĐÃ XUẤT BẢN' : (c.status === 'PENDING_REVIEW' ? 'CHỜ DUYỆT' : 'BẢN NHÁP (Draft)'),
            categoryId: c.categoryId,
            category: categoryName,
            level: c.level || 'BEGINNER',
            learningMode: c.learningMode || 'FREE',
            studentsCount: c.enrolledCount || 0,
            students: (c.enrolledCount || 0).toLocaleString(),
            studentsLabel: `${(c.enrolledCount || 0).toLocaleString()} học viên`,
            rating: c.ratingAvg ? Number(c.ratingAvg).toFixed(1) : (c.ratingAverage ? Number(c.ratingAverage).toFixed(1) : '5.0'),
            reviewCount: c.ratingCount || c.reviewCount || 0,
            lessonsCount: c.totalLessons || 0,
            modules: c.totalChapters || 0,
            durationHours: c.estimatedDurationHours ? `${c.estimatedDurationHours}h` : (c.totalDurationSeconds ? `${Math.round(c.totalDurationSeconds / 3600)}h` : '24h'),
            price: c.price || 0,
            thumbnail: c.thumbnailUrl || c.thumbnail,
            description: c.description || c.shortDescription || '',
            whatYouWillLearn: c.whatYouWillLearn || [],
            skillsGained: c.skillsGained || [],
            toolsUsed: c.toolsUsed || [],
            lastUpdated: c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('vi-VN') : 'Gần đây',
            updatedAt: c.updatedAt ? new Date(c.updatedAt).toLocaleDateString('vi-VN') : 'Gần đây',
            version: `v${c.version || '1.0'}`,
            raw: c
          };
        });
        setInstructorCourses(mapped);
        const curId = selectedCourseIdRef.current;
        if (!curId || !mapped.some((c) => c.id === curId)) {
          setCurrentSelectedCourseId(mapped[0]?.id || '');
        }
      } else if (Array.isArray(list) && list.length === 0) {
        setInstructorCourses([]);
        setCurrentSelectedCourseId('');
      }
    } catch (err) {
      console.warn('[InstructorStudio] fetch courses error fallback:', err.message);
    }
  }, []);

  useEffect(() => {
    fetchInstructorCourses();
  }, [fetchInstructorCourses]);

  // 2. Đồng bộ Đề cương bài giảng chi tiết của khóa học đang chọn (API 12: GET /api/v1/instructor/courses/{id})
  const fetchCourseDetail = useCallback(async (targetId = currentSelectedCourseId) => {
    if (!targetId || targetId === 'NONE') return;
    try {
      let res;
      try {
        // API 12: GET /api/v1/instructor/courses/{id}
        res = await courseService.getInstructorCourseById(targetId);
      } catch {
        res = await courseService.getCurriculum(targetId);
      }

      const data = res?.data || res;
      const mods = Array.isArray(data) ? data : (data?.chapters || data?.modules || null);
      if (Array.isArray(mods)) {
        if (mods.length > 0) {
          setCourseData((prev) => ({
            ...prev,
            title: data?.title || prev.title,
            modules: mods.map((m, mIdx) => {
              const realChapId = m.chapterId || m.id || `mod-${mIdx + 1}`;
              const rawQuiz = m.quiz || (Array.isArray(m.quizzes) && m.quizzes.length > 0 ? m.quizzes[0] : null);
              const normalizedQuiz = normalizeModuleQuiz(rawQuiz, m.title || `Module ${mIdx + 1}`);
              return {
                id: realChapId,
                chapterId: realChapId,
                title: m.title || `Module ${mIdx + 1}`,
                isNewInDraft: Boolean(m.isNewInDraft),
                quizzes: Array.isArray(m.quizzes) ? m.quizzes : undefined,
                quiz: normalizedQuiz,
                lessons: (m.lessons || []).map((l, lIdx) => {
                  const realLesId = l.lessonId || l.id || `les-${mIdx + 1}-${lIdx + 1}`;
                  return {
                    id: realLesId,
                    lessonId: realLesId,
                    title: l.title,
                    type: l.lessonType?.toLowerCase() === 'reading' ? 'reading' : 'video',
                    freePreview: resolveLessonFreePreview(l),
                    videoSource: l.videoSource || 'minio',
                    videoUrl: l.videoUrl || '',
                    duration: l.videoDurationSeconds
                      ? `${Math.floor(l.videoDurationSeconds / 60)}:${String(l.videoDurationSeconds % 60).padStart(2, '0')}`
                      : (l.durationSeconds ? `${Math.floor(l.durationSeconds / 60)}:${String(l.durationSeconds % 60).padStart(2, '0')}` : '20:00'),
                    content: l.content || l.readingContent || '',
                    attachments: l.attachments || []
                  };
                })
              };
            })
          }));
        } else {
          setCourseData((prev) => ({ ...prev, title: data?.title || prev.title, modules: [] }));
        }
      }

      // Đồng bộ trạng thái thực tế mới nhất từ CSDL máy chủ vào danh sách khóa học
      if (data?.status) {
        const fetchedStatus = String(data.status).toLowerCase();
        setInstructorCourses((prev) =>
          prev.map((c) => {
            if (c.id === targetId) {
              const isPublished = fetchedStatus === 'published';
              const isPending = fetchedStatus === 'pending_review' || fetchedStatus === 'review';
              return {
                ...c,
                status: fetchedStatus,
                statusLabel: isPublished ? 'ĐANG CHẠY' : (isPending ? 'ĐANG DUYỆT' : 'BẢN NHÁP'),
                statusBadgeClass: isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700',
                badgeClass: isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700',
                statusText: isPublished ? 'ĐÃ XUẤT BẢN' : (isPending ? 'CHỜ DUYỆT' : 'BẢN NHÁP (Draft)'),
                version: data.version !== undefined ? data.version : c.version
              };
            }
            return c;
          })
        );
      }
    } catch (err) {
      console.warn('[InstructorStudio] getInstructorCourseById fallback:', err.message);
    }
  }, [currentSelectedCourseId]);

  useEffect(() => {
    fetchCourseDetail(currentSelectedCourseId);
  }, [currentSelectedCourseId, fetchCourseDetail]);

  // 3. Đồng bộ Danh sách Thảo luận Q&A từ Community Service (mục 5.1)
  useEffect(() => {
    if ((activeTab === 'qa' || activeTab === 'home') && currentSelectedCourseId && currentSelectedCourseId !== 'NONE') {
      communityService.getCourseDiscussions(currentSelectedCourseId, { modules: courseData.modules })
        .then((list) => {
          if (Array.isArray(list)) {
            if (list.length > 0) {
              const mapped = list.map((t) => ({
                id: t.id || t.threadId,
                lessonId: t.lessonId || 'les-1-1',
                lessonTitle: t.lessonTitle || 'Bài giảng',
                studentName: t.authorName || t.studentName || 'Học viên',
                studentInitials: (t.authorName || t.studentName || 'HV').slice(0, 2).toUpperCase(),
                time: t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                title: t.title || 'Câu hỏi thảo luận',
                content: t.content || '',
                videoTimestamp: t.videoTimestampSeconds
                  ? `${Math.floor(t.videoTimestampSeconds / 60)}:${String(t.videoTimestampSeconds % 60).padStart(2, '0')}`
                  : '00:00',
                isResolved: Boolean(t.isResolved ?? t.resolved),
                isPinned: Boolean(t.isPinned ?? t.pinned),
                replies: (t.answers || []).map((a) => ({
                  id: a.id || a.answerId,
                  author: a.authorName || (a.isInstructorAnswer ? 'Giảng viên' : 'Học viên'),
                  role: a.authorRole || (a.isInstructorAnswer ? 'Giảng viên' : 'Thành viên'),
                  time: a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
                  content: a.content || ''
                }))
              }));
              setQaThreads(mapped);
            } else {
              setQaThreads([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getCourseDiscussions fallback:', err.message));
    }
  }, [activeTab, currentSelectedCourseId, courseData.modules]);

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
            } else {
              setAnnouncements([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getCourseAnnouncements fallback:', err.message));
    }
  }, [activeTab, currentSelectedCourseId]);

  // 5. Đồng bộ Ngân hàng câu hỏi từ Assessment Service (GET /api/v1/instructor/question-banks)
  useEffect(() => {
    const isQuizBankTab = activeTab === 'quizbank' || activeTab === 'quizBank';
    if (isQuizBankTab || activeTab === 'home') {
      assessmentService.getQuestionBanks()
        .then(async (res) => {
          const pageData = res?.data || res;
          const list = pageData?.data || pageData?.content || (Array.isArray(pageData) ? pageData : []);
          if (list.length > 0) {
            setQuestionBanks(list);
            const currentId = activeBankId && list.some((b) => b.id === activeBankId)
              ? activeBankId
              : list[0].id;
            setActiveBankId(currentId);

            // Tải chi tiết ngân hàng câu hỏi để lấy danh sách questions
            const detailRes = await assessmentService.getQuestionBankDetail(currentId).catch(() => null);
            const detail = detailRes?.data || detailRes;
            const rawQuestions = detail?.questions || [];
            const mapped = rawQuestions.map((q) => ({
              id: q.id,
              bankId: q.bankId || currentId,
              module: 'Module 1',
              type: q.questionType === 'MULTIPLE_CHOICE' ? 'multiple' : (q.questionType === 'TRUE_FALSE' ? 'boolean' : 'single'),
              difficulty: 'medium',
              defaultPoints: q.defaultPoints ?? 1.0,
              content: q.questionText,
              explanation: q.explanation || '',
              options: (q.answers || []).map((a) => ({
                id: a.id,
                text: a.answerText,
                isCorrect: Boolean(a.isCorrect)
              }))
            }));
            setQuestionBank(mapped);
          } else if (isQuizBankTab) {
            // Chỉ khởi tạo ngân hàng mặc định khi giảng viên mở trực tiếp tab Ngân Hàng Đề Thi
            const newBankRes = await assessmentService.createQuestionBank({
              name: 'Ngân Hàng Đề Thi Chính',
              description: 'Ngân hàng lưu trữ câu hỏi khảo thí của giảng viên'
            }).catch(() => null);
            const created = newBankRes?.data || newBankRes;
            if (created?.id) {
              setQuestionBanks([created]);
              setActiveBankId(created.id);
              setQuestionBank([]);
            }
          }
        })
        .catch((err) => console.warn('[InstructorStudio] getQuestionBanks fallback:', err.message));
    }
  }, [activeTab, activeBankId]);

  // =========================================================================
  // ACTIONS & HANDLERS
  // =========================================================================

  const handleSelectCourse = useCallback((courseId) => {
    setCurrentSelectedCourseId(courseId);
    setIsCourseDropdownOpen(false);
    setIsAllCoursesModalOpen(false);
    const found = instructorCourses.find((c) => c.id === courseId);
    if (found) {
      setCurrentVersionMode(found.status === 'published' ? 'live' : 'draft');
      addToast('Chuyển đổi khóa học', `Đang quản trị: ${found.title} (#${found.id})`, 'info');
    }
  }, [instructorCourses, addToast]);

  const fetchModuleQuizById = useCallback(async (modId, moduleSnapshot = null) => {
    const mod = moduleSnapshot || courseData.modules.find((m) => m.id === modId || m.chapterId === modId);
    const chapterId = mod?.chapterId || mod?.id || modId;
    if (!chapterId || !UUID_REGEX.test(String(chapterId))) return;

    setLoadingQuizModules((prev) => ({ ...prev, [modId]: true }));
    try {
      let existingQuizId =
        mod?.quiz?.id ||
        mod?.quiz?.quizId ||
        mod?.quizId ||
        (Array.isArray(mod?.quizzes) && (mod.quizzes[0]?.id || mod.quizzes[0]?.quizId)) ||
        null;
      if (existingQuizId && !UUID_REGEX.test(String(existingQuizId))) {
        existingQuizId = null;
      }

      let chapterQuizSummary = null;
      // Chỉ gọi API phụ getChapterQuizzes khi dữ liệu module chưa được backend nhúng sẵn mảng quizzes
      if (!Array.isArray(mod?.quizzes)) {
        try {
          const qRes = await courseService.getChapterQuizzes(chapterId);
          const qList = Array.isArray(qRes) ? qRes : (qRes?.quizzes || qRes?.data || []);
          if (Array.isArray(qList) && qList.length > 0) {
            const matched = existingQuizId
              ? qList.find((q) => (q.id || q.quizId || q.quiz_id || q.quizz_id) === existingQuizId)
              : null;
            chapterQuizSummary = matched || qList[0];
            const foundId =
              chapterQuizSummary?.id ||
              chapterQuizSummary?.quizId ||
              chapterQuizSummary?.quiz_id ||
              chapterQuizSummary?.quizz_id;
            if (foundId && UUID_REGEX.test(String(foundId))) {
              existingQuizId = foundId;
            }
          }
        } catch (err) {
          console.warn('[InstructorStudio] getChapterQuizzes notice:', err?.message);
        }
      }

      if (!existingQuizId) {
        try {
          const cachedQuizId = localStorage.getItem(`quiz_chapter_${chapterId}`);
          if (cachedQuizId && UUID_REGEX.test(cachedQuizId)) {
            existingQuizId = cachedQuizId;
          }
        } catch {
          // ignore storage error
        }
      }

      if (!existingQuizId) {
        return;
      }

      let quizDetail = null;
      try {
        const detailRes = await assessmentService.getInstructorQuizDetail(existingQuizId);
        quizDetail = detailRes?.data || detailRes;
      } catch {
        try {
          const ovRes = await assessmentService.getQuizOverview(existingQuizId);
          quizDetail = ovRes?.data || ovRes;
        } catch {
          try {
            const rawRes = await assessmentClient.get(`/api/v1/quizzes/${existingQuizId}`);
            quizDetail = rawRes?.data || rawRes;
          } catch {
            // Fallback to chapterQuizSummary if detail endpoints are unavailable
          }
        }
      }

      const merged = {
        ...(chapterQuizSummary || {}),
        ...(quizDetail && typeof quizDetail === 'object' ? quizDetail : {})
      };
      if (!merged.id && !merged.quizId && !merged.quiz_id && !merged.quizz_id) {
        merged.id = existingQuizId;
      }

      const normalizedQuiz = normalizeModuleQuiz(merged, mod?.title || 'Module');
      if (normalizedQuiz) {
        setCourseData((prev) => ({
          ...prev,
          modules: (prev.modules || []).map((m) =>
            (m.id === modId || m.chapterId === chapterId)
              ? { ...m, quiz: normalizedQuiz }
              : m
          )
        }));
      }
    } finally {
      setLoadingQuizModules((prev) => ({ ...prev, [modId]: false }));
    }
  }, [courseData.modules]);

  const handleToggleModuleExpand = useCallback((modId) => {
    const willExpand = !expandedModules[modId];
    setExpandedModules((prev) => ({ ...prev, [modId]: willExpand }));
    if (willExpand) {
      fetchModuleQuizById(modId);
    }
  }, [expandedModules, fetchModuleQuizById]);

  const handleExpandAllModules = useCallback((expand = true) => {
    const updated = {};
    courseData.modules.forEach((m) => {
      updated[m.id] = expand;
    });
    setExpandedModules(updated);
    if (expand) {
      courseData.modules.forEach((m) => {
        fetchModuleQuizById(m.id, m);
      });
    }
  }, [courseData.modules, fetchModuleQuizById]);

  // Module Add / Edit
  const handleOpenAddModule = useCallback(() => {
    if (guardPendingReviewLock()) return;
    setEditingModuleIndex(null);
    setModuleTitleInput('');
    setIsAddModuleModalOpen(true);
  }, [guardPendingReviewLock]);

  const handleOpenEditModule = useCallback((index) => {
    if (guardPendingReviewLock()) return;
    setEditingModuleIndex(index);
    setModuleTitleInput(courseData.modules[index]?.title || '');
    setIsAddModuleModalOpen(true);
  }, [courseData.modules, guardPendingReviewLock]);

  // Helper chuẩn hóa cấu trúc payload tương thích 100% với backend CourseDraftServiceImpl (BR-COURSE-01 & BR-COURSE-04)
  const formatShadowDraftPayload = useCallback((modules, extraCourseData = {}) => {
    const formattedChapters = (modules || []).map((m, mIdx) => ({
      chapterId: (m.chapterId && isValidBackendId(m.chapterId)) ? m.chapterId : null,
      title: stripChapterPrefix(m.title) || m.title || `Nội dung phần ${mIdx + 1}`,
      description: m.description || '',
      sortOrder: mIdx + 1,
      lessons: (m.lessons || []).map((l, lIdx) => ({
        lessonId: (l.lessonId && isValidBackendId(l.lessonId)) ? l.lessonId : null,
        title: l.title || `Bài ${lIdx + 1}`,
        lessonType: (l.type || l.lessonType || 'VIDEO').toUpperCase() === 'READING' ? 'READING' : 'VIDEO',
        sortOrder: lIdx + 1,
        isFreePreview: resolveLessonFreePreview(l),
        videoSourceType: (l.videoSource || 'minio').toUpperCase() === 'YOUTUBE' ? 'YOUTUBE' : 'MINIO',
        videoUrl: l.videoUrl || '',
        videoDurationSeconds: l.videoDurationSeconds || l.durationSeconds || 900,
        videoStatus: (() => {
          const raw = (l.videoStatus || '').toUpperCase();
          if (['READY', 'PENDING_UPLOAD', 'FAILED'].includes(raw)) return raw;
          return l.videoUrl ? 'READY' : 'PENDING_UPLOAD';
        })(),
        readingContent: l.content || l.readingContent || '',
        readingEstimatedMinutes: l.readingEstimatedMinutes || 15,
        attachments: l.attachments || []
      }))
    }));

    return {
      title: currentCourse?.title || extraCourseData.title || '',
      shortDescription: currentCourse?.shortDescription || extraCourseData.shortDescription || '',
      description: currentCourse?.description || extraCourseData.description || '',
      categoryId: (currentCourse?.categoryId && isValidBackendId(currentCourse.categoryId)) ? currentCourse.categoryId : (extraCourseData.categoryId || null),
      level: currentCourse?.level || extraCourseData.level || 'BEGINNER',
      learningMode: currentCourse?.learningMode || extraCourseData.learningMode || 'SELF_PACED',
      price: currentCourse?.price !== undefined ? currentCourse.price : (extraCourseData.price || 0),
      isFree: currentCourse?.isFree !== undefined ? currentCourse.isFree : (extraCourseData.isFree ?? true),
      language: currentCourse?.language || extraCourseData.language || 'vi',
      thumbnailUrl: currentCourse?.thumbnailUrl || extraCourseData.thumbnailUrl || '',
      trailerVideoUrl: currentCourse?.trailerVideoUrl || extraCourseData.trailerVideoUrl || '',
      ...extraCourseData,
      chapters: formattedChapters,
      modules: modules || []
    };
  }, [currentCourse]);

  // Helper: Tự động đồng bộ đề cương vào bảng course_drafts (Shadow Draft) cho khóa học PUBLISHED (BR-COURSE-04)
  const syncPublishedShadowDraft = useCallback(async (updatedModules) => {
    if (!currentSelectedCourseId || !isValidBackendId(currentSelectedCourseId)) return;
    if (currentCourseStatus !== 'published') return;
    try {
      try {
        await courseService.getShadowDraft(currentSelectedCourseId);
      } catch (getErr) {
        if (getErr?.response?.status === 404 || getErr?.status === 404) {
          await courseService.createShadowDraft(currentSelectedCourseId);
        }
      }
      const payload = formatShadowDraftPayload(updatedModules, courseData);
      await courseService.updateShadowDraft(currentSelectedCourseId, {
        changeSummary: 'Cập nhật đề cương bản nháp song song (Shadow Draft)',
        contentPayload: payload
      });
      console.info('[syncPublishedShadowDraft] Shadow Draft updated in database.');
    } catch (err) {
      console.warn('[syncPublishedShadowDraft] Failed to sync shadow draft:', err.message);
    }
  }, [currentSelectedCourseId, currentCourseStatus, courseData, formatShadowDraftPayload]);

  const handleSaveModule = useCallback(async (e) => {
    e.preventDefault();
    if (guardPendingReviewLock()) return;
    const rawInput = moduleTitleInput.trim();
    if (!rawInput) return;
    const normalizedTitle = stripChapterPrefix(rawInput) || rawInput;

    if (!currentSelectedCourseId || !isValidBackendId(currentSelectedCourseId)) {
      addToast('Lỗi Khóa Học', 'Vui lòng chọn khóa học hợp lệ từ backend trước khi thêm module.', 'error');
      return;
    }

    // Nếu khóa học đã PUBLISHED: Lưu trực tiếp vào Shadow Draft (bảng course_drafts) per BR-COURSE-04
    if (currentCourseStatus === 'published') {
      const newModules = [...courseData.modules];
      let newChapterId;
      if (editingModuleIndex !== null) {
        newModules[editingModuleIndex] = {
          ...newModules[editingModuleIndex],
          title: normalizedTitle,
          hasDraftEdits: true
        };
      } else {
        newChapterId = `mod-${Date.now()}`;
        newModules.push({
          id: newChapterId,
          chapterId: newChapterId,
          title: normalizedTitle,
          isLive: false,
          hasDraftEdits: true,
          lessons: [],
          quiz: null
        });
        setExpandedModules((exp) => ({ ...exp, [newChapterId]: true }));
      }
      setCourseData((prev) => ({ ...prev, modules: newModules }));
      setIsAddModuleModalOpen(false);
      setModuleTitleInput('');
      setEditingModuleIndex(null);
      setCurrentVersionMode('draft');
      syncPublishedShadowDraft(newModules);
      addToast(
        'Bản nháp song song (Shadow Draft)',
        `Đã lưu chương "${normalizedTitle}" vào bản nháp song song trong CSDL.`,
        'success'
      );
      return;
    }

    let savedChapter = null;
    try {
      if (editingModuleIndex !== null) {
        const mod = courseData.modules[editingModuleIndex];
        const chapterId = mod?.chapterId || mod?.id;
        if (chapterId && isValidBackendId(chapterId)) {
          // PUT /api/v1/instructor/chapters/{id} (mục 5.1 course-service)
          const res = await courseService.updateChapter(chapterId, {
            title: normalizedTitle,
            description: ''
          });
          savedChapter = res?.data || res;
        }
      } else {
        // POST /api/v1/instructor/courses/{id}/chapters (mục 5.1 course-service)
        const res = await courseService.addChapter(currentSelectedCourseId, {
          title: normalizedTitle,
          sortOrder: courseData.modules.length + 1
        });
        savedChapter = res?.data || res;
      }
    } catch (err) {
      console.error('[handleSaveModule] Error calling Chapter API:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Không thể lưu chương mục vào database.';
      addToast('Lỗi tạo Module', errMsg, 'error');
      return;
    }

    const realChapterId = savedChapter?.chapterId || savedChapter?.id;

    setCourseData((prev) => {
      const newModules = [...prev.modules];
      if (editingModuleIndex !== null) {
        newModules[editingModuleIndex] = {
          ...newModules[editingModuleIndex],
          title: normalizedTitle,
          chapterId: realChapterId || newModules[editingModuleIndex].chapterId,
          hasDraftEdits: true
        };
      } else {
        const newId = realChapterId || `mod-${Date.now()}`;
        newModules.push({
          id: newId,
          chapterId: realChapterId || newId,
          title: normalizedTitle,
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
      `Đã lưu chương mục vào database: ${normalizedTitle}`,
      'success'
    );
  }, [moduleTitleInput, editingModuleIndex, currentSelectedCourseId, courseData, currentCourseStatus, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleMoveModule = useCallback(async (index, direction) => {
    if (guardPendingReviewLock()) return;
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

    if (reorderedList && currentSelectedCourseId && isValidBackendId(currentSelectedCourseId)) {
      try {
        const chapterIds = reorderedList.map((m) => m.chapterId || m.id).filter(isValidBackendId);
        if (chapterIds.length > 0) {
          // PUT /api/v1/instructor/courses/{id}/chapters/reorder (mục 5.1 course-service)
          await courseService.reorderChapters(currentSelectedCourseId, { orderedChapterIds: chapterIds });
        }
      } catch (err) {
        console.warn('[handleMoveModule] Reorder API error:', err.message);
      }
    }
    addToast('Sắp xếp đề cương', 'Đã thay đổi thứ tự module thành công.', 'info');
  }, [currentSelectedCourseId, guardPendingReviewLock, addToast]);

  const handleDeleteModule = useCallback((index) => {
    if (guardPendingReviewLock()) return;
    const mod = courseData.modules[index];
    const chapterId = mod?.chapterId || mod?.id;
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Module Đề Cương',
      message: `Bạn có chắc muốn xóa "${mod.title}" và toàn bộ bài học bên trong khỏi cơ sở dữ liệu?`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        if (currentCourseStatus === 'published') {
          const newModules = courseData.modules.filter((_, i) => i !== index);
          setCourseData((prev) => ({ ...prev, modules: newModules }));
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          syncPublishedShadowDraft(newModules);
          addToast('Đã xóa Module (Shadow Draft)', `Đã xóa module "${mod.title}" khỏi bản nháp song song.`, 'info');
          return;
        }

        try {
          // DELETE /api/v1/instructor/chapters/{id} (mục 5.1 course-service)
          if (chapterId && isValidBackendId(chapterId)) {
            await courseService.deleteChapter(chapterId);
          }
        } catch (err) {
          console.error('[handleDeleteModule] Delete chapter error:', err);
          addToast('Lỗi xóa Module', err?.response?.data?.message || err.message, 'error');
          return;
        }

        setCourseData((prev) => ({
          ...prev,
          modules: prev.modules.filter((_, i) => i !== index)
        }));
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa Module', `Đã xóa module ${mod.title} khỏi cơ sở dữ liệu.`, 'info');
      }
    });
  }, [courseData.modules, currentCourseStatus, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  // Lesson Add / Edit
  const handleOpenAddLesson = useCallback((modIdx) => {
    if (guardPendingReviewLock()) return;
    setTargetModuleIndex(modIdx);
    setEditingLessonIndex(null);
    setLessonForm({
      title: '',
      type: 'video',
      duration: '15:00',
      freePreview: false,
      videoUrl: ''
    });
    setIsAddLessonModalOpen(true);
  }, [guardPendingReviewLock]);

  const handleOpenEditLesson = useCallback((modIdx, lesIdx) => {
    if (guardPendingReviewLock()) return;
    setTargetModuleIndex(modIdx);
    setEditingLessonIndex(lesIdx);
    const les = courseData.modules[modIdx].lessons[lesIdx];
    setLessonForm({
      title: les.title,
      type: les.type,
      duration: les.duration,
      freePreview: les.freePreview,
      videoUrl: les.videoUrl || ''
    });
    setIsAddLessonModalOpen(true);
  }, [courseData.modules, guardPendingReviewLock]);

  const handleSaveLesson = useCallback(async (e) => {
    e.preventDefault();
    if (guardPendingReviewLock()) return;
    if (!lessonForm.title.trim()) return;

    const currentMod = courseData.modules[targetModuleIndex];
    const chapterId = currentMod?.chapterId || currentMod?.id;

    if (!chapterId) {
      addToast('Lỗi Module', 'Không xác định được Module mục tiêu. Vui lòng thử lại.', 'error');
      return;
    }

    const inputUrl = lessonForm.videoUrl?.trim() || '';
    const isYoutube = inputUrl.includes('youtube') || inputUrl.includes('youtu.be');
    const inferredSource = isYoutube ? 'youtube' : 'minio';

    // Nếu khóa học đã PUBLISHED: Lưu trực tiếp vào Shadow Draft (bảng course_drafts) per BR-COURSE-04
    if (currentCourseStatus === 'published') {
      const newModules = [...courseData.modules];
      const lessons = [...(newModules[targetModuleIndex].lessons || [])];
      let newLessonId;

      if (editingLessonIndex !== null) {
        lessons[editingLessonIndex] = {
          ...lessons[editingLessonIndex],
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          duration: lessonForm.duration,
          freePreview: Boolean(lessonForm.freePreview),
          videoUrl: lessonForm.type === 'video' ? (inputUrl || lessons[editingLessonIndex].videoUrl || '') : '',
          videoSource: lessonForm.type === 'video' ? (isYoutube ? 'youtube' : (lessons[editingLessonIndex].videoSource || 'minio')) : 'minio',
          videoStatus: 'READY',
          hasDraftEdits: true
        };
      } else {
        newLessonId = `les-${Date.now()}`;
        lessons.push({
          id: newLessonId,
          lessonId: newLessonId,
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          duration: lessonForm.duration || '15:00',
          freePreview: Boolean(lessonForm.freePreview),
          hasDraftEdits: true,
          videoSource: lessonForm.type === 'video' ? inferredSource : 'minio',
          videoStatus: 'READY',
          videoUrl: lessonForm.type === 'video' ? inputUrl : '',
          attachments: []
        });
      }

      newModules[targetModuleIndex] = {
        ...newModules[targetModuleIndex],
        lessons,
        hasDraftEdits: true
      };

      setCourseData((prev) => ({ ...prev, modules: newModules }));
      setIsAddLessonModalOpen(false);
      setCurrentVersionMode('draft');
      syncPublishedShadowDraft(newModules);
      addToast(
        'Bản nháp song song (Shadow Draft)',
        `Đã lưu bài học "${lessonForm.title.trim()}" vào bản nháp song song trong CSDL.`,
        'success'
      );
      return;
    }

    if (!isValidBackendId(chapterId)) {
      addToast('Lỗi Module', 'Module chưa có mã định danh hợp lệ trong cơ sở dữ liệu. Vui lòng thử lại.', 'error');
      return;
    }

    let savedLesson = null;
    try {
      if (editingLessonIndex !== null) {
        const les = currentMod.lessons[editingLessonIndex];
        const lessonId = les?.lessonId || les?.id;
        if (lessonId && isValidBackendId(lessonId)) {
          // PUT /api/v1/instructor/lessons/{id} (mục 5.1 course-service)
          const res = await courseService.updateLesson(lessonId, {
            title: lessonForm.title.trim(),
            lessonType: lessonForm.type === 'video' ? 'VIDEO' : 'READING',
            isFreePreview: Boolean(lessonForm.freePreview)
          });
          savedLesson = res?.data || res;
          if (lessonForm.type === 'video' && inputUrl && isYoutube) {
            try {
              await courseService.assignYouTubeVideo(lessonId, { youtubeUrl: inputUrl, durationSeconds: 900 });
            } catch (ytErr) {
              console.warn('[handleSaveLesson] YouTube assign warning:', ytErr.message);
            }
          }
        }
      } else {
        // POST /api/v1/instructor/chapters/{id}/lessons (mục 5.1 course-service)
        const res = await courseService.addLesson(chapterId, {
          title: lessonForm.title.trim(),
          lessonType: lessonForm.type === 'video' ? 'VIDEO' : 'READING',
          isFreePreview: Boolean(lessonForm.freePreview),
          sortOrder: (currentMod.lessons?.length || 0) + 1
        });
        savedLesson = res?.data || res;
        const newRealId = savedLesson?.lessonId || savedLesson?.id;
        if (newRealId && lessonForm.type === 'video' && inputUrl && isYoutube) {
          try {
            await courseService.assignYouTubeVideo(newRealId, { youtubeUrl: inputUrl, durationSeconds: 900 });
          } catch (ytErr) {
            console.warn('[handleSaveLesson] YouTube assign warning:', ytErr.message);
          }
        }
      }
    } catch (err) {
      console.error('[handleSaveLesson] Error calling Lesson API:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Không thể lưu bài học vào cơ sở dữ liệu.';
      addToast('Lỗi tạo Bài học', errMsg, 'error');
      return;
    }

    const realLessonId = savedLesson?.lessonId || savedLesson?.id;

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
          videoUrl: inputUrl || lessons[editingLessonIndex].videoUrl || '',
          videoSource: isYoutube ? 'youtube' : (lessons[editingLessonIndex].videoSource || 'minio'),
          lessonId: realLessonId || lessons[editingLessonIndex].lessonId,
          hasDraftEdits: true
        };
      } else {
        const newLesson = {
          id: realLessonId || `les-${Date.now()}`,
          lessonId: realLessonId || `les-${Date.now()}`,
          title: lessonForm.title.trim(),
          type: lessonForm.type,
          duration: lessonForm.duration || '15:00',
          freePreview: lessonForm.freePreview,
          isNewInDraft: true,
          videoSource: isYoutube ? 'youtube' : 'minio',
          videoStatus: savedLesson?.videoStatus || 'ready',
          videoUrl: inputUrl || savedLesson?.videoUrl || '',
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
      `Đã lưu bài học vào database: ${lessonForm.title.trim()}`,
      'success'
    );
  }, [lessonForm, targetModuleIndex, editingLessonIndex, courseData.modules, currentCourseStatus, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleDeleteLesson = useCallback((modIdx, lesIdx) => {
    if (guardPendingReviewLock()) return;
    const les = courseData.modules[modIdx].lessons[lesIdx];
    const lessonId = les?.lessonId || les?.id;
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Bài Học',
      message: `Bạn có chắc chắn muốn xóa bài giảng "${les.title}" khỏi cơ sở dữ liệu?`,
      confirmText: 'Xóa bài học',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        if (currentCourseStatus === 'published') {
          const newModules = [...courseData.modules];
          newModules[modIdx] = {
            ...newModules[modIdx],
            lessons: newModules[modIdx].lessons.filter((_, i) => i !== lesIdx),
            hasDraftEdits: true
          };
          setCourseData((prev) => ({ ...prev, modules: newModules }));
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          syncPublishedShadowDraft(newModules);
          addToast('Đã xóa Bài học (Shadow Draft)', `Đã xóa bài "${les.title}" khỏi bản nháp song song.`, 'info');
          return;
        }

        try {
          // DELETE /api/v1/instructor/lessons/{id} (mục 5.1 course-service)
          if (lessonId && isValidBackendId(lessonId)) {
            await courseService.deleteLesson(lessonId);
          }
        } catch (err) {
          console.error('[handleDeleteLesson] Delete lesson error:', err);
          addToast('Lỗi xóa Bài học', err?.response?.data?.message || err.message, 'error');
          return;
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
        addToast('Đã xóa Bài học', `Đã xóa: ${les.title} khỏi database.`, 'info');
      }
    });
  }, [courseData.modules, currentCourseStatus, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleToggleLessonFreePreview = useCallback(async (modIdx, lesIdx, isChecked) => {
    if (guardPendingReviewLock()) return;

    const currentMod = courseData.modules?.[modIdx];
    const currentLesson = currentMod?.lessons?.[lesIdx];
    if (!currentLesson) return;

    const updatedModules = [...courseData.modules];
    const updatedLessons = [...currentMod.lessons];
    updatedLessons[lesIdx] = {
      ...currentLesson,
      freePreview: Boolean(isChecked),
      ...(currentCourseStatus === 'published' ? { isNewInDraft: true } : {})
    };
    updatedModules[modIdx] = {
      ...currentMod,
      lessons: updatedLessons,
      hasDraftEdits: true
    };

    if (currentCourseStatus === 'published') {
      setCourseData((prev) => ({ ...prev, modules: updatedModules }));
      setCurrentVersionMode('draft');
      await syncPublishedShadowDraft(updatedModules);
      addToast(
        'Học thử miễn phí (Shadow Draft)',
        isChecked
          ? 'Đã bật chế độ xem thử trước vào bản nháp song song.'
          : 'Đã tắt chế độ xem thử trước trong bản nháp song song.',
        'info'
      );
      return;
    }

    const lessonId = currentLesson.lessonId || currentLesson.id;
    if (lessonId && isValidBackendId(lessonId)) {
      try {
        await courseService.updateLesson(lessonId, {
          isFreePreview: Boolean(isChecked)
        });
      } catch (err) {
        console.error('[handleToggleLessonFreePreview] Update lesson error:', err);
        addToast(
          'Lỗi cập nhật Học thử',
          err?.response?.data?.message || err?.message || 'Không thể lưu trạng thái học thử vào cơ sở dữ liệu.',
          'error'
        );
        return;
      }
    }

    setCourseData((prev) => ({ ...prev, modules: updatedModules }));
    addToast(
      'Học thử miễn phí',
      isChecked ? 'Đã bật chế độ xem thử trước cho học viên chưa ghi danh.' : 'Đã khóa bài học vào chương trình trả phí.',
      'info'
    );
  }, [courseData.modules, currentCourseStatus, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  // Media Management
  const handleQuickManageMedia = useCallback((lessonId) => {
    setActiveMediaLessonId(lessonId);
    setActiveTab('media');
    addToast('Quản lý Media', `Đang chỉnh sửa media cho bài học #${lessonId}`, 'info');
  }, [addToast]);

  const handleSimulateVideoUpload = useCallback(async (file) => {
    if (guardPendingReviewLock()) return;
    if (!file) {
      addToast('Chưa chọn file', 'Vui lòng chọn tệp video (.mp4, .webm, .mov) để tải lên.', 'warning');
      return;
    }

    if (!activeMediaLessonId || !isValidBackendId(activeMediaLessonId)) {
      addToast('Lỗi Bài học', 'Bài học chưa có mã định danh hợp lệ trong cơ sở dữ liệu.', 'error');
      return;
    }

    setIsUploadingVideo(true);
    setUploadProgress(5);

    const fileName = file.name || 'lesson-video.mp4';
    const fileSizeBytes = Number(file.size || 0);
    const contentType = file.type || 'video/mp4';

    try {
      // API 21: POST /api/v1/instructor/lessons/{id}/video/upload-url
      const urlRes = await courseService.getVideoUploadUrl(activeMediaLessonId, {
        fileName,
        fileSizeBytes,
        contentType
      });
      const uploadSession = urlRes?.data || urlRes;
      let uploadTarget = uploadSession?.uploadUrl;
      if (!uploadTarget) {
        throw new Error('Máy chủ không trả về Pre-signed URL để tải video lên MinIO.');
      }

      if (uploadTarget.includes('://minio:9000') && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
        uploadTarget = uploadTarget.replace('http://minio:9000', 'http://localhost:9000');
      }

      setUploadProgress(20);

      // Thực hiện PUT file nhị phân trực tiếp lên MinIO bằng XMLHttpRequest để theo dõi tiến trình thật
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadTarget, true);
        xhr.setRequestHeader('Content-Type', contentType);
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const pct = Math.min(90, Math.max(20, Math.round((evt.loaded / evt.total) * 70) + 20));
            setUploadProgress(pct);
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`MinIO trả về mã lỗi HTTP ${xhr.status} khi tải file video.`));
          }
        };
        xhr.onerror = () => reject(new Error('Lỗi kết nối mạng tới máy chủ lưu trữ MinIO khi tải video.'));
        xhr.send(file);
      });

      setUploadProgress(95);

      const storageKey = uploadSession?.storagePath || uploadSession?.storageKey || `videos/${activeMediaLessonId}/${fileName}`;
      // API 22: POST /api/v1/instructor/lessons/{id}/video/confirm
      const confirmRes = await courseService.confirmVideoUpload(activeMediaLessonId, {
        storageKey,
        durationSeconds: 900
      });
      const confirmedData = confirmRes?.data || confirmRes;
      const finalVideoUrl = confirmedData?.videoUrl || storageKey;

      const updatedModules = (courseData.modules || []).map((m) => ({
        ...m,
        lessons: (m.lessons || []).map((les) =>
          (les.lessonId || les.id) === activeMediaLessonId
            ? { ...les, videoUrl: finalVideoUrl, videoSource: 'minio', videoStatus: 'READY', isNewInDraft: currentCourseStatus === 'published' }
            : les
        )
      }));
      setCourseData((prev) => ({ ...prev, modules: updatedModules }));

      if (currentCourseStatus === 'published') {
        syncPublishedShadowDraft(updatedModules);
      }

      setUploadProgress(100);
      addToast('Tải video thành công', `Đã tải lên "${fileName}" và xác nhận lưu trữ vào hệ thống.`, 'success');
    } catch (err) {
      console.error('[handleSimulateVideoUpload] upload error:', err);
      addToast('Tải video thất bại', err?.response?.data?.message || err.message || 'Không thể tải video lên MinIO.', 'error');
    } finally {
      setIsUploadingVideo(false);
    }
  }, [activeMediaLessonId, currentCourseStatus, courseData.modules, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleSaveYoutubeUrl = useCallback(async (e) => {
    e.preventDefault();
    if (guardPendingReviewLock()) return;
    if (!youtubeInputUrl.trim()) return;

    if (currentCourseStatus === 'published') {
      const url = youtubeInputUrl.trim();
      const updatedModules = (courseData.modules || []).map((m) => ({
        ...m,
        lessons: (m.lessons || []).map((les) =>
          (les.lessonId || les.id) === activeMediaLessonId
            ? { ...les, videoUrl: url, videoSource: 'youtube', videoStatus: 'READY', isNewInDraft: true }
            : les
        )
      }));
      setCourseData((prev) => ({ ...prev, modules: updatedModules }));
      await syncPublishedShadowDraft(updatedModules);
      addToast('Lưu liên kết YouTube', 'Đã lưu URL video YouTube vào bản nháp cập nhật (Shadow Draft) thành công.', 'success');
      return;
    }

    if (!activeMediaLessonId || !isValidBackendId(activeMediaLessonId)) {
      addToast('Lỗi Bài học', 'Bài học chưa có mã định danh hợp lệ trong cơ sở dữ liệu.', 'error');
      return;
    }

    // API 23: PUT /api/v1/instructor/lessons/{id}/video/youtube
    try {
      await courseService.assignYouTubeVideo(activeMediaLessonId, {
        youtubeUrl: youtubeInputUrl.trim(),
        durationSeconds: 900
      });
    } catch (err) {
      console.error('[handleSaveYoutubeUrl] assignYouTubeVideo error:', err);
      addToast('Lỗi gắn URL YouTube', err?.response?.data?.message || err.message, 'error');
      return;
    }

    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          (les.lessonId || les.id) === activeMediaLessonId
            ? { ...les, videoUrl: youtubeInputUrl.trim(), videoSource: 'youtube', isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Lưu liên kết YouTube', 'Đã lưu URL video YouTube bài giảng vào database thành công.', 'success');
  }, [youtubeInputUrl, activeMediaLessonId, currentCourseStatus, courseData.modules, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleSaveReadingContent = useCallback(async () => {
    if (guardPendingReviewLock()) return;
    if (currentCourseStatus === 'published') {
      const updatedModules = (courseData.modules || []).map((m) => ({
        ...m,
        lessons: (m.lessons || []).map((les) =>
          (les.lessonId || les.id) === activeMediaLessonId
            ? { ...les, content: readingContentDraft, isNewInDraft: true }
            : les
        )
      }));
      setCourseData((prev) => ({ ...prev, modules: updatedModules }));
      await syncPublishedShadowDraft(updatedModules);
      addToast('Đã lưu nội dung bài đọc', 'Nội dung bài viết đã được lưu vào bản nháp cập nhật (Shadow Draft).', 'success');
      return;
    }

    if (!activeMediaLessonId || !isValidBackendId(activeMediaLessonId)) {
      addToast('Lỗi Bài học', 'Bài học chưa có mã định danh hợp lệ trong cơ sở dữ liệu.', 'error');
      return;
    }

    try {
      await courseService.updateLesson(activeMediaLessonId, {
        readingContent: readingContentDraft,
        readingEstimatedMinutes: 15
      });
    } catch (err) {
      console.error('[handleSaveReadingContent] Backend update error:', err);
      addToast('Lỗi lưu bài đọc', err?.response?.data?.message || err.message, 'error');
      return;
    }

    setCourseData((prev) => {
      const newModules = prev.modules.map((m) => ({
        ...m,
        lessons: m.lessons.map((les) =>
          (les.lessonId || les.id) === activeMediaLessonId
            ? { ...les, content: readingContentDraft, isNewInDraft: true }
            : les
        )
      }));
      return { ...prev, modules: newModules };
    });
    addToast('Đã lưu nội dung bài đọc', 'Nội dung bài viết giáo trình đã được lưu vào database.', 'success');
  }, [readingContentDraft, activeMediaLessonId, currentCourseStatus, courseData.modules, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleAddAttachment = useCallback(async (fileOrData) => {
    if (guardPendingReviewLock()) return;
    let file = null;
    let fileName = '';
    let fileSizeBytes = 5242880;
    let fileType = 'application/pdf';
    let localBlobUrl = null;
    let isExternalUrl = false;
    let externalUrl = null;

    if (fileOrData instanceof File) {
      file = fileOrData;
      fileName = file.name;
      fileSizeBytes = file.size;
      localBlobUrl = URL.createObjectURL(file);
    } else if (fileOrData && typeof fileOrData === 'object' && fileOrData.url) {
      isExternalUrl = true;
      externalUrl = fileOrData.url.trim();
      fileName = fileOrData.name?.trim() || fileOrData.fileName?.trim() || 'Tai-lieu-dinh-kem.pdf';
      fileSizeBytes = Number(fileOrData.size || fileOrData.fileSizeBytes || 1048576);
      fileType = fileOrData.type || fileOrData.fileType || 'application/pdf';
    } else if (typeof fileOrData === 'string' && fileOrData.trim()) {
      fileName = fileOrData.trim();
    } else {
      return;
    }

    if (!fileName) return;

    // Chuẩn hóa phần mở rộng và MIME type hợp lệ với backend MinioStorageService
    const ext = (fileName.split('.').pop() || 'pdf').toLowerCase();
    const mimeMap = {
      pdf: 'application/pdf',
      zip: 'application/zip',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      doc: 'application/msword',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
    };
    fileType = mimeMap[ext] || (file?.type && file.type !== 'application/octet-stream' ? file.type : 'application/pdf');

    const formattedSize = fileSizeBytes > 1024 * 1024
      ? `${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(fileSizeBytes / 1024))} KB`;

    const targetLesson = activeLesson || courseData.modules[0]?.lessons[0];
    const targetLessonId = targetLesson?.lessonId || targetLesson?.id || activeMediaLessonId;
    if (!targetLessonId) {
      addToast('Lỗi Bài học', 'Vui lòng chọn bài học cần đính kèm tài liệu.', 'error');
      return;
    }

    // Nếu khóa học đã PUBLISHED nhưng giao diện đang ở chế độ xem trực tiếp (Live), tự động chuyển sang Bản nháp (Shadow Draft)
    if (currentCourseStatus === 'published' && currentVersionMode === 'live') {
      setCurrentVersionMode('draft');
      addToast('Chuyển sang Bản nháp', 'Đã chuyển sang Bản nháp (Shadow Draft) để đính kèm tài liệu.', 'info');
    }

    setIsUploadingAttachment(true);
    setAttachmentUploadProgress(15);
    const progressInterval = setInterval(() => {
      setAttachmentUploadProgress((prev) => (prev < 80 ? prev + 15 : prev));
    }, 150);

    let uploadedAtt = null;
    let isPublishedMode = (currentCourseStatus === 'published');

    // Thực thi quy trình API Attachment:
    // Nếu khóa học đang ở trạng thái DRAFT trực tiếp trong DB (chưa PUBLISHED) và lessonId đã có UUID trong CSDL:
    if (!isExternalUrl && isValidBackendId(targetLessonId) && !isPublishedMode) {
      try {
        // API 24: POST /api/v1/instructor/lessons/{id}/attachments/upload-url (Lấy Pre-signed URL)
        const urlRes = await courseService.getAttachmentUploadUrl(targetLessonId, {
          fileName,
          fileSizeBytes,
          fileType
        });
        const uploadData = urlRes?.data || urlRes;

        setAttachmentUploadProgress(45);

        // Upload trực tiếp file nhị phân (PUT) lên Pre-signed URL
        let uploadTarget = uploadData?.uploadUrl;
        if (uploadTarget && uploadTarget.includes('://minio:9000') && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
          uploadTarget = uploadTarget.replace('http://minio:9000', 'http://localhost:9000');
        }

        if (uploadTarget && file) {
          try {
            const putRes = await fetch(uploadTarget, {
              method: 'PUT',
              body: file,
              headers: {
                'Content-Type': fileType
              }
            });
            if (!putRes.ok) {
              console.warn('[uploadAttachment] Direct PUT returned:', putRes.status);
            }
          } catch (putErr) {
            console.warn('[uploadAttachment] Direct PUT network error:', putErr.message);
          }
        }

        setAttachmentUploadProgress(85);

        // API 25: POST /api/v1/instructor/lessons/{id}/attachments (Lưu bản ghi tài liệu đính kèm sau tải lên)
        const storagePath = uploadData?.storagePath || uploadData?.storageKey || `attachments/${targetLessonId}/${fileName}`;
        const res = await courseService.createAttachment(targetLessonId, {
          fileName,
          fileType,
          fileSizeBytes,
          storagePath
        });
        uploadedAtt = res?.data || res;
      } catch (err) {
        console.warn('[handleAddAttachment] attachment API error:', err);
        const errMsg = err?.response?.data?.message || err?.message || 'Lỗi lưu tài liệu đính kèm.';
        // Nếu backend phản hồi khóa học đã PUBLISHED (do khóa học đã xuất bản), kích hoạt lưu vào Shadow Draft thay vì báo lỗi
        if (errMsg.includes('PUBLISHED') || err?.response?.data?.errorCode === 'COURSE_ALREADY_PUBLISHED_USE_DRAFT') {
          isPublishedMode = true;
        } else {
          addToast('Lỗi lưu tài liệu', errMsg, 'error');
          clearInterval(progressInterval);
          setIsUploadingAttachment(false);
          setAttachmentUploadProgress(0);
          return;
        }
      }
    }

    clearInterval(progressInterval);
    setAttachmentUploadProgress(100);
    setTimeout(() => {
      setIsUploadingAttachment(false);
      setAttachmentUploadProgress(0);
    }, 300);

    const realAttId = uploadedAtt?.attachmentId || uploadedAtt?.id || `att-${Date.now()}`;
    const newAtt = {
      id: realAttId,
      attachmentId: realAttId,
      name: uploadedAtt?.fileName || fileName,
      fileName: uploadedAtt?.fileName || fileName,
      size: uploadedAtt?.fileSizeBytes
        ? (uploadedAtt.fileSizeBytes > 1024 * 1024
            ? `${(uploadedAtt.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.round(uploadedAtt.fileSizeBytes / 1024)} KB`)
        : formattedSize,
      fileSizeBytes: uploadedAtt?.fileSizeBytes || fileSizeBytes,
      type: ext.toUpperCase(),
      ext,
      url: externalUrl || uploadedAtt?.downloadUrl || localBlobUrl || uploadedAtt?.storagePath || (ext === 'pdf' ? 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' : null),
      downloadUrl: uploadedAtt?.downloadUrl,
      storagePath: uploadedAtt?.storagePath,
      isNewInDraft: true
    };

    const updatedModules = (courseData.modules || []).map((m) => ({
      ...m,
      lessons: (m.lessons || []).map((les) =>
        (les.lessonId || les.id) === targetLessonId
          ? { ...les, attachments: [...(les.attachments || []), newAtt], hasDraftEdits: true }
          : les
      )
    }));

    setCourseData((prev) => ({ ...prev, modules: updatedModules }));

    if (isPublishedMode || currentCourseStatus === 'published' || currentVersionMode === 'draft') {
      setCurrentVersionMode('draft');
      await syncPublishedShadowDraft(updatedModules);
      addToast('Đã lưu vào Bản nháp', `Đã lưu tài liệu "${newAtt.name}" vào bản nháp cập nhật (Shadow Draft).`, 'success');
    } else {
      addToast('Tải tài liệu thành công', `Đã tải lên và lưu tài liệu "${newAtt.name}" vào bài giảng thành công!`, 'success');
    }
  }, [activeLesson, activeMediaLessonId, currentCourseStatus, currentVersionMode, courseData, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  const handleDeleteAttachment = useCallback(async (attId, attName = '') => {
    if (guardPendingReviewLock()) return;
    if (!attId) return;

    const targetLesson = activeLesson || courseData.modules[0]?.lessons[0];
    const targetLessonId = targetLesson?.lessonId || targetLesson?.id || activeMediaLessonId;
    const isPublishedMode = (currentCourseStatus === 'published');

    // Chỉ gọi API DELETE trực tiếp nếu khóa học không ở chế độ Published
    if (isValidBackendId(attId) && !isPublishedMode) {
      try {
        await courseService.deleteAttachment(attId);
      } catch (err) {
        console.warn('[handleDeleteAttachment] deleteAttachment error:', err);
        const errMsg = err?.response?.data?.message || err.message;
        if (!errMsg.includes('PUBLISHED') && err?.response?.data?.errorCode !== 'COURSE_ALREADY_PUBLISHED_USE_DRAFT') {
          addToast('Lỗi xóa tài liệu', errMsg, 'error');
          return;
        }
      }
    }

    const updatedModules = (courseData.modules || []).map((m) => ({
      ...m,
      lessons: (m.lessons || []).map((les) =>
        (les.lessonId || les.id) === targetLessonId
          ? {
              ...les,
              attachments: (les.attachments || []).filter(
                (a) => (a.attachmentId || a.id) !== attId
              ),
              hasDraftEdits: true
            }
          : les
      )
    }));

    setCourseData((prev) => ({ ...prev, modules: updatedModules }));

    if (isPublishedMode || currentCourseStatus === 'published' || currentVersionMode === 'draft') {
      await syncPublishedShadowDraft(updatedModules);
      addToast('Xóa tài liệu', `Đã xóa tài liệu "${attName || 'đính kèm'}" khỏi bản nháp cập nhật.`, 'info');
    } else {
      addToast('Xóa tài liệu', `Đã xóa tài liệu "${attName || 'đính kèm'}" khỏi cơ sở dữ liệu thành công.`, 'info');
    }
  }, [activeLesson, activeMediaLessonId, currentCourseStatus, currentVersionMode, courseData, syncPublishedShadowDraft, guardPendingReviewLock, addToast]);

  // Question Bank
  const filteredQuestionBank = useMemo(() => {
    const q = qBankSearch.trim().toLowerCase();
    return questionBank.filter((item) => {
      const matchMod = qBankModuleFilter === 'all' || item.module === qBankModuleFilter;
      const matchDiff = qBankDiffFilter === 'all' || item.difficulty === qBankDiffFilter;
      const matchQ =
        !q ||
        String(item.id || '').toLowerCase().includes(q) ||
        String(item.content || '').toLowerCase().includes(q) ||
        (Array.isArray(item.options) && item.options.some((opt) => String(opt?.text || '').toLowerCase().includes(q)));
      return matchMod && matchDiff && matchQ;
    });
  }, [questionBank, qBankModuleFilter, qBankDiffFilter, qBankSearch]);

  const handleSelectBank = useCallback(async (bankId) => {
    setActiveBankId(bankId);
    try {
      const detailRes = await assessmentService.getQuestionBankDetail(bankId);
      const detail = detailRes?.data || detailRes;
      const rawQuestions = detail?.questions || [];
      const mapped = rawQuestions.map((q) => ({
        id: q.id,
        bankId: q.bankId || bankId,
        module: 'Module 1',
        type: q.questionType === 'MULTIPLE_CHOICE' ? 'multiple' : (q.questionType === 'TRUE_FALSE' ? 'boolean' : 'single'),
        difficulty: 'medium',
        defaultPoints: q.defaultPoints ?? 1.0,
        content: q.questionText,
        explanation: q.explanation || '',
        options: (q.answers || []).map((a) => ({
          id: a.id,
          text: a.answerText,
          isCorrect: Boolean(a.isCorrect)
        }))
      }));
      setQuestionBank(mapped);
    } catch (err) {
      console.warn('[InstructorStudio] handleSelectBank fallback:', err.message);
    }
  }, []);

  const handleCreateQuestionBank = useCallback(async (name, description = '') => {
    try {
      const res = await assessmentService.createQuestionBank({ name, description });
      const created = res?.data || res;
      if (created?.id) {
        setQuestionBanks((prev) => [created, ...prev]);
        setActiveBankId(created.id);
        setQuestionBank([]);
        addToast('Tạo ngân hàng đề thi', `Đã tạo thành công ngân hàng "${created.name}"`, 'success');
        return true;
      }
    } catch (err) {
      addToast('Lỗi tạo ngân hàng', err.response?.data?.message || err.message, 'error');
    }
    return false;
  }, [addToast]);

  const handleOpenAddQuestion = useCallback(() => {
    setEditingQuestionId(null);
    setQuestionForm({
      bankId: activeBankId || (questionBanks[0]?.id || ''),
      module: 'Module 1',
      type: 'single',
      difficulty: 'medium',
      defaultPoints: 1.0,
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
  }, [activeBankId, questionBanks]);

  const handleOpenEditQuestion = useCallback((q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      bankId: q.bankId || activeBankId || (questionBanks[0]?.id || ''),
      module: q.module || 'Module 1',
      type: q.type || 'single',
      difficulty: q.difficulty || 'medium',
      defaultPoints: q.defaultPoints ?? 1.0,
      content: q.content,
      explanation: q.explanation || '',
      options: q.options ? q.options.map((opt) => ({ ...opt })) : [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false }
      ]
    });
    setIsQuestionModalOpen(true);
  }, [activeBankId, questionBanks]);

  const handleSaveQuestion = useCallback(async (e, { keepOpen = false } = {}) => {
    e?.preventDefault?.();
    if (!questionForm.content.trim()) {
      addToast('Thiếu thông tin', 'Nội dung câu hỏi (questionText) không được để trống.', 'warning');
      return false;
    }

    if (!questionForm.options || questionForm.options.length < 2) {
      addToast('Thiếu thông tin', 'Câu hỏi phải có tối thiểu 2 phương án trả lời.', 'warning');
      return false;
    }

    const hasEmptyOption = questionForm.options.some((opt) => !opt.text.trim());
    if (hasEmptyOption) {
      addToast('Thiếu thông tin', 'Nội dung các phương án trả lời không được để trống.', 'warning');
      return false;
    }

    const correctCount = questionForm.options.filter((opt) => Boolean(opt.isCorrect)).length;

    const questionType = questionForm.type === 'multiple'
      ? 'MULTIPLE_CHOICE'
      : (questionForm.type === 'boolean' || questionForm.type === 'true_false' ? 'TRUE_FALSE' : 'SINGLE_CHOICE');

    if (questionType === 'SINGLE_CHOICE' || questionType === 'TRUE_FALSE') {
      if (correctCount !== 1) {
        addToast('Phương án không hợp lệ', 'Câu hỏi một đáp án / Đúng-Sai phải có chính xác 01 đáp án đúng.', 'warning');
        return false;
      }
    } else if (questionType === 'MULTIPLE_CHOICE') {
      if (correctCount < 1 || correctCount === questionForm.options.length) {
        addToast('Phương án không hợp lệ', 'Câu hỏi nhiều đáp án phải có ít nhất 01 đáp án đúng và 01 đáp án sai.', 'warning');
        return false;
      }
    }

    // Đảm bảo có bankId hợp lệ theo đúng luồng: gọi api /question-banks để tạo bảng -> lấy mã bankId tạo câu hỏi
    let targetBankId = questionForm.bankId || activeBankId || (questionBanks[0]?.id || null);
    if (!targetBankId || !isValidBackendId(targetBankId)) {
      try {
        const newBankRes = await assessmentService.createQuestionBank({
          name: 'Ngân Hàng Đề Thi Chính',
          description: 'Ngân hàng lưu trữ câu hỏi khảo thí của giảng viên'
        });
        const createdBank = newBankRes?.data || newBankRes;
        if (createdBank?.id) {
          targetBankId = createdBank.id;
          setQuestionBanks((prev) => [createdBank, ...prev]);
          setActiveBankId(createdBank.id);
        }
      } catch (bankErr) {
        console.warn('[handleSaveQuestion] Auto create bank failed:', bankErr.message);
      }
    }

    const backendPayload = {
      bankId: targetBankId,
      questionText: questionForm.content.trim(),
      questionType: questionType,
      defaultPoints: Number(questionForm.defaultPoints) >= 0.25 ? Number(questionForm.defaultPoints) : 1.0,
      explanation: questionForm.explanation?.trim() || '',
      answers: questionForm.options.map((opt, idx) => ({
        answerText: opt.text.trim(),
        isCorrect: Boolean(opt.isCorrect),
        displayOrder: idx + 1
      }))
    };

    if (editingQuestionId) {
      try {
        if (isValidBackendId(editingQuestionId)) {
          await assessmentService.updateQuestion(editingQuestionId, {
            questionText: backendPayload.questionText,
            questionType: backendPayload.questionType,
            defaultPoints: backendPayload.defaultPoints,
            explanation: backendPayload.explanation,
            answers: backendPayload.answers
          });
        }
      } catch (err) {
        console.warn('[assessmentService.updateQuestion] fallback local:', err.message);
      }
      setQuestionBank((prev) =>
        prev.map((q) => (q.id === editingQuestionId ? {
          ...questionForm,
          id: q.id,
          bankId: targetBankId,
          content: backendPayload.questionText,
          defaultPoints: backendPayload.defaultPoints,
          options: backendPayload.answers.map((a) => ({ text: a.answerText, isCorrect: a.isCorrect }))
        } : q))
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
      const newQuestionObj = {
        id: createdId,
        bankId: targetBankId,
        module: questionForm.module || 'Module 1',
        type: questionForm.type,
        difficulty: questionForm.difficulty,
        defaultPoints: backendPayload.defaultPoints,
        content: backendPayload.questionText,
        explanation: backendPayload.explanation,
        options: backendPayload.answers.map((a) => ({ text: a.answerText, isCorrect: a.isCorrect }))
      };
      setQuestionBank((prev) => [newQuestionObj, ...prev]);
      addToast('Thêm câu hỏi mới', `Đã tạo câu hỏi #${createdId} vào Ngân hàng đề thi`, 'success');
    }

    if (keepOpen && !editingQuestionId) {
      setQuestionForm((prev) => ({
        ...prev,
        bankId: targetBankId || prev.bankId,
        content: '',
        explanation: '',
        options:
          prev.type === 'boolean'
            ? [
                { text: 'Đúng', isCorrect: true },
                { text: 'Sai', isCorrect: false }
              ]
            : [
                { text: '', isCorrect: true },
                { text: '', isCorrect: false },
                { text: '', isCorrect: false },
                { text: '', isCorrect: false }
              ]
      }));
      return true;
    }

    setIsQuestionModalOpen(false);
    return true;
  }, [questionForm, editingQuestionId, activeBankId, questionBanks, addToast]);

  const handleSaveQuestionBatch = useCallback(async (drafts = [], sharedConfig = {}) => {
    if (!Array.isArray(drafts) || drafts.length === 0) return false;

    const cfg = {
      bankId: sharedConfig.bankId || questionForm.bankId || activeBankId || (questionBanks[0]?.id || null),
      type: sharedConfig.type || questionForm.type || 'single',
      difficulty: sharedConfig.difficulty || questionForm.difficulty || 'medium',
      defaultPoints: Number(sharedConfig.defaultPoints ?? questionForm.defaultPoints) >= 0.25
        ? Number(sharedConfig.defaultPoints ?? questionForm.defaultPoints)
        : 1.0,
      module: sharedConfig.module || questionForm.module || 'Module 1'
    };

    const questionType = cfg.type === 'multiple'
      ? 'MULTIPLE_CHOICE'
      : (cfg.type === 'boolean' || cfg.type === 'true_false' ? 'TRUE_FALSE' : 'SINGLE_CHOICE');

    // Validate toàn bộ các câu hỏi trước khi gọi API
    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i];
      const label = `Câu ${i + 1}`;
      if (!String(d.content || '').trim()) {
        addToast('Thiếu thông tin', `${label}: Nội dung câu hỏi không được để trống.`, 'warning');
        return false;
      }
      if (!Array.isArray(d.options) || d.options.length < 2) {
        addToast('Thiếu thông tin', `${label}: Cần tối thiểu 2 phương án trả lời.`, 'warning');
        return false;
      }
      if (d.options.some((opt) => !String(opt.text || '').trim())) {
        addToast('Thiếu thông tin', `${label}: Nội dung các phương án trả lời không được để trống.`, 'warning');
        return false;
      }
      const correctCount = d.options.filter((opt) => Boolean(opt.isCorrect)).length;
      if (questionType === 'SINGLE_CHOICE' || questionType === 'TRUE_FALSE') {
        if (correctCount !== 1) {
          addToast('Phương án không hợp lệ', `${label}: Phải chọn chính xác 1 đáp án đúng.`, 'warning');
          return false;
        }
      } else if (questionType === 'MULTIPLE_CHOICE') {
        if (correctCount < 1 || correctCount === d.options.length) {
          addToast('Phương án không hợp lệ', `${label}: Phải có ít nhất 1 đáp án đúng và 1 đáp án sai.`, 'warning');
          return false;
        }
      }
    }

    // Đảm bảo có bankId hợp lệ
    let targetBankId = cfg.bankId;
    if (!targetBankId || !isValidBackendId(targetBankId)) {
      try {
        const newBankRes = await assessmentService.createQuestionBank({
          name: 'Ngân Hàng Đề Thi Chính',
          description: 'Ngân hàng lưu trữ câu hỏi khảo thí của giảng viên'
        });
        const createdBank = newBankRes?.data || newBankRes;
        if (createdBank?.id) {
          targetBankId = createdBank.id;
          setQuestionBanks((prev) => [createdBank, ...prev]);
          setActiveBankId(createdBank.id);
        }
      } catch (bankErr) {
        console.warn('[handleSaveQuestionBatch] Auto create bank failed:', bankErr.message);
      }
    }

    const createdItems = [];
    for (const d of drafts) {
      const backendPayload = {
        bankId: targetBankId,
        questionText: String(d.content).trim(),
        questionType,
        defaultPoints: cfg.defaultPoints,
        explanation: String(d.explanation || '').trim(),
        answers: d.options.map((opt, idx) => ({
          answerText: String(opt.text).trim(),
          isCorrect: Boolean(opt.isCorrect),
          displayOrder: idx + 1
        }))
      };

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

      createdItems.push({
        id: createdId,
        bankId: targetBankId,
        module: cfg.module,
        type: cfg.type,
        difficulty: cfg.difficulty,
        defaultPoints: cfg.defaultPoints,
        content: backendPayload.questionText,
        explanation: backendPayload.explanation,
        options: backendPayload.answers.map((a) => ({ text: a.answerText, isCorrect: a.isCorrect }))
      });
    }

    setQuestionBank((prev) => [...createdItems.reverse(), ...prev]);
    addToast(
      'Thêm câu hỏi thành công',
      createdItems.length > 1
        ? `Đã tạo ${createdItems.length} câu hỏi mới vào Ngân hàng đề thi.`
        : `Đã tạo câu hỏi #${createdItems[0].id} vào Ngân hàng đề thi.`,
      'success'
    );
    setIsQuestionModalOpen(false);
    return true;
  }, [questionForm, activeBankId, questionBanks, addToast]);

  const handleDeleteQuestion = useCallback((qId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Câu Hỏi Khỏi Ngân Hàng',
      message: `Bạn có chắc muốn xóa câu hỏi #${qId}? Thao tác này sẽ không thể hoàn tác.`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          if (isValidBackendId(qId)) {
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
    async (newQuestions) => {
      if (!newQuestions || newQuestions.length === 0) return;
      setQuestionBank((prev) => [...newQuestions, ...prev]);

      // Đồng bộ câu hỏi hợp lệ từ CSV lên Backend Assessment Service
      let targetBank = activeBankId;
      if (!targetBank && questionBanks.length > 0) {
        targetBank = questionBanks[0].id;
      }

      if (targetBank && isValidBackendId(targetBank)) {
        try {
          for (const q of newQuestions) {
            await assessmentService.createQuestion({
              bankId: targetBank,
              questionText: q.questionText || q.content,
              questionType: q.questionType || 'SINGLE_CHOICE',
              defaultPoints: q.defaultPoints || 1.0,
              explanation: q.explanation || '',
              answers: q.answers || (q.options?.map((o, idx) => ({
                answerText: o.text,
                isCorrect: Boolean(o.isCorrect),
                displayOrder: idx + 1
              })) || [])
            });
          }
        } catch (err) {
          console.warn('[handleImportCsvQuestions] sync to backend warning:', err.message);
        }
      }

      addToast(
        'Tạo câu hỏi từ CSV',
        `Đã nạp thành công ${newQuestions.length} câu hỏi vào Ngân hàng đề thi theo đúng chuẩn Backend.`,
        'success'
      );
    },
    [activeBankId, questionBanks, addToast]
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

    const currentThread = qaThreads.find((t) => t.id === threadId);
    let savedAnswer = null;
    let shouldMarkResolved = Boolean(currentThread?.isResolved);
    let resolveFailed = false;

    try {
      // POST /api/v1/qa/threads/{threadId}/answers (mục 5.1 community-service)
      savedAnswer = await communityService.addQaAnswer(threadId, { content: text });
      if (!shouldMarkResolved) {
        try {
          // PATCH /api/v1/qa/threads/{threadId}/resolve để lưu trạng thái đã giải quyết xuống backend
          await communityService.resolveQaThread(threadId, { isResolved: true });
          shouldMarkResolved = true;
        } catch (resolveErr) {
          resolveFailed = true;
          console.warn('[handleSubmitQaReply] resolveQaThread failed:', resolveErr.message);
        }
      }
    } catch (err) {
      console.warn('[handleSubmitQaReply] Fallback local answer:', err.message);
      shouldMarkResolved = true;
    }

    const newReply = {
      id: savedAnswer?.id || `rep-${Date.now()}`,
      author: `${instructorName} (Giảng viên)`,
      time: 'Vừa xong',
      content: savedAnswer?.content || text,
      isInstructor: true
    };

    setQaThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, isResolved: shouldMarkResolved ? true : t.isResolved, replies: [...t.replies, newReply] }
          : t
      )
    );

    setQaReplyInputs((prev) => ({ ...prev, [threadId]: '' }));
    if (resolveFailed) {
      addToast(
        'Đã gửi phản hồi',
        'Câu trả lời đã lưu nhưng chưa đồng bộ được trạng thái. Bạn có thể bấm "Đánh dấu xong".',
        'warning'
      );
    } else {
      addToast('Đã gửi phản hồi', 'Học viên sẽ nhận được thông báo phản hồi của bạn.', 'success');
    }
  }, [qaReplyInputs, qaThreads, instructorName, addToast]);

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
    let savedAnc = null;

    try {
      if (editingAnnouncementIndex !== null) {
        const anc = announcements[editingAnnouncementIndex];
        // PUT /api/v1/instructor/courses/{courseId}/announcements/{id} (ROLE_INSTRUCTOR)
        if (anc?.id && isValidBackendId(anc.id)) {
          savedAnc = await communityService.updateAnnouncement(courseId, anc.id, {
            title: announcementForm.title.trim(),
            content: announcementForm.content.trim()
          });
        }
      } else {
        // POST /api/v1/instructor/courses/{courseId}/announcements (ROLE_INSTRUCTOR)
        savedAnc = await communityService.createAnnouncement(courseId, {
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
          title: savedAnc?.title || announcementForm.title.trim(),
          content: savedAnc?.content || announcementForm.content.trim(),
          isEdited: true
        };
        return next;
      });
      addToast('Cập nhật bản tin', 'Bản tin khóa học đã được chỉnh sửa thành công.', 'success');
    } else {
      const newAnc = {
        id: savedAnc?.id || `anc-${Date.now()}`,
        title: savedAnc?.title || announcementForm.title.trim(),
        content: savedAnc?.content || announcementForm.content.trim(),
        time: 'Vừa xong',
        inAppSent: 0,
        emailSent: 0,
        isEdited: false
      };
      setAnnouncements((prev) => [newAnc, ...prev]);
      addToast(
        'Phát bản tin thành công',
        'Bản tin đã được phát hành đến toàn bộ học viên ghi danh.',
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
          if (anc?.id && isValidBackendId(anc.id)) {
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
    if (mode === 'draft' && currentCourseStatus === 'published') {
      try {
        if (currentSelectedCourseId && isValidBackendId(currentSelectedCourseId)) {
          try {
            // GET /api/v1/instructor/courses/{id}/shadow-draft (API 29)
            const draftRes = await courseService.getShadowDraft(currentSelectedCourseId);
            let draftPayload = draftRes?.data?.contentPayload || draftRes?.contentPayload || draftRes?.data;
            if (typeof draftPayload === 'string') {
              try { draftPayload = JSON.parse(draftPayload); } catch { /* ignore */ }
            }
            if (draftPayload && typeof draftPayload === 'object') {
              const rawChapters = draftPayload.modules || draftPayload.chapters;
              if (Array.isArray(rawChapters) && rawChapters.length > 0) {
                setCourseData((prev) => ({
                  ...prev,
                  title: draftPayload.title || prev.title,
                  modules: rawChapters.map((m, mIdx) => {
                    const rawQuiz = m.quiz || (Array.isArray(m.quizzes) && m.quizzes.length > 0 ? m.quizzes[0] : null);
                    return {
                      id: m.id || m.chapterId || `mod-${mIdx + 1}`,
                      chapterId: m.chapterId || m.id,
                      title: m.title || `Module ${mIdx + 1}`,
                      isNewInDraft: Boolean(m.isNewInDraft),
                      quiz: normalizeModuleQuiz(rawQuiz, m.title || `Module ${mIdx + 1}`),
                      lessons: (m.lessons || []).map((l, lIdx) => ({
                      id: l.id || l.lessonId || `les-${mIdx + 1}-${lIdx + 1}`,
                      lessonId: l.lessonId || l.id,
                      title: l.title || `Bài ${lIdx + 1}`,
                      type: (l.type || l.lessonType || 'video').toLowerCase() === 'reading' ? 'reading' : 'video',
                      freePreview: resolveLessonFreePreview(l),
                      videoSource: (l.videoSourceType || l.videoSource || 'minio').toLowerCase(),
                      videoUrl: l.videoUrl || '',
                      duration: l.videoDurationSeconds
                        ? `${Math.floor(l.videoDurationSeconds / 60)}:${String(l.videoDurationSeconds % 60).padStart(2, '0')}`
                        : (l.duration || '20:00'),
                      content: l.content || l.readingContent || '',
                      attachments: l.attachments || []
                    }))
                    };
                  })
                }));
              }
            }
          } catch (getErr) {
            // If shadow draft doesn't exist yet (404), create it from published course (API 28)
            if (getErr?.response?.status === 404 || getErr?.status === 404) {
              await courseService.createShadowDraft(currentSelectedCourseId);
            }
          }
        }
      } catch (err) {
        console.warn('[handleSetVersionMode] ShadowDraft lifecycle info:', err.message);
      }
    } else if (mode === 'live' && currentSelectedCourseId && currentSelectedCourseId !== 'NONE') {
      await fetchCourseDetail(currentSelectedCourseId);
    }
    addToast(
      'Chuyển đổi phiên bản',
      mode === 'live' ? 'Đang xem Bản Trực Tiếp v1.2 (Chỉ đọc)' : 'Đang soạn thảo Bản Nháp Song Song v1.3 (Shadow Draft)',
      mode === 'live' ? 'info' : 'warning'
    );
  }, [currentSelectedCourseId, currentCourseStatus, fetchCourseDetail, addToast]);

  const handleSaveShadowDraft = useCallback(async () => {
    if (currentCourseStatus !== 'published') return;
    try {
      if (currentSelectedCourseId && isValidBackendId(currentSelectedCourseId)) {
        try {
          await courseService.getShadowDraft(currentSelectedCourseId);
        } catch (getErr) {
          if (getErr?.response?.status === 404 || getErr?.status === 404) {
            await courseService.createShadowDraft(currentSelectedCourseId);
          }
        }
        const payload = formatShadowDraftPayload(courseData.modules, courseData);
        // PUT /api/v1/instructor/courses/{id}/shadow-draft (API 30)
        await courseService.updateShadowDraft(currentSelectedCourseId, {
          changeSummary: 'Lưu thay đổi đề cương và bài giảng bản nháp v1.3',
          contentPayload: payload
        });
      }
      addToast('Lưu bản nháp thành công', 'Bản nháp song song v1.3 đã được lưu trữ an toàn trên hệ thống.', 'success');
    } catch (err) {
      console.warn('[handleSaveShadowDraft] Error saving shadow draft:', err.message);
      addToast('Lưu bản nháp cục bộ', 'Đã lưu thay đổi vào phiên làm việc hiện tại.', 'info');
    }
  }, [currentSelectedCourseId, currentCourseStatus, courseData, formatShadowDraftPayload, addToast]);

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
          if (currentSelectedCourseId && isValidBackendId(currentSelectedCourseId) && currentCourseStatus === 'published') {
            await courseService.discardShadowDraft(currentSelectedCourseId);
          }
        } catch (err) {
          console.warn('[handleDiscardDraft] Fallback local discard:', err.message);
        }
        try {
          if (currentSelectedCourseId) {
            const detailRes = await courseService.getInstructorCourseById(currentSelectedCourseId);
            const detailData = detailRes?.data || detailRes;
            const liveMods = detailData?.chapters || detailData?.modules || [];
            setCourseData({ title: detailData?.title || '', modules: Array.isArray(liveMods) ? liveMods : [] });
          }
        } catch {
          setCourseData((prev) => ({ ...prev, modules: [] }));
        }
        setCurrentVersionMode('live');
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã hủy bản nháp', 'Khóa học đã trở về nguyên trạng Bản trực tiếp.', 'info');
      }
    });
  }, [currentSelectedCourseId, addToast]);

  const handleSubmitForReview = useCallback(async (changeSummary = '') => {
    if (!currentSelectedCourseId || !isValidBackendId(currentSelectedCourseId)) {
      addToast('Không thể nộp kiểm duyệt', 'Mã định danh khóa học không hợp lệ.', 'error');
      return;
    }

    setIsSubmittingReview(true);
    try {
      // Xuất bản các bài Quiz đang ở trạng thái DRAFT trước khi nộp duyệt khóa học (BR-QUIZ-05 & UC-INS-06)
      const modulesList = courseData?.modules || [];
      for (const mod of modulesList) {
        const qId = mod?.quiz?.id || mod?.quiz?.quizId;
        if (qId && isValidBackendId(qId) && String(mod?.quiz?.status || '').toUpperCase() !== 'PUBLISHED') {
          await assessmentService.publishQuiz(qId).catch((pubErr) => {
            console.warn('[handleSubmitForReview] publishQuiz notice:', pubErr?.message);
          });
        } else if (!qId) {
          const chId = mod?.chapterId || mod?.id;
          if (chId && isValidBackendId(chId)) {
            const qRes = await courseService.getChapterQuizzes(chId).catch(() => null);
            const qList = Array.isArray(qRes) ? qRes : (qRes?.quizzes || qRes?.data || []);
            for (const qItem of qList) {
              const itemId = qItem?.id || qItem?.quizId || qItem?.quiz_id || qItem?.quizz_id;
              if (itemId && isValidBackendId(itemId) && String(qItem?.status || '').toUpperCase() !== 'PUBLISHED') {
                await assessmentService.publishQuiz(itemId).catch((pubErr) => {
                  console.warn('[handleSubmitForReview] publishQuiz notice:', pubErr?.message);
                });
              }
            }
          }
        }
      }

      let res;
      if (currentVersionMode === 'draft' && currentCourseStatus === 'published') {
        // Đảm bảo Shadow Draft đã có và được cập nhật đầy đủ cấu trúc "chapters" & "lessons" đạt chuẩn BR-COURSE-01
        try {
          await courseService.getShadowDraft(currentSelectedCourseId);
        } catch (getErr) {
          if (getErr?.response?.status === 404 || getErr?.status === 404) {
            await courseService.createShadowDraft(currentSelectedCourseId);
          }
        }

        const payload = formatShadowDraftPayload(courseData.modules, courseData);
        await courseService.updateShadowDraft(currentSelectedCourseId, {
          changeSummary: changeSummary || 'Cập nhật đề cương và bài giảng bản nháp',
          contentPayload: payload
        });

        res = await courseService.submitShadowDraftReview(currentSelectedCourseId, {
          changeSummary: changeSummary || 'Cập nhật đề cương và bài giảng bản nháp'
        });
      } else {
        res = await courseService.submitReview(currentSelectedCourseId);
      }

      setIsSubmitReviewModalOpen(false);
      setIsChangeLogModalOpen(false);

      // Đồng bộ lại danh sách khóa học thực tế từ Backend
      await fetchInstructorCourses();

      addToast(
        'Nộp kiểm duyệt thành công (BR-COURSE-01)',
        res?.message || 'Khóa học đã được chuyển đến Quản trị viên (ROLE_ADMIN) để kiểm duyệt.',
        'success'
      );
    } catch (err) {
      console.error('[handleSubmitForReview] Error calling submit-review API:', err);
      const errorMsg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        'Không thể nộp kiểm duyệt khóa học.';
      addToast(
        'Không thể nộp kiểm duyệt (BR-COURSE-01)',
        errorMsg,
        'error'
      );
    } finally {
      setIsSubmittingReview(false);
    }
  }, [currentSelectedCourseId, currentVersionMode, currentCourseStatus, courseData, formatShadowDraftPayload, fetchInstructorCourses, addToast]);

  // Open Create Course Modal (UC-INS-01: Tạo mới khóa học với dữ liệu thật)
  const handleOpenCreateCourse = useCallback(() => {
    setIsEditingCourse(false);
    setEditingCourseId(null);
    const firstCat = categories[0] || DEFAULT_BACKEND_CATEGORIES[0];
    setNewCourseForm({
      title: '',
      id: '',
      code: '',
      categoryId: firstCat?.id || '',
      category: firstCat?.name || '',
      price: 0,
      level: 'BEGINNER',
      learningMode: 'FREE',
      estimatedDuration: '24',
      language: 'vi',
      description: '',
      whatYouWillLearn: '',
      skillsAcquired: '',
      toolsLearned: '',
      thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'
    });
    setIsNewCourseModalOpen(true);
  }, [categories]);

  // Open Edit Course Info Modal (UML: Cập nhật thông tin khóa học với ID thật)
  const handleOpenEditCourse = useCallback((course) => {
    if (!course || course.id === 'NONE') return;
    setIsEditingCourse(true);
    setEditingCourseId(course.id);
    const matchedCat = categories.find((c) => c.id === course.categoryId || c.name === course.category) || categories[0] || DEFAULT_BACKEND_CATEGORIES[0];
    setNewCourseForm({
      title: course.title || '',
      id: course.id || '',
      code: course.id || course.code || '',
      categoryId: course.categoryId || matchedCat?.id || '',
      category: matchedCat?.name || course.category || '',
      price: course.price || 0,
      level: course.level || 'BEGINNER',
      learningMode: course.learningMode || 'FREE',
      estimatedDuration: String(course.durationHours || course.estimatedDurationHours || '24').replace(/\D/g, '') || '24',
      language: course.language || 'vi',
      description: course.description || course.shortDescription || '',
      whatYouWillLearn: Array.isArray(course.whatYouWillLearn)
        ? course.whatYouWillLearn.join('\n')
        : (course.whatYouWillLearn || ''),
      skillsAcquired: Array.isArray(course.skillsGained)
        ? course.skillsGained.join('\n')
        : (course.skillsAcquired || ''),
      toolsLearned: Array.isArray(course.toolsUsed)
        ? course.toolsUsed.join('\n')
        : (course.toolsLearned || ''),
      thumbnail: course.thumbnail || course.thumbnailUrl || ''
    });
    setIsNewCourseModalOpen(true);
  }, [categories]);

  // Create / Update Course Submit (Chuẩn DTO Backend CourseCreateRequest & CourseUpdateRequest)
  const handleCreateCourseSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!newCourseForm.title.trim()) return;

    const whatYouWillLearnList = newCourseForm.whatYouWillLearn
      ? newCourseForm.whatYouWillLearn.split('\n').map((s) => s.replace(/^[•\s\-\*]+/, '').trim()).filter(Boolean)
      : [];
    const skillsGainedList = newCourseForm.skillsAcquired
      ? newCourseForm.skillsAcquired.split('\n').map((s) => s.replace(/^[•\s\-\*]+/, '').trim()).filter(Boolean)
      : [];
    const toolsUsedList = newCourseForm.toolsLearned
      ? newCourseForm.toolsLearned.split('\n').map((s) => s.replace(/^[•\s\-\*]+/, '').trim()).filter(Boolean)
      : [];

    const selectedCategory = categories.find((c) => String(c.id || c.categoryId) === String(newCourseForm.categoryId))
      || DEFAULT_BACKEND_CATEGORIES.find((c) => String(c.id) === String(newCourseForm.categoryId))
      || categories.find((c) => UUID_REGEX.test(c.id || c.categoryId))
      || DEFAULT_BACKEND_CATEGORIES[0];

    let categoryUuid = newCourseForm.categoryId || selectedCategory?.id || selectedCategory?.categoryId;
    if (!categoryUuid || !UUID_REGEX.test(categoryUuid)) {
      categoryUuid = DEFAULT_BACKEND_CATEGORIES[0].id;
    }

    const coursePayload = {
      title: newCourseForm.title.trim(),
      categoryId: categoryUuid,
      level: newCourseForm.level || 'BEGINNER',
      learningMode: newCourseForm.learningMode === 'SEQUENTIAL' ? 'SEQUENTIAL' : 'FREE',
      shortDescription: (newCourseForm.description || '').slice(0, 500),
      description: newCourseForm.description || '',
      thumbnailUrl: newCourseForm.thumbnail || '',
      price: Number(String(newCourseForm.price).replace(/[^\d.]/g, '')) || 0,
      isFree: !newCourseForm.price || Number(String(newCourseForm.price).replace(/[^\d.]/g, '')) === 0,
      estimatedDurationHours: parseInt(String(newCourseForm.estimatedDuration).replace(/\D/g, ''), 10) || 24,
      language: newCourseForm.language || 'vi',
      whatYouWillLearn: whatYouWillLearnList,
      skillsGained: skillsGainedList,
      toolsUsed: toolsUsedList
    };

    if (isEditingCourse && editingCourseId) {
      // 1. CẬP NHẬT METADATA KHÓA HỌC QUA API THẬT: PUT /api/v1/instructor/courses/{id}
      try {
        await courseService.updateCourse(editingCourseId, coursePayload);
      } catch (err) {
        console.warn('[handleCreateCourseSubmit] Update course API warning:', err.message);
      }

      setInstructorCourses((prev) =>
        prev.map((c) =>
          c.id === editingCourseId
            ? {
                ...c,
                title: coursePayload.title,
                categoryId: categoryUuid,
                category: selectedCategory?.name || c.category,
                level: coursePayload.level,
                learningMode: coursePayload.learningMode,
                durationHours: `${coursePayload.estimatedDurationHours}h`,
                language: coursePayload.language,
                description: coursePayload.description,
                shortDescription: coursePayload.shortDescription,
                whatYouWillLearn: whatYouWillLearnList,
                skillsGained: skillsGainedList,
                toolsUsed: toolsUsedList,
                thumbnail: coursePayload.thumbnailUrl,
                price: coursePayload.price,
                updatedAt: 'Vừa chỉnh sửa'
              }
            : c
        )
      );

      setIsNewCourseModalOpen(false);
      addToast('Cập nhật thông tin khóa học', `Đã lưu thông tin: ${coursePayload.title}`, 'success');
      return;
    }

    // 2. KHỞI TẠO KHÓA HỌC MỚI QUA API THẬT: POST /api/v1/instructor/courses (API-10 / UC-INS-01)
    let createdCourseData = null;
    try {
      const res = await courseService.createCourse(coursePayload);
      createdCourseData = res?.data || res;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.response?.data?.message || err.message;
      console.error('[handleCreateCourseSubmit] Create course API error:', errorMsg);
      addToast('Lỗi tạo khóa học', errorMsg || 'Không thể tạo khóa học trên máy chủ.', 'error');
      return;
    }

    // Lấy ID THẬT từ Backend (UUID do PostgreSQL / Hibernate sinh ra)
    const realCourseId = createdCourseData?.courseId || createdCourseData?.id;
    if (!realCourseId) {
      addToast('Lỗi tạo khóa học', 'Máy chủ không trả về mã định danh khóa học hợp lệ.', 'error');
      return;
    }

    const newCourseItem = {
      id: realCourseId,
      courseId: realCourseId,
      title: coursePayload.title,
      code: '#' + String(realCourseId).slice(0, 8).toUpperCase(),
      status: (createdCourseData?.status || 'draft').toLowerCase(),
      statusLabel: 'BẢN NHÁP',
      statusBadgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      statusText: 'BẢN NHÁP (Draft)',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      categoryId: categoryUuid,
      category: selectedCategory?.name || 'Chuyên đề Công nghệ',
      level: coursePayload.level,
      learningMode: coursePayload.learningMode,
      durationHours: `${coursePayload.estimatedDurationHours}h`,
      language: coursePayload.language,
      description: coursePayload.description,
      shortDescription: coursePayload.shortDescription,
      whatYouWillLearn: whatYouWillLearnList,
      skillsGained: skillsGainedList,
      toolsUsed: toolsUsedList,
      thumbnail: coursePayload.thumbnailUrl,
      students: '0',
      studentsCount: 0,
      studentsLabel: '0 học viên',
      modules: 0,
      lessonsCount: 0,
      videos: 0,
      completion: '0%',
      quizAttempts: '0',
      price: coursePayload.price,
      revenue: '0 đ',
      createdAt: new Date().toISOString(),
      updatedAt: 'Vừa tạo'
    };

    setInstructorCourses((prev) => [newCourseItem, ...prev]);
    setCurrentSelectedCourseId(newCourseItem.id);
    setCurrentVersionMode('draft');
    setCourseData({ title: newCourseItem.title, modules: [] });
    setIsNewCourseModalOpen(false);
    setActiveTab('curriculum'); // Chuyển sang UC-INS-02: Xây dựng đề cương
    fetchInstructorCourses();
    addToast(
      'Khởi tạo khóa học thành công (UC-INS-01)',
      `Đã tạo bản nháp với ID máy chủ: #${String(realCourseId).slice(0, 8).toUpperCase()}. Đang chuyển sang Xây dựng đề cương (UC-INS-02).`,
      'success'
    );
  }, [newCourseForm, isEditingCourse, editingCourseId, categories, fetchInstructorCourses, addToast]);

  // Xóa Khóa Học Nháp (UML Use Case: Xóa khóa học nháp & UC-INS-01 / UC-INS-11)
  const handleDeleteDraftCourse = useCallback((courseId) => {
    const courseToDelete = instructorCourses.find((c) => c.id === courseId);
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Khóa Học Nháp (Draft)',
      message: `Bạn có chắc chắn muốn xóa vĩnh viễn khóa học nháp "${courseToDelete?.title || courseId}"? Toàn bộ đề cương và dữ liệu soạn thảo chưa xuất bản sẽ bị xóa hoàn toàn.`,
      confirmText: 'Xác nhận xóa nháp',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: async () => {
        try {
          if (isValidBackendId(courseId)) {
            await courseService.deleteCourse(courseId);
          }
        } catch (err) {
          console.warn('[handleDeleteDraftCourse] Backend delete error:', err.message);
          const errMsg = err?.response?.data?.message || err?.message || 'Không thể xóa khóa học từ máy chủ.';
          addToast('Lỗi xóa khóa học', errMsg, 'error');
          return;
        }

        setInstructorCourses((prev) => {
          const next = prev.filter((c) => c.id !== courseId);
          if (currentSelectedCourseId === courseId) {
            setCurrentSelectedCourseId(next[0]?.id || 'NONE');
          }
          return next;
        });

        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa khóa học nháp', `Đã xóa #${courseId} thành công.`, 'info');
      }
    });
  }, [instructorCourses, currentSelectedCourseId, addToast]);

  return (
    <div className="instructorstudiopage-wrapper h-[100dvh] max-h-[100dvh] flex flex-col font-sans antialiased text-[#101828] overflow-hidden bg-[#F5F6F8]">
      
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
              toast.type === 'error' ? 'text-rose-600' : 'text-[#A8241D]'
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
      <header className="shrink-0 h-[72px] bg-white/95 backdrop-blur border-b border-[#EAECF0] flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-4 z-50 w-full">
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
                className="h-10 sm:h-12 w-auto object-contain"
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
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${currentCourse?.badgeClass || 'bg-slate-100 text-slate-700'}`}>
                    {currentCourse?.statusText || 'BẢN NHÁP'}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <h1 className="text-sm font-bold text-[#101828] truncate tracking-tight group-hover:text-[#A8241D] transition-colors max-w-[150px] sm:max-w-[220px] lg:max-w-[280px]">
                    {currentCourse?.title || 'Khóa học của bạn'}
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
                    <span className="material-symbols-outlined text-sm text-[#A8241D]">history</span>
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
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-bold truncate group-hover:text-[#A8241D] ${
                              isActive ? 'text-[#A8241D]' : 'text-[#101828]'
                            }`}
                          >
                            {c.title}
                          </div>
                          {c.updatedAt && (
                            <div className="text-xs text-[#667085] mt-0.5">{c.updatedAt}</div>
                          )}
                        </div>
                        {isActive && (
                          <span className="material-symbols-outlined text-lg text-[#A8241D] shrink-0">check_circle</span>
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
                    className="text-xs font-semibold text-[#344054] hover:text-[#A8241D] flex items-center gap-1 cursor-pointer transition-colors"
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
                    className="h-8 px-2.5 rounded-lg bg-[#A8241D] hover:bg-[#881B15] text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1"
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
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Dual Version Mode Switcher Pill - Chỉ hiển thị khi khóa học ĐÃ XUẤT BẢN (PUBLISHED) */}
          {currentCourseStatus === 'published' ? (
            <div className="bg-[#F2F4F7] border border-[#EAECF0] rounded-xl p-1 flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => handleSetVersionMode('live')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                  currentVersionMode === 'live'
                    ? 'bg-white text-emerald-800 border border-emerald-200 shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                <span className="material-symbols-outlined text-base text-emerald-600">verified</span>
                <span className="hidden md:inline">Bản trực tiếp</span> {currentCourse?.version || 'Live'}
              </button>
              <button
                type="button"
                onClick={() => handleSetVersionMode('draft')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                  currentVersionMode === 'draft'
                    ? 'bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                <span className="material-symbols-outlined text-base text-amber-700">edit_document</span>
                <span className="hidden md:inline">Bản nháp</span>
              </button>
            </div>
          ) : (
            <span className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${currentCourse?.badgeClass || 'bg-slate-100 text-slate-700'}`}>
              {currentCourse?.statusText || (currentCourseStatus === 'draft' ? 'Bản nháp' : currentCourseStatus === 'pending_review' ? 'Chờ duyệt' : 'Khóa học')}
            </span>
          )}

          {/* Action Button: Save Draft (API 30 - Chỉ khi đang biên tập Shadow Draft) */}
          {currentCourseStatus === 'published' && currentVersionMode === 'draft' && (
            <button
              type="button"
              onClick={handleSaveShadowDraft}
              className="h-9 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
              title="Lưu nội dung sửa đổi vào bản nháp"
            >
              <span className="material-symbols-outlined text-base text-amber-700">save</span>
              <span className="hidden lg:inline">Lưu Nháp</span>
            </button>
          )}

          {/* Action Button: Discard Draft */}
          {currentCourseStatus === 'published' && currentVersionMode === 'draft' && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer"
              title="Hủy toàn bộ bản nháp song song"
            >
              <span className="material-symbols-outlined text-base text-rose-700">delete_sweep</span>
              <span className="hidden lg:inline">Hủy Nháp</span>
            </button>
          )}

          {/* Dynamic Action Button: Submit for Review (API 27 / 32) */}
          {currentCourseStatus === 'pending_review' ? (
            <div className="h-9 px-3 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs">
              <span className="material-symbols-outlined text-base">lock_clock</span>
              <span className="hidden sm:inline">Đang Chờ Duyệt</span>
              <span className="sm:hidden">Chờ Duyệt</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsSubmitReviewModalOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-[#A8241D] hover:bg-[#881B15] text-white font-semibold text-xs sm:text-[13px] shadow-[0_1px_2px_rgba(16,24,40,0.08)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
              <span className="hidden sm:inline">Gửi duyệt</span>
              <span className="sm:hidden">Duyệt</span>
            </button>
          )}

          {/* Notification Bell */}
          <NotificationCenter
            variant="default"
            buttonClassName="relative p-2 sm:p-2.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#101828] transition-colors cursor-pointer flex items-center justify-center shadow-2xs"
            iconClassName="text-xl text-[#667085]"
            badgeSizeClassName="min-w-[17px] h-[17px] text-[10px]"
          />

          {/* Account & Portal Menu */}
          <RoleSwitcher
            currentRole={SYSTEM_ROLES.INSTRUCTOR}
            displayName={instructorName}
            subtitle="Giảng viên"
            avatarBgClass="bg-[#101828]"
            buttonClassName="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#101828] cursor-pointer transition-colors shadow-2xs"
            onOpenProfile={() => {
              setProfileModalTab('info');
              setIsProfileModalOpen(true);
            }}
            onOpenSecurity={() => {
              setProfileModalTab('security');
              setIsProfileModalOpen(true);
            }}
            onLogout={() => {
              logout();
              navigate('/login');
            }}
            logoutLabel="Đăng xuất"
          />
        </div>
      </header>

      {/* ================= WORKSPACE (SIDEBAR + MAIN CONTENT) ================= */}
      <div className="flex-1 flex w-full min-h-0 overflow-hidden relative">
        
        {/* ================= STUDIO SIDEBAR ================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-white border-r border-[#EAECF0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Mobile Sidebar Header */}
          <div className="lg:hidden px-4 py-3 border-b border-[#EAECF0] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#667085]">
              BrainZone Studio
            </span>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg cursor-pointer transition-colors"
              aria-label="Đóng menu"
              title="Đóng menu"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* Instructor Identity Card (static burgundy banner matching Hero) */}
          <div className="px-3 pt-3.5 pb-1 shrink-0">
            <div className="relative overflow-hidden rounded-2xl border border-[#6E1A22]/40 bg-gradient-to-br from-[#3A0E16] via-[#681820] to-[#8A2128] px-4 py-3.5 shadow-[0_6px_18px_-8px_rgba(62,15,23,0.42)]">
              <svg
                aria-hidden="true"
                viewBox="0 0 120 80"
                fill="none"
                className="pointer-events-none select-none absolute -right-4 -top-4 h-24 w-24 opacity-80"
              >
                <circle cx="80" cy="24" r="28" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                <circle cx="80" cy="24" r="46" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                <circle cx="80" cy="24" r="64" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              </svg>

              <div className="relative z-10 min-w-0">
                <div className="text-[14.5px] font-bold text-white leading-snug tracking-[-0.015em] truncate">
                  {instructorName}
                </div>
                <p className="text-[12px] text-white/75 leading-[1.45] line-clamp-2 mt-1">
                  {instructorBio}
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (3 clean groups) */}
          <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar" role="tablist" aria-label="Điều hướng Studio">
            {/* Group 1: TỔNG QUAN */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Tổng quan
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'home'}
                  onClick={() => handleNavTab('home')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'home'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'home' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      home
                    </span>
                    <span className="truncate">Trang chủ</span>
                  </div>
                  {pendingIssuesCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-[#FEE4E2] text-[#B42318] inline-flex items-center justify-center tabular-nums shrink-0">
                      {pendingIssuesCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'courses'}
                  onClick={() => handleNavTab('courses')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'courses'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'courses' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      folder_managed
                    </span>
                    <span className="truncate">Quản lý khóa học</span>
                  </div>
                  <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center tabular-nums shrink-0 ${
                    activeTab === 'courses'
                      ? 'bg-[#FEE4E2] text-[#B42318]'
                      : 'bg-[#F2F4F7] text-[#475467]'
                  }`}>
                    {instructorCourses.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Group 2: NỘI DUNG KHÓA HỌC */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Nội dung khóa học
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'curriculum'}
                  onClick={() => handleNavTab('curriculum')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'curriculum'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'curriculum' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      account_tree
                    </span>
                    <span className="truncate">Đề cương &amp; bài học</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'media'}
                  onClick={() => handleNavTab('media')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'media'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'media' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      video_library
                    </span>
                    <span className="truncate">Video &amp; tài liệu</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'quizbank'}
                  onClick={() => handleNavTab('quizbank')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'quizbank'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'quizbank' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      quiz
                    </span>
                    <span className="truncate">Ngân hàng đề thi</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 3: TƯƠNG TÁC & BÁO CÁO */}
            <div>
              <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#98A2B3]">
                Tương tác &amp; báo cáo
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'qa'}
                  onClick={() => handleNavTab('qa')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'qa'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'qa' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      question_answer
                    </span>
                    <span className="truncate">Hỏi đáp học viên</span>
                  </div>
                  {(() => {
                    const unreadQa = (qaThreads || []).filter((t) => !(t.isResolved ?? t.resolved)).length;
                    return unreadQa > 0 ? (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#A8241D] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums shrink-0">
                        {unreadQa}
                      </span>
                    ) : null;
                  })()}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'announcements'}
                  onClick={() => handleNavTab('announcements')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'announcements'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'announcements' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      campaign
                    </span>
                    <span className="truncate">Bản tin khóa học</span>
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'analytics'}
                  onClick={() => handleNavTab('analytics')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                    activeTab === 'analytics'
                      ? 'bg-[#FEF3F2] text-[#A8241D] font-semibold'
                      : 'text-[#475467] font-medium hover:bg-[#F5F6F8] hover:text-[#101828]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`material-symbols-outlined text-[20px] shrink-0 ${activeTab === 'analytics' ? 'text-[#A8241D]' : 'text-[#667085]'}`}>
                      analytics
                    </span>
                    <span className="truncate">Báo cáo &amp; thống kê</span>
                  </div>
                </button>
              </div>
            </div>
          </nav>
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
          <div className="px-4 sm:px-6 lg:px-8 pt-4 w-full max-w-[1440px] mx-auto space-y-2.5 empty:hidden">
            {currentCourseStatus === 'published' && currentVersionMode === 'draft' && !hasRejectedFeedback && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start justify-between gap-3 text-xs sm:text-sm text-amber-900 shadow-2xs">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-xl text-amber-700 shrink-0 mt-0.5">info</span>
                  <div>
                    <strong className="font-bold text-amber-950">Chế độ Bản Nháp Song Song (Shadow Draft)</strong>
                    <p className="mt-0.5 text-amber-800 leading-relaxed text-xs">
                      Mọi thao tác thêm mới bài giảng, sửa đề cương và đính kèm tài liệu ở chế độ này hoàn toàn độc lập và không gây gián đoạn đến {(currentCourse?.studentsCount || 0).toLocaleString('vi-VN')} học viên đang học bản trực tiếp.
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
          <main ref={mainContentRef} className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7 w-full max-w-[1440px] mx-auto overflow-y-auto custom-scrollbar h-full space-y-6">
            {activeTab === 'home' && (
              <InstructorHomeTab
                instructorName={instructorName}
                instructorCourses={instructorCourses}
                currentCourse={currentCourse}
                courseData={courseData}
                questionBank={questionBank}
                qaThreads={qaThreads}
                pendingIssuesCount={pendingIssuesCount}
                setActiveTab={setActiveTab}
                handleSetVersionMode={handleSetVersionMode}
                setIsSubmitReviewModalOpen={setIsSubmitReviewModalOpen}
                handleQuickManageMedia={handleQuickManageMedia}
                handleOpenCreateCourse={handleOpenCreateCourse}
                handleOpenAddModule={handleOpenAddModule}
                handleOpenAddQuestion={handleOpenAddQuestion}
                handleOpenCreateAnnouncement={handleOpenCreateAnnouncement}
              />
            )}

            {activeTab === 'courses' && (
              <InstructorCourseManagementTab
                instructorCourses={instructorCourses}
                currentSelectedCourseId={currentSelectedCourseId}
                handleSelectCourse={handleSelectCourse}
                handleOpenCreateCourse={handleOpenCreateCourse}
                handleOpenEditCourse={handleOpenEditCourse}
                handleDeleteDraftCourse={handleDeleteDraftCourse}
                handleOpenSubmitReview={() => setIsSubmitReviewModalOpen(true)}
                setActiveTab={setActiveTab}
                addToast={addToast}
              />
            )}

            {activeTab === 'curriculum' && (
              <InstructorCurriculumTab
                courseData={courseData}
                setCourseData={setCourseData}
                isCourseLocked={isCoursePendingReview}
                expandedModules={expandedModules}
                loadingQuizModules={loadingQuizModules}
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
                isUploadingAttachment={isUploadingAttachment}
                attachmentUploadProgress={attachmentUploadProgress}
                youtubeInputUrl={youtubeInputUrl}
                setYoutubeInputUrl={setYoutubeInputUrl}
                readingContentDraft={readingContentDraft}
                setReadingContentDraft={setReadingContentDraft}
                activeLesson={activeLesson}
                handleSimulateVideoUpload={handleSimulateVideoUpload}
                handleSaveYoutubeUrl={handleSaveYoutubeUrl}
                handleSaveReadingContent={handleSaveReadingContent}
                handleAddAttachment={handleAddAttachment}
                handleDeleteAttachment={handleDeleteAttachment}
                currentCourseStatus={currentCourseStatus}
                currentVersionMode={currentVersionMode}
                handleSetVersionMode={handleSetVersionMode}
                setActiveTab={setActiveTab}
                handleOpenCreateCourse={handleOpenCreateCourse}
              />
            )}

            {activeTab === 'quizbank' && (
              <InstructorQuizBankTab
                courseData={courseData}
                questionBank={questionBank}
                questionBanks={questionBanks}
                activeBankId={activeBankId}
                handleSelectBank={handleSelectBank}
                handleOpenCreateBank={() => setIsCreateBankModalOpen(true)}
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
                setActiveTab={setActiveTab}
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
                currentCourse={currentCourse}
                courseData={courseData}
                instructorCourses={instructorCourses}
                handleSelectCourse={handleSelectCourse}
                questionBank={questionBank}
                analyticsRange={analyticsRange}
                setAnalyticsRange={setAnalyticsRange}
                setActiveTab={setActiveTab}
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
        handleDeleteDraftCourse={handleDeleteDraftCourse}
      />

      <NewCourseModal
        isOpen={isNewCourseModalOpen}
        onClose={() => setIsNewCourseModalOpen(false)}
        newCourseForm={newCourseForm}
        setNewCourseForm={setNewCourseForm}
        handleCreateCourseSubmit={handleCreateCourseSubmit}
        isEditing={isEditingCourse}
        categories={categories}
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
        handleSaveQuestionBatch={handleSaveQuestionBatch}
        setIsCsvUploadModalOpen={setIsCsvUploadModalOpen}
        courseData={courseData}
        questionBanks={questionBanks}
        activeBankId={activeBankId}
        onOpenCreateBank={() => setIsCreateBankModalOpen(true)}
      />

      <CreateQuestionBankModal
        isOpen={isCreateBankModalOpen}
        onClose={() => setIsCreateBankModalOpen(false)}
        onCreateBank={handleCreateQuestionBank}
      />

      <AssignQuestionsModal
        isOpen={isAssignQuestionsModalOpen}
        onClose={() => setIsAssignQuestionsModalOpen(false)}
        courseId={currentSelectedCourseId}
        courseData={courseData}
        courseStatus={currentCourseStatus}
        versionMode={currentVersionMode}
        assignQuizModuleIndex={assignQuizModuleIndex}
        questionBank={questionBank}
        questionBanks={questionBanks}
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
        currentCourse={currentCourse}
        courseData={courseData}
        handleSubmitForReview={handleSubmitForReview}
        setIsChangeLogModalOpen={setIsChangeLogModalOpen}
        isSubmitting={isSubmittingReview}
      />

      <ChangeLogModal
        isOpen={isChangeLogModalOpen}
        onClose={() => setIsChangeLogModalOpen(false)}
        currentCourse={currentCourse}
        courseData={courseData}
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
    </div>
  );
}
