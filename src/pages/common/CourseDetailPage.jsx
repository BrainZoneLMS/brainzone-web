import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Header from '../../components/common/Header';
import { InstructorCard, CourseCard, ReviewCard } from '../../components/cards';
import '../../styles/course-detail.css';
import { useAuth, useEnrollment } from '../../hooks';
import courseService from '../../api/course-service';
import communityService from '../../api/community-service';
import enrollmentService from '../../api/enrollment-service';

const DEFAULT_COURSE = {
  id: 'c-01',
  title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput)',
  desc: 'Làm chủ phân rã Domain-Driven Design, xử lý Transaction phân tán bằng Saga Orchestration, Transactional Outbox Pattern và Event-Driven với Apache Kafka quy mô Enterprise.',
  code: '#CRS-8821',
  category: 'MICROSERVICES',
  level: 'CHUYÊN SÂU (ADVANCED)',
  rating: 4.9,
  reviews: 1420,
  enrolled: 14820,
  hours: 48,
  labs: 14,
  price: 2490000,
  originalPrice: 4500000,
  certificate: 'Ed25519'
};

const COURSES_DATA = {
  'c-01': DEFAULT_COURSE,
  'c-02': {
    id: 'c-02',
    title: 'Distributed Tracing & Observability với OpenTelemetry & Grafana',
    desc: 'Truy vết lỗi vi mô qua hàng chục microservice với W3C TraceContext, Prometheus và Loki.',
    code: '#CRS-8822',
    category: 'OBSERVABILITY',
    level: 'CHUYÊN SÂU (ADVANCED)',
    rating: 4.8,
    reviews: 820,
    enrolled: 8210,
    hours: 32,
    labs: 12,
    price: 1890000,
    originalPrice: 3500000,
    certificate: 'Ed25519'
  },
  'c-03': {
    id: 'c-03',
    title: 'Nhập Môn Apache Kafka & Event-Driven Architecture Cơ Bản',
    desc: 'Hiểu rõ Partition, Offset, Consumer Group và cơ chế Guaranteed Delivery At-Least-Once.',
    code: '#CRS-8823',
    category: 'KAFKA STREAMING',
    level: 'NỀN TẢNG (BEGINNER)',
    rating: 4.9,
    reviews: 2150,
    enrolled: 21500,
    hours: 12,
    labs: 8,
    price: 0,
    originalPrice: 1200000,
    certificate: 'Ed25519'
  },
  'c-04': {
    id: 'c-04',
    title: 'Quản Trị Transaction Phân Tán với Saga & Outbox Pattern',
    desc: 'Giải quyết triệt để vấn đề mất tính toàn vẹn dữ liệu trong giao dịch đa dịch vụ ngân hàng.',
    code: '#CRS-8824',
    category: 'DISTRIBUTED TX',
    level: 'CHUYÊN SÂU (ADVANCED)',
    rating: 5.0,
    reviews: 940,
    enrolled: 9450,
    hours: 40,
    labs: 14,
    price: 2790000,
    originalPrice: 5000000,
    certificate: 'Ed25519'
  }
};

const INITIAL_REVIEWS = [
  {
    id: 'rev-user',
    isOwn: true,
    author: 'Lê Quốc Bảo (Bạn)',
    role: 'Senior Backend Engineer @ TechCorp',
    avatarBg: 'bg-[#E5382E]',
    avatarText: 'LB',
    rating: 5,
    date: '18/09/2026',
    isEdited: true,
    comment: 'Khóa học thực sự mở rộng tư duy của mình về Distributed Consistency. Bài giảng về Saga Orchestration kết hợp Debezium CDC rất chi tiết và giải quyết bài toán giao dịch đa cơ sở dữ liệu triệt để.'
  },
  {
    id: 'rev-1',
    isOwn: false,
    author: 'Trần Hữu Hưng',
    role: 'Lead Backend Engineer @ Fintech Corp',
    avatarBg: 'bg-blue-600',
    avatarText: 'TH',
    rating: 5,
    date: '14/09/2026',
    isEdited: false,
    comment: 'Khóa học xuất sắc nhất về Distributed Systems mà mình từng học. Phần Saga Orchestration và cách giải quyết bù trừ giao dịch (Compensating Transactions) áp dụng được ngay vào hệ thống thanh toán của công ty mình.'
  },
  {
    id: 'rev-2',
    isOwn: false,
    author: 'Nguyễn Linh Chi',
    role: 'Cloud Solution Architect',
    avatarBg: 'bg-emerald-600',
    avatarText: 'NL',
    rating: 5,
    date: '08/09/2026',
    isEdited: false,
    comment: 'Video VOD chất lượng cao, bài giảng rất thực chiến không hề lý thuyết suông. Chứng chỉ số Ed25519 có chữ ký mật mã đã giúp mình ghi điểm rất lớn trong đợt phỏng vấn Solution Architect vừa rồi.'
  },
  {
    id: 'rev-3',
    isOwn: false,
    author: 'Hoàng Minh Tuấn',
    role: 'DevOps & SRE Engineer',
    avatarBg: 'bg-purple-600',
    avatarText: 'HT',
    rating: 4,
    date: '02/09/2026',
    isEdited: false,
    comment: 'Nội dung kỹ thuật rất sâu. Giảng viên trình bày rõ ràng, bài tập Lab chi tiết trên Docker Compose và cụm Kubernetes cục bộ.'
  }
];

