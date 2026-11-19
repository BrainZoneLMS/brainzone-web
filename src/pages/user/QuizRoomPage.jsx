import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import '../../styles/quiz-room.css';
import { useAssessment } from '../../hooks';

const QUESTIONS_DATA = {
  1: {
    title: 'Trong kiến trúc Microservices, ưu điểm nổi bật nhất của Database-per-Service pattern so với Shared Database là gì?',
    code: `// Database-per-service isolation boundary\nDatasource paymentDS = createHikariDataSource("jdbc:postgresql://db-payment:5432/payment");\nDatasource orderDS = createHikariDataSource("jdbc:postgresql://db-order:5432/order");`,
    options: [
      { key: 'A', text: 'Bảo đảm tính đóng gói (encapsulation), loại bỏ phụ thuộc tầng dữ liệu và cho phép từng service scale độc lập.' },
      { key: 'B', text: 'Tối ưu tốc độ truy vấn SQL do có thể trực tiếp JOIN dữ liệu giữa các bảng của các service khác nhau.' },
      { key: 'C', text: 'Giảm thiểu chi phí hạ tầng máy chủ vì chỉ cần quản lý duy nhất một instance cơ sở dữ liệu vật lý.' },
      { key: 'D', text: 'Tự động bảo đảm tính toàn vẹn tham chiếu ACID giữa tất cả các domain services.' }
    ],
    correct: 'A',
    explanation: 'Database-per-Service bảo đảm tính tự chủ (loose coupling & high cohesion) của từng microservice, không bị phụ thuộc vào schema của service khác, giúp việc triển khai và mở rộng không bị nghẽn.'
  },
  2: {
    title: 'Khi triển khai cơ chế chống nghẽn dịch vụ giữa các microservices, thư viện Resilience4j thường sử dụng mẫu thiết kế (Pattern) nào để ngắt dòng gọi khi tỷ lệ lỗi vượt ngưỡng?',
    code: `// Resilience4j Circuit Breaker Config\nCircuitBreakerConfig config = CircuitBreakerConfig.custom()\n  .failureRateThreshold(50.0f)\n  .waitDurationInOpenState(Duration.ofSeconds(10))\n  .build();`,
    options: [
      { key: 'A', text: 'Saga Pattern' },
      { key: 'B', text: 'Transactional Outbox' },
      { key: 'C', text: 'Circuit Breaker' },
      { key: 'D', text: 'CQRS (Command Query Responsibility Segregation)' }
    ],
    correct: 'C',
    explanation: 'Circuit Breaker theo dõi tỷ lệ lỗi của các remote call; khi vượt ngưỡng nó sẽ chuyển sang trạng thái OPEN để chặn các request tiếp theo, tránh gây hiệu ứng sụp đổ dây chuyền (cascading failure).'
  },
  3: {
    title: 'Trong mô hình Saga Pattern dạng Orchestration, khi một bước trung gian (Sub-transaction) của Inventory Service bị lỗi Out-of-Stock, Orchestrator sẽ thực hiện hành động nào sau đây để bảo đảm tính toàn vẹn dữ liệu?',
    code: `// Orchestrator Compensation Dispatcher\nif (event.status == FAILED) {\n  sagaCoordinator.dispatchCompensation("PaymentService.Refund");\n}`,
    options: [
      { key: 'A', text: 'Thực hiện phát lệnh Two-Phase Commit (2PC) rollback lập tức trên toàn bộ các database liên quan.' },
      { key: 'B', text: 'Gửi các Compensating Transaction ngược chiều tới các service đã thực hiện thành công trước đó (ví dụ: hoàn tiền tại Payment Service).' },
      { key: 'C', text: 'Xóa sạch toàn bộ event log trên Kafka topic để hệ thống tự động quay lại trạng thái ban đầu.' },
      { key: 'D', text: 'Bỏ qua bước lỗi và tiếp tục tiến hành xuất hóa đơn giao hàng cho người dùng.' }
    ],
    correct: 'B',
    explanation: 'Trong kiến trúc phân tán microservices, do cơ sở dữ liệu bị phân tách, chúng ta không thể sử dụng giao dịch phân tán 2PC truyền thống vì gây nghẽn và giữ lock kéo dài. Orchestrator phải gửi các Compensating Transaction ngược chiều theo thứ tự đảo ngược để đưa hệ thống về trạng thái nhất quán cuối cùng (Eventual Consistency).'
  },
  4: {
    title: 'Để giải quyết bài toán Dual-Write giữa Database Transaction và Message Broker (RabbitMQ/Kafka), mẫu thiết kế nào bảo đảm dữ liệu không bị thất thoát khi có sự cố mạng?',
    code: `// Transactional Outbox Pattern\n@Transactional\npublic void completeOrder(Order order) {\n  orderRepository.save(order);\n  outboxRepository.save(new OutboxEvent("ORDER_COMPLETED", order));\n}`,
    options: [
      { key: 'A', text: 'Transactional Outbox Pattern kết hợp Debezium CDC hoặc Polling Publisher.' },
      { key: 'B', text: 'Sử dụng HTTP REST synchronous call trực tiếp từ client.' },
      { key: 'C', text: 'Tăng timeout kết nối TCP của RabbitMQ lên 60 giây.' },
      { key: 'D', text: 'Shared Memory giữa hai tiến trình database và broker.' }
    ],
    correct: 'A',
    explanation: 'Transactional Outbox ghi nhận sự kiện vào cùng một Local Database Transaction với entity nghiệp vụ, sau đó background worker hoặc CDC (Change Data Capture) sẽ đẩy tin nhắn lên Broker, bảo đảm tính At-Least-Once Delivery.'
  },
  9: {
    title: 'Khi triển khai Distributed Caching bằng Redis 7 cho hệ thống có lưu lượng đọc cao (High-Read Traffic), giải pháp nào giúp phòng tránh hiện tượng Cache Stampede (Cache Avalanche)?',
    code: `// Redis Distributed Mutex Lock Key\nString lockKey = "lock:course:" + courseId;\nboolean acquired = redisTemplate.opsForValue().setIfAbsent(lockKey, "1", 5, TimeUnit.SECONDS);`,
    options: [
      { key: 'A', text: 'Xóa toàn bộ Redis key và query trực tiếp vào Database chính.' },
      { key: 'B', text: 'Tăng kích thước RAM của Redis Cluster lên gấp đôi.' },
      { key: 'C', text: 'Sử dụng Mutex Distributed Lock (Redlock) kết hợp TTL Jitter (random thêm thời gian hết hạn ngẫu nhiên).' },
      { key: 'D', text: 'Chuyển toàn bộ dữ liệu Redis sang lưu trữ ở session cookie của client.' }
    ],
    correct: 'C',
    explanation: 'TTL Jitter ngăn chặn việc hàng loạt key cùng hết hạn tại một thời điểm, và Mutex Lock (Redlock) bảo đảm chỉ một worker duy nhất được phép query database để làm mới cache khi key hết hạn, bảo vệ Database không bị quá tải.'
  },
  16: {
    title: 'Trong giao tiếp bất đồng bộ qua RabbitMQ, cơ chế nào bảo đảm tin nhắn không bị mất khi Consumer bị crash đột ngột trong lúc đang xử lý payload?',
    code: `// RabbitMQ Consumer Manual ACK\nchannel.basicConsume(QUEUE_NAME, false, (consumerTag, message) -> {\n  processBusiness(message);\n  channel.basicAck(message.getEnvelope().getDeliveryTag(), false);\n}, consumerTag -> {});`,
    options: [
      { key: 'A', text: 'Sử dụng Manual Acknowledgment (basicAck) sau khi xử lý nghiệp vụ thành công và cấu hình Durable Queue.' },
      { key: 'B', text: 'Bật chế độ Auto-Ack để RabbitMQ tự động xóa tin nhắn ngay khi vừa gửi tới Consumer.' },
      { key: 'C', text: 'Sử dụng giao thức UDP thay cho AMQP.' },
      { key: 'D', text: 'Tắt Dead Letter Exchange (DLX) để tránh chuyển hướng tin nhắn.' }
    ],
    correct: 'A',
    explanation: 'Manual Ack chỉ xác nhận với broker sau khi tác vụ hoàn tất trọn vẹn. Nếu consumer bị crash trước khi ack, tin nhắn sẽ tự động được re-queue hoặc chuyển vào DLQ theo chính sách xử lý lỗi.'
  }
};

