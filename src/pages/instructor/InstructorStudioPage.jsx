import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/instructor-studio.css';
import { useAuth, useCourses } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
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

// =========================================================================
// MOCK DATASETS (100% Comprehensive Instructor Studio Store)
// =========================================================================

const INITIAL_INSTRUCTOR_COURSES = [
  {
    id: 'CRS-8821',
    title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
    status: 'live',
    statusText: 'ĐÃ XUẤT BẢN',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    students: '14,820',
    modules: 3,
    videos: 6,
    completion: '78.4%',
    quizAttempts: '4,210',
    revenue: '148,200,000 đ',
    updatedAt: 'Vừa chỉnh sửa'
  },
  {
    id: 'CRS-2048',
    title: 'Lập Trình Go & Distributed Systems Core',
    status: 'draft',
    statusText: 'BẢN NHÁP v0.4',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    students: '0',
    modules: 4,
    videos: 8,
    completion: '0%',
    quizAttempts: '0',
    revenue: '0 đ',
    updatedAt: '2 giờ trước'
  },
  {
    id: 'CRS-1002',
    title: 'Hướng Dẫn Docker & K8s Từ Cơ Bản Đến Nâng Cao',
    status: 'live',
    statusText: 'ĐÃ XUẤT BẢN',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    students: '8,920',
    modules: 5,
    videos: 12,
    completion: '84.2%',
    quizAttempts: '2,680',
    revenue: '89,200,000 đ',
    updatedAt: 'Hôm qua'
  },
  {
    id: 'CRS-3101',
    title: 'Xây Dựng Hệ Thống Event Streaming với Kafka & Debezium',
    status: 'review',
    statusText: 'CHỜ DUYỆT',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    students: '0',
    modules: 3,
    videos: 7,
    completion: '0%',
    quizAttempts: '0',
    revenue: '0 đ',
    updatedAt: '3 ngày trước'
  },
  {
    id: 'CRS-4090',
    title: 'Triển Khai CI/CD & GitOps Với ArgoCD & Kubernetes',
    status: 'live',
    statusText: 'ĐÃ XUẤT BẢN',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    students: '6,410',
    modules: 6,
    videos: 14,
    completion: '72.1%',
    quizAttempts: '1,950',
    revenue: '64,100,000 đ',
    updatedAt: '5 ngày trước'
  },
  {
    id: 'CRS-5512',
    title: 'Domain-Driven Design (DDD) Trong Dự Án Doanh Nghiệp',
    status: 'draft',
    statusText: 'BẢN NHÁP v0.2',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    students: '0',
    modules: 2,
    videos: 3,
    completion: '0%',
    quizAttempts: '0',
    revenue: '0 đ',
    updatedAt: '1 tuần trước'
  },
  {
    id: 'CRS-6190',
    title: 'Tối Ưu Hiệu Năng Cơ Sở Dữ Liệu PostgreSQL High-Load',
    status: 'live',
    statusText: 'ĐÃ XUẤT BẢN',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    students: '11,200',
    modules: 4,
    videos: 10,
    completion: '81.5%',
    quizAttempts: '3,400',
    revenue: '112,000,000 đ',
    updatedAt: '2 tuần trước'
  },
  {
    id: 'CRS-7011',
    title: 'Bảo Mật API Gateway & Zero-Trust Architecture',
    status: 'review',
    statusText: 'CHỜ DUYỆT',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    students: '0',
    modules: 3,
    videos: 6,
    completion: '0%',
    quizAttempts: '0',
    revenue: '0 đ',
    updatedAt: '3 tuần trước'
  }
];

const INITIAL_COURSE_DATA = {
  id: 'CRS-8821',
  title: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao',
  status: 'published',
  modules: [
    {
      id: 'mod-1',
      title: 'Module 1: Nền Tảng Domain-Driven Design (DDD)',
      isLive: true,
      lessons: [
        {
          id: 'les-1-1',
          title: '1.1 Strategic Design: Bounded Contexts',
          type: 'video',
          duration: '15:00',
          freePreview: true,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          attachments: [
            { id: 'att-1', name: 'Slide-Bai-01-DDD-Strategic.pptx', size: '14.2 MB', ext: 'pptx' },
            { id: 'att-2', name: 'Giao-Trinh-DDD-Tom-Tat.pdf', size: '3.8 MB', ext: 'pdf' }
          ]
        },
        {
          id: 'les-1-2',
          title: '1.2 Aggregate Roots & Consistency Boundaries',
          type: 'video',
          duration: '22:00',
          freePreview: false,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: [
            { id: 'att-3', name: 'SourceCode-AggregateRoot-Pattern.zip', size: '8.4 MB', ext: 'zip' }
          ]
        },
        {
          id: 'les-1-3',
          title: '1.3 Hướng dẫn thiết lập môi trường Docker cụm',
          type: 'reading',
          duration: '10 phút đọc',
          freePreview: false,
          isNewInDraft: false,
          content: '### Hướng dẫn thiết lập cụm Docker Compose cho môi trường Microservices\n\n1. Cài đặt Docker Desktop và kích hoạt Docker Compose v2.\n2. Cấu hình file `docker-compose.yml` với các services: Kafka, Zookeeper, PostgreSQL, MinIO.\n3. Khởi chạy bằng lệnh `docker compose up -d`.\n4. Kiểm tra trạng thái health check tại cổng 8080.',
          attachments: []
        }
      ],
      quiz: {
        id: 'quiz-1',
        title: 'Bài Kiểm Tra Nền Tảng Domain-Driven Design',
        duration: 30,
        passScore: 80,
        questionCount: 10
      }
    },
    {
      id: 'mod-2',
      title: 'Module 2: Event-Driven Architecture & Message Broker',
      isLive: true,
      lessons: [
        {
          id: 'les-2-1',
          title: '2.1 Apache Kafka Architecture & Partitioning Strategy',
          type: 'video',
          duration: '25:30',
          freePreview: false,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: [
            { id: 'att-4', name: 'Kafka-Cluster-Topology.png', size: '2.1 MB', ext: 'png' }
          ]
        },
        {
          id: 'les-2-2',
          title: '2.2 Consumer Groups, Rebalance Protocol & Offset Commit',
          type: 'video',
          duration: '30:15',
          freePreview: false,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: []
        }
      ],
      quiz: null
    },
    {
      id: 'mod-3',
      title: 'Module 3: Distributed Transactions & Saga Pattern',
      isLive: true,
      hasDraftEdits: true,
      lessons: [
        {
          id: 'les-3-1',
          title: '3.1 Dual Write Problem & Cơ Chế 2-Phase Commit (2PC)',
          type: 'video',
          duration: '18:40',
          freePreview: false,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: []
        },
        {
          id: 'les-3-2',
          title: '3.2 Saga Choreography vs Orchestration',
          type: 'video',
          duration: '28:45',
          freePreview: false,
          isNewInDraft: false,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: [
            { id: 'att-5', name: 'Saga-State-Machine-Sample.zip', size: '12.5 MB', ext: 'zip' }
          ]
        },
        {
          id: 'les-3-3',
          title: '3.3 Transactional Outbox Pattern với Debezium CDC',
          type: 'video',
          duration: '32:10',
          freePreview: false,
          isNewInDraft: true,
          videoSource: 'minio',
          videoStatus: 'ready',
          videoUrl: '',
          attachments: [
            { id: 'att-6', name: 'docker-compose-debezium-postgres.yml', size: '15.4 KB', ext: 'zip' }
          ]
        }
      ],
      quiz: {
        id: 'quiz-3',
        title: 'Bài Kiểm Tra Chuyên Sâu: Saga & Distributed Transactions',
        duration: 45,
        passScore: 80,
        questionCount: 10
      }
    }
  ]
};

const INITIAL_QUESTION_BANK = [
  {
    id: 'Q-DDD-01',
    module: 'Module 1',
    type: 'single',
    difficulty: 'medium',
    content: 'Aggregate Root trong kiến trúc Domain-Driven Design (DDD) giữ vai trò chính là gì?',
    options: [
      { text: 'Là điểm truy cập duy nhất để bảo đảm các bất biến (invariants) bên trong Aggregate', isCorrect: true },
      { text: 'Là lớp trung gian chịu trách nhiệm kết nối trực tiếp CSDL qua ORM', isCorrect: false },
      { text: 'Là thành phần tự động phát sự kiện tới toàn bộ người dùng', isCorrect: false },
      { text: 'Là nơi xử lý xác thực bảo mật và phân quyền vai trò người dùng', isCorrect: false }
    ],
    explanation: 'Aggregate Root là điểm kiểm soát ranh giới duy nhất bảo vệ tính toàn vẹn của dữ liệu và các quy tắc nghiệp vụ bất biến.'
  },
  {
    id: 'Q-DDD-02',
    module: 'Module 1',
    type: 'boolean',
    difficulty: 'easy',
    content: 'Hai Bounded Contexts khác nhau hoàn toàn có thể sử dụng cùng một thuật ngữ (ví dụ: "User") với ý nghĩa và mô hình dữ liệu hoàn toàn khác nhau.',
    options: [
      { text: 'Đúng (Chính xác theo chuẩn thiết kế chiến lược DDD)', isCorrect: true },
      { text: 'Sai (Mỗi khái niệm trong hệ thống bắt buộc phải đồng nhất một Schema)', isCorrect: false }
    ],
    explanation: 'Trong DDD, mỗi Bounded Context có ngôn ngữ chung (Ubiquitous Language) riêng biệt phù hợp với phạm vi ngữ cảnh cụ thể.'
  },
  {
    id: 'Q-SAGA-01',
    module: 'Module 3',
    type: 'multiple',
    difficulty: 'hard',
    content: 'Những hạn chế lớn nhất của phương pháp Saga Choreography (dựa trên Event phân tán) khi hệ thống phát triển là gì? (Chọn các phương án đúng)',
    options: [
      { text: 'Nguy cơ phụ thuộc vòng lặp (Cyclic Dependencies) giữa các Microservices', isCorrect: true },
      { text: 'Khó khăn trong việc theo dõi và gỡ lỗi toàn bộ quy trình nghiệp vụ tổng thể', isCorrect: true },
      { text: 'Tất cả các dịch vụ đều phải dùng chung một cơ sở dữ liệu vật lý duy nhất', isCorrect: false },
      { text: 'Độ phức tạp khi kiểm thử tích hợp tăng cao theo cấp số nhân', isCorrect: true }
    ],
    explanation: 'Saga Choreography thiếu một bộ điều phối trung tâm nên khi quy trình có trên 4-5 bước sẽ rất dễ phát sinh vòng lặp và mù mờ về bức tranh tổng thể.'
  },
  {
    id: 'Q-SAGA-02',
    module: 'Module 3',
    type: 'single',
    difficulty: 'hard',
    content: 'Khi dùng Saga Orchestration, nếu Orchestrator bị crash giữa chừng thì cơ chế nào đảm bảo tính toàn vẹn trạng thái?',
    options: [
      { text: 'Orchestrator lưu trạng thái từng bước vào State Machine Store bền vững trước khi gửi lệnh', isCorrect: true },
      { text: 'Tự động kích hoạt giao thức 2-Phase Commit trên toàn bộ CSDL', isCorrect: false },
      { text: 'Hệ thống tự động hủy đơn hàng và xóa trắng dữ liệu của phiên', isCorrect: false },
      { text: 'Thử lại vô hạn lần cho đến khi thành công', isCorrect: false }
    ],
    explanation: 'Saga Orchestrator duy trì bản ghi trạng thái (Saga Log/State Store) để khi phục hồi sau crash có thể tiếp tục bước tiếp theo hoặc chạy các giao dịch bù trừ.'
  }
];

