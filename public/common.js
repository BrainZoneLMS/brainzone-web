/**
 * StudioLMS — Web Shared Components & Application Controller
 * Đồng bộ 100% với Mobile UI Kit: Tông màu Đỏ (#E5382E), font Be Vietnam Pro, JetBrains Mono
 * Phục vụ chuẩn mực UC-COM-01..06 và UC-GUEST-01..04
 * Đảm bảo trải nghiệm người dùng cao cấp, không dùng mã máy móc (COM-..., BR-...) trên giao diện
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. TOAST NOTIFICATION ENGINE
  // =========================================================================
  window.showToast = function (title, message, type = 'info') {
    let container = document.getElementById('globalToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'globalToastContainer';
      container.className = 'fixed bottom-5 right-5 z-[250] space-y-2 pointer-events-none max-w-sm w-[calc(100vw-2rem)] sm:w-96 overflow-hidden';
      document.body.appendChild(container);
    }

    // Giới hạn tối đa 3 toast cùng lúc để tránh đẩy giao diện hoặc đè màn hình
    const existingToasts = container.querySelectorAll('.toast-card');
    if (existingToasts.length >= 3) {
      existingToasts[0].remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast-card pointer-events-auto flex items-start gap-3 p-4 bg-white rounded-xl border shadow-xl max-w-sm w-full transition-all duration-300 transform translate-y-3 opacity-0 animate-pop-in';

    let icon = 'info';
    let borderColor = 'border-[#ECECF1]';
    let iconBg = 'bg-blue-50 text-blue-600';

    if (type === 'success') {
      icon = 'check_circle';
      borderColor = 'border-emerald-200';
      iconBg = 'bg-emerald-50 text-emerald-600';
    } else if (type === 'error') {
      icon = 'error';
      borderColor = 'border-rose-200';
      iconBg = 'bg-rose-50 text-[#E5382E]';
    } else if (type === 'warning') {
      icon = 'warning';
      borderColor = 'border-amber-200';
      iconBg = 'bg-amber-50 text-amber-600';
    }

    toast.classList.add(borderColor);
    toast.innerHTML = `
      <div class="w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-lg">${icon}</span>
      </div>
      <div class="flex-1 min-w-0 text-xs">
        <div class="font-bold text-[#17171C] text-sm">${title}</div>
        <div class="text-[#6E6E7A] mt-0.5 leading-relaxed">${message}</div>
      </div>
      <button onclick="this.parentElement.remove()" class="text-[#A6A6B0] hover:text-[#17171C] transition-colors p-0.5 cursor-pointer">
        <span class="material-symbols-outlined text-sm">close</span>
      </button>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-3', 'opacity-0');
    });

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 250);
    }, 4000);
  };

  // =========================================================================
  // 2. MODAL CONTROLLER & BACKDROP
  // =========================================================================
  window.openModal = function (modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
    }
  };

  window.closeModal = function (modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('hidden');
      // Only remove overflow-hidden if no other modals are open
      const remainingOpen = document.querySelectorAll('.lms-modal:not(.hidden)');
      if (remainingOpen.length === 0) {
        document.body.classList.remove('overflow-hidden');
      }
    }
  };

  window.closeAllModals = function () {
    document.querySelectorAll('.lms-modal').forEach(m => m.classList.add('hidden'));
    document.body.classList.remove('overflow-hidden');
  };

  // Close modals on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      window.closeAllModals();
    }
  });

  // =========================================================================
  // 3. DROPDOWN CONTROLLER
  // =========================================================================
  window.toggleRoleDropdown = function () {
    const menu = document.getElementById('roleSwitcherMenu');
    if (menu) menu.classList.toggle('hidden');
  };

  // Close dropdowns on outside click
  document.addEventListener('click', function (e) {
    const roleBtn = document.getElementById('roleSwitcherBtn');
    const roleMenu = document.getElementById('roleSwitcherMenu');
    if (roleBtn && roleMenu && !roleBtn.contains(e.target) && !roleMenu.contains(e.target)) {
      roleMenu.classList.add('hidden');
    }

    const notifBtn = document.getElementById('notifBellBtn');
    const notifMenu = document.getElementById('notifDropdown');
    if (notifBtn && notifMenu && !notifBtn.contains(e.target) && !notifMenu.contains(e.target)) {
      notifMenu.classList.add('hidden');
    }
  });

  // =========================================================================
  // 4. IN-APP NOTIFICATION CENTER (UC-COM-06)
  // Quản lý thông báo: Đánh dấu đã đọc/chưa đọc, xóa, lọc tab, phân trang
  // Tài khoản Demo hiển thị thông báo mẫu; tài khoản thật chỉ hiển thị khi có dữ liệu
  // =========================================================================
  function getIsDemoAccount() {
    try {
      const u = JSON.parse(localStorage.getItem('currentUser') || localStorage.getItem('user_profile') || '{}');
      return Boolean(u.isDemo);
    } catch (e) {
      return false;
    }
  }

  let notificationsData = getIsDemoAccount() ? [
    {
      id: 'notif-1',
      title: 'Giảng viên đã phản hồi câu hỏi',
      message: 'TS. Nguyễn Hoàng Nam đã giải đáp thắc mắc của bạn tại bài học 3.2: Saga Pattern.',
      category: 'course',
      time: '15 phút trước',
      read: false,
      icon: 'chat',
      iconColor: 'text-blue-600 bg-blue-50'
    },
    {
      id: 'notif-2',
      title: 'Mở khóa chương học mới',
      message: 'Chương 4: Distributed Caching & Redis Cluster đã sẵn sàng theo tiến độ học của bạn.',
      category: 'course',
      time: '2 giờ trước',
      read: false,
      icon: 'play_lesson',
      iconColor: 'text-emerald-600 bg-emerald-50'
    },
    {
      id: 'notif-3',
      title: 'Phiên làm việc được bảo vệ',
      message: 'Hệ thống đã tự động gia hạn phiên đăng nhập an toàn để bạn tiếp tục thao tác.',
      category: 'system',
      time: '5 giờ trước',
      read: false,
      icon: 'security',
      iconColor: 'text-amber-600 bg-amber-50'
    }
  ] : [];

  let notifCurrentTab = 'all'; // 'all' | 'unread'

  window.toggleNotificationDropdown = function () {
    const menu = document.getElementById('notifDropdown');
    if (menu) {
      menu.classList.toggle('hidden');
      if (!menu.classList.contains('hidden')) {
        window.renderNotifications();
      }
    }
  };

  window.switchNotifTab = function (tab) {
    notifCurrentTab = tab;
    window.renderNotifications();
  };

  window.openAllNotificationsModal = function () {
    const menu = document.getElementById('notifDropdown');
    if (menu) menu.classList.add('hidden');
    window.renderNotifications();
    window.openModal('allNotificationsModal');
  };

  function getFilteredNotifications() {
    return notificationsData.filter(n => {
      if (notifCurrentTab === 'unread') return !n.read;
      return true;
    });
  }

  window.toggleNotifRead = function (id, event) {
    if (event) event.stopPropagation();
    const notif = notificationsData.find(n => n.id === id);
    if (notif) {
      notif.read = !notif.read;
      window.renderNotifications();
      window.showToast(
        notif.read ? 'Đã đánh dấu đã đọc' : 'Đã đánh dấu chưa đọc',
        `Thông báo: "${notif.title}"`,
        'info'
      );
    }
  };

  window.deleteNotif = function (id, event) {
    if (event) event.stopPropagation();
    notificationsData = notificationsData.filter(n => n.id !== id);
    window.renderNotifications();
    window.showToast('Đã xóa thông báo', 'Thông báo đã được gỡ bỏ khỏi danh sách của bạn.', 'info');
  };

  window.markAllNotifsAsRead = function () {
    notificationsData.forEach(n => n.read = true);
    window.renderNotifications();
    window.showToast('Thành công', 'Đã đánh dấu tất cả thông báo là đã đọc.', 'success');
  };

  window.clearAllReadNotifs = function () {
    const beforeCount = notificationsData.length;
    notificationsData = notificationsData.filter(n => !n.read);
    const deletedCount = beforeCount - notificationsData.length;
    window.renderNotifications();
    if (deletedCount > 0) {
      window.showToast('Đã dọn dẹp', `Đã xóa ${deletedCount} thông báo đã đọc.`, 'info');
    } else {
      window.showToast('Thông báo', 'Không có thông báo đã đọc nào để xóa.', 'info');
    }
  };

  window.renderNotifications = function () {
    // 1. Update Badge Count
    const unreadCount = notificationsData.filter(n => !n.read).length;
    document.querySelectorAll('.notif-badge-count').forEach(el => {
      el.textContent = unreadCount;
      if (unreadCount === 0) {
        el.classList.add('hidden');
      } else {
        el.classList.remove('hidden');
      }
    });

    // 2. Render List in Dropdown
    const container = document.getElementById('notifListContainer');
    const paginationContainer = document.getElementById('notifPaginationContainer');
    if (paginationContainer) {
      paginationContainer.innerHTML = '';
    }

    // Update active tab buttons
    document.querySelectorAll('.notif-tab-btn').forEach(btn => {
      const tab = btn.getAttribute('data-tab');
      if (tab === notifCurrentTab) {
        btn.className = 'notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E5382E] text-white transition-colors cursor-pointer';
      } else {
        btn.className = 'notif-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] transition-colors cursor-pointer border border-[#ECECF1]';
      }
    });

    if (container) {
      const filtered = getFilteredNotifications();

      // Render Items or Empty State (No Pagination)
      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="py-8 px-4 text-center space-y-2">
            <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <span class="material-symbols-outlined text-xl">notifications_off</span>
            </div>
            <div class="text-xs font-bold text-[#0E1424]">Không có thông báo nào</div>
            <div class="text-[11px] text-[#6E6E7A]">${notifCurrentTab === 'unread' ? 'Bạn không có thông báo chưa đọc nào.' : 'Bạn đã xem hết toàn bộ các cập nhật trong mục này.'}</div>
          </div>
        `;
      } else {
        container.innerHTML = filtered.map(n => `
          <div class="p-3 rounded-xl transition-all border ${n.read ? 'bg-white border-[#ECECF1]' : 'bg-[#FDECEB]/30 border-[#FBD8D6]'} hover:border-[#E5382E]/40 flex items-start gap-3 group">
            <div class="w-8 h-8 rounded-lg ${n.iconColor} flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-sm">${n.icon}</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-bold ${n.read ? 'text-[#0E1424]' : 'text-[#E5382E]'} line-clamp-1">${n.title}</span>
                <span class="text-[10px] text-[#A6A6B0] shrink-0 font-mono">${n.time}</span>
              </div>
              <p class="text-[11px] text-[#6E6E7A] mt-0.5 line-clamp-2 leading-relaxed">${n.message}</p>
              <div class="flex items-center justify-between pt-1.5 mt-1 border-t border-slate-100/80 text-[10px]">
                <span class="inline-flex items-center gap-1 font-semibold ${n.read ? 'text-slate-500' : 'text-emerald-600'}">
                  <span class="w-1.5 h-1.5 rounded-full ${n.read ? 'bg-slate-400' : 'bg-emerald-500 animate-pulse'}"></span>
                  ${n.read ? 'Đã đọc' : 'Chưa đọc'}
                </span>
                <div class="flex items-center gap-2">
                  <button onclick="toggleNotifRead('${n.id}', event)" class="hover:text-[#E5382E] text-slate-500 cursor-pointer transition-colors" title="${n.read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}">
                    ${n.read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
                  </button>
                  <span class="text-slate-300">•</span>
                  <button onclick="deleteNotif('${n.id}', event)" class="hover:text-rose-600 text-slate-500 cursor-pointer transition-colors" title="Xóa thông báo">
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          </div>
        `).join('');
      }
    }

    // 3. Render Modal List if present
    const modalList = document.getElementById('allNotifsModalList');
    const modalSummary = document.getElementById('allNotifsModalSummary');
    if (modalList) {
      if (notificationsData.length === 0) {
        modalList.innerHTML = `
          <div class="py-12 px-4 text-center space-y-2">
            <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <span class="material-symbols-outlined text-2xl">notifications_off</span>
            </div>
            <div class="text-sm font-bold text-[#0E1424]">Hộp thông báo trống</div>
            <div class="text-xs text-[#6E6E7A]">Hiện tại không có thông báo nào trong hệ thống.</div>
          </div>
        `;
      } else {
        modalList.innerHTML = notificationsData.map(n => `
          <div class="p-4 rounded-xl transition-all border ${n.read ? 'bg-white border-[#ECECF1]' : 'bg-[#FDECEB]/40 border-[#FBD8D6]'} hover:border-[#E5382E]/40 flex items-start gap-3.5">
            <div class="w-10 h-10 rounded-xl ${n.iconColor} flex items-center justify-center shrink-0 mt-0.5">
              <span class="material-symbols-outlined text-lg">${n.icon}</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold ${n.read ? 'text-[#0E1424]' : 'text-[#E5382E]'}">${n.title}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${n.category === 'course' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-700'}">${n.category === 'course' ? 'Khóa học' : 'Hệ thống'}</span>
                </div>
                <span class="text-xs text-[#A6A6B0] font-mono shrink-0">${n.time}</span>
              </div>
              <p class="text-xs text-[#4E4E59] mt-1.5 leading-relaxed">${n.message}</p>
              <div class="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100 text-xs">
                <span class="inline-flex items-center gap-1.5 font-semibold ${n.read ? 'text-slate-500' : 'text-emerald-600'}">
                  <span class="w-2 h-2 rounded-full ${n.read ? 'bg-slate-400' : 'bg-emerald-500 animate-pulse'}"></span>
                  ${n.read ? 'Đã đọc' : 'Chưa đọc'}
                </span>
                <div class="flex items-center gap-3">
                  <button onclick="toggleNotifRead('${n.id}', event)" class="hover:text-[#E5382E] text-slate-500 cursor-pointer font-medium transition-colors">
                    ${n.read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
                  </button>
                  <span class="text-slate-200">|</span>
                  <button onclick="deleteNotif('${n.id}', event)" class="hover:text-rose-600 text-slate-500 cursor-pointer font-medium transition-colors">
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          </div>
        `).join('');
      }
      if (modalSummary) {
        modalSummary.innerHTML = `Tổng cộng <strong>${notificationsData.length}</strong> thông báo (<span class="text-[#E5382E] font-bold">${unreadCount} chưa đọc</span>)`;
      }
    }
  };

  // =========================================================================
  // 5. AUTH & ACCOUNT CONTROLLERS
  // UC-COM-01 (Login), UC-COM-02 (Renew), UC-COM-03 (Logout),
  // UC-COM-04 (Profile), UC-COM-05 (Change Pwd), UC-GUEST-03 (Register), UC-GUEST-04 (Forgot Pwd)
  // =========================================================================

  // Helper: Toggle Password Visibility
  window.togglePasswordVisibility = function (inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      if (icon) icon.textContent = 'visibility_off';
    } else {
      input.type = 'password';
      if (icon) icon.textContent = 'visibility';
    }
  };

  // Helper: Password Strength Evaluation
  window.evaluatePasswordStrength = function (pwd) {
    if (!pwd || pwd.length === 0) return { score: 0, label: 'Chưa nhập', color: 'bg-slate-200', text: 'text-slate-400' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: 'Yếu', color: 'bg-rose-500', text: 'text-rose-500', width: 'w-1/4' };
    if (score <= 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500', text: 'text-amber-500', width: 'w-2/4' };
    if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-blue-500', text: 'text-blue-500', width: 'w-3/4' };
    return { score: 4, label: 'Rất mạnh', color: 'bg-emerald-500', text: 'text-emerald-500', width: 'w-full' };
  };

  // --- 5.1 LOGIN (UC-COM-01) ---
  window.openLoginModal = function () {
    window.closeAllModals();
    window.openModal('loginModal');
  };

  window.handleLoginSubmit = function (e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail')?.value.trim();
    const pwd = document.getElementById('loginPassword')?.value;
    const errorBox = document.getElementById('loginErrorBox');

    // Reset error
    if (errorBox) errorBox.classList.add('hidden');

    // Luồng phụ mô phỏng: TH1: sai pass, TH2: chưa kích hoạt, TH3: bị khóa
    if (email === 'locked@techcorp.vn') {
      if (errorBox) {
        errorBox.className = 'p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2';
        errorBox.innerHTML = `
          <span class="material-symbols-outlined text-base shrink-0 text-rose-600">lock_person</span>
          <div>
            <strong>Tài khoản đã bị tạm khóa</strong>
            <p class="mt-0.5 leading-relaxed">Tài khoản này đang bị tạm dừng truy cập vì lý do an toàn. Vui lòng liên hệ Quản trị viên để được hỗ trợ.</p>
          </div>
        `;
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (email === 'inactive@techcorp.vn') {
      if (errorBox) {
        errorBox.className = 'p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2';
        errorBox.innerHTML = `
          <span class="material-symbols-outlined text-base shrink-0 text-amber-600">mail</span>
          <div>
            <strong>Tài khoản chưa được kích hoạt</strong>
            <p class="mt-0.5 leading-relaxed">Vui lòng kiểm tra hộp thư email và bấm liên kết kích hoạt trước khi đăng nhập.</p>
            <button type="button" onclick="showToast('Đã gửi lại', 'Liên kết kích hoạt mới đã được gửi vào hộp thư của bạn.', 'info')" class="mt-1 font-bold underline hover:text-amber-900 cursor-pointer">Gửi lại email kích hoạt</button>
          </div>
        `;
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (pwd && pwd.length < 6) {
      if (errorBox) {
        errorBox.className = 'p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2';
        errorBox.innerHTML = `
          <span class="material-symbols-outlined text-base shrink-0 text-rose-600">error</span>
          <div>
            <strong>Thông tin đăng nhập không chính xác</strong>
            <p class="mt-0.5 leading-relaxed">Email hoặc mật khẩu bạn vừa nhập chưa đúng. Vui lòng thử lại hoặc khôi phục mật khẩu.</p>
          </div>
        `;
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Success flow
    window.closeAllModals();
    window.showToast('Đăng nhập thành công', 'Chào mừng bạn quay lại hệ thống StudioLMS!', 'success');
  };

  window.testLoginCase = function (type) {
    const emailEl = document.getElementById('loginEmail');
    const pwdEl = document.getElementById('loginPassword');
    if (!emailEl || !pwdEl) return;
    if (type === 'success') {
      emailEl.value = 'bao.le@techcorp.vn';
      pwdEl.value = 'Password@123';
    } else if (type === 'wrong_pwd') {
      emailEl.value = 'bao.le@techcorp.vn';
      pwdEl.value = '123';
    } else if (type === 'inactive') {
      emailEl.value = 'inactive@techcorp.vn';
      pwdEl.value = 'Password@123';
    } else if (type === 'locked') {
      emailEl.value = 'locked@techcorp.vn';
      pwdEl.value = 'Password@123';
    }
    const form = emailEl.closest('form');
    if (form) {
      const event = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(event);
    }
  };

  window.testRegisterCase = function (type) {
    const nameEl = document.getElementById('regFullName');
    const emailEl = document.getElementById('regEmail');
    const pwdEl = document.getElementById('regPassword');
    const confirmPwdEl = document.getElementById('regConfirmPassword');
    const termsEl = document.getElementById('regTermsCheckbox');
    if (!nameEl || !emailEl || !pwdEl || !confirmPwdEl) return;

    if (type === 'duplicate') {
      nameEl.value = 'Lê Quốc Bảo';
      emailEl.value = 'bao.le@techcorp.vn';
      pwdEl.value = 'StrongPass@2026';
      confirmPwdEl.value = 'StrongPass@2026';
      if (termsEl) termsEl.checked = true;
    } else if (type === 'mismatch') {
      nameEl.value = 'Trần Văn Mới';
      emailEl.value = 'tran.moi@example.com';
      pwdEl.value = 'StrongPass@2026';
      confirmPwdEl.value = 'DifferentPass@2026';
      if (termsEl) termsEl.checked = true;
    } else if (type === 'weak') {
      nameEl.value = 'Trần Văn Mới';
      emailEl.value = 'tran.moi@example.com';
      pwdEl.value = '123';
      confirmPwdEl.value = '123';
      if (termsEl) termsEl.checked = true;
    } else if (type === 'valid') {
      nameEl.value = 'Đặng Thu Thảo';
      emailEl.value = 'thao.dang@example.com';
      pwdEl.value = 'Architecture@2026';
      confirmPwdEl.value = 'Architecture@2026';
      if (termsEl) termsEl.checked = true;
    }
    window.handleRegisterPasswordInput();
    const form = nameEl.closest('form');
    if (form) {
      const event = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(event);
    }
  };

  // --- 5.2 REGISTER (UC-GUEST-03) ---
  window.openRegisterModal = function () {
    window.closeAllModals();
    window.openModal('registerModal');
  };

  window.handleRegisterPasswordInput = function () {
    const pwd = document.getElementById('regPassword')?.value || '';
    const bar = document.getElementById('regStrengthBar');
    const label = document.getElementById('regStrengthLabel');
    if (bar && label) {
      const strength = window.evaluatePasswordStrength(pwd);
      bar.className = `h-1.5 rounded-full transition-all duration-300 ${strength.color} ${strength.width || 'w-0'}`;
      label.className = `text-[10px] font-bold ${strength.text}`;
      label.textContent = strength.label;
    }
  };

  window.handleRegisterSubmit = function (e) {
    e.preventDefault();
    const name = document.getElementById('regFullName')?.value.trim();
    const email = document.getElementById('regEmail')?.value.trim();
    const pwd = document.getElementById('regPassword')?.value;
    const confirmPwd = document.getElementById('regConfirmPassword')?.value;
    const terms = document.getElementById('regTermsCheckbox')?.checked;
    const errorBox = document.getElementById('regErrorBox');

    if (errorBox) errorBox.classList.add('hidden');

    // Validate
    if (!terms) {
      if (errorBox) {
        errorBox.textContent = 'Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật để tiếp tục.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (pwd !== confirmPwd) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu xác nhận không trùng khớp. Vui lòng nhập lại.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (pwd.length < 8) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu phải có độ dài tối thiểu 8 ký tự để bảo đảm an toàn.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Luồng phụ: Email đã được sử dụng (TH1)
    if (email === 'bao.le@techcorp.vn' || email === 'admin@studiolms.vn') {
      if (errorBox) {
        errorBox.innerHTML = `
          Địa chỉ email này đã được sử dụng trên hệ thống.
          <button type="button" onclick="openLoginModal()" class="font-bold underline ml-1 cursor-pointer">Đăng nhập ngay</button>
          hoặc
          <button type="button" onclick="openForgotPasswordModal()" class="font-bold underline ml-1 cursor-pointer">Khôi phục mật khẩu</button>.
        `;
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Luồng thành công
    window.closeAllModals();
    window.showToast(
      'Đăng ký tài khoản thành công',
      'Thư chào mừng và liên kết kích hoạt đã được gửi tới ' + email + '. Vui lòng kiểm tra hộp thư của bạn.',
      'success'
    );
  };

  // --- 5.3 FORGOT / RESET PASSWORD (UC-GUEST-04) ---
  window.openForgotPasswordModal = function (step = 1) {
    window.closeAllModals();
    window.openModal('forgotPasswordModal');
    window.switchForgotStep(step);
  };

  window.switchForgotStep = function (step) {
    const step1 = document.getElementById('forgotStep1');
    const step2 = document.getElementById('forgotStep2');
    const errorBox1 = document.getElementById('forgotErrorBox1');
    const errorBox2 = document.getElementById('forgotErrorBox2');
    if (errorBox1) errorBox1.classList.add('hidden');
    if (errorBox2) errorBox2.classList.add('hidden');

    if (step === 2) {
      if (step1) step1.classList.add('hidden');
      if (step2) step2.classList.remove('hidden');
      startOtpCountdown();
    } else {
      if (step1) step1.classList.remove('hidden');
      if (step2) step2.classList.add('hidden');
    }
  };

  window.handleForgotStep1Submit = function (e) {
    e.preventDefault();
    const email = document.getElementById('forgotEmail')?.value.trim();
    if (!email) return;

    // Display sent target
    const targetEl = document.getElementById('forgotSentTarget');
    if (targetEl) targetEl.textContent = email;

    window.showToast('Mã xác thực đã gửi', 'Vui lòng kiểm tra hộp thư email để lấy mã xác thực 6 chữ số.', 'info');
    window.switchForgotStep(2);
  };

  let otpTimer = null;
  function startOtpCountdown() {
    let timeLeft = 60;
    const btn = document.getElementById('resendOtpBtn');
    const timerText = document.getElementById('otpTimerText');
    if (!btn || !timerText) return;

    btn.disabled = true;
    btn.classList.add('text-slate-400', 'cursor-not-allowed');
    btn.classList.remove('text-[#E5382E]', 'cursor-pointer');

    if (otpTimer) clearInterval(otpTimer);
    otpTimer = setInterval(() => {
      timeLeft--;
      timerText.textContent = `(${timeLeft}s)`;
      if (timeLeft <= 0) {
        clearInterval(otpTimer);
        timerText.textContent = '';
        btn.disabled = false;
        btn.classList.remove('text-slate-400', 'cursor-not-allowed');
        btn.classList.add('text-[#E5382E]', 'cursor-pointer');
      }
    }, 1000);
  }

  window.resendOtp = function () {
    startOtpCountdown();
    window.showToast('Đã gửi lại mã xác thực', 'Mã xác thực 6 số mới đã được gửi vào hộp thư của bạn.', 'info');
  };

  window.handleForgotStep2Submit = function (e) {
    e.preventDefault();
    const otp = document.getElementById('forgotOtpCode')?.value.trim();
    const newPwd = document.getElementById('forgotNewPassword')?.value;
    const confirmPwd = document.getElementById('forgotConfirmPassword')?.value;
    const errorBox = document.getElementById('forgotErrorBox2');

    if (errorBox) errorBox.classList.add('hidden');

    // Luồng phụ TH2: Mã OTP sai
    if (otp !== '123456' && otp.length !== 6) {
      if (errorBox) {
        errorBox.textContent = 'Mã xác thực OTP không chính xác hoặc đã hết hiệu lực. Vui lòng kiểm tra lại.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Luồng phụ TH3: Mật khẩu mới không khớp hoặc ngắn hơn 8 ký tự
    if (newPwd !== confirmPwd) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu xác nhận không trùng khớp. Vui lòng thử lại.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (newPwd.length < 8) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu mới phải có tối thiểu 8 ký tự để bảo đảm an toàn.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Thành công
    window.closeAllModals();
    window.showToast('Đặt lại mật khẩu thành công', 'Mật khẩu của bạn đã được cập nhật. Bạn có thể đăng nhập ngay bây giờ.', 'success');
    setTimeout(() => {
      window.openLoginModal();
    }, 400);
  };

  window.testForgotCase = function (type) {
    if (type === 'step1_email') {
      const emailEl = document.getElementById('forgotEmail');
      if (emailEl) {
        emailEl.value = 'bao.le@techcorp.vn';
        const form = emailEl.closest('form');
        if (form) {
          const event = new Event('submit', { bubbles: true, cancelable: true });
          form.dispatchEvent(event);
        }
      }
    } else if (type === 'wrong_otp') {
      window.switchForgotStep(2);
      const otpEl = document.getElementById('forgotOtpCode');
      const newPwd = document.getElementById('forgotNewPassword');
      const confirmPwd = document.getElementById('forgotConfirmPassword');
      if (otpEl && newPwd && confirmPwd) {
        otpEl.value = '999999';
        newPwd.value = 'NewPass@2026';
        confirmPwd.value = 'NewPass@2026';
        const form = otpEl.closest('form');
        if (form) {
          const event = new Event('submit', { bubbles: true, cancelable: true });
          form.dispatchEvent(event);
        }
      }
    } else if (type === 'valid_otp') {
      window.switchForgotStep(2);
      const otpEl = document.getElementById('forgotOtpCode');
      const newPwd = document.getElementById('forgotNewPassword');
      const confirmPwd = document.getElementById('forgotConfirmPassword');
      if (otpEl && newPwd && confirmPwd) {
        otpEl.value = '123456';
        newPwd.value = 'NewPass@2026';
        confirmPwd.value = 'NewPass@2026';
        const form = otpEl.closest('form');
        if (form) {
          const event = new Event('submit', { bubbles: true, cancelable: true });
          form.dispatchEvent(event);
        }
      }
    }
  };

  window.testSessionCase = function (type) {
    if (type === 'renew') {
      window.renewSession();
    } else if (type === 'expired') {
      window.closeAllModals();
      window.showToast('Phiên làm việc hết hạn', 'Phiên làm việc của bạn đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại.', 'error');
      setTimeout(() => {
        window.openLoginModal();
      }, 700);
    } else if (type === 'tamper') {
      window.closeAllModals();
      window.showToast('Cảnh báo an ninh', 'Phát hiện phiên làm việc không hợp lệ hoặc có dấu hiệu tái sử dụng. Hệ thống đã tự động thu hồi phiên.', 'error');
      setTimeout(() => {
        window.openLoginModal();
      }, 700);
    } else if (type === 'locked') {
      window.closeAllModals();
      window.showToast('Từ chối gia hạn', 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ Quản trị viên hệ thống để được hỗ trợ.', 'error');
    }
  };

  // --- 5.4 PROFILE & PASSWORD (UC-COM-04 & UC-COM-05) ---
  window.openProfileModal = function (tab = 'info') {
    if (typeof window.__openReactProfileModal === 'function') {
      window.__openReactProfileModal(tab);
      return;
    }
    window.closeAllModals();
    window.openModal('profileModal');

    try {
      const userProfileStr = localStorage.getItem('user_profile');
      if (userProfileStr) {
        const u = JSON.parse(userProfileStr);
        const nameInput = document.getElementById('profileFullName');
        if (nameInput && u.fullName) nameInput.value = u.fullName;
        const emailInput = document.getElementById('profileEmailReadOnly') || document.querySelector('#profilePaneInfo input[type="email"]');
        if (emailInput && u.email) emailInput.value = u.email;
        const initialEl = document.getElementById('profileAvatarInitial');
        if (initialEl && u.fullName) {
          const inits = u.fullName.split(' ').filter(Boolean).map(w => w[0]).slice(-2).join('').toUpperCase();
          if (inits) initialEl.textContent = inits;
        }
      }
    } catch (e) {
      console.warn('Error filling profile modal:', e);
    }

    if (tab === 'pwd') {
      window.switchProfileTab('pwd');
    } else {
      window.switchProfileTab('info');
    }
  };

  window.switchProfileTab = function (tab) {
    const infoTab = document.getElementById('profileTabInfo');
    const pwdTab = document.getElementById('profileTabPwd');
    const infoPane = document.getElementById('profilePaneInfo');
    const pwdPane = document.getElementById('profilePanePwd');

    if (!infoTab || !pwdTab || !infoPane || !pwdPane) return;

    if (tab === 'pwd') {
      pwdTab.className = 'flex-1 py-2.5 font-bold text-xs border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-1.5 cursor-pointer';
      infoTab.className = 'flex-1 py-2.5 font-medium text-xs text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-1.5 cursor-pointer';
      pwdPane.classList.remove('hidden');
      infoPane.classList.add('hidden');
    } else {
      infoTab.className = 'flex-1 py-2.5 font-bold text-xs border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-1.5 cursor-pointer';
      pwdTab.className = 'flex-1 py-2.5 font-medium text-xs text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-1.5 cursor-pointer';
      infoPane.classList.remove('hidden');
      pwdPane.classList.add('hidden');
    }
  };

  window.previewAvatar = function (event) {
    const input = event.target;
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = function (e) {
        const preview = document.getElementById('profileAvatarPreview');
        if (preview) {
          preview.src = e.target.result;
          window.showToast('Ảnh đại diện đã chọn', 'Bấm "Lưu thay đổi" để áp dụng ảnh mới cho tài khoản của bạn.', 'info');
        }
      };
      reader.readAsDataURL(input.files[0]);
    }
  };

  window.handleProfileSave = async function (e) {
    e.preventDefault();
    const name = document.getElementById('profileFullName')?.value.trim();
    const phone = document.getElementById('profilePhone')?.value.trim();
    const errorBox = document.getElementById('profileInfoError');

    if (errorBox) errorBox.classList.add('hidden');

    // Validate (Luồng phụ TH1)
    if (!name || name.length < 2) {
      if (errorBox) {
        errorBox.textContent = 'Họ và tên không được để trống và phải có ít nhất 2 ký tự.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    try {
      const userProfileStr = localStorage.getItem('user_profile');
      let currentU = userProfileStr ? JSON.parse(userProfileStr) : {};
      currentU.fullName = name;
      localStorage.setItem('user_profile', JSON.stringify(currentU));
      window.dispatchEvent(new CustomEvent('auth:profile-updated', { detail: currentU }));

      if (window.userController && typeof window.userController.updateMe === 'function') {
        await window.userController.updateMe({ fullName: name });
      }
    } catch (err) {
      console.warn('Lỗi đồng bộ hồ sơ lên server:', err);
    }

    window.closeAllModals();
    window.showToast('Cập nhật hồ sơ thành công', 'Thông tin cá nhân của bạn đã được lưu và đồng bộ toàn hệ thống.', 'success');
  };

  window.handlePasswordChange = async function (e) {
    e.preventDefault();
    const currentPwd = document.getElementById('pwdCurrent')?.value;
    const newPwd = document.getElementById('pwdNew')?.value;
    const confirmPwd = document.getElementById('pwdConfirm')?.value;
    const errorBox = document.getElementById('profilePwdError');

    if (errorBox) errorBox.classList.add('hidden');

    if (!currentPwd) {
      if (errorBox) {
        errorBox.textContent = 'Vui lòng nhập mật khẩu hiện tại.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    // Luồng phụ TH2: Mật khẩu mới không hợp lệ
    if (!newPwd || newPwd.length < 8) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu mới phải có độ dài tối thiểu 8 ký tự.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    if (newPwd !== confirmPwd) {
      if (errorBox) {
        errorBox.textContent = 'Mật khẩu mới và mật khẩu xác nhận không trùng khớp.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    try {
      if (window.authController && typeof window.authController.changePassword === 'function') {
        const u = JSON.parse(localStorage.getItem('user_profile') || '{}');
        await window.authController.changePassword({
          userId: u.userId,
          currentPassword: currentPwd,
          newPassword: newPwd,
          confirmPassword: confirmPwd
        });
      }
      window.closeAllModals();
      window.showToast('Đổi mật khẩu thành công', 'Mật khẩu tài khoản của bạn đã được cập nhật an toàn.', 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu cũ.';
      if (errorBox) {
        errorBox.textContent = msg;
        errorBox.classList.remove('hidden');
      }
    }
  };

  window.testPasswordChangeCase = function (type) {
    const curEl = document.getElementById('pwdCurrent');
    const newEl = document.getElementById('pwdNew');
    const confEl = document.getElementById('pwdConfirm');
    if (!curEl || !newEl || !confEl) return;
    if (type === 'wrong_current') {
      curEl.value = 'wrong';
      newEl.value = 'NewPassword@2026';
      confEl.value = 'NewPassword@2026';
    } else if (type === 'mismatch') {
      curEl.value = 'Password@123';
      newEl.value = 'NewPassword@2026';
      confEl.value = 'WrongMismatch@2026';
    } else if (type === 'valid') {
      curEl.value = 'Password@123';
      newEl.value = 'NewPassword@2026';
      confEl.value = 'NewPassword@2026';
    }
    const form = curEl.closest('form');
    if (form) {
      const event = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(event);
    }
  };

  // =========================================================================
  // 6. GLOBAL MODALS INJECTOR (Đảm bảo mọi màn hình đều có đủ Modals nghiệp vụ)
  // =========================================================================
  window.ensureGlobalModalsExist = function () {
    if (document.getElementById('loginModal')) return;
    const container = document.createElement('div');
    container.id = 'globalModalsContainer';
    container.innerHTML = `
      <!-- 1. LOGIN MODAL (UC-COM-01) -->
      <div id="loginModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md overflow-hidden p-6 space-y-4 animate-pop-in">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
                <span class="material-symbols-outlined text-lg">login</span>
              </div>
              <h3 class="text-base font-bold text-[#0E1424]">Đăng Nhập Tài Khoản</h3>
            </div>
            <button onclick="closeAllModals()" class="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div id="loginErrorBox" class="hidden"></div>
          <form onsubmit="handleLoginSubmit(event)" class="space-y-4 text-xs">
            <div>
              <label class="block font-bold text-[#17171C] mb-1">Email Kỹ Sư / Học Viên</label>
              <input type="email" id="loginEmail" required placeholder="name@company.com" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
            </div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="font-bold text-[#17171C]">Mật Khẩu</label>
                <button type="button" onclick="openForgotPasswordModal(1)" class="text-[#E5382E] hover:underline font-semibold text-[11px] cursor-pointer">Quên mật khẩu?</button>
              </div>
              <div class="relative">
                <input type="password" id="loginPassword" required placeholder="••••••••" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                <button type="button" onclick="togglePasswordVisibility('loginPassword', 'loginEyeIcon')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                  <span class="material-symbols-outlined text-base" id="loginEyeIcon">visibility</span>
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between text-[11px]">
              <label class="flex items-center gap-1.5 text-[#6E6E7A] cursor-pointer">
                <input type="checkbox" id="loginRememberMe" class="rounded border-slate-300 text-[#E5382E] focus:ring-[#E5382E]" />
                <span>Ghi nhớ đăng nhập trên thiết bị này</span>
              </label>
            </div>
            <button type="submit" class="tactile-btn w-full py-2.5 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold shadow-xs cursor-pointer">Đăng Nhập</button>
          </form>
          <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] space-y-1.5 text-[11px]">
            <div class="text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider flex items-center gap-1">
              <span class="material-symbols-outlined text-xs text-[#E5382E]">tune</span>
              <span>Kiểm thử nhanh các luồng nghiệp vụ:</span>
            </div>
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="testLoginCase('success')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 font-medium cursor-pointer">Thành công</button>
              <button type="button" onclick="testLoginCase('wrong_pwd')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 font-medium cursor-pointer">Sai mật khẩu</button>
              <button type="button" onclick="testLoginCase('inactive')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-amber-700 font-medium cursor-pointer">Chưa kích hoạt</button>
              <button type="button" onclick="testLoginCase('locked')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-800 font-medium cursor-pointer">Tài khoản bị khóa</button>
            </div>
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#6E6E7A]">
            <span>Chưa có tài khoản? <button onclick="openRegisterModal()" class="text-[#E5382E] font-bold hover:underline cursor-pointer">Đăng ký ngay</button></span>
            <button onclick="openSessionTimeoutModal()" class="text-slate-400 hover:text-slate-600 underline text-[10px] cursor-pointer">Demo gia hạn</button>
          </div>
        </div>
      </div>

      <!-- 2. REGISTER MODAL (UC-GUEST-03) -->
      <div id="registerModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md overflow-hidden p-6 space-y-4 animate-pop-in">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
                <span class="material-symbols-outlined text-lg">person_add</span>
              </div>
              <h3 class="text-base font-bold text-[#0E1424]">Tạo Tài Khoản Học Viên Mới</h3>
            </div>
            <button onclick="closeAllModals()" class="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div id="regErrorBox" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>
          <form onsubmit="handleRegisterSubmit(event)" class="space-y-3.5 text-xs">
            <div>
              <label class="block font-bold text-[#17171C] mb-1">Họ Và Tên</label>
              <input type="text" id="regFullName" required placeholder="Nguyễn Văn A" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
            </div>
            <div>
              <label class="block font-bold text-[#17171C] mb-1">Email Công Việc / Học Tập</label>
              <input type="email" id="regEmail" required placeholder="name@company.com" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
            </div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="font-bold text-[#17171C]">Mật Khẩu</label>
                <span id="regStrengthLabel" class="text-[10px] text-slate-400 font-medium">Chưa nhập</span>
              </div>
              <div class="relative">
                <input type="password" id="regPassword" oninput="handleRegisterPasswordInput()" required placeholder="Tối thiểu 8 ký tự" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                <button type="button" onclick="togglePasswordVisibility('regPassword', 'regEyeIcon')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                  <span class="material-symbols-outlined text-base" id="regEyeIcon">visibility</span>
                </button>
              </div>
              <div class="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <div id="regStrengthBar" class="h-1.5 rounded-full transition-all duration-300 w-0 bg-slate-300"></div>
              </div>
            </div>
            <div>
              <label class="block font-bold text-[#17171C] mb-1">Xác Nhận Mật Khẩu</label>
              <div class="relative">
                <input type="password" id="regConfirmPassword" required placeholder="Nhập lại mật khẩu" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                <button type="button" onclick="togglePasswordVisibility('regConfirmPassword', 'regConfirmEyeIcon')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                  <span class="material-symbols-outlined text-base" id="regConfirmEyeIcon">visibility</span>
                </button>
              </div>
            </div>
            <div class="pt-1">
              <label class="flex items-start gap-2 text-[11px] text-[#6E6E7A] cursor-pointer">
                <input type="checkbox" id="regTermsCheckbox" checked class="mt-0.5 rounded border-slate-300 text-[#E5382E] focus:ring-[#E5382E]" />
                <span>Tôi đồng ý với <a href="#" class="text-[#E5382E] underline">Điều khoản dịch vụ</a> và <a href="#" class="text-[#E5382E] underline">Chính sách bảo mật</a> của nền tảng.</span>
              </label>
            </div>
            <button type="submit" class="tactile-btn w-full py-2.5 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold shadow-xs cursor-pointer">Tạo Tài Khoản</button>
          </form>
          <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] space-y-1.5 text-[11px]">
            <div class="text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider flex items-center gap-1">
              <span class="material-symbols-outlined text-xs text-[#E5382E]">tune</span>
              <span>Kiểm thử nhanh các luồng nghiệp vụ:</span>
            </div>
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="testRegisterCase('valid')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 font-medium cursor-pointer">Đăng ký chuẩn</button>
              <button type="button" onclick="testRegisterCase('duplicate')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 font-medium cursor-pointer">Email đã tồn tại</button>
              <button type="button" onclick="testRegisterCase('mismatch')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-amber-700 font-medium cursor-pointer">Mật khẩu không khớp</button>
            </div>
          </div>
          <div class="text-center text-[11px] text-[#6E6E7A] pt-2 border-t border-slate-100">
            Đã có tài khoản? <button onclick="openLoginModal()" class="text-[#E5382E] font-bold hover:underline cursor-pointer">Đăng nhập</button>
          </div>
        </div>
      </div>

      <!-- 3. FORGOT / RESET PASSWORD MODAL (UC-GUEST-04) -->
      <div id="forgotPasswordModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md overflow-hidden p-6 space-y-4 animate-pop-in">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
                <span class="material-symbols-outlined text-lg">lock_reset</span>
              </div>
              <h3 class="text-base font-bold text-[#0E1424]">Khôi Phục Mật Khẩu</h3>
            </div>
            <button onclick="closeAllModals()" class="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div id="forgotStep1" class="space-y-4">
            <p class="text-xs text-[#6E6E7A] leading-relaxed">
              Nhập địa chỉ email đăng ký tài khoản của bạn. Hệ thống sẽ gửi mã xác thực OTP 6 số để tiến hành đặt lại mật khẩu mới.
            </p>
            <div id="forgotErrorBox1" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>
            <form onsubmit="handleForgotStep1Submit(event)" class="space-y-4 text-xs">
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Email Đã Đăng Ký</label>
                <input type="email" id="forgotEmail" required placeholder="name@company.com" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
              </div>
              <div class="flex items-center justify-between pt-1">
                <button type="button" onclick="openLoginModal()" class="text-xs font-semibold text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">Quay lại đăng nhập</button>
                <button type="submit" class="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold shadow-xs cursor-pointer">Gửi Mã Xác Thực</button>
              </div>
            </form>
          </div>
          <div id="forgotStep2" class="hidden space-y-4">
            <div class="p-3 bg-[#F8FAFC] rounded-xl border border-[#ECECF1] text-xs space-y-1">
              <div class="text-[#6E6E7A]">Mã xác thực 6 số đã được gửi đến:</div>
              <div class="font-bold font-mono text-[#0E1424]" id="forgotSentTarget">user@example.com</div>
            </div>
            <div id="forgotErrorBox2" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>
            <form onsubmit="handleForgotStep2Submit(event)" class="space-y-3.5 text-xs">
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="font-bold text-[#17171C]">Mã Xác Thực OTP (Thử 123456)</label>
                  <button type="button" id="resendOtpBtn" onclick="resendOtp()" class="text-[11px] text-[#E5382E] font-semibold hover:underline">Gửi lại mã <span id="otpTimerText"></span></button>
                </div>
                <input type="text" id="forgotOtpCode" required maxlength="6" placeholder="123456" class="w-full text-center tracking-widest text-lg font-mono font-bold py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Mật Khẩu Mới (Tối thiểu 8 ký tự)</label>
                <input type="password" id="forgotNewPassword" required placeholder="••••••••" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Xác Nhận Mật Khẩu Mới</label>
                <input type="password" id="forgotConfirmPassword" required placeholder="••••••••" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
              </div>
              <div class="flex items-center justify-between pt-2">
                <button type="button" onclick="switchForgotStep(1)" class="text-xs font-semibold text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">Đổi email khác</button>
                <button type="submit" class="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold shadow-xs cursor-pointer">Đặt Lại Mật Khẩu</button>
              </div>
            </form>
            <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] space-y-1.5 text-[11px]">
              <div class="text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider flex items-center gap-1">
                <span class="material-symbols-outlined text-xs text-[#E5382E]">tune</span>
                <span>Kiểm thử nhanh mã xác thực:</span>
              </div>
              <div class="flex flex-wrap gap-1">
                <button type="button" onclick="testForgotCase('valid_otp')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 font-medium cursor-pointer">OTP đúng (123456)</button>
                <button type="button" onclick="testForgotCase('wrong_otp')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 font-medium cursor-pointer">OTP sai (999999)</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. PROFILE & SECURITY SETTINGS MODAL (UC-COM-04 & UC-COM-05) -->
      <div id="profileModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-lg overflow-hidden animate-pop-in">
          <div class="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[#E5382E]">account_circle</span>
              <h3 class="font-bold text-sm text-[#0E1424]">Hồ Sơ Cá Nhân &amp; Cài Đặt Bảo Mật</h3>
            </div>
            <button onclick="closeAllModals()" class="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div class="flex border-b border-[#ECECF1] bg-white px-6">
            <button onclick="switchProfileTab('info')" id="profileTabInfo" class="flex-1 py-2.5 font-bold text-xs border-b-2 border-[#E5382E] text-[#E5382E] flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-sm">badge</span>
              <span>Thông Tin Cá Nhân</span>
            </button>
            <button onclick="switchProfileTab('pwd')" id="profileTabPwd" class="flex-1 py-2.5 font-medium text-xs text-[#6E6E7A] hover:text-[#17171C] flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-sm">key</span>
              <span>Đổi Mật Khẩu</span>
            </button>
          </div>
          <div id="profilePaneInfo" class="p-6 space-y-4 text-xs">
            <div id="profileInfoError" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>
            <form onsubmit="handleProfileSave(event)" class="space-y-4">
              <div class="flex items-center gap-4">
                <div class="relative w-16 h-16 rounded-2xl bg-[#E5382E] text-white flex items-center justify-center font-bold text-lg overflow-hidden border border-[#ECECF1]">
                  <img id="profileAvatarPreview" src="" alt="Avatar" class="w-full h-full object-cover hidden" />
                  <span id="profileAvatarInitial">LB</span>
                </div>
                <div class="space-y-1">
                  <label class="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#17171C] cursor-pointer">
                    <span class="material-symbols-outlined text-sm text-[#E5382E]">photo_camera</span>
                    <span>Tải ảnh đại diện</span>
                    <input type="file" accept="image/*" onchange="previewAvatar(event)" class="hidden" />
                  </label>
                  <div class="text-[10px] text-[#6E6E7A]">Hỗ trợ JPG, PNG (tối đa 2MB)</div>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-[#17171C] mb-1">Họ Và Tên</label>
                  <input type="text" id="profileFullName" value="Lê Quốc Bảo" required class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                </div>
                <div>
                  <label class="block font-bold text-[#17171C] mb-1">Số Điện Thoại</label>
                  <input type="tel" id="profilePhone" value="0912 345 678" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                </div>
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Địa Chỉ Email (Chỉ đọc)</label>
                <input type="email" value="bao.le@techcorp.vn" disabled class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-slate-100 font-mono text-slate-500 cursor-not-allowed" />
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Chức Danh Chuyên Môn</label>
                <input type="text" value="Senior Backend Engineer / Tech Lead" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Tiểu Sử Ngắn</label>
                <textarea rows="2" class="w-full px-3 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]">Đam mê kiến trúc Microservices chịu tải cao và hệ thống thanh toán thời gian thực.</textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2 border-t border-[#ECECF1]">
                <button type="button" onclick="closeAllModals()" class="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-[#F8FAFC] cursor-pointer">Hủy</button>
                <button type="submit" class="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">Lưu Thay Đổi</button>
              </div>
            </form>
          </div>
          <div id="profilePanePwd" class="hidden p-6 space-y-4 text-xs">
            <div id="profilePwdError" class="hidden p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"></div>
            <form onsubmit="handlePasswordChange(event)" class="space-y-4">
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Mật Khẩu Hiện Tại</label>
                <div class="relative">
                  <input type="password" id="pwdCurrent" required placeholder="••••••••" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                  <button type="button" onclick="togglePasswordVisibility('pwdCurrent', 'pwdCurrentEye')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                    <span class="material-symbols-outlined text-base" id="pwdCurrentEye">visibility</span>
                  </button>
                </div>
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Mật Khẩu Mới (Tối thiểu 8 ký tự)</label>
                <div class="relative">
                  <input type="password" id="pwdNew" required placeholder="••••••••" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                  <button type="button" onclick="togglePasswordVisibility('pwdNew', 'pwdNewEye')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                    <span class="material-symbols-outlined text-base" id="pwdNewEye">visibility</span>
                  </button>
                </div>
              </div>
              <div>
                <label class="block font-bold text-[#17171C] mb-1">Xác Nhận Mật Khẩu Mới</label>
                <div class="relative">
                  <input type="password" id="pwdConfirm" required placeholder="••••••••" class="w-full pl-3 pr-9 py-2 rounded-lg border border-[#ECECF1] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#E5382E]" />
                  <button type="button" onclick="togglePasswordVisibility('pwdConfirm', 'pwdConfirmEye')" class="absolute right-2.5 top-2.5 text-[#6E6E7A] hover:text-[#17171C] cursor-pointer">
                    <span class="material-symbols-outlined text-base" id="pwdConfirmEye">visibility</span>
                  </button>
                </div>
              </div>
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-[#6E6E7A] space-y-1">
                <div class="font-bold text-[#17171C]">Quy chuẩn an toàn mật khẩu:</div>
                <div>• Tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường và chữ số.</div>
                <div>• Mật khẩu được mã hóa an toàn theo tiêu chuẩn bảo mật quốc tế.</div>
              </div>
              <div class="flex justify-end gap-2 pt-2 border-t border-[#ECECF1]">
                <button type="button" onclick="closeAllModals()" class="px-4 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-[#F8FAFC] cursor-pointer">Hủy</button>
                <button type="submit" class="tactile-btn px-4 py-2 rounded-lg bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">Cập Nhật Mật Khẩu</button>
              </div>
            </form>
            <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] space-y-1.5 text-[11px]">
              <div class="text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider flex items-center gap-1">
                <span class="material-symbols-outlined text-xs text-[#E5382E]">tune</span>
                <span>Kiểm thử nhanh các luồng nghiệp vụ:</span>
              </div>
              <div class="flex flex-wrap gap-1">
                <button type="button" onclick="testPasswordChangeCase('valid')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 font-medium cursor-pointer">Đổi mật khẩu chuẩn</button>
                <button type="button" onclick="testPasswordChangeCase('wrong_current')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 font-medium cursor-pointer">Mật khẩu hiện tại sai</button>
                <button type="button" onclick="testPasswordChangeCase('mismatch')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-amber-700 font-medium cursor-pointer">Mật khẩu không khớp</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. LOGOUT CONFIRMATION MODAL (UC-COM-03) -->
      <div id="logoutModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-sm p-6 space-y-4 animate-pop-in text-center">
          <div class="w-12 h-12 rounded-full bg-rose-50 text-[#E5382E] flex items-center justify-center mx-auto">
            <span class="material-symbols-outlined text-2xl">logout</span>
          </div>
          <div class="space-y-1">
            <h3 class="text-base font-bold text-[#0E1424]">Xác Nhận Đăng Xuất</h3>
            <p class="text-xs text-[#6E6E7A] leading-relaxed">
              Bạn có chắc chắn muốn kết thúc phiên làm việc hiện tại? Toàn bộ phiên xác thực trên thiết bị này sẽ được đóng lại an toàn.
            </p>
          </div>
          <div class="flex items-center justify-center gap-2 pt-2">
            <button onclick="closeModal('logoutModal')" class="tactile-btn flex-1 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">Hủy Bỏ</button>
            <button onclick="confirmLogout()" class="tactile-btn flex-1 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs cursor-pointer">Đăng Xuất</button>
          </div>
        </div>
      </div>

      <!-- 6. SESSION TIMEOUT & RENEWAL MODAL (UC-COM-02) -->
      <div id="sessionTimeoutModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-sm p-6 space-y-4 animate-pop-in text-center">
          <div class="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <span class="material-symbols-outlined text-2xl">hourglass_empty</span>
          </div>
          <div class="space-y-1">
            <h3 class="text-base font-bold text-[#0E1424]">Phiên Làm Việc Sắp Hết Hạn</h3>
            <p class="text-xs text-[#6E6E7A] leading-relaxed">
              Vì lý do bảo mật, phiên làm việc sẽ tự động đóng sau ít phút nếu không có thao tác. Bạn có muốn tiếp tục làm việc không?
            </p>
          </div>
          <div class="flex items-center justify-center gap-2 pt-2">
            <button onclick="confirmLogout()" class="tactile-btn flex-1 py-2 rounded-lg border border-[#ECECF1] text-xs font-semibold text-[#6E6E7A] hover:bg-slate-50 cursor-pointer">Đăng Xuất</button>
            <button onclick="renewSession()" class="tactile-btn flex-1 py-2 rounded-lg bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-xs shadow-xs cursor-pointer">Gia Hạn Ngay</button>
          </div>
          <div class="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] space-y-1.5 text-[11px] text-left">
            <div class="text-[10px] font-bold text-[#6E6E7A] uppercase tracking-wider flex items-center gap-1">
              <span class="material-symbols-outlined text-xs text-[#E5382E]">tune</span>
              <span>Kiểm thử các tình huống phiên:</span>
            </div>
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="testSessionCase('renew')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-emerald-700 font-medium cursor-pointer">Gia hạn chuẩn</button>
              <button type="button" onclick="testSessionCase('expired')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-700 font-medium cursor-pointer">Hết hạn phiên</button>
              <button type="button" onclick="testSessionCase('tamper')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-amber-700 font-medium cursor-pointer">Phiên bất thường</button>
              <button type="button" onclick="testSessionCase('locked')" class="px-2 py-0.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-rose-800 font-medium cursor-pointer">Tài khoản bị khóa</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 7. LOCKED CONTENT MODAL (UC-GUEST-02 TH2) -->
      <div id="lockedContentModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-md p-6 space-y-4 animate-pop-in text-center">
          <div class="w-14 h-14 rounded-2xl bg-slate-100 text-[#0E1424] flex items-center justify-center mx-auto border border-slate-200">
            <span class="material-symbols-outlined text-3xl text-amber-600">lock</span>
          </div>
          <div class="space-y-1">
            <h3 class="text-base font-bold text-[#0E1424]">Nội Dung Thuộc Chương Trình Học Viên</h3>
            <p class="text-xs text-[#6E6E7A] leading-relaxed">
              Bài học <strong class="text-[#0E1424]" id="lockedLessonTitle">Bài học chuyên sâu</strong> (<span id="lockedLessonType">Video bài giảng</span>) dành riêng cho học viên chính thức đã ghi danh khóa học.
            </p>
          </div>
          <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 text-left space-y-1">
            <div class="font-bold flex items-center gap-1.5 text-amber-950">
              <span class="material-symbols-outlined text-sm">stars</span>
              <span>Đặc quyền khi ghi danh:</span>
            </div>
            <div>• Mở khóa toàn bộ 48 giờ video VOD &amp; bài tập Lab thực hành</div>
            <div>• Tham gia thi trắc nghiệm tính giờ &amp; cấp chứng chỉ Ed25519</div>
            <div>• Hỏi đáp trực tiếp 1-1 cùng TS. Nguyễn Hoàng Nam</div>
          </div>
          <div class="flex flex-col gap-2 pt-2">
            <button onclick="closeModal('lockedContentModal'); typeof openEnrollModal === 'function' ? openEnrollModal() : window.location.href='course-detail.html';" class="tactile-btn w-full py-2.5 rounded-xl bg-[#E5382E] text-white font-bold text-xs shadow-xs hover:bg-[#CC2E25] cursor-pointer">
              Ghi Danh Khóa Học Ngay (2,490,000 đ)
            </button>
            <button onclick="closeModal('lockedContentModal'); openLoginModal();" class="tactile-btn w-full py-2 rounded-xl border border-[#ECECF1] bg-white text-[#17171C] font-semibold text-xs hover:bg-slate-50 cursor-pointer">
              Đã có tài khoản? Đăng nhập ngay
            </button>
          </div>
        </div>
      </div>

      <!-- 8. ALL NOTIFICATIONS DETAIL MODAL -->
      <div id="allNotificationsModal" class="lms-modal hidden fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col animate-pop-in overflow-hidden">
          <div class="p-4 sm:p-5 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center">
                <span class="material-symbols-outlined text-xl">notifications_active</span>
              </div>
              <div>
                <h3 class="text-base font-bold text-[#0E1424]">Chi Tiết Thông Báo</h3>
                <p class="text-xs text-[#6E6E7A]">Toàn bộ thông báo hoạt động học tập và hệ thống</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="markAllNotifsAsRead()" class="tactile-btn px-3 py-1.5 text-xs font-semibold text-[#E5382E] hover:bg-[#FDECEB] rounded-lg border border-[#FBD8D6] cursor-pointer">
                Đọc tất cả
              </button>
              <button onclick="closeModal('allNotificationsModal')" class="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer">
                <span class="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
          </div>
          <div class="p-4 sm:p-5 overflow-y-auto flex-1 custom-scrollbar space-y-3" id="allNotifsModalList">
            <!-- Rendered by window.renderNotifications() -->
          </div>
          <div class="p-3.5 border-t border-[#ECECF1] bg-[#F8FAFC] flex items-center justify-between text-xs text-[#6E6E7A]">
            <span id="allNotifsModalSummary">Hiển thị thông báo</span>
            <button onclick="closeModal('allNotificationsModal')" class="tactile-btn px-4 py-2 bg-white hover:bg-slate-100 text-[#17171C] font-semibold rounded-xl border border-[#ECECF1] cursor-pointer">
              Đóng
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(container);
  };

  // Auto-render notifications and ensure modals on load
  document.addEventListener('DOMContentLoaded', function () {
    window.ensureGlobalModalsExist();
    window.renderNotifications();
  });

})();
