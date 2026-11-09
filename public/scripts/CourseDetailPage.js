
    // State Variables
    let currentEnrollmentState = 'not_enrolled'; // 'not_enrolled' | 'enrolled' | 'unauth'
    let currentReviewStarFilter = 'all';
    let currentRatingSelected = 0;
    let editingReviewId = null;
    let reviewToDeleteId = null;

    // Review Dataset
    let reviewsList = [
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
        comment: 'Nội dung kỹ thuật rất sâu. Giá như giảng viên bổ sung thêm phần demo triển khai trên cụm Kubernetes production đa vùng (Multi-region K8s) thì trọn vẹn 5 sao.'
      }
    ];

    function initCourseDetail() {
      renderReviewList();
      updateEnrollmentUI();
    }

    // =========================================================================
    // ENROLLMENT STATE & WORKFLOW
    // =========================================================================
    function setEnrollmentState(state) {
      currentEnrollmentState = state;
      updateEnrollmentUI();

      const stateNames = {
        not_enrolled: 'Chưa ghi danh (Khách vãng lai)',
        enrolled: 'Đã ghi danh (Học viên chính thức)',
        unauth: 'Chưa đăng nhập (Khách chưa xác thực)'
      };

      showToast('Chuyển đổi trạng thái', `Trạng thái: ${stateNames[state]}`, 'info');
    }

    function updateEnrollmentUI() {
      const btnNot = document.getElementById('simBtnNotEnrolled');
      const btnEnr = document.getElementById('simBtnEnrolled');
      const btnUna = document.getElementById('simBtnGuestUnauth');
      const sidebarBtn = document.getElementById('sidebarEnrollBtn');
      const sidebarIcon = document.getElementById('sidebarEnrollIcon');
      const sidebarLabel = document.getElementById('sidebarEnrollLabel');

      if (btnNot && btnEnr && btnUna) {
        [btnNot, btnEnr, btnUna].forEach(b => {
          b.className = 'px-2.5 py-1 rounded-md font-semibold bg-[#F8FAFC] text-[#6E6E7A] border border-[#ECECF1] hover:text-[#17171C] cursor-pointer transition-all';
        });
      }

      if (!sidebarBtn) return;

      if (currentEnrollmentState === 'enrolled') {
        if (btnEnr) btnEnr.className = 'px-2.5 py-1 rounded-md font-bold bg-[#E5382E] text-white cursor-pointer transition-all';
        sidebarBtn.className = 'tactile-btn w-full py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md flex items-center justify-center gap-3 cursor-pointer transition-all';
        if (sidebarIcon) {
          sidebarIcon.innerText = 'play_circle';
          sidebarIcon.className = 'material-symbols-outlined text-2xl sm:text-3xl shrink-0';
        }
        if (sidebarLabel) {
          sidebarLabel.innerHTML = '<span class="text-xs sm:text-sm font-extrabold tracking-tight">Vào học trực tiếp ngay</span><span class="text-xs sm:text-sm font-mono font-bold text-emerald-100">Đã ghi danh khóa học</span>';
        }
      } else {
        if (btnUna && currentEnrollmentState === 'unauth') btnUna.className = 'px-2.5 py-1 rounded-md font-bold bg-[#E5382E] text-white cursor-pointer transition-all';
        if (btnNot && currentEnrollmentState !== 'unauth') btnNot.className = 'px-2.5 py-1 rounded-md font-bold bg-[#E5382E] text-white cursor-pointer transition-all';
        sidebarBtn.className = 'tactile-btn w-full py-2.5 px-4 rounded-2xl bg-[#E5382E] hover:bg-[#CC2E25] text-white shadow-md flex items-center justify-center gap-3 cursor-pointer transition-all';
        if (sidebarIcon) {
          sidebarIcon.innerText = 'shopping_cart';
          sidebarIcon.className = 'material-symbols-outlined text-2xl sm:text-3xl shrink-0';
        }
        if (sidebarLabel) {
          sidebarLabel.innerHTML = '<span class="text-xs sm:text-sm font-extrabold tracking-tight">Ghi danh khóa học ngay</span><span class="text-xs sm:text-sm font-mono font-black text-rose-100">2,490,000 đ</span>';
        }
      }
    }

    function handleEnrollClick() {
      if (currentEnrollmentState === 'unauth') {
        showToast('Yêu cầu đăng nhập', 'Hệ thống đã lưu đường dẫn khóa học. Vui lòng đăng nhập để hoàn tất ghi danh.', 'warning');
        openLoginModal();
        return;
      }

      if (currentEnrollmentState === 'enrolled') {
        showToast('Khóa học sẵn sàng', 'Bạn đã ghi danh khóa học này. Đang chuyển hướng vào phòng học trực tiếp...', 'info');
        setTimeout(() => {
          window.location.href = 'learn-player.html';
        }, 1000);
        return;
      }

      openModal('enrollModal');
    }

    function confirmEnrollment() {
      closeModal('enrollModal');
      showToast('Ghi danh thành công!', 'Hệ thống đã cấp quyền học và gửi email xác nhận. Đang chuyển hướng vào bài học đầu tiên...', 'success');
      currentEnrollmentState = 'enrolled';
      updateEnrollmentUI();
      setTimeout(() => {
        window.location.href = 'learn-player.html';
      }, 1500);
    }

    // =========================================================================
    // COURSE REVIEWS & RATINGS
    // =========================================================================
    function handleWriteReviewClick() {
      if (currentEnrollmentState !== 'enrolled') {
        showToast('Quyền hạn đánh giá', 'Chỉ học viên chính thức đã ghi danh khóa học mới có quyền viết đánh giá. Vui lòng ghi danh để tham gia.', 'warning');
        return;
      }

      const userRev = reviewsList.find(r => r.isOwn);
      if (userRev) {
        editReview(userRev.id);
      } else {
        editingReviewId = null;
        currentRatingSelected = 0;
        document.getElementById('reviewModalTitle').innerText = 'Viết Đánh Giá Khóa Học';
        document.getElementById('reviewCommentInput').value = '';
        renderStarPicker();
        document.getElementById('starErrorMsg').classList.add('hidden');
        openModal('courseReviewModal');
      }
    }

    function setReviewStarFilter(star) {
      currentReviewStarFilter = star;
      document.querySelectorAll('.review-star-pill').forEach(btn => {
        if (btn.getAttribute('data-star') === star) {
          btn.className = 'review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold bg-[#E5382E] text-white shadow-xs cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0';
        } else {
          btn.className = 'review-star-pill px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] cursor-pointer transition-all flex items-center gap-1 whitespace-nowrap shrink-0';
        }
      });
      renderReviewList();
    }

    function renderReviewList() {
      const container = document.getElementById('reviewItemsList');
      const sortVal = document.getElementById('reviewSortSelect').value;

      let filtered = reviewsList.filter(item => {
        if (currentReviewStarFilter === 'all') return true;
        return item.rating.toString() === currentReviewStarFilter;
      });

      if (sortVal === 'highest') {
        filtered.sort((a, b) => b.rating - a.rating);
      } else if (sortVal === 'lowest') {
        filtered.sort((a, b) => a.rating - b.rating);
      }

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="p-10 text-center bg-[#F8FAFC] rounded-3xl border border-slate-100 space-y-3">
            <span class="material-symbols-outlined text-4xl text-slate-400">star_outline</span>
            <div class="font-bold text-base sm:text-lg text-[#0E1424]">Chưa có đánh giá nào cho mức lọc này</div>
            <p class="text-sm text-[#6E6E7A]">Hãy chọn bộ lọc "Tất cả" để xem toàn bộ 1,420 nhận xét của các học viên khác.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.map(rev => {
        const starIcons = Array.from({ length: 5 }, (_, i) => {
          return `<span class="material-symbols-outlined text-base ${i < rev.rating ? 'text-amber-500' : 'text-slate-200'}">star</span>`;
        }).join('');

        return `
          <div class="p-5 sm:p-6 rounded-2xl ${rev.isOwn ? 'bg-amber-50/30 border-2 border-amber-300' : 'bg-[#F8FAFC] border border-slate-100'} space-y-3.5 transition-all">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full ${rev.avatarBg} text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  ${rev.avatarText}
                </div>
                <div>
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <span class="font-bold text-base sm:text-lg text-[#0E1424]">${rev.author}</span>
                    ${rev.isOwn ? '<span class="badge badge-amber font-mono text-[10px] px-2 py-0.5 font-bold">ĐÁNH GIÁ CỦA BẠN</span>' : ''}
                    ${rev.isEdited ? '<span class="text-xs text-slate-400 font-sans italic">(Đã chỉnh sửa)</span>' : ''}
                  </div>
                  <span class="text-[#6E6E7A] block text-xs sm:text-sm mt-0.5">${rev.role}</span>
                </div>
              </div>

              <div class="flex items-center gap-3">
                <div class="flex text-amber-500">
                  ${starIcons}
                </div>
                ${rev.isOwn ? `
                  <div class="flex items-center gap-1.5 pl-3 border-l border-slate-200">
                    <button onclick="editReview('${rev.id}')" class="text-slate-500 hover:text-[#E5382E] p-1.5 cursor-pointer transition-colors" title="Chỉnh sửa đánh giá">
                      <span class="material-symbols-outlined text-base">edit</span>
                    </button>
                    <button onclick="deleteReview('${rev.id}')" class="text-slate-500 hover:text-rose-600 p-1.5 cursor-pointer transition-colors" title="Xóa đánh giá">
                      <span class="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                ` : ''}
              </div>
            </div>

            ${rev.comment ? `
              <p class="text-[#3F3F49] text-sm sm:text-base leading-relaxed">
                "${rev.comment}"
              </p>
            ` : '<p class="text-slate-400 italic text-xs sm:text-sm">(Học viên chỉ chấm điểm sao, không kèm nhận xét văn bản)</p>'}

            <div class="text-xs text-[#A6A6B0]">Đánh giá ngày ${rev.date}</div>
          </div>
        `;
      }).join('');
    }

    // Interactive Star Picker Logic
    function setReviewRating(star) {
      currentRatingSelected = star;
      renderStarPicker();
      document.getElementById('starErrorMsg').classList.add('hidden');
    }

    function previewStars(star) {
      document.querySelectorAll('#starPickerContainer .star-btn').forEach((btn, idx) => {
        btn.className = idx < star ? 'star-btn p-1.5 text-amber-500 cursor-pointer transition-colors' : 'star-btn p-1.5 text-slate-300 cursor-pointer transition-colors';
      });
      document.getElementById('selectedRatingText').innerText = star + ' Sao';
    }

    function resetStarPreview() {
      renderStarPicker();
    }

    function renderStarPicker() {
      document.querySelectorAll('#starPickerContainer .star-btn').forEach((btn, idx) => {
        btn.className = idx < currentRatingSelected ? 'star-btn p-1.5 text-amber-500 cursor-pointer transition-colors' : 'star-btn p-1.5 text-slate-300 cursor-pointer transition-colors';
      });
      document.getElementById('selectedRatingText').innerText = currentRatingSelected > 0 ? `${currentRatingSelected} Sao` : 'Chưa chọn';
    }

    function submitReviewForm() {
      if (currentRatingSelected < 1 || currentRatingSelected > 5) {
        document.getElementById('starErrorMsg').classList.remove('hidden');
        return;
      }

      const comment = (document.getElementById('reviewCommentInput').value || '').trim();

      if (editingReviewId) {
        const rev = reviewsList.find(r => r.id === editingReviewId);
        if (rev) {
          rev.rating = currentRatingSelected;
          rev.comment = comment;
          rev.isEdited = true;
          rev.date = 'Hôm nay';
        }
        showToast('Cập nhật đánh giá', 'Đã lưu các thay đổi cho đánh giá của bạn.', 'success');
      } else {
        reviewsList.unshift({
          id: 'rev-user',
          isOwn: true,
          author: 'Lê Quốc Bảo (Bạn)',
          role: 'Senior Backend Engineer @ TechCorp',
          avatarBg: 'bg-[#E5382E]',
          avatarText: 'LB',
          rating: currentRatingSelected,
          date: 'Hôm nay',
          isEdited: false,
          comment: comment
        });
        showToast('Gửi đánh giá thành công', 'Cảm ơn bạn đã đóng góp phản hồi về chất lượng khóa học!', 'success');
      }

      closeModal('courseReviewModal');
      renderReviewList();
    }

    function editReview(id) {
      const rev = reviewsList.find(r => r.id === id);
      if (!rev) return;
      editingReviewId = id;
      currentRatingSelected = rev.rating;
      document.getElementById('reviewModalTitle').innerText = 'Chỉnh Sửa Đánh Giá Khóa Học';
      document.getElementById('reviewCommentInput').value = rev.comment || '';
      renderStarPicker();
      document.getElementById('starErrorMsg').classList.add('hidden');
      openModal('courseReviewModal');
    }

    function deleteReview(id) {
      reviewToDeleteId = id;
      openModal('deleteReviewModal');
    }

    function confirmDeleteReview() {
      if (reviewToDeleteId) {
        reviewsList = reviewsList.filter(r => r.id !== reviewToDeleteId);
        showToast('Đã xóa đánh giá', 'Đánh giá của bạn đã được xóa thành công. Điểm trung bình đã được cập nhật.', 'info');
        reviewToDeleteId = null;
        renderReviewList();
      }
      closeModal('deleteReviewModal');
    }

    function changeReviewPage(delta) {
      showToast('Phân trang đánh giá', 'Chuyển sang trang đánh giá kế tiếp...', 'info');
    }

    // Modal and Simulator Helpers
    function toggleFaq(id) {
      const el = document.getElementById(id);
      const icon = document.getElementById('faqIcon-' + id.split('-')[1]);
      if (el) {
        el.classList.toggle('hidden');
        if (icon) {
          icon.textContent = el.classList.contains('hidden') ? 'expand_more' : 'expand_less';
        }
      }
    }

    function openEnrollModal() {
      openModal('enrollModal');
    }

    function simulateCourseNotFound() {
      document.getElementById('mainCourseContainer').classList.add('hidden');
      document.getElementById('courseNotFoundView').classList.remove('hidden');
      showToast('Thông báo', 'Mô phỏng: Khóa học không tồn tại hoặc ở trạng thái nháp (404).', 'info');
    }

    function simulateDetailTimeout() {
      document.getElementById('detailTimeoutBanner').classList.remove('hidden');
      showToast('Cảnh báo quá thời gian', 'Mô phỏng: Quá thời gian tải 8-10 giây.', 'warning');
    }

    function retryDetailLoad() {
      document.getElementById('detailTimeoutBanner').classList.add('hidden');
      document.getElementById('mainCourseContainer').classList.remove('hidden');
      document.getElementById('courseNotFoundView').classList.add('hidden');
      showToast('Thành công', 'Đã tải lại thông tin chi tiết khóa học.', 'success');
    }

    // Run on load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCourseDetail);
    } else {
      setTimeout(initCourseDetail, 50);
    }
  