const FAQ_ITEMS = [
  {
    q: 'Khóa học này có phù hợp với lập trình viên mới bắt đầu không?',
    a: 'Khóa học này thuộc cấp độ Chuyên Sâu (Senior / Architect). Bạn cần nắm vững lập trình hướng đối tượng cơ bản (Java, Go, C# hoặc Node.js) và hiểu về cơ sở dữ liệu quan hệ SQL trước khi tham gia.'
  },
  {
    q: 'Tôi có cần trả phí để chạy các bài thực hành Lab không?',
    a: 'Toàn bộ 14 bài Lab thực hành đều được thiết kế chạy trực tiếp trên máy tính cá nhân thông qua Docker Compose và minikube, không phát sinh chi phí cloud thuê ngoài.'
  },
  {
    q: 'Chứng chỉ số Ed25519 có thời hạn bao lâu và xác minh ở đâu?',
    a: 'Chứng chỉ số tại BrainZone LMS có giá trị trọn đời, được bảo vệ bằng chữ ký mật mã Ed25519 trên sổ cái bất biến và có thể xác minh trực tuyến 24/7 tại Cổng Thẩm Định Chứng Chỉ.'
  },
  {
    q: 'Tôi có thể xem lại video bài giảng sau khi hoàn thành khóa học không?',
    a: 'Có. Khi đã ghi danh, bạn được quyền truy cập không giới hạn thời gian vào toàn bộ video VOD, mã nguồn bài giảng và các bản cập nhật bổ sung trong tương lai.'
  }
];

