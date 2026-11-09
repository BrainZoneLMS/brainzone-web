
    let currentQuestionIdx = 3; // 1-indexed
    let totalQuestions = 20;
    let isSubmitted = false;
    let isReviewMode = false;
    let currentMatrixFilter = 'all';
    let remainingAttempts = 1;
    let highestScore = 18;

    // Timer variables
    let totalSecondsLeft = 24 * 60 + 35; // 24:35 initial
    let timerInterval = null;

    // Sample question answers map: questionNum -> option ('A'|'B'|'C'|'D')
    // 18 correct, 2 wrong (e.g., Q9 and Q16 are wrong/empty)
    let userAnswers = {
      1: 'A',
      2: 'C',
      3: 'B',
      4: 'A',
      5: 'B',
      6: 'D',
      7: 'A',
      8: 'C',
      9: 'A', // Wrong (correct is C)
      10: 'B',
      11: 'A',
      12: 'D',
      13: 'B',
      14: 'C',
      15: 'B',
      16: 'D', // Wrong (correct is A)
      17: 'A',
      18: 'C',
      19: 'B',
      20: 'A'
    };

    let flaggedQuestions = new Set([4]);

    const questionsData = {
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
        explanation: '<strong>Đáp án chính xác: A.</strong> Database-per-Service bảo đảm tính tự chủ (loose coupling & high cohesion) của từng microservice, không bị phụ thuộc vào schema của service khác, giúp việc triển khai và mở rộng không bị nghẽn.'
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
        explanation: '<strong>Đáp án chính xác: C.</strong> Circuit Breaker theo dõi tỷ lệ lỗi của các remote call; khi vượt ngưỡng nó sẽ chuyển sang trạng thái OPEN để chặn các request tiếp theo, tránh gây hiệu ứng sụp đổ dây chuyền (cascading failure).'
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
        explanation: '<strong>Đáp án chính xác: B.</strong> Trong kiến trúc phân tán microservices, do cơ sở dữ liệu bị phân tách, chúng ta không thể sử dụng giao dịch phân tán 2PC truyền thống vì gây nghẽn và giữ lock kéo dài. Orchestrator phải gửi các Compensating Transaction ngược chiều theo thứ tự đảo ngược để đưa hệ thống về trạng thái nhất quán cuối cùng (Eventual Consistency).'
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
        explanation: '<strong>Đáp án chính xác: A.</strong> Transactional Outbox ghi nhận sự kiện vào cùng một Local Database Transaction với entity nghiệp vụ, sau đó background worker hoặc CDC (Change Data Capture) sẽ đẩy tin nhắn lên Broker, bảo đảm tính At-Least-Once Delivery.'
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
        explanation: '<strong>Đáp án chính xác: C.</strong> TTL Jitter ngăn chặn việc hàng loạt key cùng hết hạn tại một thời điểm, và Mutex Lock (Redlock) bảo đảm chỉ một worker duy nhất được phép query database để làm mới cache khi key hết hạn, bảo vệ Database không bị quá tải.'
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
        explanation: '<strong>Đáp án chính xác: A.</strong> Manual Ack chỉ xác nhận với broker sau khi tác vụ hoàn tất trọn vẹn. Nếu consumer bị crash trước khi ack, tin nhắn sẽ tự động được re-queue hoặc chuyển vào DLQ theo chính sách xử lý lỗi.'
      }
    };

    function initQuiz() {
      renderQuestion(currentQuestionIdx);
      renderMatrix();
      startTimer();
    }

    // ================= TIMER LOGIC =================
    function formatTime(seconds) {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function updateTimerDisplays() {
      const timeStr = formatTime(totalSecondsLeft);
      const headerTimer = document.getElementById('countdownTimer');
      const matrixTimer = document.getElementById('matrixCountdownTimer');
      const modalTimer = document.getElementById('modalRemainingTimer');

      if (headerTimer && !isSubmitted) headerTimer.innerText = timeStr;
      if (matrixTimer && !isSubmitted) matrixTimer.innerText = timeStr;
      if (modalTimer && !isSubmitted) modalTimer.innerText = timeStr;
    }

    function startTimer() {
      if (timerInterval) clearInterval(timerInterval);
      updateTimerDisplays();
      timerInterval = setInterval(() => {
        if (totalSecondsLeft > 0 && !isSubmitted) {
          totalSecondsLeft--;
          updateTimerDisplays();
        } else if (totalSecondsLeft <= 0 && !isSubmitted) {
          clearInterval(timerInterval);
          autoSubmitOnTimeUp();
        }
      }, 1000);
    }

    function autoSubmitOnTimeUp() {
      totalSecondsLeft = 0;
      updateTimerDisplays();
      showToast('Hết giờ làm bài', 'Thời gian làm bài đã kết thúc (00:00). Hệ thống tự động thu bài và chấm điểm ngay lập tức.', 'error');
      setTimeout(() => {
        executeFinalSubmit();
      }, 1000);
    }

    // ================= QUESTION RENDERING =================
    function getQuestion(qNum) {
      if (questionsData[qNum]) {
        return questionsData[qNum];
      }
      // Generic question generator for smooth review experience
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
        explanation: `<strong>Đáp án chính xác: A.</strong> Cơ chế Circuit Breaker và Retry có Backoff giúp hệ thống đối phó linh hoạt với các lỗi tạm thời (transient faults) của mạng và bảo vệ dịch vụ khỏi hiện tượng quá tải sụp đổ dây chuyền.`
      };
    }

    function renderQuestion(qNum) {
      currentQuestionIdx = qNum;
      document.getElementById('questionBadge').innerText = `CÂU HỎI ${String(qNum).padStart(2, '0')} / ${totalQuestions}`;
      document.getElementById('markReviewCheck').checked = flaggedQuestions.has(qNum);

      const q = getQuestion(qNum);
      document.getElementById('questionTitle').innerText = q.title;

      // Code snippet box
      const codeBox = document.getElementById('questionCodeBox');
      if (codeBox) {
        if (q.code) {
          codeBox.classList.remove('hidden');
          codeBox.innerHTML = q.code.replace(/\n/g, '<br/>').replace(/ /g, '&nbsp;');
        } else {
          codeBox.classList.add('hidden');
        }
      }

      const container = document.getElementById('answerOptionsContainer');
      const selected = userAnswers[qNum];

      container.innerHTML = q.options.map(opt => {
        const isChecked = selected === opt.key;
        let borderClass = isChecked ? 'border-[#E5382E] bg-white ring-2 ring-[#E5382E]/20 shadow-xs' : 'border-[#ECECF1] bg-[#F8FAFC]';
        
        // Review mode styling ONLY when submitted and review mode active
        if (isSubmitted && isReviewMode) {
          if (opt.key === q.correct) {
            borderClass = 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/30';
          } else if (isChecked && opt.key !== q.correct) {
            borderClass = 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/30';
          } else {
            borderClass = 'border-[#ECECF1] bg-slate-50 opacity-80';
          }
        }

        return `
          <label class="answer-option p-4 sm:p-5 rounded-2xl border ${borderClass} hover:border-[#E5382E] transition-all flex items-start gap-3.5 sm:gap-4 ${isSubmitted ? 'cursor-default' : 'cursor-pointer'}">
            <input type="radio" name="quizOption" value="${opt.key}" ${isChecked ? 'checked' : ''} onchange="selectOption(${qNum}, '${opt.key}')" ${isSubmitted ? 'disabled' : ''} class="w-4 h-4 sm:w-5 sm:h-5 mt-0.5 text-[#E5382E] focus:ring-[#E5382E] ${isSubmitted ? 'cursor-default' : 'cursor-pointer'} shrink-0" />
            <div class="space-y-1 flex-1">
              <span class="font-extrabold text-sm sm:text-base text-[#0E1424] mr-1.5">${opt.key}.</span>
              <span class="text-xs sm:text-sm leading-relaxed text-[#3F3F49]">${opt.text}</span>
            </div>
            ${isSubmitted && isReviewMode && opt.key === q.correct ? '<span class="badge badge-green font-mono text-[11px] sm:text-xs px-2.5 py-0.5 shrink-0 font-bold">ĐÁP ÁN ĐÚNG</span>' : ''}
            ${isSubmitted && isReviewMode && isChecked && opt.key !== q.correct ? '<span class="badge badge-red font-mono text-[11px] sm:text-xs px-2.5 py-0.5 shrink-0 font-bold">BẠN ĐÃ CHỌN SAI</span>' : ''}
          </label>
        `;
      }).join('');

      // Show explanation ONLY when submitted and in review mode
      const expBox = document.getElementById('explanationContainer');
      const expText = document.getElementById('explanationText');
      if (isSubmitted && isReviewMode) {
        if (expText && q.explanation) {
          expText.innerHTML = q.explanation;
        }
        expBox.classList.remove('hidden');
      } else {
        expBox.classList.add('hidden');
      }

      renderMatrix();
    }

    function selectOption(qNum, opt) {
      if (isSubmitted) return;
      userAnswers[qNum] = opt;
      renderMatrix();
      showToast('Ghi nhận đáp án', `Đã lưu đáp án ${opt} cho câu hỏi số ${qNum}`, 'success');
    }

    function toggleReviewFlag() {
      if (isSubmitted) return;
      const isChecked = document.getElementById('markReviewCheck').checked;
      if (isChecked) {
        flaggedQuestions.add(currentQuestionIdx);
        showToast('Cắm cờ câu hỏi', `Đã gắn cờ xem lại cho câu hỏi số ${currentQuestionIdx}`, 'warning');
      } else {
        flaggedQuestions.delete(currentQuestionIdx);
        showToast('Bỏ cờ câu hỏi', `Đã gỡ cờ cho câu hỏi số ${currentQuestionIdx}`, 'info');
      }
      renderMatrix();
    }

    function jumpToQuestion(num) {
      renderQuestion(num);
    }

    function prevQuestion() {
      if (currentQuestionIdx > 1) {
        renderQuestion(currentQuestionIdx - 1);
      }
    }

    function nextQuestion() {
      if (currentQuestionIdx < totalQuestions) {
        renderQuestion(currentQuestionIdx + 1);
      }
    }

    // ================= MATRIX GRID LOGIC =================
    function renderMatrix() {
      const grid = document.getElementById('questionMatrixGrid');
      const answeredCount = Object.keys(userAnswers).length;
      const progressCount = document.getElementById('matrixProgressCount');
      if (progressCount) {
        if (isSubmitted) {
          progressCount.className = 'font-mono text-[11px] sm:text-xs text-emerald-700 font-bold px-2.5 py-1 bg-emerald-100 rounded-lg';
          progressCount.innerText = 'ĐÃ NỘP (18/20 ĐẠT)';
        } else {
          progressCount.className = 'font-mono text-[11px] sm:text-xs text-[#E5382E] font-bold px-2.5 py-1 bg-[#FDECEB] rounded-lg';
          progressCount.innerText = `${answeredCount} / ${totalQuestions} ĐÃ LÀM`;
        }
      }

      let html = '';
      for (let i = 1; i <= totalQuestions; i++) {
        const isCurrent = i === currentQuestionIdx;
        const isAnswered = !!userAnswers[i];
        const isFlagged = flaggedQuestions.has(i);

        // Filter matrix (only applies while taking exam)
        if (!isSubmitted) {
          if (currentMatrixFilter === 'unanswered' && isAnswered) continue;
          if (currentMatrixFilter === 'flagged' && !isFlagged) continue;
        }

        let btnClass = 'h-10 sm:h-11 rounded-xl font-mono text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center relative ';

        if (isSubmitted && isReviewMode) {
          // In review mode: show correct / incorrect answers
          const q = getQuestion(i);
          const isCorrect = userAnswers[i] === q.correct;
          if (isCurrent) {
            btnClass += isCorrect 
              ? 'border-2 border-emerald-700 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500/40 shadow-sm' 
              : 'border-2 border-rose-700 bg-rose-100 text-rose-900 ring-2 ring-rose-500/40 shadow-sm';
          } else if (isCorrect) {
            btnClass += 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-2xs';
          } else {
            btnClass += 'bg-rose-500 text-white hover:bg-rose-600 shadow-2xs';
          }
        } else {
          // Taking exam mode:
          if (isCurrent) {
            btnClass += 'border-2 border-[#E5382E] bg-[#FDECEB] text-[#E5382E] shadow-sm';
          } else if (isFlagged) {
            btnClass += 'bg-amber-400 text-white hover:bg-amber-500';
          } else if (isAnswered) {
            btnClass += 'bg-[#E5382E] text-white hover:bg-[#CC2E25]';
          } else {
            btnClass += 'bg-[#F8FAFC] border border-[#ECECF1] text-[#6E6E7A] hover:bg-slate-100';
          }
        }

        html += `
          <button onclick="jumpToQuestion(${i})" class="${btnClass}">
            ${String(i).padStart(2, '0')}
            ${!isSubmitted && isFlagged && !isCurrent ? '<span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-white"></span>' : ''}
          </button>
        `;
      }

      grid.innerHTML = html;
    }

    function setMatrixFilter(filter) {
      if (isSubmitted) return;
      currentMatrixFilter = filter;
      document.querySelectorAll('.matrix-filter-pill').forEach(btn => {
        if (btn.getAttribute('data-mfilter') === filter) {
          btn.className = 'matrix-filter-pill px-3 py-1.5 rounded-xl font-bold bg-[#E5382E] text-white cursor-pointer shadow-xs';
        } else {
          btn.className = 'matrix-filter-pill px-3 py-1.5 rounded-xl font-semibold bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer';
        }
      });
      renderMatrix();
    }

    // ================= SUBMIT FLOW =================
    function openSubmitConfirmModal() {
      if (isSubmitted) {
        openVerdictModalAgain();
        return;
      }
      const answered = Object.keys(userAnswers).length;
      const left = totalQuestions - answered;
      const summaryText = document.getElementById('submitConfirmSummaryText');

      if (left > 0) {
        summaryText.innerHTML = `Bạn đã hoàn thành <strong class="text-[#0E1424]">${answered} / ${totalQuestions} câu</strong>. Vẫn còn <strong class="text-[#E5382E]">${left} câu chưa trả lời</strong> (các câu bỏ trống sẽ được tính là câu sai). Bạn có chắc chắn muốn nộp bài?`;
      } else {
        summaryText.innerHTML = `Bạn đã hoàn thành đầy đủ <strong class="text-emerald-600">${answered} / ${totalQuestions} câu hỏi</strong>. Bạn có chắc chắn muốn nộp bài để hệ thống tiến hành chấm điểm tự động tức thì?`;
      }

      openModal('submitConfirmModal');
    }

    function executeFinalSubmit() {
      closeModal('submitConfirmModal');
      isSubmitted = true;
      if (timerInterval) clearInterval(timerInterval);

      // Calculate time spent
      const timeSpentSec = Math.max(1, (25 * 60) - totalSecondsLeft);
      const timeSpentStr = formatTime(timeSpentSec);
      const verdictTimeSpent = document.getElementById('verdictTimeSpent');
      if (verdictTimeSpent) verdictTimeSpent.innerText = timeSpentStr;

      // Update header timer HUD
      const headerTimer = document.getElementById('countdownTimer');
      if (headerTimer) {
        headerTimer.innerText = 'ĐÃ NỘP';
      }

      // Update Question Matrix Countdown HUD to completed state
      const matrixTimerBox = document.getElementById('matrixTimerBox');
      const matrixTimerIconWrap = document.getElementById('matrixTimerIconWrap');
      const matrixTimerIcon = document.getElementById('matrixTimerIcon');
      const matrixTimerTitle = document.getElementById('matrixTimerTitle');
      const matrixTimerSub = document.getElementById('matrixTimerSub');
      const matrixCountdown = document.getElementById('matrixCountdownTimer');

      if (matrixTimerBox) {
        matrixTimerBox.className = 'bg-emerald-50 border border-emerald-200 p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-xs transition-all';
      }
      if (matrixTimerIconWrap) {
        matrixTimerIconWrap.className = 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden';
        matrixTimerIconWrap.innerHTML = '<img src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-completed.png" alt="Hoàn thành" class="w-8 h-8 sm:w-9 sm:h-9 object-contain select-none" />';
      }
      if (matrixTimerTitle) {
        matrixTimerTitle.innerText = 'Bài Thi Đã Nộp';
      }
      if (matrixTimerSub) {
        matrixTimerSub.innerText = `Thời gian làm: ${timeSpentStr}`;
      }
      if (matrixCountdown) {
        matrixCountdown.className = 'font-mono text-lg sm:text-xl font-black text-emerald-700 tracking-tight';
        matrixCountdown.innerText = '18/20 ĐẠT';
      }

      // Update Header Submit Button to View Score
      const btnHeaderSubmit = document.getElementById('btnHeaderSubmit');
      if (btnHeaderSubmit) {
        btnHeaderSubmit.className = 'tactile-btn px-5 sm:px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-1.5';
        btnHeaderSubmit.innerHTML = `
          <span class="material-symbols-outlined text-lg sm:text-xl">fact_check</span>
          <span>Xem Điểm Số (18/20)</span>
        `;
        btnHeaderSubmit.setAttribute('onclick', 'openVerdictModalAgain()');
      }

      // Hide Matrix Submit Button and Show Review Link with arrow at the bottom
      const btnMatrixSubmit = document.getElementById('btnMatrixSubmit');
      if (btnMatrixSubmit) {
        btnMatrixSubmit.classList.add('hidden');
      }
      const matrixReviewLinkWrap = document.getElementById('matrixReviewLinkWrap');
      if (matrixReviewLinkWrap) {
        matrixReviewLinkWrap.classList.remove('hidden');
      }

      // Switch Matrix Legends
      const legendTaking = document.getElementById('matrixLegendTaking');
      const legendReview = document.getElementById('matrixLegendReview');
      if (legendTaking) legendTaking.classList.add('hidden');
      if (legendReview) legendReview.classList.remove('hidden');

      // Hide matrix filter bar in review mode
      const filterBar = document.getElementById('matrixFilterBar');
      if (filterBar) filterBar.classList.add('hidden');

      // Display verdict modal
      simulateVerdict(true);
      showToast('Đã nộp bài thành công', 'Hệ thống đã tự động chấm điểm tức thì theo tiêu chuẩn BR-QUIZ-02!', 'success');
      
      // Update UI question to locked state
      renderQuestion(currentQuestionIdx);
    }

    // ================= VERDICT AND REVIEW HANDLERS =================
    function simulateVerdict(isPass) {
      const modal = document.getElementById('verdictModal');
      const card = document.getElementById('verdictCardBorder');
      const iconWrap = document.getElementById('verdictIconContainer');
      const icon = document.getElementById('verdictIcon');
      const badge = document.getElementById('verdictBadge');
      const title = document.getElementById('verdictTitle');
      const desc = document.getElementById('verdictDesc');
      const score = document.getElementById('verdictScore');
      const acc = document.getElementById('verdictAccuracy');
      const btnCert = document.getElementById('btnGetCertAction');

      const stickerWrap = document.getElementById('verdictStickerContainer');

      if (isPass) {
        if (stickerWrap) stickerWrap.classList.remove('hidden');
        if (iconWrap) iconWrap.classList.add('hidden');
        card.className = 'bg-white rounded-3xl border-2 border-emerald-400 shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-5 animate-pop-in text-center relative';
        badge.className = 'badge badge-green font-mono text-[11px] sm:text-xs px-3 py-0.5';
        badge.innerText = 'KẾT QUẢ: ĐẠT YÊU CẦU (PASS ≥ 80%)';
        title.innerText = 'Chúc Mừng Bạn Đã Vượt Qua Bài Thi!';
        desc.innerText = 'Hệ thống đã cập nhật tiến độ hoàn thành khóa học và phát hành Giấy chứng nhận số Ed25519.';
        score.innerText = '18 / 20';
        acc.innerText = '90%';
        btnCert.classList.remove('hidden');
      } else {
        if (stickerWrap) stickerWrap.classList.add('hidden');
        if (iconWrap) iconWrap.classList.remove('hidden');
        card.className = 'bg-white rounded-3xl border-2 border-rose-300 shadow-2xl w-full max-w-xl p-7 sm:p-9 space-y-5 animate-pop-in text-center relative';
        iconWrap.className = 'w-18 h-18 rounded-full bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto border border-rose-200 shadow-xs';
        icon.innerText = 'cancel';
        badge.className = 'badge badge-red font-mono text-[11px] sm:text-xs px-3 py-0.5';
        badge.innerText = 'KẾT QUẢ: CHƯA ĐẠT (FAIL < 80%)';
        title.innerText = 'Rất Tiếc, Bạn Chưa Đạt Điểm Chuẩn';
        desc.innerText = 'Bài thi đạt 60% (dưới ngưỡng 80%). Bạn có thể xem giải thích chi tiết và làm lại bài thi để cải thiện điểm số.';
        score.innerText = '12 / 20';
        acc.innerText = '60%';
        btnCert.classList.add('hidden');
      }

      openModal('verdictModal');
    }

    function openVerdictModalAgain() {
      openModal('verdictModal');
    }

    function toggleReviewMode(forceState) {
      if (!isSubmitted) {
        showToast('Chưa nộp bài', 'Bạn cần nộp bài thi trước khi xem lời giải chi tiết.', 'warning');
        return;
      }

      if (typeof forceState === 'boolean') {
        isReviewMode = forceState;
      } else {
        isReviewMode = !isReviewMode;
      }

      const banner = document.getElementById('reviewModeBanner');
      if (isReviewMode) {
        if (banner) banner.classList.remove('hidden');
        showToast('Chế độ xem lời giải', 'Đang hiển thị giải thích chi tiết từng câu hỏi của giảng viên.', 'info');
      } else {
        if (banner) banner.classList.add('hidden');
      }

      renderQuestion(currentQuestionIdx);
      renderMatrix();
    }

    function retakeExam() {
      closeModal('verdictModal');
      if (remainingAttempts <= 0) {
        showToast('Hết lượt làm lại', 'Bạn đã sử dụng hết số lượt làm lại bài kiểm tra này (UC-STU-08 TH2).', 'warning');
        return;
      }

      remainingAttempts--;
      document.getElementById('headerAttemptBadge').innerText = 'LƯỢT LÀM 3/3';
      document.getElementById('retakesLeftText').innerText = '0 lượt';
      
      // Reset exam submission state
      isSubmitted = false;
      isReviewMode = false;
      totalSecondsLeft = 25 * 60; // 25:00
      startTimer();

      // Reset Matrix Timer Box
      const matrixTimerBox = document.getElementById('matrixTimerBox');
      const matrixTimerIconWrap = document.getElementById('matrixTimerIconWrap');
      const matrixTimerIcon = document.getElementById('matrixTimerIcon');
      const matrixTimerTitle = document.getElementById('matrixTimerTitle');
      const matrixTimerSub = document.getElementById('matrixTimerSub');
      const matrixCountdown = document.getElementById('matrixCountdownTimer');

      if (matrixTimerBox) {
        matrixTimerBox.className = 'bg-[#FDECEB] border border-[#FBD8D6] p-4 sm:p-5 rounded-2xl flex items-center justify-between shadow-xs transition-all';
      }
      if (matrixTimerIconWrap) {
        matrixTimerIconWrap.className = 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E5382E] text-white flex items-center justify-center shrink-0 shadow-xs';
        matrixTimerIconWrap.innerHTML = '<span id="matrixTimerIcon" class="material-symbols-outlined text-xl sm:text-2xl animate-pulse">timer</span>';
      }
      if (matrixTimerTitle) {
        matrixTimerTitle.innerText = 'Thời Gian Còn Lại';
      }
      if (matrixTimerSub) {
        matrixTimerSub.innerText = 'Tự động nộp khi hết giờ';
      }
      if (matrixCountdown) {
        matrixCountdown.className = 'font-mono text-xl sm:text-2xl font-black text-[#E5382E] tracking-tight';
      }

      // Reset Header Submit Button
      const btnHeaderSubmit = document.getElementById('btnHeaderSubmit');
      if (btnHeaderSubmit) {
        btnHeaderSubmit.className = 'tactile-btn px-5 sm:px-6 py-2.5 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all';
        btnHeaderSubmit.innerText = 'Nộp Bài Thi';
        btnHeaderSubmit.setAttribute('onclick', 'openSubmitConfirmModal()');
      }

      // Reset Matrix Submit Button and Hide Review Link
      const btnMatrixSubmit = document.getElementById('btnMatrixSubmit');
      if (btnMatrixSubmit) {
        btnMatrixSubmit.classList.remove('hidden');
        btnMatrixSubmit.className = 'tactile-btn w-full py-3 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md cursor-pointer transition-all';
        btnMatrixSubmit.innerText = 'Nộp Bài';
        btnMatrixSubmit.setAttribute('onclick', 'openSubmitConfirmModal()');
      }
      const matrixReviewLinkWrap = document.getElementById('matrixReviewLinkWrap');
      if (matrixReviewLinkWrap) {
        matrixReviewLinkWrap.classList.add('hidden');
      }

      // Reset Legends
      const legendTaking = document.getElementById('matrixLegendTaking');
      const legendReview = document.getElementById('matrixLegendReview');
      if (legendTaking) legendTaking.classList.remove('hidden');
      if (legendReview) legendReview.classList.add('hidden');

      // Show matrix filter bar
      const filterBar = document.getElementById('matrixFilterBar');
      if (filterBar) filterBar.classList.remove('hidden');

      // Hide review banner
      const banner = document.getElementById('reviewModeBanner');
      if (banner) banner.classList.add('hidden');

      showToast('Khởi tạo bài thi mới', 'Đề thi đã được xáo trộn ngẫu nhiên và khởi động lại đồng hồ đếm ngược (25:00).', 'success');
      renderQuestion(1);
    }

    function openHistoryDrawer() {
      openModal('historyDrawer');
    }

    function startExamSession() {
      document.getElementById('preExamIntroView').classList.add('hidden');
      document.getElementById('activeExamWorkspace').classList.remove('hidden');
      startTimer();
      showToast('Bắt đầu tính giờ', 'Đồng hồ đếm ngược 25 phút đã được kích hoạt.', 'success');
    }

    // Run on load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initQuiz);
    } else {
      setTimeout(initQuiz, 50);
    }
  