const TOTAL_QUESTIONS = 20;

function getQuestionData(qNum) {
  if (QUESTIONS_DATA[qNum]) {
    return QUESTIONS_DATA[qNum];
  }
  return {
    title: `Câu hỏi ${qNum}: Trong hệ thống phân tán, cơ chế nào bảo đảm tính nhất quán và hiệu năng cho mô hình giao tiếp giữa các services?`,
    code: `// Microservice Communication Context\n@CircuitBreaker(name = "backendService", fallbackMethod = "fallback")\npublic Response callService() { return remoteClient.fetch(); }`,
    options: [
      { key: 'A', text: 'Triển khai Circuit Breaker và Retry Pattern với Exponential Backoff.' },
      { key: 'B', text: 'Sử dụng kết nối đồng bộ không giới hạn timeout.' },
      { key: 'C', text: 'Chia sẻ bộ nhớ chung (Shared Memory) giữa các containers.' },
      { key: 'D', text: 'Bỏ qua kiểm tra lỗi để tối ưu hóa tốc độ truyền tải.' }
    ],
    correct: 'A',
    explanation: 'Cơ chế Circuit Breaker và Retry có Backoff giúp hệ thống đối phó linh hoạt với các lỗi tạm thời (transient faults) của mạng và bảo vệ dịch vụ khỏi hiện tượng quá tải sụp đổ dây chuyền.'
  };
}