const INITIAL_QA_THREADS = [
  {
    id: 'qa-1',
    studentName: 'Trần Minh Đức',
    studentEmail: 'duc.tran@vng.com.vn',
    lessonContext: 'Bài 3.2: Saga Choreography vs Orchestration',
    time: '2 giờ trước',
    isPinned: true,
    isResolved: false,
    content: 'Thầy cho em hỏi: nếu Orchestrator bị crash giữa chừng lúc đang gửi lệnh giao dịch bù trừ (Compensating Transaction) thì có nguy cơ bị trừ tiền 2 lần không ạ?',
    replies: [
      {
        id: 'rep-1',
        author: 'TS. Nguyễn Hoàng Nam (Giảng viên)',
        time: '1 giờ trước',
        content: 'Chào Đức! Câu hỏi rất thực chiến. Để chống trừ tiền 2 lần, dịch vụ thanh toán bắt buộc phải hỗ trợ tính lũy đẳng (Idempotency Key). Khi Orchestrator tỉnh lại và gửi lại lệnh bù trừ với cùng transaction_id, dịch vụ thanh toán sẽ nhận diện và không thực thi lặp lại.',
        isInstructor: true
      }
    ]
  },
  {
    id: 'qa-2',
    studentName: 'Phạm Hồng Ánh',
    studentEmail: 'anh.pham@tech.vn',
    lessonContext: 'Bài 1.1: Strategic Design: Bounded Contexts',
    time: '5 giờ trước',
    isPinned: false,
    isResolved: true,
    content: 'Chào giảng viên, tài liệu tham khảo sách Domain-Driven Design Distilled của Vaughn Vernon có phiên bản dịch tiếng Việt không ạ?',
    replies: [
      {
        id: 'rep-2',
        author: 'TS. Nguyễn Hoàng Nam (Giảng viên)',
        time: '4 giờ trước',
        content: 'Chào Ánh, hiện cuốn Distilled chỉ có bản tiếng Anh gốc. Tuy nhiên trong mục Tài liệu đính kèm của bài 1.1 mình đã tổng hợp bản tóm tắt 20 trang bằng tiếng Việt để các bạn tiện ôn tập nhé.',
        isInstructor: true
      }
    ]
  },
  {
    id: 'qa-3',
    studentName: 'Hoàng Quốc Việt',
    studentEmail: 'viet.hq@fintech.io',
    lessonContext: 'Bài 3.3: Transactional Outbox Pattern với Debezium',
    time: '1 ngày trước',
    isPinned: false,
    isResolved: false,
    content: 'Em chạy docker-compose nhưng Debezium Connector báo lỗi không tìm thấy plugin logical decoding `pgoutput`. Có cần đổi cấu hình Postgres không ạ?',
    replies: []
  }
];

const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'anc-1',
    title: 'Cập nhật bài giảng 3.3 & Mẫu Docker Compose Debezium CDC',
    time: 'Hôm qua lúc 15:30',
    content: 'Chào toàn thể các kỹ sư, mình vừa bổ sung video thực hành chi tiết bài 3.3 về Transactional Outbox Pattern kết hợp Debezium CDC. Các bạn có thể tải file compose mẫu trong tab Tài liệu đính kèm.',
    inAppSent: 14820,
    emailSent: 12450,
    isEdited: false
  },
  {
    id: 'anc-2',
    title: 'Lịch giải đáp trực tiếp (Office Hour) chuyên đề Phân rã Microservices',
    time: '5 ngày trước',
    content: 'Buổi Office Hour trực tuyến tháng này sẽ diễn ra vào tối thứ Năm (20:00). Các bạn hãy chuẩn bị trước các câu hỏi về Bounded Contexts trong mục Hỏi đáp nhé!',
    inAppSent: 14820,
    emailSent: 12100,
    isEdited: true
  }
];

const MOCK_STUDENT_ATTEMPTS = [
  { student: 'Đặng Thanh Tùng', email: 'tung.dt@fpt.com', score: 95, pass: true, time: 'Hôm nay 10:15', duration: '24m 12s' },
  { student: 'Nguyễn Thị Mai', email: 'mai.nt@viettel.vn', score: 85, pass: true, time: 'Hôm nay 09:30', duration: '28m 40s' },
  { student: 'Lê Hoàng Long', email: 'long.lh@momo.vn', score: 90, pass: true, time: 'Hôm qua 18:20', duration: '22m 10s' },
  { student: 'Vũ Minh Trí', email: 'tri.vm@zalopay.vn', score: 65, pass: false, time: 'Hôm qua 15:45', duration: '30m 00s' },
  { student: 'Phạm Thu Trang', email: 'trang.pt@shopee.vn', score: 100, pass: true, time: '2 ngày trước', duration: '19m 50s' }
];

// =========================================================================
// ANALYTICS PERFORMANCE CHART COMPONENT
// =========================================================================

const ANALYTICS_CHART_DATA = {
  '7d': {
    labels: ['T2 (08/11)', 'T3 (09/11)', 'T4 (10/11)', 'T5 (11/11)', 'T6 (12/11)', 'T7 (13/11)', 'CN (14/11)'],
    completions: [142, 168, 185, 210, 195, 240, 228],
    quizPassRate: [82, 85, 84, 88, 86, 91, 89]
  },
  '30d': {
    labels: ['01/10', '04/10', '07/10', '10/10', '13/10', '16/10', '19/10', '22/10', '25/10', '28/10', '31/10'],
    completions: [110, 128, 145, 172, 160, 198, 215, 205, 230, 245, 238],
    quizPassRate: [79, 81, 83, 85, 84, 86, 88, 87, 89, 90, 89]
  },
  '90d': {
    labels: ['Tháng 8', 'Giữa T8', 'Tháng 9', 'Giữa T9', 'Tháng 10', 'Giữa T10', 'Tháng 11'],
    completions: [850, 980, 1120, 1250, 1420, 1580, 1690],
    quizPassRate: [76, 78, 82, 84, 86, 88, 89]
  },
  'all': {
    labels: ['Q1/2026', 'Q2/2026', 'Q3/2026', 'Q4/2026'],
    completions: [2400, 3850, 5200, 6800],
    quizPassRate: [75, 80, 85, 89]
  }
};