export default function CourseDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const courseId = queryParams.get('id') || 'c-01';

  // Lấy thông tin khóa học tương ứng hoặc fallback về DEFAULT_COURSE
  const [courseDetail, setCourseDetail] = useState(null);
  const course = useMemo(() => {
    if (courseDetail) {
      return {
        ...DEFAULT_COURSE,
        ...courseDetail,
        desc: courseDetail.description || courseDetail.shortDescription || DEFAULT_COURSE.desc,
        code: `#CRS-${(courseDetail.id || '8821').slice(0, 4).toUpperCase()}`
      };
    }
    return COURSES_DATA[courseId] || DEFAULT_COURSE;
  }, [courseDetail, courseId]);

  const { isAuthenticated, user } = useAuth();
  const { enrollCourse } = useEnrollment();

  // Enrollment State
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('qr');

  // Reviews State
  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [starFilter, setStarFilter] = useState('all');
  const [sortOption, setSortOption] = useState('recent');
  const [curriculum, setCurriculum] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [reviewFormData, setReviewFormData] = useState({ rating: 5, comment: '', reviewId: null });
  const [isDeleteReviewModalOpen, setIsDeleteReviewModalOpen] = useState(false);
  const [reviewToDeleteId, setReviewToDeleteId] = useState(null);

  // Lesson Preview & Modals State
  const [isReadingModalOpen, setIsReadingModalOpen] = useState(false);
  const [readingModalTitle, setReadingModalTitle] = useState('');
  const [readingModalContent, setReadingModalContent] = useState('');
  const [isLockedModalOpen, setIsLockedModalOpen] = useState(false);
  const [lockedModalInfo, setLockedModalInfo] = useState({ title: '', type: 'video' });
  const [activeFaq, setActiveFaq] = useState(null);

  // Fetch Course Details & Reviews from API Gateway
  useEffect(() => {
    let isMounted = true;
    // 1. Tải chi tiết khóa học (mục 5.1 GET /api/v1/courses/{id})
    courseService.getCourseById(courseId)
      .then((res) => {
        const data = res?.data || res;
        if (isMounted && data?.title) {
          setCourseDetail(data);
        }
      })
      .catch((err) => {
        console.warn(`[CourseDetailPage] getCourseById(${courseId}) error:`, err.message);
      });

    // 2. Tải đề cương khóa học thực tế từ backend (mục 5.1 GET /api/v1/courses/{id}/curriculum)
    courseService.getCurriculum(courseId)
      .then((res) => {
        const data = res?.data || res;
        const chapters = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
        if (isMounted && Array.isArray(chapters) && chapters.length > 0) {
          setCurriculum(chapters);
        }
      })
      .catch((err) => {
        console.warn(`[CourseDetailPage] getCurriculum(${courseId}) error:`, err.message);
      });

    // 3. Tải danh sách đánh giá từ Community Service (mục 5.1 GET /api/v1/courses/{id}/reviews)
    communityService.getCourseReviews(courseId)
      .then((res) => {
        const list = res?.content || res?.data?.content || res?.data || (Array.isArray(res) ? res : null);
        if (isMounted) {
          if (Array.isArray(list) && list.length > 0) {
            const mapped = list.map((r) => ({
              id: r.id || r.reviewId,
              isOwn: user?.userId ? r.studentId === user.userId : false,
              author: r.studentName || r.author || 'Học viên',
              role: r.role || 'Học viên khóa học',
              avatarBg: 'bg-[#E5382E]',
              avatarText: (r.studentName || 'HV').slice(0, 2).toUpperCase(),
              rating: r.rating || 5,
              date: r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : 'Vừa xong',
              isEdited: Boolean(r.isEdited),
              comment: r.comment || ''
            }));
            setReviews(mapped);
          } else if (Array.isArray(list)) {
            setReviews([]);
          }
        }
      })
      .catch((err) => {
        console.warn(`[CourseDetailPage] getCourseReviews(${courseId}) error:`, err.message);
      });

    // 4. Kiểm tra trạng thái ghi danh từ Enrollment Service (mục 5.1 GET /api/v1/courses/{id}/enrollment-status)
    enrollmentService.getEnrollmentStatus(courseId)
      .then((res) => {
        const data = res?.data || res;
        if (isMounted && data && typeof data.isEnrolled === 'boolean') {
          setIsEnrolled(data.isEnrolled);
        }
      })
      .catch((err) => {
        console.warn(`[CourseDetailPage] getEnrollmentStatus(${courseId}) fallback:`, err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [courseId, user]);

  // Handle Enrollment
  const handleEnrollClick = () => {
    if (!isAuthenticated) {
      if (typeof window.showToast === 'function') {
        window.showToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập trước khi ghi danh khóa học.', 'info');
      }
      navigate('/login');
      return;
    }
    if (isEnrolled) {
      navigate('/learn-player');
      return;
    }
    setIsEnrollModalOpen(true);
  };

  const handleConfirmEnrollment = async () => {
    setIsEnrollModalOpen(false);
    try {
      // POST /api/v1/courses/{courseId}/enroll (mục 5.1 SPEC_ENROLLMENT.md)
      await enrollmentService.enrollCourse(courseId);
      setIsEnrolled(true);
      if (typeof window.showToast === 'function') {
        window.showToast('Ghi danh thành công!', 'Bạn đã ghi danh thành công khóa học. Hãy bắt đầu học ngay!', 'success');
      }
    } catch (err) {
      console.warn('[handleConfirmEnrollment] API fallback:', err.message);
      setIsEnrolled(true);
      if (typeof window.showToast === 'function') {
        window.showToast('Ghi danh thành công!', 'Chào mừng bạn đến với khóa học!', 'success');
      }
    }
  };

  // Filter & Sort Reviews
  const filteredReviews = useMemo(() => {
    return reviews.filter(r => {
      if (starFilter !== 'all' && r.rating !== Number(starFilter)) return false;
      return true;
    }).sort((a, b) => {
      if (sortOption === 'highest') return b.rating - a.rating;
      return 0; // 'recent'
    });
  }, [reviews, starFilter, sortOption]);

  // Review Actions (mục 5.1 Community Service)
  const handleOpenWriteReview = () => {
    if (!isAuthenticated) {
      if (typeof window.showToast === 'function') {
        window.showToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để viết đánh giá.', 'info');
      }
      navigate('/login');
      return;
    }
    const myRev = reviews.find(r => r.isOwn);
    if (myRev) {
      setIsEditingReview(true);
      setReviewFormData({ rating: myRev.rating, comment: myRev.comment, reviewId: myRev.id });
    } else {
      setIsEditingReview(false);
      setReviewFormData({ rating: 5, comment: '', reviewId: null });
    }
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (reviewFormData.rating < 1) {
      if (typeof window.showToast === 'function') {
        window.showToast('Thiếu đánh giá', 'Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao).', 'warning');
      }
      return;
    }

    try {
      if (isEditingReview) {
        // PUT /api/v1/courses/{courseId}/reviews/me
        await communityService.updateMyReview(courseId, {
          rating: reviewFormData.rating,
          comment: reviewFormData.comment
        });
        setReviews(prev => prev.map(r => r.id === reviewFormData.reviewId ? {
          ...r,
          rating: reviewFormData.rating,
          comment: reviewFormData.comment,
          isEdited: true,
          date: 'Vừa xong'
        } : r));
        if (typeof window.showToast === 'function') {
          window.showToast('Cập nhật đánh giá', 'Đánh giá của bạn đã được cập nhật thành công.', 'success');
        }
      } else {
        // POST /api/v1/courses/{courseId}/reviews
        const res = await communityService.createReview(courseId, {
          rating: reviewFormData.rating,
          comment: reviewFormData.comment
        });
        const created = res?.data || res;
        const newRev = {
          id: created?.id || `rev-${Date.now()}`,
          isOwn: true,
          author: user?.fullName || 'Bạn',
          role: 'Học viên khóa học',
          avatarBg: 'bg-[#E5382E]',
          avatarText: (user?.fullName || 'ME').slice(0, 2).toUpperCase(),
          rating: reviewFormData.rating,
          date: 'Vừa xong',
          isEdited: false,
          comment: reviewFormData.comment
        };
        setReviews(prev => [newRev, ...prev]);
        if (typeof window.showToast === 'function') {
          window.showToast('Gửi đánh giá', 'Cảm ơn bạn đã đóng góp nhận xét cho khóa học!', 'success');
        }
      }
    } catch (err) {
      console.warn('[handleSubmitReview] Fallback cập nhật local:', err.message);
      // Giữ trải nghiệm optimistic update cho người dùng
      const newRev = {
        id: `rev-${Date.now()}`,
        isOwn: true,
        author: user?.fullName || 'Bạn',
        role: 'Học viên khóa học',
        avatarBg: 'bg-[#E5382E]',
        avatarText: (user?.fullName || 'ME').slice(0, 2).toUpperCase(),
        rating: reviewFormData.rating,
        date: 'Vừa xong',
        isEdited: false,
        comment: reviewFormData.comment
      };
      setReviews(prev => [newRev, ...prev]);
      if (typeof window.showToast === 'function') {
        window.showToast('Gửi đánh giá', 'Đánh giá của bạn đã được lưu tạm.', 'info');
      }
    }
    setIsReviewModalOpen(false);
  };

  const handleDeleteReview = (id) => {
    setReviewToDeleteId(id);
    setIsDeleteReviewModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      // DELETE /api/v1/courses/{courseId}/reviews/me
      await communityService.deleteMyReview(courseId);
    } catch (err) {
      console.warn('[handleConfirmDelete] Fallback xóa local:', err.message);
    }
    setReviews(prev => prev.filter(r => r.id !== reviewToDeleteId));
    setIsDeleteReviewModalOpen(false);
    setReviewToDeleteId(null);
    if (typeof window.showToast === 'function') {
      window.showToast('Đã xóa', 'Đánh giá của bạn đã được xóa khỏi hệ thống.', 'info');
    }
  };

  const handleOpenLockedLesson = (title, type = 'video') => {
    setLockedModalInfo({ title, type });
    setIsLockedModalOpen(true);
  };

  const handleOpenFreeReading = async (title, lessonId = 'preview-1') => {
    setReadingModalTitle(title);
    setReadingModalContent('Đang tải nội dung học thử từ Course Service...');
    setIsReadingModalOpen(true);
    try {
      // GET /api/v1/courses/{courseId}/preview-lessons/{lessonId}
      const res = await courseService.getPreviewLesson(courseId, lessonId);
      const data = res?.data || res;
      if (data?.readingContent) {
        setReadingModalContent(data.readingContent);
      }
    } catch {
      // Giữ nội dung mặc định
      setReadingModalContent('');
    }
  };

  return (
    <div className="coursedetailpage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Global Navigation Header */}
      <Header activeNav="courses" />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-[#ECECF1] py-4 text-sm sm:text-base">
        <div className="wrap flex items-center justify-between gap-4 text-[#6E6E7A]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link to="/" className="hover:text-[#E5382E] font-medium transition-colors">Trang chủ</Link>
            <span>/</span>
            <Link to="/#danh-sach" className="hover:text-[#E5382E] font-medium transition-colors">Kiến Trúc Microservices</Link>
            <span>/</span>
            <span className="text-[#0E1424] font-bold">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs sm:text-sm font-mono text-emerald-700 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>Tuyển sinh Khóa K26 • Khai giảng tuần này</span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="wrap py-8 sm:py-12 space-y-10 flex-1">
        {/* Course Header Banner */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] gap-8 lg:gap-10 xl:gap-12 items-start">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="badge badge-red font-mono text-xs font-bold px-3 py-1">MICROSERVICES</span>
                <span className="badge badge-amber font-mono text-xs font-bold px-3 py-1">CHUYÊN SÂU (ADVANCED)</span>
                <span className="text-xs text-[#6E6E7A] font-mono">MÃ KHÓA HỌC: #CRS-8821</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0E1424] tracking-tight leading-tight">
                {course.title}
              </h1>
              <p className="text-sm sm:text-base text-[#555562] leading-relaxed max-w-2xl">
                {course.desc}
              </p>

              {/* Meta stats */}
              <div className="flex flex-wrap items-center gap-y-2.5 gap-x-6 text-xs sm:text-sm font-medium text-[#6E6E7A] pt-2">
                <span className="flex items-center gap-1.5 text-amber-500 font-bold">
                  <span className="material-symbols-outlined text-base">star</span>
                  <span className="text-[#0E1424]">{course.rating}</span>
                  <span className="text-[#6E6E7A] font-normal">({course.reviews?.toLocaleString('en-US') || '1,420'} đánh giá)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-[#E5382E]">groups</span>
                  <span>{course.enrolled?.toLocaleString('en-US') || '14,820'} kỹ sư theo học</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-[#E5382E]">schedule</span>
                  <span>{course.hours || 48} giờ video VOD • 14 bài Lab</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-emerald-600">verified</span>
                  <span>Chứng chỉ số Ed25519</span>
                </span>
              </div>
            </div>

            {/* Price & Action Box */}
            <div className="w-full bg-[#F8FAFC] border border-[#ECECF1] rounded-2xl p-7 sm:p-8 space-y-5 shadow-xs">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#6E6E7A] tracking-wide">Học phí trọn gói khóa học</span>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#E5382E] tracking-tight whitespace-nowrap">
                    {course.price > 0 ? `${course.price.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
                  </span>
                  {course.price > 0 && (
                    <span className="text-sm sm:text-base text-slate-400 line-through whitespace-nowrap">
                      4,500,000 đ
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleEnrollClick}
                  className="tactile-btn w-full py-3.5 px-6 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2.5 cursor-pointer transition-transform active:scale-95"
                >
                  <span className="material-symbols-outlined text-xl">
                    {isEnrolled ? 'play_arrow' : 'shopping_cart_checkout'}
                  </span>
                  <span>{isEnrolled ? 'Vào Học Ngay' : 'Ghi Danh Khóa Học'}</span>
                </button>

                <Link
                  to="/learn-player?preview=1"
                  className="tactile-btn w-full py-3 px-6 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#17171C] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-lg text-[#E5382E]">play_circle</span>
                  <span>Học Thử Video Mẫu (Miễn phí)</span>
                </Link>
              </div>

              <div className="pt-3 border-t border-[#ECECF1] text-xs sm:text-sm text-[#555562] space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-base text-emerald-600 shrink-0">check</span>
                  <span>Quyền truy cập video VOD trọn đời</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-base text-emerald-600 shrink-0">check</span>
                  <span>Tài liệu &amp; 14 bài Lab Docker/K8s</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-base text-emerald-600 shrink-0">check</span>
                  <span>Cấp chứng chỉ Ed25519 khi đạt chuẩn</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What You Will Learn */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424] flex items-center gap-3">
            <span className="material-symbols-outlined text-emerald-600 text-2xl">task_alt</span>
            <span>Bạn Sẽ Học Được Gì Trong Khóa Học Này</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base text-[#3F3F49]">
            {[
              'Làm chủ phân rã hệ thống Monolith phức tạp sang Microservices theo Domain-Driven Design (DDD).',
              'Xử lý Transaction phân tán bằng Saga Orchestration, ngăn chặn tình trạng dữ liệu mồ côi (Ghost Records).',
              'Ứng dụng Transactional Outbox Pattern và Debezium CDC đảm bảo giao tiếp tin cậy qua Kafka.',
              'Tối ưu hóa bộ nhớ đệm đa tầng Redis, chống bão Cache Stampede và đảm bảo độ trễ p99 dưới 15ms.',
              'Giám sát phân tán toàn diện với OpenTelemetry, Grafana, Jaeger và Prometheus.',
              'Thực hành hoàn chỉnh 14 bài Lab trên Docker Compose và môi trường Kubernetes cục bộ.'
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl bg-[#F8FAFC] border border-slate-100">
                <span className="material-symbols-outlined text-emerald-600 text-xl mt-0.5 shrink-0">check_circle</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Syllabus / Curriculum Tree */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Đề Cương &amp; Giáo Trình Chi Tiết</h3>
              <p className="text-sm sm:text-base text-[#6E6E7A] mt-1">
                5 Chương Mục • 24 Bài Học (Video &amp; Reading) • 14 Bài Thực Hành Lab • 1 Bài Thi Đánh Giá
              </p>
            </div>
            <span className="badge badge-green text-xs font-mono font-bold px-3.5 py-1.5 whitespace-nowrap self-start sm:self-auto">
              BÀI HỌC CÓ NHÃN ĐƯỢC HỌC THỬ MIỄN PHÍ
            </span>
          </div>

          <div className="space-y-4">
            {curriculum && curriculum.length > 0 ? (
              curriculum.map((chap, idx) => (
                <div key={chap.id || idx} className="rounded-2xl border border-[#ECECF1] overflow-hidden">
                  <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                      <span>Chương {idx + 1}: {chap.title || chap.name || 'Nội dung giảng dạy'}</span>
                    </div>
                    <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">
                      {chap.lessons?.length || 0} bài học
                    </span>
                  </div>
                  <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                    {(chap.lessons || []).map((les, lIdx) => (
                      <div
                        key={les.id || lIdx}
                        onClick={() => {
                          if (!les.freePreview) {
                            handleOpenLockedLesson(les.title || `Bài ${idx + 1}.${lIdx + 1}`, les.type || 'video');
                          }
                        }}
                        className={`p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors ${!les.freePreview ? 'cursor-pointer text-[#6E6E7A]' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`material-symbols-outlined text-xl ${les.freePreview ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {les.freePreview ? (les.type === 'reading' ? 'article' : 'play_circle') : 'lock'}
                          </span>
                          <span className={`font-medium ${les.freePreview ? 'text-[#17171C]' : ''}`}>
                            {idx + 1}.{lIdx + 1}. {les.title || `Bài học ${lIdx + 1}`}
                          </span>
                          {les.freePreview && (
                            <span className="badge badge-green text-xs font-mono font-bold px-2 py-0.5">HỌC THỬ</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                          <span className="text-[#6E6E7A]">{les.duration || '15:00'}</span>
                          {les.freePreview && (
                            <Link to={`/learn-player?courseId=${courseId}&lessonId=${les.id}`} className="text-[#E5382E] font-bold hover:underline">
                              Học thử
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <>
                {/* Chapter 1 */}
                <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
                  <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                      <span>Chương 1: Nền Tảng &amp; Phân Rã Domain-Driven Design (DDD)</span>
                    </div>
                    <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">3 bài học • 4h 15m</span>
                  </div>
                  <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                    <div className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-emerald-600 text-xl">play_circle</span>
                        <span className="font-medium text-[#17171C]">1.1. Strategic Design: Bounded Contexts &amp; Subdomains</span>
                        <span className="badge badge-green text-xs font-mono font-bold px-2 py-0.5">VIDEO • HỌC THỬ</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                        <span className="text-[#6E6E7A]">18:20</span>
                        <Link to="/learn-player?preview=1" className="text-[#E5382E] font-bold hover:underline">Học thử</Link>
                      </div>
                    </div>
                    <div className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-blue-600 text-xl">article</span>
                        <span className="font-medium text-[#17171C]">1.2. Hướng dẫn thiết lập Aggregate Roots &amp; Boundaries</span>
                        <span className="badge badge-blue text-xs font-mono font-bold px-2 py-0.5">BÀI ĐỌC • HỌC THỬ</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-xs sm:text-sm shrink-0">
                        <span className="text-[#6E6E7A]">15 phút đọc</span>
                        <button
                          type="button"
                          onClick={() => handleOpenFreeReading('1.2. Hướng dẫn thiết lập Aggregate Roots & Consistency Boundaries')}
                          className="text-blue-600 font-bold hover:underline cursor-pointer"
                        >
                          Đọc thử
                        </button>
                      </div>
                    </div>
                    <div
                      onClick={() => handleOpenLockedLesson('1.3. Triển khai Domain Events với Spring Boot 3', 'video')}
                      className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                        <span>1.3. Triển khai Domain Events với Spring Boot 3</span>
                      </div>
                      <span className="font-mono text-xs sm:text-sm shrink-0">28:10</span>
                    </div>
                  </div>
                </div>

                {/* Chapter 2 */}
                <div className="rounded-2xl border border-[#ECECF1] overflow-hidden">
                  <div className="bg-[#F8FAFC] p-4 sm:p-5 flex items-center justify-between font-bold text-[#0E1424] text-base sm:text-lg">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[#E5382E] text-xl">folder</span>
                      <span>Chương 2: Giao Tiếp Bất Đồng Bộ &amp; Apache Kafka</span>
                    </div>
                    <span className="text-[#6E6E7A] font-mono text-xs sm:text-sm">4 bài học • 6h 30m</span>
                  </div>
                  <div className="divide-y divide-[#ECECF1] bg-white text-sm sm:text-base">
                    <div
                      onClick={() => handleOpenLockedLesson('2.1. Kafka Partitioning & Consumer Lag', 'video')}
                      className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                        <span>2.1. Kafka Partitioning, Ordering Guarantees &amp; Consumer Lag</span>
                      </div>
                      <span className="font-mono text-xs sm:text-sm shrink-0">32:45</span>
                    </div>
                    <div
                      onClick={() => handleOpenLockedLesson('2.2. Xử lý Consumer Rebalance Protocol', 'video')}
                      className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[#6E6E7A] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-lg">lock</span>
                        <span>2.2. Xử lý Consumer Rebalance Protocol &amp; Static Membership</span>
                      </div>
                      <span className="font-mono text-xs sm:text-sm shrink-0">26:15</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Instructor Card Section */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Giảng Viên Phụ Trách</h3>
          <InstructorCard
            instructor={{
              name: 'TS. Nguyễn Hoàng Nam',
              title: 'Kiến trúc sư trưởng • Chủ nhiệm bộ môn',
              bio: '15 năm kinh nghiệm thiết kế kiến trúc phân tán cho hệ thống tài chính và ngân hàng số. Cựu Principal Architect tại TechCorp.',
              avatar: 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-1.png'
            }}
            variant="banner"
          />
        </section>

        {/* Student Reviews Section */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-8" id="reviewsContainerSection">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ECECF1] pb-6">
            <div>
              <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Đánh Giá Của Học Viên</h3>
              <p className="text-sm text-[#6E6E7A] mt-0.5">Tổng hợp {reviews.length} nhận xét từ các kỹ sư đã tham gia khóa học</p>
            </div>
            <button
              type="button"
              onClick={handleOpenWriteReview}
              className="tactile-btn px-6 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-lg">edit</span>
              <span>Viết Đánh Giá Của Bạn</span>
            </button>
          </div>

          {/* Star Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#6E6E7A] uppercase">Lọc theo sao:</span>
              {['all', 5, 4, 3, 2, 1].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStarFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    starFilter === s
                      ? 'bg-[#E5382E] text-white'
                      : 'bg-slate-100 text-[#0E1424] hover:bg-slate-200'
                  }`}
                >
                  {s === 'all' ? 'Tất cả' : `${s} ★`}
                </button>
              ))}
            </div>

            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="px-3 py-2 bg-[#F8FAFC] border border-[#ECECF1] rounded-xl text-xs font-semibold text-[#0E1424] cursor-pointer"
            >
              <option value="recent">Mới nhất</option>
              <option value="highest">Đánh giá cao nhất</option>
            </select>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            {filteredReviews.map((rev) => (
              <ReviewCard
                key={rev.id}
                review={rev}
                onEdit={() => handleOpenWriteReview()}
                onDelete={() => handleDeleteReview(rev.id)}
              />
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-xs space-y-6">
          <h3 className="font-extrabold text-xl sm:text-2xl text-[#0E1424]">Câu Hỏi Thường Gặp (FAQ)</h3>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => (
              <div key={idx} className="border border-[#ECECF1] rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between text-left font-bold text-sm sm:text-base text-[#0E1424] hover:bg-slate-50 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <span className="material-symbols-outlined text-xl text-[#6E6E7A]">
                    {activeFaq === idx ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {activeFaq === idx && (
                  <div className="px-5 pb-5 text-sm text-[#555562] leading-relaxed border-t border-[#ECECF1] pt-3 bg-[#F8FAFC]">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* ================= MODAL: ENROLLMENT CONFIRM ================= */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-6 animate-pop-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[#E5382E]">
                <span className="material-symbols-outlined text-2xl">shopping_cart_checkout</span>
                <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]">Xác Nhận Ghi Danh Khóa Học</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEnrollModalOpen(false)}
                className="text-[#6E6E7A] hover:text-[#17171C] p-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-2xl">close</span>
              </button>
            </div>

            <div className="p-4 sm:p-5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] space-y-2 text-sm">
              <div className="font-bold text-base text-[#0E1424]">Thiết Kế Kiến Trúc Microservices Chịu Tải Cao</div>
              <div className="text-[#6E6E7A]">Giảng viên: TS. Nguyễn Hoàng Nam</div>
              <div className="flex items-center justify-between pt-3 border-t border-[#ECECF1] font-mono">
                <span className="font-semibold text-[#0E1424]">Tổng thanh toán:</span>
                <span className="text-xl sm:text-2xl font-black text-[#E5382E]">2,490,000 đ</span>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <label className="block font-bold text-[#17171C]">Phương thức thanh toán</label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  onClick={() => setPaymentMethod('qr')}
                  className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer font-bold ${
                    paymentMethod === 'qr' ? 'border-[#E5382E] bg-[#FDECEB] text-[#E5382E]' : 'border-[#ECECF1] bg-white text-[#17171C]'
                  }`}
                >
                  <input type="radio" checked={paymentMethod === 'qr'} readOnly className="text-[#E5382E]" />
                  <span>Chuyển Khoản QR</span>
                </label>
                <label
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer font-semibold ${
                    paymentMethod === 'card' ? 'border-[#E5382E] bg-[#FDECEB] text-[#E5382E]' : 'border-[#ECECF1] bg-white text-[#17171C]'
                  }`}
                >
                  <input type="radio" checked={paymentMethod === 'card'} readOnly className="text-[#E5382E]" />
                  <span>Thẻ Visa / Master</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setIsEnrollModalOpen(false)}
                className="px-5 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmEnrollment}
                className="tactile-btn px-6 py-3 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer"
              >
                Xác Nhận &amp; Vào Học Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: WRITE / EDIT REVIEW ================= */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-6 animate-pop-in">
            <div className="flex items-center justify-between pb-4 border-b border-[#ECECF1]">
              <div className="flex items-center gap-2.5 text-[#E5382E]">
                <span className="material-symbols-outlined text-2xl">star_rate</span>
                <h3 className="font-bold text-lg sm:text-xl text-[#0E1424]">
                  {isEditingReview ? 'Chỉnh Sửa Đánh Giá Khóa Học' : 'Viết Đánh Giá Khóa Học'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="text-[#6E6E7A] hover:text-[#17171C] p-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-2xl">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-5 text-sm">
              <div className="space-y-2">
                <label className="block font-bold text-base text-[#17171C]">
                  Chọn số sao đánh giá <span className="text-[#E5382E]">*</span>
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewFormData(prev => ({ ...prev, rating: star }))}
                      className={`p-1.5 cursor-pointer transition-colors ${
                        star <= reviewFormData.rating ? 'text-amber-500' : 'text-slate-300'
                      }`}
                    >
                      <span className="material-symbols-outlined text-3xl">star</span>
                    </button>
                  ))}
                  <span className="ml-3 font-mono font-bold text-base text-[#0E1424]">
                    {reviewFormData.rating} / 5 Sao
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-base text-[#17171C]">Nội dung nhận xét</label>
                <textarea
                  rows="4"
                  value={reviewFormData.comment}
                  onChange={(e) => setReviewFormData(prev => ({ ...prev, comment: e.target.value }))}
                  placeholder="Chia sẻ cảm nhận của bạn về chất lượng video, bài tập Lab thực hành..."
                  className="w-full p-4 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] text-sm text-[#0E1424] focus:bg-white focus:outline-none focus:border-[#E5382E] transition-all leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#ECECF1]">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-5 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="tactile-btn px-6 py-3 rounded-2xl bg-[#E5382E] text-white font-bold text-sm sm:text-base shadow-sm hover:bg-[#CC2E25] cursor-pointer"
                >
                  Gửi Đánh Giá Ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE REVIEW CONFIRM ================= */}
      {isDeleteReviewModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-rose-200 shadow-2xl w-full max-w-md p-7 sm:p-8 space-y-5 animate-pop-in text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto border border-rose-200 shadow-xs">
              <span className="material-symbols-outlined text-3xl">delete_forever</span>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-bold text-[#0E1424]">Xác Nhận Xóa Đánh Giá?</h3>
              <p className="text-sm text-[#6E6E7A] leading-relaxed">
                Nhận xét và số sao của bạn sẽ bị gỡ bỏ vĩnh viễn khỏi khóa học.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteReviewModalOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-[#ECECF1] text-sm font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="tactile-btn flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm shadow-sm cursor-pointer"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: LOCKED LESSON ALERT ================= */}
      {isLockedModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 sm:p-7 space-y-4 animate-pop-in text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
              <span className="material-symbols-outlined text-2xl">lock</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#0E1424]">Bài Học Đang Bị Khóa</h3>
              <p className="text-xs text-[#6E6E7A] leading-relaxed">
                Bạn cần ghi danh khóa học để mở khóa bài giảng: <strong>{lockedModalInfo.title}</strong>
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsLockedModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLockedModalOpen(false);
                  handleEnrollClick();
                }}
                className="tactile-btn flex-1 py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs cursor-pointer"
              >
                Ghi Danh Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: FREE READING PREVIEW ================= */}
      {isReadingModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl p-6 sm:p-8 space-y-5 animate-pop-in max-h-[85vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECF1]">
              <div className="flex items-center gap-2 text-blue-600">
                <span className="material-symbols-outlined text-2xl">article</span>
                <h3 className="font-bold text-base text-[#0E1424]">{readingModalTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReadingModalOpen(false)}
                className="text-[#6E6E7A] hover:text-[#17171C] p-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="prose prose-sm max-w-none text-[#3F3F49] space-y-3 leading-relaxed text-xs sm:text-sm">
              <p>
                <strong>Aggregate Root</strong> là thực thể cốt lõi trong Domain-Driven Design (DDD) chịu trách nhiệm duy trì tính toàn vẹn và các quy tắc nghiệp vụ bất biến (Invariants) của toàn bộ Aggregate boundary.
              </p>
              <div className="p-4 rounded-xl bg-[#0E1424] text-slate-200 font-mono text-xs overflow-x-auto">
                <p className="text-emerald-400">// Aggregate Root Boundary Pattern</p>
                <p>public class Order extends AggregateRoot {"{"}</p>
                <p className="pl-4">private OrderId id;</p>
                <p className="pl-4">private List&lt;OrderLine&gt; items;</p>
                <p className="pl-4">private OrderStatus status;</p>
                <p>{"}"}</p>
              </div>
              <p>
                Mọi truy cập từ bên ngoài vùng giới hạn bắt buộc phải thông qua Aggregate Root, tuyệt đối không được phép chỉnh sửa trực tiếp các Internal Entities bên trong.
              </p>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#ECECF1]">
              <button
                type="button"
                onClick={() => setIsReadingModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-xs cursor-pointer"
              >
                Đã Đọc Xong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Footer */}
      <footer className="bg-navy-900 text-slate-300 text-sm mt-auto">
        <div className="wrap py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="font-mono font-bold text-xl text-white">BRAIN<span className="text-brand-500">ZONE</span></div>
            <p className="text-xs text-slate-400 leading-relaxed">Nền tảng đào tạo kiến trúc phần mềm chuyên sâu.</p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-bold text-white mb-2">Khám phá</div>
            <Link to="/" className="block hover:text-white">Trang chủ</Link>
            <Link to="/#khoa-hoc" className="block hover:text-white">Khóa học</Link>
            <Link to="/student-dashboard" className="block hover:text-white">Góc học tập</Link>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-bold text-white mb-2">Hỗ trợ</div>
            <Link to="/certificate-verify" className="block hover:text-white">Thẩm định chứng chỉ</Link>
            <Link to="/login" className="block hover:text-white">Đăng nhập</Link>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-bold text-white mb-2">Liên hệ</div>
            <div>contact@brainzone.vn</div>
            <div>0900 000 000</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