export default function QuizRoomPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const quizId = searchParams.get('quizId') || '11111111-1111-1111-1111-111111111111';

  const {
    fetchQuiz,
    startQuiz,
    submitQuiz,
    autoSubmitQuiz,
    fetchAttemptsHistory,
    fetchAttemptDetail
  } = useAssessment();

  // Quiz Metadata from Assessment Service
  const [quizMeta, setQuizMeta] = useState({
    title: 'Đánh Giá Cuối Khóa: Kiến Trúc Microservices Chịu Tải Cao',
    passingScorePercent: 80,
    durationMinutes: 25,
    totalQuestions: 20,
    maxRetakes: 3,
    remainingRetakes: 2,
    attemptsUsed: 1,
    hasPassed: false
  });

  // Active attempt & dynamic questions from backend
  const [activeAttemptId, setActiveAttemptId] = useState(null);
  const [serverQuestions, setServerQuestions] = useState([]);
  const [reviewDetailsMap, setReviewDetailsMap] = useState({});
  const [attemptsHistory, setAttemptsHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(1);
  const [userAnswers, setUserAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [totalSecondsLeft, setTotalSecondsLeft] = useState(25 * 60);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [matrixFilter, setMatrixFilter] = useState('all'); // 'all' | 'unanswered' | 'flagged'

  // Modals
  const [isSubmitConfirmOpen, setIsSubmitConfirmOpen] = useState(false);
  const [isVerdictModalOpen, setIsVerdictModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

  // Verdict Stats
  const [verdictStats, setVerdictStats] = useState({
    score: 0,
    accuracy: 0,
    timeSpent: '00:00',
    passed: false
  });

  // Total questions count (dynamic or fallback)
  const totalQuestions = serverQuestions.length > 0 ? serverQuestions.length : TOTAL_QUESTIONS;

  // Load Quiz Overview & Start Attempt on mount
  useEffect(() => {
    let isMounted = true;

    // 1. Fetch Quiz Overview (API: GET /api/v1/quizzes/{id}/overview)
    fetchQuiz(quizId).then((overview) => {
      const data = overview?.data || overview;
      if (isMounted && data && data.title) {
        setQuizMeta((prev) => ({
          ...prev,
          title: data.title || prev.title,
          passingScorePercent: data.passingScorePercent || prev.passingScorePercent,
          durationMinutes: data.durationMinutes || prev.durationMinutes,
          totalQuestions: data.totalQuestions || prev.totalQuestions,
          maxRetakes: data.maxRetakes ?? prev.maxRetakes,
          remainingRetakes: data.remainingRetakes ?? prev.remainingRetakes,
          attemptsUsed: data.attemptsUsed ?? prev.attemptsUsed,
          hasPassed: data.hasPassed ?? prev.hasPassed
        }));
      }
    });

    // 2. Start Exam Attempt (API: POST /api/v1/quizzes/{id}/start)
    startQuiz(quizId).then((res) => {
      const payload = res?.data || res;
      const questionsList = payload?.questions || (Array.isArray(payload) ? payload : null);
      if (isMounted && questionsList && questionsList.length > 0) {
        setActiveAttemptId(payload.attemptId || payload.id);
        if (payload.remainingSeconds) {
          setTotalSecondsLeft(payload.remainingSeconds);
        } else if (payload.durationMinutes) {
          setTotalSecondsLeft(payload.durationMinutes * 60);
        }
        const mapped = questionsList.map((q, idx) => ({
          id: q.questionId || q.id,
          qNum: idx + 1,
          title: q.questionText || q.title || q.content,
          code: q.codeSnippet || q.code || null,
          options: (q.answers || q.options || []).map((ans, aIdx) => ({
            key: ['A', 'B', 'C', 'D', 'E'][aIdx] || String(aIdx + 1),
            text: ans.answerText || ans.text || ans.content,
            answerId: ans.answerId || ans.id
          })),
          points: q.points || 1.0,
          correct: null,
          explanation: null
        }));
        setServerQuestions(mapped);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [quizId, fetchQuiz, startQuiz]);

  // Load Attempt History when drawer opens
  useEffect(() => {
    if (!isHistoryDrawerOpen) return;
    let isMounted = true;
    setIsLoadingHistory(true);
    fetchAttemptsHistory(quizId)
      .then((data) => {
        if (isMounted && data?.attempts && Array.isArray(data.attempts)) {
          setAttemptsHistory(data.attempts);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingHistory(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isHistoryDrawerOpen, quizId, fetchAttemptsHistory]);

  // Countdown timer & auto-submit
  useEffect(() => {
    if (isSubmitted) return;
    const timer = setInterval(() => {
      setTotalSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isSubmitted]);

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = useMemo(() => {
    if (serverQuestions.length > 0 && serverQuestions[currentQuestionIdx - 1]) {
      const q = serverQuestions[currentQuestionIdx - 1];
      const review = reviewDetailsMap[q.id];
      return {
        title: q.title,
        code: q.code,
        options: q.options,
        correct: review?.correctAnswerKey || q.correct || 'A',
        explanation: review?.explanation || q.explanation || 'Đáp án và phân tích được xác thực bởi hệ thống khảo thí BrainZone LMS.'
      };
    }
    return getQuestionData(currentQuestionIdx);
  }, [currentQuestionIdx, serverQuestions, reviewDetailsMap]);

  const answeredCount = Object.keys(userAnswers).length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const flaggedCount = flaggedQuestions.size;

  const handleSelectOption = (key) => {
    if (isReviewMode) return;
    setUserAnswers((prev) => ({ ...prev, [currentQuestionIdx]: key }));
  };

  const handleToggleFlag = () => {
    setFlaggedQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestionIdx)) {
        next.delete(currentQuestionIdx);
      } else {
        next.add(currentQuestionIdx);
      }
      return next;
    });
  };

  const handleFinalSubmit = useCallback(async (isAuto = false) => {
    setIsSubmitConfirmOpen(false);
    setIsSubmitted(true);

    const timeSpentSec = (quizMeta.durationMinutes * 60) - totalSecondsLeft;
    const timeSpentFormatted = formatTimer(Math.max(1, timeSpentSec));

    // Fallback local scoring
    let localCorrect = 0;
    for (let i = 1; i <= totalQuestions; i++) {
      const q = serverQuestions.length > 0
        ? (serverQuestions[i - 1] || {})
        : getQuestionData(i);
      if (userAnswers[i] && userAnswers[i] === q.correct) {
        localCorrect++;
      }
    }
    const localAccuracy = Math.round((localCorrect / totalQuestions) * 100);
    const localPassed = localAccuracy >= Number(quizMeta.passingScorePercent || 80);

    try {
      // Format answers for backend SubmitQuizRequest
      let answersPayload = [];
      if (serverQuestions.length > 0) {
        answersPayload = serverQuestions.map((q, idx) => {
          const selectedKey = userAnswers[idx + 1];
          const matchedOpt = q.options?.find((o) => o.key === selectedKey);
          return {
            questionId: q.id,
            selectedAnswerIds: matchedOpt?.answerId ? [matchedOpt.answerId] : []
          };
        });
      } else {
        answersPayload = Object.entries(userAnswers).map(([k, val]) => ({
          questionId: String(k),
          selectedAnswerIds: [String(val)]
        }));
      }

      const attemptTargetId = activeAttemptId || quizId;
      const res = isAuto
        ? await autoSubmitQuiz(attemptTargetId, answersPayload)
        : await submitQuiz(attemptTargetId, answersPayload, timeSpentSec);

      if (res && (res.totalScore != null || res.score != null || res.scorePercent != null)) {
        const scoreVal = res.totalScore ?? res.score ?? localCorrect;
        const accuracyVal = res.scorePercent ?? localAccuracy;
        const isPassedVal = res.passed ?? localPassed;

        setVerdictStats({
          score: scoreVal,
          accuracy: accuracyVal,
          timeSpent: timeSpentFormatted,
          passed: isPassedVal
        });

        // Store review details if available
        if (res.reviewDetails && Array.isArray(res.reviewDetails)) {
          const revMap = {};
          res.reviewDetails.forEach((rev) => {
            const sq = serverQuestions.find((q) => q.id === rev.questionId);
            let correctKey = 'A';
            if (sq && rev.correctAnswerIds && rev.correctAnswerIds.length > 0) {
              const matched = sq.options.find((o) => rev.correctAnswerIds.includes(o.answerId));
              if (matched) correctKey = matched.key;
            }
            revMap[rev.questionId] = {
              isCorrect: rev.isCorrect,
              explanation: rev.explanation,
              correctAnswerKey: correctKey,
              correctAnswerIds: rev.correctAnswerIds
            };
          });
          setReviewDetailsMap(revMap);
        }
      } else {
        setVerdictStats({
          score: localCorrect,
          accuracy: localAccuracy,
          timeSpent: timeSpentFormatted,
          passed: localPassed
        });
      }
    } catch (err) {
      console.warn('[QuizRoom] submitQuiz fallback verdict:', err.message);
      setVerdictStats({
        score: localCorrect,
        accuracy: localAccuracy,
        timeSpent: timeSpentFormatted,
        passed: localPassed
      });
    }

    setIsVerdictModalOpen(true);
  }, [
    userAnswers,
    totalSecondsLeft,
    totalQuestions,
    serverQuestions,
    activeAttemptId,
    quizId,
    quizMeta,
    submitQuiz,
    autoSubmitQuiz
  ]);

  const handleRetakeExam = () => {
    setUserAnswers({});
    setFlaggedQuestions(new Set());
    setTotalSecondsLeft(quizMeta.durationMinutes * 60 || 25 * 60);
    setIsSubmitted(false);
    setIsReviewMode(false);
    setIsVerdictModalOpen(false);
    setCurrentQuestionIdx(1);

    // Re-trigger startQuiz for a fresh attempt
    startQuiz(quizId).then((res) => {
      if (res?.attemptId) {
        setActiveAttemptId(res.attemptId);
      }
    });

    if (typeof window.showToast === 'function') {
      window.showToast('Bắt đầu làm lại', 'Đã khởi tạo đề thi mới cho lượt làm bài của bạn.', 'info');
    }
  };

  const handleViewAttemptReview = async (attId) => {
    setIsHistoryDrawerOpen(false);
    setIsReviewMode(true);
    try {
      const detail = await fetchAttemptDetail(attId);
      if (detail && detail.reviewDetails) {
        const revMap = {};
        detail.reviewDetails.forEach((rev) => {
          const sq = serverQuestions.find((q) => q.id === rev.questionId);
          let correctKey = 'A';
          if (sq && rev.correctAnswerIds && rev.correctAnswerIds.length > 0) {
            const matched = sq.options.find((o) => rev.correctAnswerIds.includes(o.answerId));
            if (matched) correctKey = matched.key;
          }
          revMap[rev.questionId] = {
            isCorrect: rev.isCorrect,
            explanation: rev.explanation,
            correctAnswerKey: correctKey,
            correctAnswerIds: rev.correctAnswerIds
          };
        });
        setReviewDetailsMap(revMap);
      }
    } catch (err) {
      console.warn('[handleViewAttemptReview] fallback:', err.message);
    }
  };

  // Matrix Filtered Questions
  const matrixQuestions = useMemo(() => {
    const list = [];
    for (let i = 1; i <= totalQuestions; i++) {
      if (matrixFilter === 'unanswered' && userAnswers[i]) continue;
      if (matrixFilter === 'flagged' && !flaggedQuestions.has(i)) continue;
      list.push(i);
    }
    return list;
  }, [matrixFilter, userAnswers, flaggedQuestions, totalQuestions]);

  return (
    <div className="quizroompage-wrapper min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1] shadow-xs">
        <div className="wrap min-h-20 py-3 flex items-center justify-between gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <Link
              to="/learn-player"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#F8FAFC] hover:bg-slate-200 text-[#17171C] transition-colors cursor-pointer flex items-center justify-center shrink-0 border border-[#ECECF1] shadow-xs"
              title="Thoát bài thi"
            >
              <span className="material-symbols-outlined text-xl sm:text-2xl">arrow_back</span>
            </Link>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-red font-mono text-[11px] sm:text-xs px-2.5 py-0.5">BÀI THI CHÍNH THỨC</span>
                <span className="badge badge-navy font-mono text-[11px] sm:text-xs px-2.5 py-0.5">TIÊU CHUẨN ĐỖ: ≥ {quizMeta.passingScorePercent}%</span>
                <span className="badge badge-green font-mono text-[11px] sm:text-xs px-2.5 py-0.5 hidden sm:inline">LƯỢT LÀM {quizMeta.attemptsUsed}/{quizMeta.maxRetakes}</span>
              </div>
              <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-[#0E1424] truncate tracking-tight">
                {quizMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4 shrink-0">
            <div className="bg-[#FDECEB] border border-[#FBD8D6] px-4 sm:px-5 py-2.5 rounded-2xl flex items-center gap-2 sm:gap-2.5 shadow-xs">
              <span className="material-symbols-outlined text-lg sm:text-xl text-[#E5382E]">timer</span>
              <span className="text-xs font-semibold text-[#6E6E7A] hidden md:inline">Thời gian:</span>
              <span className="font-mono text-sm sm:text-base font-black text-[#E5382E] tracking-tight">
                {formatTimer(totalSecondsLeft)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryDrawerOpen(true)}
              className="tactile-btn px-3.5 sm:px-4 py-2.5 rounded-2xl border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-base sm:text-lg text-blue-600">history</span>
              <span className="hidden sm:inline">Lịch Sử</span>
            </button>

            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setIsSubmitConfirmOpen(true)}
                className="tactile-btn px-5 sm:px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all"
              >
                Nộp Bài Thi
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1640px] mx-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-10 w-full flex flex-col gap-6">
        {/* Review Mode Banner */}
        {isReviewMode && (
          <div className="p-4 sm:p-5 bg-blue-50 border border-blue-200 rounded-2xl text-xs sm:text-sm text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-blue-200 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-blue-600 text-2xl">fact_check</span>
              </div>
              <div>
                <div className="font-bold text-[#0E1424] text-xs sm:text-sm">Chế Độ Xem Lời Giải &amp; Phân Tích Đáp Án (Đã Nộp Bài)</div>
                <div className="text-[11px] sm:text-xs text-slate-600">Hiển thị đáp án đã chọn, đáp án chuẩn và phân tích của giảng viên.</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsVerdictModalOpen(true)}
                className="tactile-btn px-4 py-2.5 bg-white rounded-xl border border-blue-200 font-bold text-xs sm:text-sm text-blue-700 hover:bg-blue-100/60 cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-base">fact_check</span>
                <span>Xem Bảng Điểm</span>
              </button>
              <Link
                to="/student-dashboard"
                className="tactile-btn px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-base">dashboard</span>
                <span>Về Dashboard</span>
              </Link>
            </div>
          </div>
        )}

        <div className="w-full flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
          {/* Left Column: Question & Options (65%) */}
          <div className="w-full lg:w-2/3">
            <div className="bg-white rounded-3xl border border-[#ECECF1] p-7 sm:p-10 shadow-sm space-y-8">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <span className="font-mono text-xs sm:text-sm font-bold text-[#E5382E] bg-[#FDECEB] px-3.5 py-1.5 rounded-xl border border-[#FBD8D6]">
                  CÂU HỎI {String(currentQuestionIdx).padStart(2, '0')} / {totalQuestions}
                </span>

                {!isReviewMode && (
                  <label className="flex items-center gap-2 text-xs sm:text-sm text-[#6E6E7A] hover:text-[#17171C] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={flaggedQuestions.has(currentQuestionIdx)}
                      onChange={handleToggleFlag}
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                    <span className="font-semibold">Đánh dấu cắm cờ xem lại</span>
                  </label>
                )}
              </div>

              <div className="space-y-4">
                <h2 className="text-base sm:text-lg lg:text-xl font-bold text-[#0E1424] leading-relaxed">
                  {currentQ.title}
                </h2>

                {currentQ.code && (
                  <div className="p-4 sm:p-5 bg-[#0E1424] text-slate-200 rounded-2xl font-mono text-xs sm:text-sm leading-relaxed overflow-x-auto shadow-inner">
                    <pre className="font-mono">{currentQ.code}</pre>
                  </div>
                )}
              </div>

              {/* Options */}
              <div className="space-y-3.5 text-xs sm:text-sm font-medium">
                {currentQ.options.map((opt) => {
                  const isSelected = userAnswers[currentQuestionIdx] === opt.key;
                  const isCorrect = opt.key === currentQ.correct;

                  let optionClass = 'bg-[#F8FAFC] border-[#ECECF1] hover:border-slate-300 text-[#17171C]';

                  if (isReviewMode) {
                    if (isCorrect) {
                      optionClass = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-bold';
                    } else if (isSelected && !isCorrect) {
                      optionClass = 'bg-rose-50 border-2 border-rose-500 text-rose-950 line-through';
                    }
                  } else if (isSelected) {
                    optionClass = 'bg-[#FDECEB] border-2 border-[#E5382E] text-[#E5382E] font-bold shadow-xs';
                  }

                  return (
                    <div
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${optionClass}`}
                    >
                      <span className="w-8 h-8 rounded-xl font-mono font-bold flex items-center justify-center shrink-0 border border-current">
                        {opt.key}
                      </span>
                      <span className="flex-1 leading-relaxed">{opt.text}</span>
                      {isReviewMode && isCorrect && (
                        <span className="material-symbols-outlined text-emerald-600 text-xl">check_circle</span>
                      )}
                      {isReviewMode && isSelected && !isCorrect && (
                        <span className="material-symbols-outlined text-rose-500 text-xl">cancel</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Explanation in Review Mode */}
              {isReviewMode && (
                <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs sm:text-sm text-emerald-950 space-y-2.5 animate-pop-in">
                  <div className="font-bold text-sm sm:text-base flex items-center gap-2 text-emerald-800">
                    <span className="material-symbols-outlined text-lg sm:text-xl">lightbulb</span>
                    <span>Giải Thích Đáp Án Chi Tiết</span>
                  </div>
                  <p className="leading-relaxed text-[#3F3F49] text-xs sm:text-sm">
                    {currentQ.explanation}
                  </p>
                </div>
              )}

              {/* Question Navigation */}
              <div className="flex items-center justify-between pt-6 border-t border-[#ECECF1] gap-4">
                <button
                  type="button"
                  disabled={currentQuestionIdx === 1}
                  onClick={() => setCurrentQuestionIdx(prev => Math.max(1, prev - 1))}
                  className="tactile-btn px-5 py-2.5 rounded-2xl border border-[#ECECF1] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 text-xs sm:text-sm font-bold text-[#17171C] flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span className="material-symbols-outlined text-base sm:text-lg">arrow_back</span>
                  <span>Câu Trước</span>
                </button>
                <button
                  type="button"
                  disabled={currentQuestionIdx === totalQuestions}
                  onClick={() => setCurrentQuestionIdx(prev => Math.min(totalQuestions, prev + 1))}
                  className="tactile-btn px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] disabled:opacity-40 text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Câu Kế Tiếp</span>
                  <span className="material-symbols-outlined text-base sm:text-lg">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Question Jump Matrix & Filter (35%) */}
          <div className="w-full lg:w-1/3 lg:sticky lg:top-24 self-start">
            <div className="bg-white rounded-3xl border border-[#ECECF1] p-6 sm:p-7 shadow-sm space-y-5 max-h-[calc(100vh-7.5rem)] overflow-y-auto custom-scrollbar">
              <div className="bg-[#FDECEB] border border-[#FBD8D6] p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-xl sm:text-2xl">timer</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0E1424]">Thời Gian Còn Lại</div>
                    <div className="text-[11px] text-[#6E6E7A]">Tự động nộp khi hết giờ</div>
                  </div>
                </div>
                <span className="font-mono text-xl sm:text-2xl font-black text-[#E5382E] tracking-tight">
                  {formatTimer(totalSecondsLeft)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-[#0E1424]">
                  Ma Trận Câu Hỏi ({totalQuestions} Câu)
                </h3>
                <span className="font-mono text-[11px] sm:text-xs text-[#E5382E] font-bold px-2.5 py-1 bg-[#FDECEB] rounded-lg">
                  {answeredCount} / {totalQuestions} ĐÃ LÀM
                </span>
              </div>

              {/* Filter pills */}
              <div className="flex items-center gap-2 pt-1 overflow-x-auto text-xs">
                <button
                  type="button"
                  onClick={() => setMatrixFilter('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-colors ${
                    matrixFilter === 'all' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Tất cả ({totalQuestions})
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('unanswered')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                    matrixFilter === 'unanswered' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Chưa làm ({unansweredCount})
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixFilter('flagged')}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors ${
                    matrixFilter === 'flagged' ? 'bg-[#E5382E] text-white shadow-xs' : 'bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1]'
                  }`}
                >
                  Cắm cờ ({flaggedCount})
                </button>
              </div>

              {/* Jump Buttons Grid */}
              <div className="grid grid-cols-5 gap-2.5 pt-2">
                {matrixQuestions.map((qNum) => {
                  const isCurrent = currentQuestionIdx === qNum;
                  const isAnswered = Boolean(userAnswers[qNum]);
                  const isFlagged = flaggedQuestions.has(qNum);
                  const isCorrect = isReviewMode && (userAnswers[qNum] === getQuestionData(qNum).correct);

                  let btnClass = 'bg-[#F8FAFC] border-[#ECECF1] text-[#6E6E7A] hover:bg-slate-100';

                  if (isReviewMode) {
                    btnClass = isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white';
                  } else if (isCurrent) {
                    btnClass = 'bg-[#FDECEB] border-2 border-[#E5382E] text-[#E5382E] font-bold';
                  } else if (isFlagged) {
                    btnClass = 'bg-amber-400 text-white font-bold';
                  } else if (isAnswered) {
                    btnClass = 'bg-[#E5382E] text-white font-bold';
                  }

                  return (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => setCurrentQuestionIdx(qNum)}
                      className={`h-11 rounded-xl font-mono text-xs font-bold border transition-all cursor-pointer flex items-center justify-center ${btnClass}`}
                    >
                      {String(qNum).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* Submit Button in Matrix Panel */}
              {!isSubmitted && (
                <div className="pt-3 border-t border-[#ECECF1]">
                  <button
                    type="button"
                    onClick={() => setIsSubmitConfirmOpen(true)}
                    className="tactile-btn w-full py-3.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all"
                  >
                    Nộp Bài Khảo Thí
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ================= MODAL: SUBMIT CONFIRMATION ================= */}
      {isSubmitConfirmOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-lg p-7 sm:p-9 space-y-6 animate-pop-in text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center mx-auto shadow-xs">
              <span className="material-symbols-outlined text-3xl">send</span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-extrabold text-[#0E1424]">Xác Nhận Nộp Bài Thi Sát Hạch?</h3>
              <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
                Sau khi nộp bài, hệ thống sẽ chấm điểm tự động và khóa bài làm. Bạn có thể xem lại lời giải chi tiết ngay sau đó.
              </p>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 font-mono text-xs">
              <div>
                <div className="text-[11px] text-[#6E6E7A]">ĐÃ TRẢ LỜI</div>
                <div className="text-base font-bold text-[#E5382E] mt-0.5">{answeredCount} Câu</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">CHƯA LÀM</div>
                <div className="text-base font-bold text-[#0E1424] mt-0.5">{unansweredCount} Câu</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A]">CẮM CỜ</div>
                <div className="text-base font-bold text-amber-600 mt-0.5">{flaggedCount} Câu</div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSubmitConfirmOpen(false)}
                className="flex-1 py-3 rounded-2xl border border-[#ECECF1] text-xs sm:text-sm font-bold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer"
              >
                Quay Lại Làm Tiếp
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="tactile-btn flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer"
              >
                Xác Nhận Nộp Bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: INSTANT GRADING VERDICT ================= */}
      {isVerdictModalOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border-2 border-emerald-400 shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-5 animate-pop-in text-center relative">
            <button
              type="button"
              onClick={() => setIsVerdictModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-4xl">verified</span>
            </div>

            <div className="space-y-1.5">
              <span className="badge badge-green font-mono text-[11px] px-3 py-0.5">
                KẾT QUẢ: {verdictStats.passed ? 'ĐẠT YÊU CẦU (PASS ≥ 80%)' : 'CHƯA ĐẠT (FAIL < 80%)'}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">
                {verdictStats.passed ? 'Chúc Mừng Bạn Đã Vượt Qua Kỳ Thi!' : 'Rất Tiếc, Bạn Chưa Đạt Chuẩn!'}
              </h2>
              <p className="text-xs sm:text-sm text-[#6E6E7A] leading-relaxed">
                Hệ thống đã chấm điểm tự động tức thì theo tiêu chuẩn khảo thí BrainZone LMS.
              </p>
            </div>

            <div className="p-5 bg-[#F8FAFC] rounded-2xl border border-[#ECECF1] grid grid-cols-3 gap-3 font-mono">
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">ĐIỂM SỐ</div>
                <div className="text-xl sm:text-2xl font-black text-[#E5382E] mt-1.5">
                  {verdictStats.score} / {totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">TỶ LỆ ĐÚNG</div>
                <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1.5">
                  {verdictStats.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6E7A] font-sans font-semibold uppercase">THỜI GIAN</div>
                <div className="text-xl sm:text-2xl font-black text-[#0E1424] mt-1.5">
                  {verdictStats.timeSpent}
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200 text-xs text-amber-950 font-medium text-left leading-relaxed">
              💡 <strong>Điểm số cao nhất được lưu:</strong> {verdictStats.score}/{totalQuestions} ({verdictStats.accuracy}%) • Số lượt làm lại còn lại: {quizMeta.remainingRetakes} lượt.
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleRetakeExam}
                className="w-full sm:flex-1 py-3 rounded-2xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-[#0E1424] cursor-pointer"
              >
                Làm Lại Bài Thi
              </button>
              <Link
                to="/certificate-verify?cert=LMS-CERT-2026-8821"
                className="tactile-btn w-full sm:flex-1 py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">workspace_premium</span>
                <span>Nhận Chứng Chỉ</span>
              </Link>
            </div>

            <div className="pt-2 border-t border-[#ECECF1]/70">
              <button
                type="button"
                onClick={() => {
                  setIsVerdictModalOpen(false);
                  setIsReviewMode(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#E5382E] hover:underline cursor-pointer"
              >
                <span>Xem chi tiết đáp án &amp; lời giải</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DRAWER: ATTEMPT HISTORY ================= */}
      {isHistoryDrawerOpen && (
        <div className="fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-2xl w-full max-w-4xl p-8 sm:p-10 space-y-6 animate-pop-in max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-start justify-between pb-5 border-b border-[#ECECF1]">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] text-[#0E1424] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">history</span>
                </div>
                <div>
                  <h2 className="font-extrabold text-lg sm:text-xl text-[#0E1424]">Lịch Sử Các Lần Làm Bài</h2>
                  <p className="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">Kết quả công nhận theo lần điểm cao nhất • Chuẩn đạt ≥ 80%</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-xl cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl sm:text-2xl">close</span>
              </button>
            </div>

            <div className="space-y-4">
              {isLoadingHistory ? (
                <div className="py-8 text-center text-xs text-[#6E6E7A] flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined animate-spin text-lg text-[#E5382E]">progress_activity</span>
                  <span>Đang tải lịch sử các lần thi...</span>
                </div>
              ) : attemptsHistory.length > 0 ? (
                attemptsHistory.map((att, idx) => {
                  const isPassed = att.passed ?? (att.scorePercent >= (quizMeta.passingScorePercent || 80));
                  return (
                    <div
                      key={att.attemptId || idx}
                      className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${
                        isPassed ? 'border-emerald-200 bg-emerald-50/20' : 'border-[#ECECF1] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-base text-[#0E1424]">
                          Lần làm bài {String(att.attemptNumber || idx + 1).padStart(2, '0')}{' '}
                          {isPassed ? '(Đạt yêu cầu)' : '(Chưa đạt)'}
                        </div>
                        <span className="text-xs font-mono text-slate-500">
                          {att.submittedAt ? new Date(att.submittedAt).toLocaleString('vi-VN') : 'Gần đây'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className={`font-mono text-2xl font-black ${isPassed ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {att.totalScore ?? att.score ?? 0} / {att.maxScore ?? totalQuestions} ({att.scorePercent ?? 0}%)
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewAttemptReview(att.attemptId)}
                          className="tactile-btn px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer"
                        >
                          Xem Lời Giải
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-base text-[#0E1424]">Lần làm bài 02 (Điểm cao nhất • Đạt)</div>
                      <span className="text-xs font-mono text-slate-500">18/09/2026 • 20:30</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-2xl font-black text-emerald-700">18 / 20 (90%)</div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsHistoryDrawerOpen(false);
                          setIsReviewMode(true);
                        }}
                        className="tactile-btn px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs cursor-pointer"
                      >
                        Xem Lời Giải
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#ECECF1] bg-white p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-base text-[#0E1424]">Lần làm bài 01 (Chưa đạt)</div>
                      <span className="text-xs font-mono text-slate-500">14/09/2026 • 14:15</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-2xl font-black text-rose-600">13 / 20 (65%)</div>
                      <span className="text-xs text-[#6E6E7A]">24 phút 10 giây</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-[#ECECF1]">
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-[#0E1424] text-white font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