function InstructorPerformanceChart({ range = '30d' }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const currentData = ANALYTICS_CHART_DATA[range] || ANALYTICS_CHART_DATA['30d'];

  useEffect(() => {
    if (!canvasRef.current) return;

    if (window.Chart) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const ctx = canvasRef.current.getContext('2d');
      chartInstanceRef.current = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels: currentData.labels,
          datasets: [
            {
              label: 'Lượt Hoàn Thành Bài Học',
              data: currentData.completions,
              borderColor: '#D92D20',
              backgroundColor: 'rgba(217, 45, 32, 0.05)',
              fill: true,
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 4,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#D92D20',
              pointBorderWidth: 2,
              pointHoverRadius: 6,
              yAxisID: 'y'
            },
            {
              label: 'Tỷ Lệ Đạt Quiz (%)',
              data: currentData.quizPassRate,
              borderColor: '#10B981',
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 3,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#10B981',
              pointBorderWidth: 2,
              pointHoverRadius: 5,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false
          },
          plugins: {
            legend: {
              display: false
            },
            tooltip: {
              backgroundColor: '#101828',
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: 'bold' },
              bodyFont: { family: 'JetBrains Mono', size: 12 },
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: 'Be Vietnam Pro', size: 11 },
                color: '#667085'
              }
            },
            y: {
              type: 'linear',
              display: true,
              position: 'left',
              grid: {
                color: 'rgba(0, 0, 0, 0.04)'
              },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#667085'
              }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              grid: {
                drawOnChartArea: false
              },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#10B981',
                callback: (val) => `${val}%`
              },
              min: 50,
              max: 100
            }
          }
        }
      });
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [range, currentData]);

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
        <div>
          <h3 className="text-base font-bold text-[#101828]">Xu Hướng Học Tập - Tỷ Lệ Hoàn Thành Khóa Học</h3>
          <p className="text-xs text-[#667085] mt-0.5">Theo dõi số lượt học bài hoàn tất và tỷ lệ đạt bài kiểm tra theo chu kỳ</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20]"></span>
            <span className="text-[#344054]">Lượt hoàn thành</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span>
            <span className="text-[#344054]">Tỷ lệ đạt Quiz (%)</span>
          </div>
        </div>
      </div>

      <div className="relative h-[280px] w-full">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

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
  const [instructorCourses, setInstructorCourses] = useState(INITIAL_INSTRUCTOR_COURSES);
  const [currentSelectedCourseId, setCurrentSelectedCourseId] = useState('CRS-8821');
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const [currentVersionMode, setCurrentVersionMode] = useState('draft'); // 'live' | 'draft'
  const [currentCourseStatus, setCurrentCourseStatus] = useState('published'); // 'draft' | 'pending_review' | 'published' | 'rejected'
  const [hasRejectedFeedback, setHasRejectedFeedback] = useState(false);

  const currentCourse = useMemo(() => {
    return instructorCourses.find((c) => c.id === currentSelectedCourseId) || instructorCourses[0];
  }, [instructorCourses, currentSelectedCourseId]);

  // Curriculum Data State
  const [courseData, setCourseData] = useState(INITIAL_COURSE_DATA);
  const [expandedModules, setExpandedModules] = useState({ 'mod-1': true, 'mod-2': true, 'mod-3': true });

  // Question Bank State
  const [questionBank, setQuestionBank] = useState(INITIAL_QUESTION_BANK);
  const [qBankModuleFilter, setQBankModuleFilter] = useState('all');
  const [qBankDiffFilter, setQBankDiffFilter] = useState('all');
  const [qBankSearch, setQBankSearch] = useState('');

  // Q&A State
  const [qaThreads, setQaThreads] = useState(INITIAL_QA_THREADS);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'unresolved' | 'pinned'
  const [qaReplyInputs, setQaReplyInputs] = useState({});

  // Announcements State
  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);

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

  const handleSaveModule = useCallback((e) => {
    e.preventDefault();
    if (!moduleTitleInput.trim()) return;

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
  }, [moduleTitleInput, editingModuleIndex, addToast]);

  const handleMoveModule = useCallback((index, direction) => {
    setCourseData((prev) => {
      const newModules = [...prev.modules];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= newModules.length) return prev;
      const temp = newModules[index];
      newModules[index] = newModules[targetIndex];
      newModules[targetIndex] = temp;
      return { ...prev, modules: newModules };
    });
    addToast('Sắp xếp đề cương', 'Đã thay đổi thứ tự module thành công.', 'info');
  }, [addToast]);

  const handleDeleteModule = useCallback((index) => {
    const mod = courseData.modules[index];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Module Đề Cương',
      message: `Bạn có chắc muốn xóa "${mod.title}" và toàn bộ bài học bên trong không?`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: () => {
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

  const handleSaveLesson = useCallback((e) => {
    e.preventDefault();
    if (!lessonForm.title.trim()) return;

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
  }, [lessonForm, targetModuleIndex, editingLessonIndex, addToast]);

  const handleDeleteLesson = useCallback((modIdx, lesIdx) => {
    const les = courseData.modules[modIdx].lessons[lesIdx];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Bài Học',
      message: `Bạn có chắc chắn muốn xóa bài giảng "${les.title}"?`,
      confirmText: 'Xóa bài học',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: () => {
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

  const handleSimulateVideoUpload = useCallback(() => {
    setIsUploadingVideo(true);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setIsUploadingVideo(false);
          addToast('Tải video thành công', 'File video đã lưu trữ an toàn trên MinIO S3 nội bộ và hoàn tất mã hóa 1080p.', 'success');
          return 100;
        }
        return p + 20;
      });
    }, 400);
  }, [addToast]);

  const handleSaveYoutubeUrl = useCallback((e) => {
    e.preventDefault();
    if (!youtubeInputUrl.trim()) return;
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

  const handleSaveReadingContent = useCallback(() => {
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

  const handleAddAttachmentDemo = useCallback(() => {
    const fileName = prompt('Nhập tên tài liệu đính kèm mới (ví dụ: Bai-tap-DDD.pdf):');
    if (!fileName) return;
    const newAtt = {
      id: `att-${Date.now()}`,
      name: fileName.trim(),
      size: '5.2 MB',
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

  const handleDeleteAttachment = useCallback((attId) => {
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

  const handleSaveQuestion = useCallback((e) => {
    e.preventDefault();
    if (!questionForm.content.trim()) return;

    if (editingQuestionId) {
      setQuestionBank((prev) =>
        prev.map((q) => (q.id === editingQuestionId ? { ...questionForm, id: q.id } : q))
      );
      addToast('Cập nhật câu hỏi', `Đã lưu câu hỏi #${editingQuestionId}`, 'success');
    } else {
      const newId = `Q-${Math.floor(100 + Math.random() * 900)}`;
      setQuestionBank((prev) => [{ ...questionForm, id: newId }, ...prev]);
      addToast('Thêm câu hỏi mới', `Đã tạo câu hỏi #${newId} vào Ngân hàng đề thi`, 'success');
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
      onConfirm: () => {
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

  // Q&A
  const filteredQaThreads = useMemo(() => {
    return qaThreads.filter((t) => {
      if (qaFilter === 'unresolved') return !t.isResolved;
      if (qaFilter === 'pinned') return t.isPinned;
      return true;
    });
  }, [qaThreads, qaFilter]);

  const handleTogglePinQa = useCallback((id) => {
    setQaThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isPinned: !t.isPinned } : t))
    );
    addToast('Ghim thảo luận', 'Đã thay đổi trạng thái ghim câu hỏi.', 'info');
  }, [addToast]);

  const handleToggleResolveQa = useCallback((id) => {
    setQaThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isResolved: !t.isResolved } : t))
    );
    addToast('Trạng thái câu hỏi', 'Đã cập nhật trạng thái giải quyết.', 'success');
  }, [addToast]);

  const handleSubmitQaReply = useCallback((threadId) => {
    const text = qaReplyInputs[threadId]?.trim();
    if (!text) return;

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

  // Announcements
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

  const handleSaveAnnouncement = useCallback((e) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.content.trim()) return;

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
  }, [announcementForm, editingAnnouncementIndex, addToast]);

  const handleDeleteAnnouncement = useCallback((idx) => {
    const anc = announcements[idx];
    setConfirmModal({
      isOpen: true,
      title: 'Xóa Bản Tin Khóa Học',
      message: `Bạn có chắc chắn muốn xóa bản tin "${anc.title}"?`,
      confirmText: 'Xác nhận xóa',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: () => {
        setAnnouncements((prev) => prev.filter((_, i) => i !== idx));
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã xóa bản tin', 'Bản tin đã được gỡ khỏi danh sách.', 'info');
      }
    });
  }, [announcements, addToast]);

  // Version Mode & Publishing
  const handleSetVersionMode = useCallback((mode) => {
    setCurrentVersionMode(mode);
    addToast(
      'Chuyển đổi phiên bản',
      mode === 'live' ? 'Đang xem Bản Trực Tiếp v1.2 (Chỉ đọc)' : 'Đang soạn thảo Bản Nháp Song Song v1.3 (Shadow Draft)',
      mode === 'live' ? 'info' : 'warning'
    );
  }, [addToast]);

  const handleDiscardDraft = useCallback(() => {
    setConfirmModal({
      isOpen: true,
      title: 'Hủy Toàn Bộ Bản Nháp Song Song',
      message: 'Mọi thay đổi chưa nộp duyệt trong bản nháp v1.3 sẽ bị xóa và đồng bộ lại 100% theo bản Live v1.2. Thao tác này không thể hoàn tác.',
      confirmText: 'Hủy bản nháp',
      confirmClass: 'bg-rose-600 hover:bg-rose-700 text-white',
      onConfirm: () => {
        setCourseData(INITIAL_COURSE_DATA);
        setCurrentVersionMode('live');
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        addToast('Đã hủy bản nháp', 'Khóa học đã trở về nguyên trạng Bản trực tiếp v1.2.', 'info');
      }
    });
  }, [addToast]);

  const handleSubmitForReview = useCallback(() => {
    setCurrentCourseStatus('pending_review');
    setIsSubmitReviewModalOpen(false);
    setIsChangeLogModalOpen(false);
    addToast(
      'Đã gửi yêu cầu kiểm duyệt',
      'Đề cương và bài giảng bản v1.3 đã chuyển đến Quản trị viên (ROLE_ADMIN). Trạng thái hiện tại: Đang kiểm duyệt.',
      'success'
    );
  }, [addToast]);

  // Create New Course
  const handleCreateCourseSubmit = useCallback((e) => {
    e.preventDefault();
    if (!newCourseForm.title.trim()) return;

    const newCourseItem = {
      id: newCourseForm.code,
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
                  <span className="text-[11px] font-mono font-bold text-[#667085]">#{currentCourse.id}</span>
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
                    <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">3 Khóa học gần đây</span>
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
                            <span className={`text-[11px] font-mono font-bold ${isActive ? 'text-[#D92D20]' : 'text-[#667085]'}`}>
                              #{c.id}
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${c.badgeClass}`}>
                              {c.status === 'live' ? 'LIVE' : c.status === 'draft' ? 'NHÁP' : 'CHỜ DUYỆT'}
                            </span>
                            <span className="text-[11px] text-[#667085]">{c.updatedAt}</span>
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
            <div className="w-8 h-8 rounded-full bg-[#101828] text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
              {instructorInitials}
            </div>
            <div className="hidden sm:flex flex-col text-left min-w-0">
              <span className="text-sm font-bold text-[#101828] truncate leading-tight">{instructorName}</span>
              <span className="text-[11px] text-[#667085] font-medium leading-none">{instructorCode}</span>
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
              <div className="w-10 h-10 shrink-0 rounded-xl bg-[#101828] text-white flex items-center justify-center font-bold text-sm shadow-2xs">
                {instructorInitials}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#101828] truncate">{instructorName}</div>
                <div className="text-xs text-[#667085] truncate">{instructorBio}</div>
                <div className="text-[11px] text-[#98A2B3] font-mono truncate">{instructorCode} • {instructorEmail}</div>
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
            
            {/* ================= TAB 0: HOME & PRIORITY ================= */}
            {activeTab === 'home' && (
              <section className="space-y-6 animate-pop-in">
                {/* Welcome Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono">
                        TRỰC TUYẾN
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/60 font-mono">
                        3 VIỆC CẦN XỬ LÝ
                      </span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold text-[#101828] tracking-tight mt-1">
                      Trang Chủ Giảng Viên - Tổng Quan Ưu Tiên
                    </h1>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Theo dõi tiến độ khóa học, xử lý các phản hồi khẩn cấp và kiểm soát bản nháp song song v1.3.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('curriculum')}
                      className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <span className="material-symbols-outlined text-base">edit_note</span>
                      <span>Soạn Khóa Học</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('analytics')}
                      className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#344054] border border-[#EAECF0] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-base">analytics</span>
                      <span>Xem Báo Cáo</span>
                    </button>
                  </div>
                </div>

                {/* Dual Priority Cards */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  {/* Card 1: Publishing Control */}
                  <div className="xl:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">layers</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                              TRỌNG TÂM QUẢN TRỊ
                            </span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full font-mono">
                              Bản nháp v1.3
                            </span>
                          </div>
                          <h2 className="text-base sm:text-lg font-bold text-[#101828] mt-1 tracking-tight">
                            Kiểm Soát Phiên Bản Khóa Học - Xuất Bản
                          </h2>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSetVersionMode('live')}
                        className="px-3 py-1.5 rounded-xl bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50 font-semibold text-xs shrink-0 cursor-pointer shadow-2xs transition-all"
                      >
                        Xem Bản Live v1.2 →
                      </button>
                    </div>

                    <p className="text-xs text-[#475467] leading-relaxed">
                      Khóa học đang hoạt động ở chế độ <strong>Bản Nháp Song Song (Shadow Draft v1.3)</strong>. Toàn bộ nội dung cập nhật, chỉnh sửa chương mục và thêm mới video được cách ly độc lập, cam kết <strong>không gây gián đoạn đến 14,820 học viên</strong> đang theo học trên bản Live v1.2.
                    </p>

                    <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#F2F4F7]">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl font-bold font-mono text-[#101828]">92%</div>
                        <div className="text-xs text-[#475467]">
                          Tiến độ hoàn thiện bản nháp<br />
                          <span className="text-emerald-700 font-bold">✓ Đã sẵn sàng gửi duyệt</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsSubmitReviewModalOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <span className="material-symbols-outlined text-base">verified</span>
                          <span>Gửi Duyệt Cập Nhật Ngay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('curriculum')}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#344054] border border-[#EAECF0] font-bold text-xs cursor-pointer shadow-2xs transition-all"
                        >
                          Soạn Bài Giảng
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Priority Tasks */}
                  <div className="xl:col-span-5 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-[#F2F4F7]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200/60">
                            <span className="material-symbols-outlined text-xl">priority_high</span>
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#101828]">Cần Giảng Viên Xử Lý Gấp</h3>
                            <span className="text-xs text-[#667085]">3 công việc ưu tiên cần phản hồi</span>
                          </div>
                        </div>
                        <span className="w-2 h-2 rounded-full bg-[#D92D20]"></span>
                      </div>

                      <div className="mt-3.5 space-y-2.5">
                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-[#D92D20] shrink-0">question_answer</span>
                            <span className="font-semibold text-[#101828] truncate">Câu hỏi #qa-3 từ Hoàng Quốc Việt</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('qa')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Trả Lời
                          </button>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-slate-600 shrink-0">videocam</span>
                            <span className="font-semibold text-[#101828] truncate">Bổ sung Video bài 3.3 (Outbox Pattern)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickManageMedia('les-3-3')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Tải Lên
                          </button>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="material-symbols-outlined text-base text-slate-600 shrink-0">quiz</span>
                            <span className="font-semibold text-[#101828] truncate">Duyệt câu hỏi trong Ngân hàng đề thi</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('quizbank')}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#EAECF0] text-xs font-semibold text-[#344054] hover:text-[#D92D20] cursor-pointer shrink-0 shadow-2xs"
                          >
                            Kiểm Tra
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* HUD Metric Cards (4 Cards) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Tổng Học Viên</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">group</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.students}</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +12.4% so với tháng trước</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Tỷ Lệ Hoàn Thành</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">donut_large</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.completion}</div>
                    <div className="text-xs text-[#667085] font-medium mt-1">Top 5% các khóa học LMS</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Lượt Nộp Bài Thi</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">assignment_turned_in</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.quizAttempts}</div>
                    <div className="text-xs text-[#667085] font-medium mt-1">Điểm trung bình 84.5 / 100</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Doanh Thu Ước Tính</span>
                      <span className="w-8 h-8 rounded-xl bg-slate-50 text-slate-600 border border-slate-100 flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">payments</span>
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">{currentCourse.revenue}</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +18.6% tháng này</div>
                  </div>
                </div>

                {/* Quick Management Hub */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                    <div>
                      <h3 className="text-base font-bold text-[#101828]">Truy Cập Nhanh Nghiệp Vụ Studio</h3>
                      <p className="text-xs text-[#667085] mt-0.5">Các thao tác thường dùng của Giảng viên</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#98A2B3]">4 CHỨC NĂNG</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={handleOpenAddModule}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">create_new_folder</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Thêm Module Mới</div>
                      <div className="text-[11px] text-[#667085] mt-0.5">Mở rộng đề cương khóa học</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('media')}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">cloud_upload</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Tải Video - Tài Liệu</div>
                      <div className="text-[11px] text-[#667085] mt-0.5">Lưu trữ MinIO S3 - YouTube</div>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenAddQuestion}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">post_add</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Thêm Câu Hỏi Thi</div>
                      <div className="text-[11px] text-[#667085] mt-0.5">Soạn thảo trắc nghiệm - tự luận</div>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenCreateAnnouncement}
                      className="p-4 rounded-xl border border-[#EAECF0] hover:border-slate-300 hover:bg-slate-50/70 text-left transition-all cursor-pointer group shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-xl text-[#475467] group-hover:text-[#D92D20] transition-colors mb-2 block">send</span>
                      <div className="text-xs font-bold text-[#101828] group-hover:text-[#D92D20] transition-colors">Phát Bản Tin Khóa Học</div>
                      <div className="text-[11px] text-[#667085] mt-0.5">Gửi mail - in-app notification</div>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ================= TAB 1: CURRICULUM ================= */}
            {activeTab === 'curriculum' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">
                      Cấu Trúc Đề Cương - Danh Sách Bài Học
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Đang quản trị {courseData.modules.length} modules • {courseData.modules.reduce((acc, m) => acc + m.lessons.length, 0)} bài giảng
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExpandAllModules(true)}
                      className="px-3 py-2 rounded-xl bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs cursor-pointer"
                    >
                      Mở rộng tất cả
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExpandAllModules(false)}
                      className="px-3 py-2 rounded-xl bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-semibold text-[#344054] shadow-2xs cursor-pointer"
                    >
                      Thu gọn
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenAddModule}
                      className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <span className="material-symbols-outlined text-base">add</span>
                      <span>Thêm Module</span>
                    </button>
                  </div>
                </div>

                {/* Module List */}
                <div className="space-y-4">
                  {courseData.modules.map((mod, modIdx) => {
                    const isExpanded = Boolean(expandedModules[mod.id]);
                    return (
                      <div
                        key={mod.id}
                        className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden transition-all"
                      >
                        {/* Module Card Header */}
                        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-slate-50/70 border-b border-[#EAECF0]">
                          <div
                            onClick={() => handleToggleModuleExpand(mod.id)}
                            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                          >
                            <span className={`material-symbols-outlined text-xl text-[#667085] transition-transform ${isExpanded ? 'rotate-90 text-[#101828]' : ''}`}>
                              chevron_right
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-mono font-bold text-[#D92D20]">
                                  MODULE {modIdx + 1}
                                </span>
                                {mod.hasDraftEdits && (
                                  <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    Đã chỉnh sửa nháp
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm sm:text-base font-bold text-[#101828] truncate mt-0.5">
                                {mod.title}
                              </h3>
                            </div>
                          </div>

                          {/* Module Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={modIdx === 0}
                              onClick={() => handleMoveModule(modIdx, -1)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Di chuyển lên trên"
                            >
                              <span className="material-symbols-outlined text-base">arrow_upward</span>
                            </button>
                            <button
                              type="button"
                              disabled={modIdx === courseData.modules.length - 1}
                              onClick={() => handleMoveModule(modIdx, 1)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                              title="Di chuyển xuống dưới"
                            >
                              <span className="material-symbols-outlined text-base">arrow_downward</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModule(modIdx)}
                              className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] cursor-pointer shadow-2xs"
                              title="Chỉnh sửa tên Module"
                            >
                              <span className="material-symbols-outlined text-base">edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenAddLesson(modIdx)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-bold text-[#344054] flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <span className="material-symbols-outlined text-sm text-[#D92D20]">add</span>
                              <span>Bài học</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteModule(modIdx)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                              title="Xóa Module"
                            >
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>

                        {/* Module Content (Expanded) */}
                        {isExpanded && (
                          <div className="p-4 sm:p-5 space-y-3">
                            {/* Lessons List */}
                            {mod.lessons.length === 0 ? (
                              <div className="py-8 text-center text-xs text-[#667085]">
                                Chưa có bài học nào trong module này. Bấm "+ Bài học" để bắt đầu soạn.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {mod.lessons.map((les, lesIdx) => (
                                  <div
                                    key={les.id}
                                    className="p-3.5 rounded-xl border border-[#EAECF0] bg-white hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <span className="material-symbols-outlined text-base text-[#98A2B3] shrink-0">drag_indicator</span>
                                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-base text-[#344054]">
                                          {les.type === 'video' ? 'play_circle' : 'article'}
                                        </span>
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-xs font-bold text-[#101828] truncate">{les.title}</span>
                                          {les.freePreview && (
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                              HỌC THỬ
                                            </span>
                                          )}
                                          {les.isNewInDraft && (
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                              NHÁP MỚI
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-[#667085] flex items-center gap-2 mt-0.5">
                                          <span>{les.duration}</span>
                                          <span>•</span>
                                          <span>{les.attachments.length} tài liệu</span>
                                          {les.type === 'video' && (
                                            <>
                                              <span>•</span>
                                              <span className="text-emerald-700 font-semibold">1080p HLS Ready</span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Lesson Actions */}
                                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                      <label className="flex items-center gap-1.5 text-xs text-[#475467] cursor-pointer mr-2">
                                        <input
                                          type="checkbox"
                                          checked={les.freePreview}
                                          onChange={(e) => handleToggleLessonFreePreview(modIdx, lesIdx, e.target.checked)}
                                          className="rounded text-[#D92D20] focus:ring-[#D92D20]"
                                        />
                                        <span>Xem thử</span>
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleQuickManageMedia(les.id)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-[#EAECF0] text-xs font-bold text-[#344054] flex items-center gap-1 cursor-pointer shadow-2xs"
                                        title="Quản lý video và tài liệu đính kèm"
                                      >
                                        <span className="material-symbols-outlined text-sm text-blue-600">video_library</span>
                                        <span>Media</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditLesson(modIdx, lesIdx)}
                                        className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] cursor-pointer shadow-2xs"
                                        title="Sửa bài học"
                                      >
                                        <span className="material-symbols-outlined text-base">edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteLesson(modIdx, lesIdx)}
                                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                                        title="Xóa bài học"
                                      >
                                        <span className="material-symbols-outlined text-base">delete</span>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Quiz Card for Module */}
                            <div className="pt-2">
                              {mod.quiz ? (
                                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <span className="material-symbols-outlined text-xl">quiz</span>
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-blue-900 font-mono">BÀI KIỂM TRA ĐÁNH GIÁ</span>
                                        <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                                          {mod.quiz.questionCount} câu hỏi
                                        </span>
                                      </div>
                                      <div className="text-sm font-bold text-[#101828] mt-0.5">{mod.quiz.title}</div>
                                      <div className="text-xs text-[#475467] mt-0.5">
                                        Thời lượng: {mod.quiz.duration} phút • Điểm đạt: {mod.quiz.passScore}%
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAssignQuizModuleIndex(modIdx);
                                        setIsAssignQuestionsModalOpen(true);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-xs font-bold text-blue-800 cursor-pointer shadow-2xs"
                                    >
                                      Gán câu hỏi
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedQuizDetail(mod.quiz);
                                        setIsQuizScoreModalOpen(true);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-white border border-[#EAECF0] hover:bg-slate-50 text-xs font-bold text-[#344054] cursor-pointer shadow-2xs"
                                    >
                                      Kết quả thi
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCourseData((prev) => {
                                          const next = [...prev.modules];
                                          next[modIdx] = { ...next[modIdx], quiz: null, hasDraftEdits: true };
                                          return { ...prev, modules: next };
                                        });
                                        addToast('Đã gỡ bài kiểm tra', `Đã gỡ quiz khỏi ${mod.title}`, 'info');
                                      }}
                                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                                      title="Gỡ quiz"
                                    >
                                      <span className="material-symbols-outlined text-base">close</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCourseData((prev) => {
                                      const next = [...prev.modules];
                                      next[modIdx] = {
                                        ...next[modIdx],
                                        quiz: {
                                          id: `quiz-${modIdx + 1}`,
                                          title: `Bài Kiểm Tra Đánh Giá: ${mod.title}`,
                                          duration: 30,
                                          passScore: 80,
                                          questionCount: 5
                                        },
                                        hasDraftEdits: true
                                      };
                                      return { ...prev, modules: next };
                                    });
                                    addToast('Gắn bài kiểm tra', `Đã tạo quiz đánh giá cho ${mod.title}`, 'success');
                                  }}
                                  className="w-full py-3 rounded-xl border border-dashed border-[#EAECF0] hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/30 text-xs font-bold text-[#475467] hover:text-blue-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-base text-blue-600">add_task</span>
                                  <span>+ Gắn bài kiểm tra đánh giá cho module này</span>
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ================= TAB 2: MEDIA ================= */}
            {activeTab === 'media' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Target Lesson Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">
                      Quản Lý Video - Tài Liệu Đính Kèm
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Lưu trữ MinIO S3 nội bộ, mã hóa đa phân giải HLS và quản lý học liệu tải về
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-[#667085]">Chọn bài học:</span>
                    <select
                      value={activeMediaLessonId}
                      onChange={(e) => setActiveMediaLessonId(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs cursor-pointer max-w-[260px]"
                    >
                      {courseData.modules.flatMap((m) =>
                        m.lessons.map((les) => (
                          <option key={les.id} value={les.id}>
                            {les.title} ({les.type})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {/* Main Media Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Video Uploader & Source Switcher (8 cols) */}
                  <div className="lg:col-span-8 space-y-6">
                    {/* Video Source Tabs Card */}
                    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-5">
                      <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-xl text-[#D92D20]">videocam</span>
                          <h3 className="text-base font-bold text-[#101828]">Nguồn Video Bài Giảng</h3>
                        </div>
                        <div className="flex items-center gap-1 bg-[#F2F4F7] p-1 rounded-xl text-xs">
                          <button
                            type="button"
                            onClick={() => setActiveVideoTab('minio')}
                            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                              activeVideoTab === 'minio'
                                ? 'bg-white text-[#101828] shadow-2xs'
                                : 'text-[#667085] hover:text-[#101828]'
                            }`}
                          >
                            MinIO (Nội bộ)
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveVideoTab('s3')}
                            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                              activeVideoTab === 's3'
                                ? 'bg-white text-[#101828] shadow-2xs'
                                : 'text-[#667085] hover:text-[#101828]'
                            }`}
                          >
                            AWS S3
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveVideoTab('youtube')}
                            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                              activeVideoTab === 'youtube'
                                ? 'bg-white text-[#101828] shadow-2xs'
                                : 'text-[#667085] hover:text-[#101828]'
                            }`}
                          >
                            YouTube
                          </button>
                        </div>
                      </div>

                      {/* Video Tab 1 & 2: MinIO / S3 Dropzone */}
                      {(activeVideoTab === 'minio' || activeVideoTab === 's3') && (
                        <div className="space-y-4">
                          <div className="border-2 border-dashed border-[#EAECF0] hover:border-[#D92D20] bg-slate-50/50 hover:bg-red-50/10 rounded-2xl p-8 text-center transition-all">
                            <span className="material-symbols-outlined text-4xl text-[#D92D20] mb-2">cloud_upload</span>
                            <div className="text-sm font-bold text-[#101828]">Kéo và thả video bài giảng vào đây</div>
                            <p className="text-xs text-[#667085] mt-1">Hỗ trợ định dạng .MP4, .MOV, .MKV (Dung lượng tối đa 2GB)</p>
                            <div className="mt-4 flex items-center justify-center gap-3">
                              <button
                                type="button"
                                disabled={isUploadingVideo}
                                onClick={handleSimulateVideoUpload}
                                className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer transition-all disabled:opacity-50"
                              >
                                {isUploadingVideo ? 'Đang tải lên...' : 'Chọn file video từ máy'}
                              </button>
                            </div>
                          </div>

                          {/* Progress Bar when uploading */}
                          {isUploadingVideo && (
                            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2">
                              <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                                <span>Đang truyền phát trực tiếp đến cụm MinIO S3...</span>
                                <span>{uploadProgress}%</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-blue-200 overflow-hidden">
                                <div
                                  className="h-full bg-blue-600 transition-all duration-300"
                                  style={{ width: `${uploadProgress}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {/* Transcode Status Card */}
                          <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3">
                              <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                              <div>
                                <span className="font-bold text-[#101828]">Video hiện tại: 1080p HLS Adaptive Bitrate</span>
                                <p className="text-[11px] text-[#667085] mt-0.5">Thời lượng 15:00 • 3 phiên bản mã hóa (1080p, 720p, 480p)</p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              SẴN SÀNG
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Video Tab 3: YouTube */}
                      {activeVideoTab === 'youtube' && (
                        <form onSubmit={handleSaveYoutubeUrl} className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-bold text-[#344054]">Đường dẫn Video YouTube:</label>
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={youtubeInputUrl}
                                onChange={(e) => setYoutubeInputUrl(e.target.value)}
                                placeholder="https://www.youtube.com/watch?v=..."
                                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer"
                              >
                                Lưu URL
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-[#667085]">
                            Khuyến nghị sử dụng chế độ Unlisted (Không công khai) trên YouTube để bảo mật nội dung bài học.
                          </p>
                        </form>
                      )}
                    </div>

                    {/* Reading Lesson Content (If active lesson is type reading) */}
                    {activeLesson?.type === 'reading' && (
                      <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl text-blue-600">article</span>
                            <h3 className="text-base font-bold text-[#101828]">Nội Dung Bài Đọc (Markdown / Giáo Trình)</h3>
                          </div>
                          <button
                            type="button"
                            onClick={handleSaveReadingContent}
                            className="px-3.5 py-1.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                          >
                            Lưu nội dung bài đọc
                          </button>
                        </div>
                        <textarea
                          rows={12}
                          value={readingContentDraft}
                          onChange={(e) => setReadingContentDraft(e.target.value)}
                          placeholder="Soạn nội dung giáo trình bài đọc tại đây..."
                          className="w-full p-4 rounded-xl border border-[#EAECF0] font-mono text-xs bg-slate-50/50 text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs leading-relaxed"
                        />
                      </div>
                    )}
                  </div>

                  {/* Right Column: Attachments Management (4 cols) */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-xl text-[#D92D20]">attachment</span>
                          <h3 className="text-base font-bold text-[#101828]">Tài Liệu Đính Kèm</h3>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddAttachmentDemo}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-[#D92D20] hover:bg-red-100 text-xs font-bold cursor-pointer"
                        >
                          + Thêm file
                        </button>
                      </div>

                      {activeLesson?.attachments.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[#667085]">
                          Chưa có tài liệu đính kèm cho bài này. Bấm "+ Thêm file" để bổ sung slide, code mẫu hoặc PDF.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {activeLesson?.attachments.map((att) => (
                            <div
                              key={att.id}
                              className="p-3 rounded-xl border border-[#EAECF0] bg-slate-50/50 flex items-center justify-between gap-3 text-xs shadow-2xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="material-symbols-outlined text-lg text-[#667085] shrink-0">
                                  description
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-[#101828] truncate">{att.name}</div>
                                  <div className="text-[11px] text-[#667085]">{att.size}</div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachment(att.id)}
                                className="p-1 rounded text-[#98A2B3] hover:text-rose-600 cursor-pointer shrink-0"
                                title="Xóa tài liệu"
                              >
                                <span className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ================= TAB 3: QUIZ BANK ================= */}
            {activeTab === 'quizbank' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Filter Bar */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-[#101828] tracking-tight">Ngân Hàng Đề Thi - Câu Hỏi</h2>
                      <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                        Kho lưu trữ {questionBank.length} câu hỏi trắc nghiệm chuyên sâu phục vụ sát hạch kiến thức
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                      <button
                        type="button"
                        onClick={() => setIsCsvUploadModalOpen(true)}
                        className="px-4 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#344054] font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Tạo nhanh câu hỏi hàng loạt bằng file CSV theo đúng bộ quy tắc của backend"
                      >
                        <span className="material-symbols-outlined text-base text-[#D92D20]">upload_file</span>
                        <span>Upload File CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenAddQuestion}
                        className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <span className="material-symbols-outlined text-base">add</span>
                        <span>Tạo Câu Hỏi Mới</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-[#F2F4F7]">
                    <div className="relative flex-1">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085] text-base">
                        search
                      </span>
                      <input
                        type="text"
                        value={qBankSearch}
                        onChange={(e) => setQBankSearch(e.target.value)}
                        placeholder="Tìm kiếm nội dung câu hỏi, mã ID hoặc phương án..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                      />
                    </div>

                    <select
                      value={qBankModuleFilter}
                      onChange={(e) => setQBankModuleFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
                    >
                      <option value="all">Tất cả Module</option>
                      <option value="Module 1">Module 1: DDD</option>
                      <option value="Module 3">Module 3: Saga</option>
                    </select>

                    <select
                      value={qBankDiffFilter}
                      onChange={(e) => setQBankDiffFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
                    >
                      <option value="all">Mọi độ khó</option>
                      <option value="easy">Dễ</option>
                      <option value="medium">Trung bình</option>
                      <option value="hard">Khó</option>
                    </select>
                  </div>
                </div>

                {/* Questions Table */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/70 border-b border-[#EAECF0] text-[#667085] font-semibold">
                        <tr>
                          <th className="py-3 px-4">MÃ ID</th>
                          <th className="py-3 px-4">MODULE</th>
                          <th className="py-3 px-4">LOẠI CÂU HỎI</th>
                          <th className="py-3 px-4">NỘI DUNG - ĐÁP ÁN</th>
                          <th className="py-3 px-4">ĐỘ KHÓ</th>
                          <th className="py-3 px-4 text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2F4F7]">
                        {filteredQuestionBank.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-slate-400">
                              Không tìm thấy câu hỏi nào phù hợp với bộ lọc tìm kiếm.
                            </td>
                          </tr>
                        ) : (
                          filteredQuestionBank.map((q) => (
                            <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold text-[#D92D20] whitespace-nowrap">
                                #{q.id}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-[#101828] whitespace-nowrap">
                                {q.module}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-[#344054] border border-slate-200">
                                  {q.type === 'single' ? 'Một đáp án' : q.type === 'multiple' ? 'Nhiều đáp án' : 'Đúng / Sai'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 max-w-lg">
                                <div className="font-bold text-[#101828] leading-relaxed">{q.content}</div>
                                <div className="mt-2 space-y-1">
                                  {q.options.map((opt, i) => (
                                    <div
                                      key={i}
                                      className={`text-[11px] px-2 py-1 rounded-md flex items-center gap-1.5 ${
                                        opt.isCorrect
                                          ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                                          : 'text-[#475467]'
                                      }`}
                                    >
                                      <span>{opt.isCorrect ? '✓' : '•'}</span>
                                      <span>{opt.text}</span>
                                    </div>
                                  ))}
                                </div>
                                {q.explanation && (
                                  <div className="mt-1.5 text-[11px] text-[#667085] italic">
                                    Giải thích: {q.explanation}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                    q.difficulty === 'easy'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : q.difficulty === 'medium'
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {q.difficulty === 'easy' ? 'DỄ' : q.difficulty === 'medium' ? 'TRUNG BÌNH' : 'KHÓ'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditQuestion(q)}
                                    className="p-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-[#667085] hover:text-[#101828] cursor-pointer shadow-2xs"
                                    title="Sửa câu hỏi"
                                  >
                                    <span className="material-symbols-outlined text-base">edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer shadow-2xs"
                                    title="Xóa câu hỏi"
                                  >
                                    <span className="material-symbols-outlined text-base">delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {/* ================= TAB 4: Q&A ================= */}
            {activeTab === 'qa' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Filter Pills */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">Hỏi Đáp - Hỗ Trợ Học Viên</h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Giải đáp các thắc mắc kiến trúc kỹ thuật trực tiếp từ cộng đồng học viên
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQaFilter('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        qaFilter === 'all'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Tất cả ({qaThreads.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQaFilter('unresolved')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        qaFilter === 'unresolved'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Chưa trả lời ({qaThreads.filter((t) => !t.isResolved).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQaFilter('pinned')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        qaFilter === 'pinned'
                          ? 'bg-[#101828] text-white shadow-2xs'
                          : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                      }`}
                    >
                      Đã ghim ({qaThreads.filter((t) => t.isPinned).length})
                    </button>
                  </div>
                </div>

                {/* Q&A Thread List */}
                <div className="space-y-4">
                  {filteredQaThreads.map((thread) => (
                    <div
                      key={thread.id}
                      className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4"
                    >
                      {/* Thread Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-[#344054] shrink-0">
                            {thread.studentName.split(' ').slice(-1)[0][0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#101828]">{thread.studentName}</span>
                              <span className="text-[11px] text-[#667085]">{thread.studentEmail}</span>
                              {thread.isPinned && (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  ĐÃ GHIM
                                </span>
                              )}
                              {thread.isResolved ? (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ĐÃ GIẢI QUYẾT
                                </span>
                              ) : (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  CHỜ TRẢ LỜI
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#667085] mt-0.5">
                              {thread.lessonContext} • {thread.time}
                            </div>
                          </div>
                        </div>

                        {/* Thread Action Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePinQa(thread.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                          >
                            {thread.isPinned ? 'Bỏ ghim' : 'Ghim câu hỏi'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleResolveQa(thread.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                          >
                            {thread.isResolved ? 'Mở lại' : 'Đánh dấu xong'}
                          </button>
                        </div>
                      </div>

                      {/* Question Content */}
                      <p className="text-sm text-[#101828] leading-relaxed font-medium">
                        {thread.content}
                      </p>

                      {/* Instructor Replies List */}
                      {thread.replies.length > 0 && (
                        <div className="space-y-3 pt-2">
                          {thread.replies.map((rep) => (
                            <div
                              key={rep.id}
                              className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-[#D92D20]">{rep.author}</span>
                                <span className="text-[#667085]">{rep.time}</span>
                              </div>
                              <p className="text-xs text-[#344054] leading-relaxed">{rep.content}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Reply Form */}
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <textarea
                          rows={2}
                          value={qaReplyInputs[thread.id] || ''}
                          onChange={(e) =>
                            setQaReplyInputs((prev) => ({ ...prev, [thread.id]: e.target.value }))
                          }
                          placeholder="Nhập câu trả lời chuyên sâu cho học viên..."
                          className="flex-1 p-3 rounded-xl border border-[#EAECF0] text-xs bg-slate-50/50 text-[#101828] focus:outline-none focus:border-[#D92D20] shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitQaReply(thread.id)}
                          className="px-4 py-2.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs cursor-pointer shrink-0 self-end sm:self-center"
                        >
                          Gửi Phản Hồi
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ================= TAB 5: ANNOUNCEMENTS ================= */}
            {activeTab === 'announcements' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">Bản Tin - Thông Báo Khóa Học</h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Gửi thông báo cập nhật, tài liệu bổ sung và lịch Office Hour trực tuyến đến 14,820 học viên
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenCreateAnnouncement}
                    className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <span className="material-symbols-outlined text-base">campaign</span>
                    <span>Tạo Bản Tin Mới</span>
                  </button>
                </div>

                {/* Announcements List */}
                <div className="space-y-4">
                  {announcements.map((anc, idx) => (
                    <div
                      key={anc.id}
                      className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F2F4F7] pb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-[#101828]">{anc.title}</h3>
                          {anc.isEdited && (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-slate-100 text-[#475467] border border-slate-200">
                              ĐÃ CHỈNH SỬA
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#667085]">
                          <span>{anc.time}</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">{anc.inAppSent} thông báo app</span>
                          <span>•</span>
                          <span>{anc.emailSent} email</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#475467] leading-relaxed">{anc.content}</p>

                      <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#F2F4F7]">
                        <button
                          type="button"
                          onClick={() => handleOpenEditAnnouncement(idx)}
                          className="px-3 py-1.5 rounded-lg border border-[#EAECF0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#344054] cursor-pointer shadow-2xs"
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(idx)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer shadow-2xs"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ================= TAB 6: ANALYTICS ================= */}
            {activeTab === 'analytics' && (
              <section className="space-y-6 animate-pop-in">
                {/* Header & Range Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#EAECF0] shadow-xs">
                  <div>
                    <h2 className="text-xl font-bold text-[#101828] tracking-tight">Báo Cáo Hiệu Năng - Thống Kê</h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Chỉ số hoàn thành, tỷ lệ vượt qua bài thi và điểm rơi rớt qua các module
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={analyticsRange}
                      onChange={(e) => {
                        setAnalyticsRange(e.target.value);
                        addToast('Cập nhật khung thời gian', `Đang phân tích số liệu: ${e.target.value}`, 'info');
                      }}
                      className="px-3 py-2 rounded-xl border border-[#EAECF0] text-xs font-semibold bg-white text-[#344054] cursor-pointer shadow-2xs"
                    >
                      <option value="7d">7 ngày qua</option>
                      <option value="30d">30 ngày qua (Mặc định)</option>
                      <option value="90d">Quý này (90 ngày)</option>
                      <option value="all">Toàn thời gian</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => addToast('Xuất báo cáo CSV', 'File báo cáo hiệu năng học viên đang được tải về máy.', 'success')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#EAECF0] text-xs font-bold text-[#344054] shadow-2xs cursor-pointer flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-base text-[#D92D20]">download</span>
                      <span>Xuất CSV</span>
                    </button>
                  </div>
                </div>

                {/* 5 High-Impact Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Tỷ Lệ Hoàn Thành</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">78.4%</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">↑ +2.1% chu kỳ này</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Học Viên Tích Cực</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">3,840</div>
                    <div className="text-xs text-[#667085] mt-1">Học ít nhất 3 bài/tuần</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Tỷ Lệ Rời Rạc (Drop-off)</span>
                    <div className="text-2xl font-bold font-mono text-rose-600 mt-2">12.2%</div>
                    <div className="text-xs text-[#667085] mt-1">Tập trung ở Module 3</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Điểm Quiz TB</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">84.5</div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1">Tỷ lệ đỗ 89.2%</div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs">
                    <span className="text-xs font-bold text-[#667085] uppercase">Đánh Giá TB</span>
                    <div className="text-2xl font-bold font-mono text-[#101828] mt-2">4.8 / 5.0</div>
                    <div className="text-xs text-amber-600 font-semibold mt-1">★ ★ ★ ★ ★ (1,420 vote)</div>
                  </div>
                </div>

                {/* Biểu Đồ Hiệu Năng & Xu Hướng Hoàn Thành */}
                <InstructorPerformanceChart range={analyticsRange} />

                {/* Drop-off by Module Visual Progress */}
                <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-xs space-y-4">
                  <div className="border-b border-[#F2F4F7] pb-3">
                    <h3 className="text-base font-bold text-[#101828]">Phân Tích Tỷ Lệ Hoàn Thành Qua Từng Module</h3>
                    <p className="text-xs text-[#667085] mt-0.5">Xác định các điểm nghẽn khiến học viên chững lại</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 1: Nền Tảng Domain-Driven Design (DDD)</span>
                        <span className="font-mono text-emerald-700 font-bold">94% Hoàn thành</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '94%' }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 2: Event-Driven Architecture - Message Broker</span>
                        <span className="font-mono text-emerald-700 font-bold">82% Hoàn thành</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82%' }} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span>Module 3: Distributed Transactions - Saga Pattern</span>
                        <span className="font-mono text-amber-700 font-bold">71% Hoàn thành (Cần bổ sung video bài 3.3)</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: '71%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* ================= MODALS & DIALOGS (100% PURE REACT) ================= */}

      {/* 1. All Courses Modal */}
      {isAllCoursesModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-[#EAECF0] flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#101828]">Danh Sách Khóa Học Của Giảng Viên</h3>
                <p className="text-xs text-[#667085] mt-0.5">Quản lý và chuyển đổi nhanh giữa các giáo trình bạn phụ trách</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllCoursesModalOpen(false)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="p-4 border-b border-[#F2F4F7] flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={allCoursesSearch}
                onChange={(e) => setAllCoursesSearch(e.target.value)}
                placeholder="Tìm mã hoặc tên khóa học..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white focus:outline-none focus:border-[#D92D20]"
              />
              <div className="flex items-center gap-1.5">
                {['all', 'live', 'draft', 'review'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAllCoursesFilterStatus(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      allCoursesFilterStatus === st
                        ? 'bg-[#101828] text-white shadow-2xs'
                        : 'bg-white border border-[#EAECF0] text-[#475467] hover:bg-slate-50'
                    }`}
                  >
                    {st === 'all' ? 'Tất cả' : st === 'live' ? 'Đã xuất bản' : st === 'draft' ? 'Bản nháp' : 'Chờ duyệt'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {instructorCourses
                .filter((c) => {
                  const matchSt = allCoursesFilterStatus === 'all' || c.status === allCoursesFilterStatus;
                  const matchQ =
                    !allCoursesSearch ||
                    c.id.toLowerCase().includes(allCoursesSearch.toLowerCase()) ||
                    c.title.toLowerCase().includes(allCoursesSearch.toLowerCase());
                  return matchSt && matchQ;
                })
                .map((c) => {
                  const isActive = c.id === currentSelectedCourseId;
                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'border-[#D92D20] bg-red-50/30 shadow-xs'
                          : 'border-[#EAECF0] bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-[#667085]">#{c.id}</span>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${c.badgeClass}`}>
                            {c.statusText}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#101828] mt-1.5 leading-snug">{c.title}</h4>
                        <div className="text-xs text-[#667085] mt-1">
                          {c.modules} modules • {c.videos} videos • {c.students} học viên
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#F2F4F7] flex items-center justify-between">
                        <span className="text-xs font-bold font-mono text-[#D92D20]">{c.revenue}</span>
                        <button
                          type="button"
                          disabled={isActive}
                          onClick={() => handleSelectCourse(c.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            isActive
                              ? 'bg-red-100 text-[#D92D20] cursor-default'
                              : 'bg-white border border-[#EAECF0] text-[#344054] hover:bg-slate-50'
                          }`}
                        >
                          {isActive ? 'Đang mở' : 'Chọn quản trị'}
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* 2. New Course Modal */}
      {isNewCourseModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto custom-scrollbar p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#101828]">Khởi Tạo Khóa Học Mới</h3>
                <p className="text-xs text-[#667085] mt-0.5">Điền thông tin ban đầu để mở không gian thiết kế Studio</p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewCourseModalOpen(false)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateCourseSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tên khóa học *</label>
                <input
                  type="text"
                  required
                  value={newCourseForm.title}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, title: e.target.value })}
                  placeholder="Ví dụ: Thiết Kế Hệ Thống Event Streaming Với Kafka"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Mã khóa học</label>
                  <input
                    type="text"
                    readOnly
                    value={newCourseForm.code}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-slate-50 font-mono text-[#667085]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Học phí dự kiến</label>
                  <input
                    type="text"
                    value={newCourseForm.price}
                    onChange={(e) => setNewCourseForm({ ...newCourseForm, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Mô tả ngắn khóa học</label>
                <textarea
                  rows={3}
                  value={newCourseForm.description}
                  onChange={(e) => setNewCourseForm({ ...newCourseForm, description: e.target.value })}
                  placeholder="Mô tả mục tiêu và đối tượng học viên..."
                  className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-4 border-t border-[#EAECF0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Bắt đầu thiết kế
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add/Edit Module Modal */}
      {isAddModuleModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingModuleIndex !== null ? 'Chỉnh Sửa Module' : 'Thêm Module Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModuleModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tên Module đề cương *</label>
                <input
                  type="text"
                  required
                  value={moduleTitleInput}
                  onChange={(e) => setModuleTitleInput(e.target.value)}
                  placeholder="Ví dụ: Module 4: Bảo Mật & Phân Quyền Microservices"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModuleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Add/Edit Lesson Modal */}
      {isAddLessonModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingLessonIndex !== null ? 'Chỉnh Sửa Bài Học' : 'Thêm Bài Học Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddLessonModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveLesson} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tiêu đề bài học *</label>
                <input
                  type="text"
                  required
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="Ví dụ: 3.4 Idempotency Key & Safe Retries"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Loại bài giảng</label>
                  <select
                    value={lessonForm.type}
                    onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="video">Video bài giảng</option>
                    <option value="reading">Bài đọc / Giáo trình</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#344054]">Thời lượng dự kiến</label>
                  <input
                    type="text"
                    value={lessonForm.duration}
                    onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value })}
                    placeholder="15:00"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#344054] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={lessonForm.freePreview}
                  onChange={(e) => setLessonForm({ ...lessonForm, freePreview: e.target.checked })}
                  className="rounded text-[#D92D20] focus:ring-[#D92D20]"
                />
                <span>Cho phép học thử miễn phí (Free Preview)</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddLessonModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Bài Học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Add/Edit Question Modal */}
      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingQuestionId ? `Chỉnh Sửa Câu Hỏi #${editingQuestionId}` : 'Tạo Câu Hỏi Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsQuestionModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {!editingQuestionId && (
              <div className="bg-slate-50 border border-dashed border-[#EAECF0] rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-[#D92D20] shrink-0">
                    <span className="material-symbols-outlined text-base">upload_file</span>
                  </div>
                  <div className="text-xs text-[#475467] leading-tight">
                    <div className="font-semibold text-[#101828]">Nhập hàng loạt bằng file CSV</div>
                    <div>Tạo nhanh nhiều câu hỏi theo đúng bộ quy tắc của backend</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsQuestionModalOpen(false);
                    setIsCsvUploadModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-100 text-[#D92D20] font-bold text-xs shrink-0 cursor-pointer shadow-2xs transition-colors self-start sm:self-auto"
                >
                  Tải Lên CSV
                </button>
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Loại câu hỏi</label>
                  <select
                    value={questionForm.type}
                    onChange={(e) => setQuestionForm({ ...questionForm, type: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="single">Một đáp án</option>
                    <option value="multiple">Nhiều đáp án</option>
                    <option value="boolean">Đúng / Sai</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Độ khó</label>
                  <select
                    value={questionForm.difficulty}
                    onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#344054]">Thuộc Module</label>
                  <select
                    value={questionForm.module}
                    onChange={(e) => setQuestionForm({ ...questionForm, module: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#344054]"
                  >
                    <option value="Module 1">Module 1</option>
                    <option value="Module 2">Module 2</option>
                    <option value="Module 3">Module 3</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Nội dung câu hỏi *</label>
                <textarea
                  rows={3}
                  required
                  value={questionForm.content}
                  onChange={(e) => setQuestionForm({ ...questionForm, content: e.target.value })}
                  placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                  className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              {/* Options */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#344054]">Các phương án (Tích chọn đáp án đúng):</label>
                  {questionForm.type !== 'boolean' && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionForm({
                          ...questionForm,
                          options: [...questionForm.options, { text: '', isCorrect: false }]
                        })
                      }
                      className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
                    >
                      + Thêm phương án
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {questionForm.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type={questionForm.type === 'multiple' ? 'checkbox' : 'radio'}
                        name="correctOption"
                        checked={opt.isCorrect}
                        onChange={() => {
                          const nextOptions = questionForm.options.map((o, idx) => ({
                            ...o,
                            isCorrect: questionForm.type === 'multiple' ? (idx === i ? !o.isCorrect : o.isCorrect) : idx === i
                          }));
                          setQuestionForm({ ...questionForm, options: nextOptions });
                        }}
                        className="rounded text-[#D92D20] focus:ring-[#D92D20] cursor-pointer"
                      />
                      <input
                        type="text"
                        required
                        value={opt.text}
                        onChange={(e) => {
                          const nextOptions = [...questionForm.options];
                          nextOptions[i] = { ...nextOptions[i], text: e.target.value };
                          setQuestionForm({ ...questionForm, options: nextOptions });
                        }}
                        placeholder={`Phương án ${i + 1}`}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828]"
                      />
                      {questionForm.options.length > 2 && questionForm.type !== 'boolean' && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuestionForm({
                              ...questionForm,
                              options: questionForm.options.filter((_, idx) => idx !== i)
                            });
                          }}
                          className="p-1 text-[#98A2B3] hover:text-rose-600 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Giải thích chi tiết (Hiển thị sau khi thi)</label>
                <textarea
                  rows={2}
                  value={questionForm.explanation}
                  onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  placeholder="Giải thích vì sao phương án được chọn là chính xác..."
                  className="w-full p-3 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EAECF0]">
                <button
                  type="button"
                  onClick={() => setIsQuestionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Câu Hỏi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Assign Questions to Quiz Modal */}
      {isAssignQuestionsModalOpen && assignQuizModuleIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Gán Câu Hỏi Vào Đề Thi</h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  Chọn câu hỏi từ Ngân hàng đề thi cho {courseData.modules[assignQuizModuleIndex]?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignQuestionsModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-2">
              {questionBank.map((q) => {
                const isSelected = selectedQuestionIdsForQuiz.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className={`p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-blue-300 bg-blue-50/50'
                        : 'border-[#EAECF0] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedQuestionIdsForQuiz((prev) => [...prev, q.id]);
                        } else {
                          setSelectedQuestionIdsForQuiz((prev) => prev.filter((id) => id !== q.id));
                        }
                      }}
                      className="mt-1 rounded text-blue-600 focus:ring-blue-600"
                    />
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700">#{q.id}</span>
                        <span className="text-[#667085]">{q.module}</span>
                      </div>
                      <div className="font-bold text-[#101828] mt-0.5">{q.content}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#EAECF0] flex items-center justify-between">
              <span className="text-xs text-[#475467] font-semibold">
                Đã chọn {selectedQuestionIdsForQuiz.length} câu hỏi
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssignQuestionsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCourseData((prev) => {
                      const next = [...prev.modules];
                      if (next[assignQuizModuleIndex]?.quiz) {
                        next[assignQuizModuleIndex].quiz = {
                          ...next[assignQuizModuleIndex].quiz,
                          questionCount: selectedQuestionIdsForQuiz.length
                        };
                      }
                      return { ...prev, modules: next };
                    });
                    setIsAssignQuestionsModalOpen(false);
                    addToast('Gán câu hỏi thành công', `Đã cập nhật ${selectedQuestionIdsForQuiz.length} câu hỏi cho bài thi.`, 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Lưu Gán Câu Hỏi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Quiz Score Detail Modal */}
      {isQuizScoreModalOpen && selectedQuizDetail && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#101828]">Chi Tiết Kết Quả Thi Của Học Viên</h3>
                <p className="text-xs text-[#667085] mt-0.5">{selectedQuizDetail.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsQuizScoreModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
                <div className="text-lg font-bold font-mono text-[#101828]">87.0</div>
                <div className="text-[11px] text-[#667085]">Điểm trung bình</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-lg font-bold font-mono text-emerald-800">80.0%</div>
                <div className="text-[11px] text-emerald-700">Tỷ lệ đạt chuẩn</div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-lg font-bold font-mono text-blue-800">5</div>
                <div className="text-[11px] text-blue-700">Lượt thi gần nhất</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#344054]">Danh sách bài thi vừa nộp:</div>
              <div className="space-y-2">
                {MOCK_STUDENT_ATTEMPTS.map((att, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl border border-[#EAECF0] flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#101828]">{att.student}</div>
                      <div className="text-[11px] text-[#667085]">{att.email} • {att.time}</div>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono font-bold text-sm ${att.pass ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {att.score} / 100
                      </div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                        att.pass ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}>
                        {att.pass ? 'ĐẠT' : 'CHƯA ĐẠT'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Announcement Create/Edit Modal */}
      {isAnnouncementModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">
                {editingAnnouncementIndex !== null ? 'Chỉnh Sửa Bản Tin' : 'Phát Bản Tin Cho Học Viên'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAnnouncementModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Tiêu đề bản tin *</label>
                <input
                  type="text"
                  required
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  placeholder="Ví dụ: Lịch Office Hour trực tuyến tháng này..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828] focus:outline-none focus:border-[#D92D20]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#344054]">Nội dung chi tiết *</label>
                <textarea
                  rows={5}
                  required
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  placeholder="Soạn nội dung thông báo cho học viên..."
                  className="w-full p-3.5 rounded-xl border border-[#EAECF0] text-xs bg-white text-[#101828]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAnnouncementModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Phát Bản Tin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. Submit for Review Checklist Modal */}
      {isSubmitReviewModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">Nộp Duyệt Bản Cập Nhật v1.3</h3>
              <button
                type="button"
                onClick={() => setIsSubmitReviewModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#344054]">
              <p className="leading-relaxed">
                Trước khi gửi duyệt, vui lòng đối soát danh mục tiêu chuẩn chất lượng sau:
              </p>
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0]">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Toàn bộ 8 bài giảng đều có video hoặc bài đọc hoàn chỉnh</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Đã đính kèm file docker-compose.yml cho bài 3.3</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <span>✓</span>
                  <span>Đã kiểm tra cấu hình Quiz đạt chuẩn tối thiểu 80%</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-[#EAECF0]">
              <button
                type="button"
                onClick={() => {
                  setIsSubmitReviewModalOpen(false);
                  setIsChangeLogModalOpen(true);
                }}
                className="text-xs font-bold text-[#D92D20] hover:underline cursor-pointer"
              >
                Xem chi tiết ChangeLog →
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitReviewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForReview}
                  className="px-4 py-2 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Xác nhận nộp duyệt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 10. Change Log Diffs Modal */}
      {isChangeLogModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
              <h3 className="text-base font-bold text-[#101828]">Bản Ghi Thay Đổi (ChangeLog v1.3 vs v1.2)</h3>
              <button
                type="button"
                onClick={() => setIsChangeLogModalOpen(false)}
                className="p-1 rounded text-[#98A2B3] hover:text-[#101828] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="font-bold">+ Bổ sung bài giảng 3.3: Transactional Outbox Pattern</div>
                <div className="text-[11px] text-emerald-800">Thời lượng 32:10 • Nguồn MinIO S3 1080p</div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="font-bold">+ Bổ sung tài liệu đính kèm docker-compose-debezium-postgres.yml</div>
                <div className="text-[11px] text-emerald-800">Kích thước 15.4 KB</div>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 space-y-1">
                <div className="font-bold">~ Tối ưu cấu hình bài thi Quiz Module 3</div>
                <div className="text-[11px] text-blue-800">Cập nhật 10 câu hỏi trắc nghiệm chuyên sâu</div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsChangeLogModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#101828] text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Generic Reusable Confirm Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-sm p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-2xl">warning</span>
            </div>
            <div>
              <h4 className="text-base font-bold text-[#101828]">{confirmModal.title}</h4>
              <p className="text-xs text-[#667085] mt-1 leading-relaxed">{confirmModal.message}</p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-xs ${confirmModal.confirmClass}`}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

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
