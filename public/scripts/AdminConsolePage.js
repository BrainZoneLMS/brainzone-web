
    // Tab Controller for Admin Use Cases
    function switchAdminTab(tabId) {
      const allTabs = [
        'home',
        'approvalNew',
        'approvalUpdate',
        'violations',
        'categories',
        'users',
        'audit',
        'dashboard',
        'services'
      ];

      const tabMetadata = {
        home: {
          title: 'Bảng Điều Khiển Quản Trị Hệ Thống',
          desc: 'Tổng quan tình trạng vận hành toàn sàn, các nhiệm vụ phê duyệt cần xử lý và cảnh báo hạ tầng quan trọng.',
          breadcrumb: 'Trang chủ Dashboard'
        },
        approvalNew: {
          title: 'Kiểm Duyệt Xuất Bản Khóa Học Mới',
          desc: 'Thẩm định nội dung đề cương, video bài giảng và tài liệu của các khóa học đang chờ duyệt phát hành lần đầu.',
          breadcrumb: 'Kiểm duyệt khóa mới'
        },
        approvalUpdate: {
          title: 'Kiểm Duyệt Bản Cập Nhật Khóa Học',
          desc: 'Thẩm định bản nháp sửa đổi song song để đảm bảo khóa học đang chạy không bị gián đoạn trước khi hợp nhất.',
          breadcrumb: 'Duyệt bản cập nhật'
        },
        violations: {
          title: 'Giám Sát & Xử Lý Khóa Học Vi Phạm',
          desc: 'Tiếp nhận báo cáo vi phạm, thực hiện tạm ẩn hoặc gỡ bỏ khóa học vi phạm chính sách hoặc bản quyền.',
          breadcrumb: 'Khóa học vi phạm'
        },
        categories: {
          title: 'Quản Trị Danh Mục & Chủ Đề Đào Tạo',
          desc: 'Quản lý cây danh mục phân cấp phục vụ tra cứu, phân loại và điều hướng khóa học trên toàn hệ thống.',
          breadcrumb: 'Danh mục & Chủ đề'
        },
        users: {
          title: 'Người dùng & phân quyền',
          desc: 'Quản lý tài khoản, phân quyền và kiểm soát truy cập toàn sàn.',
          breadcrumb: 'Người dùng & Phân quyền'
        },
        audit: {
          title: 'Nhật Ký Kiểm Toán An Ninh Hệ Thống',
          desc: 'Truy vết bất biến lịch sử các thao tác quản trị quan trọng phục vụ đối soát và an toàn thông tin.',
          breadcrumb: 'Nhật ký kiểm toán'
        },
        dashboard: {
          title: 'Báo Cáo Hoạt Động & Tăng Trưởng Toàn Sàn',
          desc: 'Khai thác các chỉ số tổng thể về số lượng học viên, khóa học hoạt động, lượt ghi danh và tỷ lệ hoàn thành.',
          breadcrumb: 'Báo cáo toàn sàn'
        },
        services: {
          title: 'Giám Sát Sức Khỏe Hạ Tầng 6 Microservices',
          desc: 'Theo dõi thời gian thực trạng thái hoạt động UP/DOWN, độ trễ P99 và tài nguyên của 6 Microservices cốt lõi.',
          breadcrumb: 'Giám sát Microservices'
        }
      };

      allTabs.forEach(t => {
        const pane = document.getElementById('pane' + t.charAt(0).toUpperCase() + t.slice(1));
        const btn = document.getElementById('navTab' + t.charAt(0).toUpperCase() + t.slice(1));
        if (pane) pane.classList.add('hidden');
        if (btn) {
          btn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center justify-between group cursor-pointer';
          // If button has simple flex without justify-between
          if (t === 'categories' || t === 'users' || t === 'audit' || t === 'dashboard') {
            btn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-semibold rounded-xl text-[#6E6E7A] hover:text-[#0E1424] hover:bg-slate-50 border border-transparent transition-all flex items-center gap-2.5 group cursor-pointer';
          }
        }
      });

      const activePane = document.getElementById('pane' + tabId.charAt(0).toUpperCase() + tabId.slice(1));
      const activeBtn = document.getElementById('navTab' + tabId.charAt(0).toUpperCase() + tabId.slice(1));
      if (activePane) activePane.classList.remove('hidden');
      if (activeBtn) {
        if (tabId === 'categories' || tabId === 'users' || tabId === 'audit' || tabId === 'dashboard') {
          activeBtn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-bold rounded-xl text-white bg-[#A8241D] border border-[#A8241D] transition-all flex items-center gap-2.5 group cursor-pointer shadow-xs';
        } else {
          activeBtn.className = 'w-full text-left px-3.5 py-2.5 text-xs font-bold rounded-xl text-white bg-[#A8241D] border border-[#A8241D] transition-all flex items-center justify-between group cursor-pointer shadow-xs';
        }
      }

      const meta = tabMetadata[tabId];
      if (meta) {
        const titleEl = document.getElementById('pageTitle');
        const descEl = document.getElementById('pageDescription');
        const breadcrumbEl = document.getElementById('breadcrumbCurrent');
        if (titleEl) titleEl.innerText = meta.title;
        if (descEl) descEl.innerText = meta.desc;
        if (breadcrumbEl) breadcrumbEl.innerText = meta.breadcrumb;
      }

      const contextBar = document.getElementById('pageContextBar');
      if (contextBar) {
        if (tabId === 'users') {
          contextBar.classList.add('hidden');
        } else {
          contextBar.classList.remove('hidden');
        }
      }

      // Render active pane data & charts when tab is switched
      if (tabId === 'home') {
        setTimeout(initHomeDashboardCharts, 50);
      } else if (tabId === 'approvalNew') {
        renderApprovalNew();
      } else if (tabId === 'approvalUpdate') {
        renderApprovalUpdate();
      } else if (tabId === 'violations') {
        renderViolations();
      } else if (tabId === 'categories') {
        renderCategories();
      } else if (tabId === 'users') {
        renderUsers();
      } else if (tabId === 'audit') {
        if (window.__reactAuditManaged) {
          if (typeof window.__onReactAuditTabOpen === 'function') {
            window.__onReactAuditTabOpen();
          }
        } else {
          renderAudit();
        }
      } else if (tabId === 'dashboard') {
        setTimeout(initGrowthChart, 50);
      } else if (tabId === 'services') {
        setTimeout(initLatencyChart, 50);
      }

      // Close mobile sidebar if open
      const sidebar = document.getElementById('adminSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      if (sidebar && !sidebar.classList.contains('-translate-x-full') && window.innerWidth < 1024) {
        toggleMobileSidebar();
      }
    }

    // ================= HOME DASHBOARD CHARTS CONTROLLER =================
    let homeOverviewChartInstance = null;
    let homeDistributionChartInstance = null;

    function initHomeDashboardCharts() {
      // 1. Overview Activity Chart (7 days)
      const ctx1 = document.getElementById('homeOverviewChart');
      if (ctx1 && typeof Chart !== 'undefined') {
        if (homeOverviewChartInstance) {
          homeOverviewChartInstance.destroy();
        }
        const canvasCtx1 = ctx1.getContext('2d');
        const redGrad = canvasCtx1.createLinearGradient(0, 0, 0, 260);
        redGrad.addColorStop(0, 'rgba(229, 56, 46, 0.22)');
        redGrad.addColorStop(1, 'rgba(229, 56, 46, 0.0)');

        const navyGrad = canvasCtx1.createLinearGradient(0, 0, 0, 260);
        navyGrad.addColorStop(0, 'rgba(14, 20, 36, 0.12)');
        navyGrad.addColorStop(1, 'rgba(14, 20, 36, 0.0)');

        homeOverviewChartInstance = new Chart(ctx1, {
          type: 'line',
          data: {
            labels: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Hôm nay'],
            datasets: [
              {
                label: 'Lượt học bài giảng (Sessions)',
                data: [1240, 1450, 1380, 1620, 1750, 2100, 1842],
                borderColor: '#0E1424',
                backgroundColor: navyGrad,
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointBackgroundColor: '#FFFFFF',
                pointBorderColor: '#0E1424',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
              },
              {
                label: 'Lượt ghi danh mới',
                data: [185, 240, 210, 310, 290, 452, 380],
                borderColor: '#E5382E',
                backgroundColor: redGrad,
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointBackgroundColor: '#FFFFFF',
                pointBorderColor: '#E5382E',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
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
                position: 'top',
                labels: {
                  boxWidth: 12,
                  font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' },
                  color: '#6E6E7A'
                }
              },
              tooltip: {
                backgroundColor: '#0E1424',
                titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
                bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
                padding: 10,
                cornerRadius: 8
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { font: { family: 'Plus Jakarta Sans', size: 11 }, color: '#6E6E7A' }
              },
              y: {
                grid: { color: '#F1F1F4' },
                ticks: { font: { family: 'JetBrains Mono', size: 11 }, color: '#6E6E7A' }
              }
            }
          }
        });
      }

      // 2. Course Distribution Doughnut Chart
      const ctx2 = document.getElementById('homeDistributionChart');
      if (ctx2 && typeof Chart !== 'undefined') {
        if (homeDistributionChartInstance) {
          homeDistributionChartInstance.destroy();
        }
        homeDistributionChartInstance = new Chart(ctx2, {
          type: 'doughnut',
          data: {
            labels: ['Đang mở', 'Chờ duyệt', 'Cập nhật', 'Vi phạm'],
            datasets: [
              {
                data: [18, 2, 2, 1],
                backgroundColor: ['#10B981', '#E5382E', '#F59E0B', '#F43F5E'],
                borderWidth: 2,
                borderColor: '#FFFFFF'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: '#0E1424',
                titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
                bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                  label: function(context) {
                    const val = context.parsed;
                    const total = 23;
                    const pct = ((val / total) * 100).toFixed(1);
                    return ` ${context.label}: ${val} khóa (${pct}%)`;
                  }
                }
              }
            }
          }
        });
      }
    }

    // ================= TIME-SERIES CHARTS CONTROLLER =================
    let growthChartInstance = null;
    let latencyChartInstance = null;
    let currentRange = '7d';

    const growthDatasets = {
      '24h': {
        labels: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
        enrollments: [18, 10, 24, 68, 85, 94, 145, 102],
        activeUsers: [120, 60, 140, 420, 580, 640, 890, 720],
        peak: '145 lượt (Lúc 18:00)',
        avg: '68 lượt / 3h',
        total: '546 lượt (+12.5%)',
        span: 'Dữ liệu 24 giờ qua (Múi giờ GMT+7)'
      },
      '7d': {
        labels: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'],
        enrollments: [185, 240, 210, 310, 290, 452, 380],
        activeUsers: [920, 1150, 1080, 1340, 1410, 1842, 1690],
        peak: '452 lượt (Thứ 7)',
        avg: '295 lượt / ngày',
        total: '2,067 lượt (+18.4%)',
        span: 'Dữ liệu 7 ngày từ 16/09/2026 - 22/09/2026'
      },
      '30d': {
        labels: ['Tuần 1 (01-07)', 'Tuần 2 (08-14)', 'Tuần 3 (15-21)', 'Tuần 4 (22-28)'],
        enrollments: [1420, 1680, 1950, 2340],
        activeUsers: [4200, 4800, 5600, 6420],
        peak: '2,340 lượt (Tuần 4)',
        avg: '1,847 lượt / tuần',
        total: '7,390 lượt (+22.1%)',
        span: 'Dữ liệu 30 ngày qua (Tháng 09/2026)'
      },
      '12m': {
        labels: ['T10', 'T11', 'T12', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09'],
        enrollments: [3200, 3800, 4200, 3900, 4500, 5100, 5800, 6400, 7100, 7900, 8600, 9450],
        activeUsers: [9800, 11200, 12800, 12100, 13900, 15400, 17200, 19000, 21500, 23800, 26400, 28900],
        peak: '9,450 lượt (Tháng 09)',
        avg: '5,837 lượt / tháng',
        total: '70,050 lượt (+38.6%)',
        span: 'Dữ liệu 12 tháng liên tục (10/2025 - 09/2026)'
      }
    };

    function initGrowthChart() {
      const ctx = document.getElementById('growthTimeChart');
      if (!ctx || typeof Chart === 'undefined') return;

      const dataConfig = growthDatasets[currentRange];
      if (growthChartInstance) {
        growthChartInstance.destroy();
      }

      const canvasCtx = ctx.getContext('2d');
      const redGrad = canvasCtx.createLinearGradient(0, 0, 0, 280);
      redGrad.addColorStop(0, 'rgba(229, 56, 46, 0.25)');
      redGrad.addColorStop(1, 'rgba(229, 56, 46, 0.0)');

      const navyGrad = canvasCtx.createLinearGradient(0, 0, 0, 280);
      navyGrad.addColorStop(0, 'rgba(14, 20, 36, 0.12)');
      navyGrad.addColorStop(1, 'rgba(14, 20, 36, 0.0)');

      growthChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: dataConfig.labels,
          datasets: [
            {
              label: 'Lượt ghi danh mới',
              data: dataConfig.enrollments,
              borderColor: '#E5382E',
              backgroundColor: redGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#E5382E',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6
            },
            {
              label: 'Học viên tích cực trực tuyến',
              data: dataConfig.activeUsers,
              borderColor: '#0E1424',
              backgroundColor: navyGrad,
              fill: true,
              tension: 0.35,
              borderWidth: 2,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: '#0E1424',
              pointBorderWidth: 2,
              pointRadius: 3.5,
              pointHoverRadius: 5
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
              backgroundColor: '#0E1424',
              titleFont: { family: 'Be Vietnam Pro', size: 12, weight: 'bold' },
              bodyFont: { family: 'JetBrains Mono', size: 11 },
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#6E6E7A'
              }
            },
            y: {
              border: { dash: [4, 4] },
              grid: { color: '#ECECF1' },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#6E6E7A'
              }
            }
          }
        }
      });
    }

    function setTimeRange(rangeKey) {
      currentRange = rangeKey;
      const dataConfig = growthDatasets[rangeKey];
      if (!dataConfig) return;

      ['24h', '7d', '30d', '12m'].forEach(k => {
        const b = document.getElementById('btnTime' + k);
        if (b) {
          if (k === rangeKey) {
            b.className = 'time-filter-btn px-3 py-1.5 font-bold rounded-lg text-[#E5382E] bg-white shadow-xs border border-[#ECECF1] transition-all cursor-pointer';
          } else {
            b.className = 'time-filter-btn px-3 py-1.5 font-semibold rounded-lg text-[#6E6E7A] hover:text-[#17171C] transition-all cursor-pointer';
          }
        }
      });

      const peakEl = document.getElementById('chartMetricPeak');
      const avgEl = document.getElementById('chartMetricAvg');
      const totalEl = document.getElementById('chartMetricTotal');
      const spanEl = document.getElementById('chartTimeSpanLabel');

      if (peakEl) peakEl.innerText = dataConfig.peak;
      if (avgEl) avgEl.innerText = dataConfig.avg;
      if (totalEl) totalEl.innerText = dataConfig.total;
      if (spanEl) spanEl.innerText = dataConfig.span;

      initGrowthChart();
      showToast('Đổi khoảng thời gian', `Đã cập nhật sơ đồ xu hướng mốc ${rangeKey.toUpperCase()}`, 'info');
    }

    function initLatencyChart() {
      const ctx = document.getElementById('latencyStreamChart');
      if (!ctx || typeof Chart === 'undefined') return;

      if (latencyChartInstance) {
        latencyChartInstance.destroy();
      }

      latencyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: ['10:00', '10:10', '10:20', '10:30', '10:40', '10:50', '11:00'],
          datasets: [
            {
              label: 'Xác thực & User (Auth)',
              data: [12, 14, 15, 13, 16, 14, 14],
              borderColor: '#2563EB',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Khóa học & Nội dung',
              data: [20, 22, 25, 21, 23, 22, 22],
              borderColor: '#E5382E',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Ghi danh & Tiến độ',
              data: [8, 9, 10, 9, 8, 9, 9],
              borderColor: '#10B981',
              backgroundColor: 'transparent',
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            },
            {
              label: 'Media Transcoder',
              data: [180, 210, 340, 290, 420, 380, 350],
              borderColor: '#F59E0B',
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              fill: true,
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0E1424',
              titleFont: { family: 'Be Vietnam Pro', size: 12 },
              bodyFont: { family: 'JetBrains Mono', size: 11 },
              padding: 8,
              cornerRadius: 6
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'JetBrains Mono', size: 10 }, color: '#6E6E7A' }
            },
            y: {
              border: { dash: [3, 3] },
              grid: { color: '#ECECF1' },
              ticks: { font: { family: 'JetBrains Mono', size: 10 }, color: '#6E6E7A' }
            }
          }
        }
      });
    }

    // ================= GLOBAL PAGINATION UTILITY =================
    function renderPaginationBar(containerId, infoId, totalItems, currentPage, pageSize, onPageChangeName) {
      const container = document.getElementById(containerId);
      const infoEl = document.getElementById(infoId);
      if (!container) return;

      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
      const endItem = Math.min(currentPage * pageSize, totalItems);

      if (infoEl) {
        if (totalItems === 0) {
          infoEl.innerHTML = `<span class="text-rose-600 font-semibold flex items-center gap-1"><span class="material-symbols-outlined text-xs">search_off</span> Không tìm thấy kết quả phù hợp</span>`;
        } else {
          infoEl.innerHTML = `Hiển thị <span class="font-bold text-[#0E1424] font-mono">${startItem}-${endItem}</span> trên tổng số <span class="font-bold text-[#0E1424] font-mono">${totalItems}</span> bản ghi`;
        }
      }

      if (totalItems === 0) {
        container.innerHTML = '';
        return;
      }

      let html = '';
      const prevDisabled = currentPage <= 1;
      html += `<button onclick="${prevDisabled ? '' : `${onPageChangeName}(${currentPage - 1})`}"
        ${prevDisabled ? 'disabled' : ''}
        class="px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold ${prevDisabled ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]' : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'} flex items-center gap-0.5">
        <span class="material-symbols-outlined text-sm">chevron_left</span>
        <span>Trước</span>
      </button>`;

      for (let p = 1; p <= totalPages; p++) {
        const isActive = p === currentPage;
        html += `<button onclick="${onPageChangeName}(${p})"
          class="w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            isActive
              ? 'bg-[#E5382E] text-white shadow-xs'
              : 'border border-[#ECECF1] hover:bg-slate-100 text-[#17171C]'
          }">
          ${p}
        </button>`;
      }

      const nextDisabled = currentPage >= totalPages;
      html += `<button onclick="${nextDisabled ? '' : `${onPageChangeName}(${currentPage + 1})`}"
        ${nextDisabled ? 'disabled' : ''}
        class="px-2.5 py-1 rounded-lg border border-[#ECECF1] text-xs font-semibold ${nextDisabled ? 'opacity-40 cursor-not-allowed text-[#A6A6B0]' : 'hover:bg-slate-100 text-[#17171C] cursor-pointer'} flex items-center gap-0.5">
        <span>Sau</span>
        <span class="material-symbols-outlined text-sm">chevron_right</span>
      </button>`;

      container.innerHTML = html;
    }

    // ================= 1. PANE APPROVAL NEW (KIỂM DUYỆT KHÓA MỚI) =================
    const approvalNewState = {
      page: 1,
      pageSize: 3,
      category: 'ALL',
      search: ''
    };

    function setApprovalNewCategory(cat, btn) {
      approvalNewState.category = cat;
      approvalNewState.page = 1;

      document.querySelectorAll('#paneApprovalNew .approval-new-filter-btn').forEach(b => {
        b.className = 'approval-new-filter-btn px-3.5 py-2 rounded-xl bg-white text-[#6E6E7A] hover:text-[#17171C] font-semibold text-sm border border-[#ECECF1] transition-all cursor-pointer shadow-2xs';
      });
      if (btn) {
        btn.className = 'approval-new-filter-btn px-3.5 py-2 rounded-xl bg-[#FDECEB] text-[#E5382E] font-bold text-sm border border-[#FBD8D6] transition-all cursor-pointer shadow-2xs';
      }

      renderApprovalNew();
    }

    function handleApprovalNewSearch(val) {
      const clearBtn = document.getElementById('approvalNewClearBtn');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !val);
      }
      approvalNewState.search = val.trim();
      approvalNewState.page = 1;
      renderApprovalNew();
    }

    function searchApprovalNew() {
      const val = document.getElementById('approvalNewSearchInput')?.value || '';
      handleApprovalNewSearch(val);
    }

    function clearApprovalNewSearch() {
      const input = document.getElementById('approvalNewSearchInput');
      if (input) input.value = '';
      handleApprovalNewSearch('');
    }

    function resetApprovalNew() {
      const input = document.getElementById('approvalNewSearchInput');
      if (input) input.value = '';
      approvalNewState.search = '';
      approvalNewState.category = 'ALL';
      approvalNewState.page = 1;

      const firstBtn = document.querySelector('#paneApprovalNew .approval-new-filter-btn');
      setApprovalNewCategory('ALL', firstBtn);
    }

    function setApprovalNewPage(page) {
      approvalNewState.page = page;
      renderApprovalNew();
    }

    function renderApprovalNew() {
      const items = Array.from(document.querySelectorAll('#approvalNewContainer .approval-new-item'));
      const searchLower = approvalNewState.search.toLowerCase();

      const filtered = items.filter(it => {
        const title = (it.getAttribute('data-title') || '').toLowerCase();
        const instructor = (it.getAttribute('data-instructor') || '').toLowerCase();
        const cat = it.getAttribute('data-category') || '';

        const matchSearch = !searchLower || title.includes(searchLower) || instructor.includes(searchLower);
        const matchCat = approvalNewState.category === 'ALL' || cat === approvalNewState.category;
        return matchSearch && matchCat;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / approvalNewState.pageSize));
      if (approvalNewState.page > totalPages) approvalNewState.page = totalPages;

      const startIndex = (approvalNewState.page - 1) * approvalNewState.pageSize;
      const endIndex = startIndex + approvalNewState.pageSize;

      items.forEach(it => {
        const idx = filtered.indexOf(it);
        if (idx >= startIndex && idx < endIndex) {
          it.style.display = '';
        } else {
          it.style.display = 'none';
        }
      });

      renderPaginationBar(
        'approvalNewPaginationControls',
        'approvalNewPaginationInfo',
        totalItems,
        approvalNewState.page,
        approvalNewState.pageSize,
        'setApprovalNewPage'
      );
    }

    // ================= 2. PANE APPROVAL UPDATE (DUYỆT BẢN CẬP NHẬT) =================
    const approvalUpdateState = {
      page: 1,
      pageSize: 3,
      search: ''
    };

    function handleApprovalUpdateSearch(val) {
      const clearBtn = document.getElementById('approvalUpdateClearBtn');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !val);
      }
      approvalUpdateState.search = val.trim();
      approvalUpdateState.page = 1;
      renderApprovalUpdate();
    }

    function searchApprovalUpdate() {
      const val = document.getElementById('approvalUpdateSearchInput')?.value || '';
      handleApprovalUpdateSearch(val);
    }

    function clearApprovalUpdateSearch() {
      const input = document.getElementById('approvalUpdateSearchInput');
      if (input) input.value = '';
      handleApprovalUpdateSearch('');
    }

    function resetApprovalUpdate() {
      const input = document.getElementById('approvalUpdateSearchInput');
      if (input) input.value = '';
      approvalUpdateState.search = '';
      approvalUpdateState.page = 1;
      renderApprovalUpdate();
    }

    function setApprovalUpdatePage(page) {
      approvalUpdateState.page = page;
      renderApprovalUpdate();
    }

    function renderApprovalUpdate() {
      const items = Array.from(document.querySelectorAll('#approvalUpdateContainer .approval-update-item'));
      const searchLower = approvalUpdateState.search.toLowerCase();

      const filtered = items.filter(it => {
        const title = (it.getAttribute('data-title') || '').toLowerCase();
        const instructor = (it.getAttribute('data-instructor') || '').toLowerCase();
        return !searchLower || title.includes(searchLower) || instructor.includes(searchLower);
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / approvalUpdateState.pageSize));
      if (approvalUpdateState.page > totalPages) approvalUpdateState.page = totalPages;

      const startIndex = (approvalUpdateState.page - 1) * approvalUpdateState.pageSize;
      const endIndex = startIndex + approvalUpdateState.pageSize;

      items.forEach(it => {
        const idx = filtered.indexOf(it);
        if (idx >= startIndex && idx < endIndex) {
          it.style.display = '';
        } else {
          it.style.display = 'none';
        }
      });

      renderPaginationBar(
        'approvalUpdatePaginationControls',
        'approvalUpdatePaginationInfo',
        totalItems,
        approvalUpdateState.page,
        approvalUpdateState.pageSize,
        'setApprovalUpdatePage'
      );
    }

    // ================= 3. PANE VIOLATIONS (XỬ LÝ VI PHẠM) =================
    const violationState = {
      page: 1,
      pageSize: 4,
      search: '',
      status: 'ALL'
    };

    function handleViolationSearch(val) {
      const clearBtn = document.getElementById('violationClearBtn');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !val);
      }
      violationState.search = val.trim();
      violationState.page = 1;
      renderViolations();
    }

    function searchViolationTable() {
      const val = document.getElementById('violationSearchInput')?.value || '';
      const status = document.getElementById('violationStatusFilter')?.value || 'ALL';
      violationState.search = val.trim();
      violationState.status = status;
      violationState.page = 1;
      renderViolations();
    }

    function clearViolationSearch() {
      const input = document.getElementById('violationSearchInput');
      if (input) input.value = '';
      handleViolationSearch('');
    }

    function resetViolationTable() {
      const input = document.getElementById('violationSearchInput');
      const select = document.getElementById('violationStatusFilter');
      if (input) input.value = '';
      if (select) select.value = 'ALL';
      violationState.search = '';
      violationState.status = 'ALL';
      violationState.page = 1;
      renderViolations();
    }

    function filterViolationTable(query) {
      handleViolationSearch(query);
    }

    function setViolationPage(page) {
      violationState.page = page;
      renderViolations();
    }

    function renderViolations() {
      const rows = Array.from(document.querySelectorAll('#violationTableBody .violation-row'));
      const searchLower = violationState.search.toLowerCase();

      const filtered = rows.filter(r => {
        const title = (r.querySelector('.course-title')?.innerText || '').toLowerCase();
        const status = r.getAttribute('data-status') || '';

        const matchSearch = !searchLower || title.includes(searchLower);
        const matchStatus = violationState.status === 'ALL' || status === violationState.status;
        return matchSearch && matchStatus;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / violationState.pageSize));
      if (violationState.page > totalPages) violationState.page = totalPages;

      const startIndex = (violationState.page - 1) * violationState.pageSize;
      const endIndex = startIndex + violationState.pageSize;

      rows.forEach(r => {
        const idx = filtered.indexOf(r);
        if (idx >= startIndex && idx < endIndex) {
          r.style.display = '';
        } else {
          r.style.display = 'none';
        }
      });

      renderPaginationBar(
        'violationPaginationControls',
        'violationPaginationInfo',
        totalItems,
        violationState.page,
        violationState.pageSize,
        'setViolationPage'
      );
    }

    // ================= 4. PANE CATEGORIES (QUẢN LÝ DANH MỤC) =================
    const categoryState = {
      page: 1,
      pageSize: 6,
      search: '',
      status: 'ALL'
    };

    function executeCategorySearch() {
      const val = document.getElementById('categorySearchInput')?.value || '';
      const status = document.getElementById('categoryStatusFilter')?.value || 'ALL';
      categoryState.search = val.trim();
      categoryState.status = status;
      categoryState.page = 1;
      renderCategories();
    }

    function resetCategorySearch() {
      const input = document.getElementById('categorySearchInput');
      const select = document.getElementById('categoryStatusFilter');
      if (input) input.value = '';
      if (select) select.value = 'ALL';
      categoryState.search = '';
      categoryState.status = 'ALL';
      categoryState.page = 1;
      renderCategories();
    }

    function setCategoryPage(page) {
      categoryState.page = page;
      renderCategories();
    }

    function renderCategories() {
      const cards = Array.from(document.querySelectorAll('#categoryGrid .category-card'));
      const searchLower = categoryState.search.toLowerCase();

      const filtered = cards.filter(c => {
        const title = (c.getAttribute('data-title') || '').toLowerCase();
        const desc = (c.getAttribute('data-desc') || '').toLowerCase();
        const status = c.getAttribute('data-status') || '';

        const matchSearch = !searchLower || title.includes(searchLower) || desc.includes(searchLower);
        const matchStatus = categoryState.status === 'ALL' || status === categoryState.status;
        return matchSearch && matchStatus;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / categoryState.pageSize));
      if (categoryState.page > totalPages) categoryState.page = totalPages;

      const startIndex = (categoryState.page - 1) * categoryState.pageSize;
      const endIndex = startIndex + categoryState.pageSize;

      cards.forEach(c => {
        const idx = filtered.indexOf(c);
        if (idx >= startIndex && idx < endIndex) {
          c.style.display = '';
        } else {
          c.style.display = 'none';
        }
      });

      renderPaginationBar(
        'categoryPaginationControls',
        'categoryPaginationInfo',
        totalItems,
        categoryState.page,
        categoryState.pageSize,
        'setCategoryPage'
      );
    }

    // ================= 5. PANE USERS (NGƯỜI DÙNG & PHÂN QUYỀN) =================
    const userState = {
      page: 1,
      pageSize: 4,
      search: '',
      role: 'ALL',
      status: 'ALL'
    };

    function executeUserSearch() {
      const val = document.getElementById('userSearchInput')?.value || '';
      const role = document.getElementById('userRoleFilter')?.value || 'ALL';
      const status = document.getElementById('userStatusFilter')?.value || 'ALL';
      userState.search = val.trim();
      userState.role = role;
      userState.status = status;
      userState.page = 1;
      renderUsers();
    }

    function resetUserSearch() {
      const input = document.getElementById('userSearchInput');
      const roleSelect = document.getElementById('userRoleFilter');
      const statusSelect = document.getElementById('userStatusFilter');
      if (input) input.value = '';
      if (roleSelect) roleSelect.value = 'ALL';
      if (statusSelect) statusSelect.value = 'ALL';
      userState.search = '';
      userState.role = 'ALL';
      userState.status = 'ALL';
      userState.page = 1;
      renderUsers();
    }

    function filterUserTable(query) {
      executeUserSearch();
    }

    function setUserPage(page) {
      userState.page = page;
      renderUsers();
    }

    function renderUsers() {
      if (window.__reactUsersManaged) return;
      const rows = Array.from(document.querySelectorAll('#userTableBody .user-row'));
      const searchLower = userState.search.toLowerCase();

      const filtered = rows.filter(r => {
        const name = (r.getAttribute('data-name') || r.querySelector('.user-name')?.innerText || '').toLowerCase();
        const email = (r.getAttribute('data-email') || r.querySelector('.user-email')?.innerText || '').toLowerCase();
        const role = r.getAttribute('data-role') || (r.querySelector('.user-role-col')?.innerText || '').trim();
        const status = r.getAttribute('data-status') || '';

        const matchSearch = !searchLower || name.includes(searchLower) || email.includes(searchLower);
        const matchRole = userState.role === 'ALL' || role.includes(userState.role);
        const matchStatus = userState.status === 'ALL' || status === userState.status;

        return matchSearch && matchRole && matchStatus;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / userState.pageSize));
      if (userState.page > totalPages) userState.page = totalPages;

      const startIndex = (userState.page - 1) * userState.pageSize;
      const endIndex = startIndex + userState.pageSize;

      rows.forEach(r => {
        const idx = filtered.indexOf(r);
        if (idx >= startIndex && idx < endIndex) {
          r.style.display = '';
        } else {
          r.style.display = 'none';
        }
      });

      renderPaginationBar(
        'userPaginationControls',
        'userPaginationInfo',
        totalItems,
        userState.page,
        userState.pageSize,
        'setUserPage'
      );
    }

    // ================= 6. PANE AUDIT (NHẬT KÝ KIỂM TOÁN) =================
    const auditState = {
      page: 1,
      pageSize: 5,
      search: '',
      action: 'ALL'
    };

    function executeAuditSearch() {
      const val = document.getElementById('auditSearchInput')?.value || '';
      const action = document.getElementById('auditActionFilter')?.value || 'ALL';
      auditState.search = val.trim();
      auditState.action = action;
      auditState.page = 1;
      renderAudit();
    }

    function resetAuditSearch() {
      const input = document.getElementById('auditSearchInput');
      const select = document.getElementById('auditActionFilter');
      if (input) input.value = '';
      if (select) select.value = 'ALL';
      auditState.search = '';
      auditState.action = 'ALL';
      auditState.page = 1;
      renderAudit();
    }

    function filterAuditTable() {
      executeAuditSearch();
    }

    function setAuditPage(page) {
      auditState.page = page;
      renderAudit();
    }

    function renderAudit() {
      if (window.__reactAuditManaged) return;
      const rows = Array.from(document.querySelectorAll('#auditTableBody .audit-row'));
      const searchLower = auditState.search.toLowerCase();

      const filtered = rows.filter(r => {
        const actor = (r.getAttribute('data-actor') || '').toLowerCase();
        const detail = (r.getAttribute('data-detail') || '').toLowerCase();
        const ip = (r.getAttribute('data-ip') || '').toLowerCase();
        const action = r.getAttribute('data-action') || '';

        const matchSearch = !searchLower || actor.includes(searchLower) || detail.includes(searchLower) || ip.includes(searchLower);
        const matchAction = auditState.action === 'ALL' || action === auditState.action;

        return matchSearch && matchAction;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / auditState.pageSize));
      if (auditState.page > totalPages) auditState.page = totalPages;

      const startIndex = (auditState.page - 1) * auditState.pageSize;
      const endIndex = startIndex + auditState.pageSize;

      rows.forEach(r => {
        const idx = filtered.indexOf(r);
        if (idx >= startIndex && idx < endIndex) {
          r.style.display = '';
        } else {
          r.style.display = 'none';
        }
      });

      renderPaginationBar(
        'auditPaginationControls',
        'auditPaginationInfo',
        totalItems,
        auditState.page,
        auditState.pageSize,
        'setAuditPage'
      );
    }

    // ================= 7. GLOBAL HEADER SEARCH CONTROLLER =================
    function handleGlobalHeaderSearch(query) {
      const q = (query !== undefined ? query : document.getElementById('globalSearchInput')?.value || '').trim();
      const dropdown = document.getElementById('globalSearchDropdown');
      const container = document.getElementById('globalSearchResultsContainer');
      if (!dropdown || !container) return;

      if (!q) {
        dropdown.classList.add('hidden');
        return;
      }

      const results = [];
      const lowerQ = q.toLowerCase();

      // 1. Search Approval New
      document.querySelectorAll('#approvalNewContainer .approval-new-item').forEach(it => {
        const title = it.getAttribute('data-title') || '';
        const instructor = it.getAttribute('data-instructor') || '';
        if (title.toLowerCase().includes(lowerQ) || instructor.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Khóa học chờ duyệt',
            badge: 'badge-navy',
            title: title,
            sub: 'Giảng viên: ' + instructor,
            tab: 'approvalNew'
          });
        }
      });

      // 2. Search Update drafts
      document.querySelectorAll('#approvalUpdateContainer .approval-update-item').forEach(it => {
        const title = it.getAttribute('data-title') || '';
        const instructor = it.getAttribute('data-instructor') || '';
        if (title.toLowerCase().includes(lowerQ) || instructor.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Bản nháp cập nhật',
            badge: 'badge-red',
            title: title,
            sub: 'Giảng viên: ' + instructor,
            tab: 'approvalUpdate'
          });
        }
      });

      // 3. Search Violations
      document.querySelectorAll('#violationTableBody .violation-row').forEach(r => {
        const title = r.querySelector('.course-title')?.innerText || '';
        if (title.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Giám sát vi phạm',
            badge: 'badge-amber',
            title: title,
            sub: 'Trạng thái khóa & khiếu nại',
            tab: 'violations'
          });
        }
      });

      // 4. Search Categories
      document.querySelectorAll('#categoryGrid .category-card').forEach(c => {
        const title = c.getAttribute('data-title') || '';
        const desc = c.getAttribute('data-desc') || '';
        if (title.toLowerCase().includes(lowerQ) || desc.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Danh mục đào tạo',
            badge: 'badge-navy',
            title: title,
            sub: desc,
            tab: 'categories'
          });
        }
      });

      // 5. Search Users
      document.querySelectorAll('#userTableBody .user-row').forEach(u => {
        const name = u.getAttribute('data-name') || '';
        const email = u.getAttribute('data-email') || '';
        const role = u.getAttribute('data-role') || '';
        if (name.toLowerCase().includes(lowerQ) || email.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Người dùng & Quyền',
            badge: 'badge-navy',
            title: name,
            sub: email + ' • Vai trò: ' + role,
            tab: 'users'
          });
        }
      });

      // 6. Search Audit Logs
      document.querySelectorAll('#auditTableBody .audit-row').forEach(a => {
        const detail = a.getAttribute('data-detail') || '';
        const actor = a.getAttribute('data-actor') || '';
        const ip = a.getAttribute('data-ip') || '';
        if (detail.toLowerCase().includes(lowerQ) || actor.toLowerCase().includes(lowerQ) || ip.toLowerCase().includes(lowerQ)) {
          results.push({
            type: 'Nhật ký kiểm toán',
            badge: 'badge-navy',
            title: detail,
            sub: 'Tác nhân: ' + actor + ' • IP: ' + ip,
            tab: 'audit'
          });
        }
      });

      dropdown.classList.remove('hidden');

      if (results.length === 0) {
        container.innerHTML = `
          <div class="p-6 text-center text-[#6E6E7A]">
            <span class="material-symbols-outlined text-3xl text-[#A6A6B0] mb-2">search_off</span>
            <p class="font-bold text-xs text-[#0E1424]">Không tìm thấy dữ liệu phù hợp</p>
            <p class="text-[11px] mt-1">Không có khóa học, người dùng hay nhật ký nào khớp với từ khóa "${q}".</p>
          </div>`;
        return;
      }

      let html = `<div class="p-2 text-[11px] uppercase font-mono tracking-wider text-[#6E6E7A] bg-[#F8FAFC] border-b border-[#ECECF1] flex justify-between items-center">
        <span>Tìm thấy ${results.length} kết quả phù hợp</span>
        <span>Nhấp để điều hướng</span>
      </div>
      <div class="divide-y divide-[#ECECF1] max-h-72 overflow-y-auto">`;

      results.slice(0, 10).forEach(res => {
        html += `
          <div onclick="selectGlobalSearchResult('${res.tab}')" class="p-3 hover:bg-slate-50 cursor-pointer transition-colors flex items-start gap-3">
            <span class="badge ${res.badge} shrink-0 mt-0.5 text-[11px]">${res.type}</span>
            <div class="min-w-0 flex-1">
              <div class="font-bold text-xs text-[#0E1424] truncate">${res.title}</div>
              <div class="text-[11px] text-[#6E6E7A] truncate">${res.sub}</div>
            </div>
            <span class="material-symbols-outlined text-sm text-[#A6A6B0] shrink-0 self-center">chevron_right</span>
          </div>`;
      });

      html += '</div>';
      container.innerHTML = html;
    }

    function selectGlobalSearchResult(tabId) {
      closeGlobalSearchDropdown();
      switchAdminTab(tabId);
    }

    function executeGlobalHeaderSearch() {
      const val = document.getElementById('globalSearchInput')?.value || '';
      handleGlobalHeaderSearch(val);
    }

    function closeGlobalSearchDropdown() {
      const dropdown = document.getElementById('globalSearchDropdown');
      if (dropdown) dropdown.classList.add('hidden');
    }

    // Initialize default charts & pagination on page load
    function initAdminConsoleApp() {
      // Initialize home dashboard charts
      initHomeDashboardCharts();

      // Pre-warm chart if tab is visible
      const dashboardPane = document.getElementById('paneDashboard');
      if (dashboardPane && !dashboardPane.classList.contains('hidden')) {
        initGrowthChart();
      }

      // Initialize pagination for all 6 core panes
      renderApprovalNew();
      renderApprovalUpdate();
      renderViolations();
      renderCategories();
      renderUsers();
      renderAudit();

      // Initialize admin notification alerts
      if (!window.__reactNotificationsManaged) {
        renderAdminNotificationsDropdown();
      }

      // Close global search & dropdowns when clicking outside
      document.addEventListener('click', (e) => {
        const container = document.getElementById('globalSearchContainer');
        if (container && !container.contains(e.target)) {
          closeGlobalSearchDropdown();
        }

        const roleContainer = document.getElementById('roleSwitcherContainer');
        if (roleContainer && !roleContainer.contains(e.target)) {
          const roleMenu = document.getElementById('roleSwitcherMenu');
          if (roleMenu) roleMenu.classList.add('hidden');
        }

        if (!window.__reactNotificationsManaged) {
          const notifContainer = document.getElementById('notifCenterContainer');
          if (notifContainer && !notifContainer.contains(e.target)) {
            const notifMenu = document.getElementById('notifDropdown');
            if (notifMenu) notifMenu.classList.add('hidden');
          }
        }
      });
    }

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', initAdminConsoleApp);
    } else {
      setTimeout(initAdminConsoleApp, 50);
    }

    // Toggle Role Switcher Dropdown
    function toggleRoleDropdown() {
      const menu = document.getElementById('roleSwitcherMenu');
      if (menu) menu.classList.toggle('hidden');
      const notifMenu = document.getElementById('notifDropdown');
      if (notifMenu) notifMenu.classList.add('hidden');
    }

    // Toggle Notification Dropdown
    function toggleNotificationDropdown() {
      if (window.__reactNotificationsManaged) return;
      const menu = document.getElementById('notifDropdown');
      if (menu) {
        menu.classList.toggle('hidden');
        if (!menu.classList.contains('hidden')) {
          renderAdminNotificationsDropdown();
        }
      }
      const roleMenu = document.getElementById('roleSwitcherMenu');
      if (roleMenu) roleMenu.classList.add('hidden');
    }

    // ================= ADMIN IN-APP NOTIFICATIONS CONTROLLER =================
    // Immutable Audit Logs Policy: Admin is NOT allowed to delete any notifications.
    const adminNotificationsData = [
      {
        id: 'adm-notif-1',
        title: 'Khóa học mới gửi thẩm định',
        desc: '"High-Throughput Microservices" bởi TS. Nguyễn Hoàng Nam đã hoàn thiện 6 module và gửi duyệt phát hành lần đầu.',
        ref: '#CRS-8821',
        time: '10 phút trước',
        category: 'approval',
        targetTab: 'approvalNew',
        read: false,
        icon: 'assignment',
        iconColor: 'bg-amber-100 text-amber-800'
      },
      {
        id: 'adm-notif-2',
        title: 'Báo cáo khiếu nại bản quyền bài giảng',
        desc: 'Khóa học "Fullstack React Node" nhận 3 báo cáo bản quyền tài liệu từ tác giả gốc. Cần thẩm định và quyết định tạm ẩn.',
        ref: '#VIO-102',
        time: '25 phút trước',
        category: 'violations',
        targetTab: 'violations',
        read: false,
        icon: 'warning',
        iconColor: 'bg-rose-100 text-[#E5382E]'
      },
      {
        id: 'adm-notif-3',
        title: 'Bản cập nhật khóa học sẵn sàng duyệt',
        desc: 'Khóa học "Lập trình Go & Distributed Systems Core" (CRS-2048) gửi bản cập nhật bổ sung Chương 4.',
        ref: '#CRS-2048',
        time: '1 giờ trước',
        category: 'approval',
        targetTab: 'approvalUpdate',
        read: true,
        icon: 'difference',
        iconColor: 'bg-blue-100 text-blue-700'
      },
      {
        id: 'adm-notif-4',
        title: 'Cảnh báo độ trễ dịch vụ Video Streaming',
        desc: 'Độ trễ P99 của cụm Video Service tăng lên 68ms (vượt ngưỡng cảnh báo 50ms) trong giờ cao điểm.',
        ref: '#SRV-STREAM',
        time: '3 giờ trước',
        category: 'services',
        targetTab: 'services',
        read: true,
        icon: 'dns',
        iconColor: 'bg-purple-100 text-purple-700'
      },
      {
        id: 'adm-notif-5',
        title: 'Phiên xác thực quản trị viên mới',
        desc: 'Hệ thống ghi nhận phiên xác thực thành công của tài khoản Root Admin từ IP 118.69.182.44 (Hà Nội, VN).',
        ref: '#AUD-9821',
        time: '1 ngày trước',
        category: 'audit',
        targetTab: 'audit',
        read: true,
        icon: 'security',
        iconColor: 'bg-emerald-100 text-emerald-700'
      },
      {
        id: 'adm-notif-6',
        title: 'Bảo trì & Tối ưu chỉ mục PostgreSQL hoàn tất',
        desc: 'Tiến trình VACUUM ANALYZE định kỳ trên cơ sở dữ liệu Course DB và User DB đã hoàn tất 100%.',
        ref: '#DB-MAINT',
        time: '2 ngày trước',
        category: 'services',
        targetTab: 'services',
        read: true,
        icon: 'database',
        iconColor: 'bg-slate-100 text-slate-700'
      }
    ];

    let currentAdminNotifFilter = 'all';
    let currentAdminNotifSearch = '';

    function renderAdminNotificationsDropdown() {
      if (window.__reactNotificationsManaged) return;
      const container = document.getElementById('adminNotifDropdownList');
      const badgeBell = document.getElementById('notifBellBadge');
      const badgeDropdown = document.getElementById('notifDropdownBadge');
      if (!container) return;

      const unreadCount = adminNotificationsData.filter(n => !n.read).length;

      if (badgeBell) {
        if (unreadCount > 0) {
          badgeBell.innerText = unreadCount;
          badgeBell.classList.remove('hidden');
        } else {
          badgeBell.classList.add('hidden');
        }
      }

      if (badgeDropdown) {
        if (unreadCount > 0) {
          badgeDropdown.innerText = `${unreadCount} mới`;
          badgeDropdown.classList.remove('hidden');
        } else {
          badgeDropdown.innerText = '0 mới';
        }
      }

      if (adminNotificationsData.length === 0) {
        container.innerHTML = '<div class="p-6 text-center text-[#6E6E7A] text-xs">Không có thông báo nào</div>';
        return;
      }

      container.innerHTML = adminNotificationsData.map(item => `
        <div onclick="handleAdminNotifClick('${item.id}', '${item.targetTab}')"
          class="p-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${item.read ? 'bg-white opacity-80' : 'bg-[#FDECEB]/25'} cursor-pointer group">
          <div class="w-8 h-8 rounded-lg ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <span class="material-symbols-outlined text-base">${item.icon}</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-[#17171C] truncate text-xs group-hover:text-[#E5382E] transition-colors">${item.title}</span>
              ${!item.read ? '<span class="w-2 h-2 rounded-full bg-[#E5382E] shrink-0" title="Chưa đọc"></span>' : ''}
            </div>
            <div class="text-[11px] text-[#6E6E7A] mt-0.5 line-clamp-2 leading-relaxed">${item.desc}</div>
            <div class="text-[11px] text-[#A6A6B0] font-mono mt-1 flex items-center gap-1.5">
              <span>${item.time}</span>
              <span>&bull;</span>
              <span class="text-[#E5382E] font-semibold">${item.ref}</span>
              <span>&bull;</span>
              <span class="text-slate-500 hover:text-[#E5382E]">Xử lý ngay &rarr;</span>
            </div>
          </div>
        </div>
      `).join('');
    }

    function openAdminNotificationsModal() {
      if (window.__reactNotificationsManaged) return;
      const menu = document.getElementById('notifDropdown');
      if (menu) menu.classList.add('hidden');
      renderAdminNotificationsModal();
      openModal('adminNotificationsModal');
    }

    function renderAdminNotificationsModal() {
      const listContainer = document.getElementById('adminNotifModalList');
      const unreadBadge = document.getElementById('modalNotifUnreadCountBadge');
      const countAll = document.getElementById('countTabAll');
      const countUnread = document.getElementById('countTabUnread');

      const totalUnread = adminNotificationsData.filter(n => !n.read).length;
      if (unreadBadge) {
        unreadBadge.innerText = `${totalUnread} chưa đọc`;
        if (totalUnread === 0) {
          unreadBadge.className = 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-mono font-bold';
        } else {
          unreadBadge.className = 'px-2 py-0.5 rounded-full bg-[#E5382E] text-white text-[11px] font-mono font-bold';
        }
      }

      if (countAll) countAll.innerText = adminNotificationsData.length;
      if (countUnread) countUnread.innerText = totalUnread;

      // Update Filter Tabs styling
      const tabBtns = document.querySelectorAll('#adminNotifFilterTabs .admin-notif-tab');
      tabBtns.forEach(btn => {
        const tabKey = btn.getAttribute('data-tab');
        if (tabKey === currentAdminNotifFilter) {
          btn.className = 'admin-notif-tab px-3 py-1.5 rounded-lg text-xs font-bold bg-[#A8241D] text-white transition-colors cursor-pointer shadow-2xs shrink-0';
        } else {
          btn.className = 'admin-notif-tab px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] text-[#6E6E7A] hover:text-[#17171C] border border-[#ECECF1] transition-colors cursor-pointer shrink-0';
        }
      });

      if (!listContainer) return;

      let filtered = adminNotificationsData.filter(n => {
        if (currentAdminNotifFilter === 'unread') return !n.read;
        if (currentAdminNotifFilter === 'approval') return n.category === 'approval';
        if (currentAdminNotifFilter === 'violations') return n.category === 'violations';
        if (currentAdminNotifFilter === 'services') return n.category === 'services';
        return true;
      });

      if (currentAdminNotifSearch) {
        const q = currentAdminNotifSearch.toLowerCase();
        filtered = filtered.filter(n => n.title.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q) || n.ref.toLowerCase().includes(q));
      }

      if (filtered.length === 0) {
        listContainer.innerHTML = `
          <div class="py-12 text-center text-[#6E6E7A]">
            <span class="material-symbols-outlined text-4xl text-slate-300">notifications_off</span>
            <div class="font-bold text-sm text-[#17171C] mt-2">Không tìm thấy thông báo nào</div>
            <div class="text-xs text-[#6E6E7A] mt-1">Không có cảnh báo phù hợp với bộ lọc hiện tại.</div>
          </div>
        `;
        return;
      }

      listContainer.innerHTML = filtered.map(item => `
        <div class="p-3.5 sm:p-4 rounded-xl border border-[#ECECF1] ${item.read ? 'bg-white' : 'bg-rose-50/25 border-rose-200/60'} transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:border-[#FBD8D6] hover:shadow-xs">
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <div class="w-9 h-9 rounded-xl ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <span class="material-symbols-outlined text-lg">${item.icon}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-sm text-[#0E1424] group-hover:text-[#E5382E] transition-colors">${item.title}</span>
                <span class="px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-slate-100 text-slate-700">${item.ref}</span>
                ${!item.read ? '<span class="px-1.5 py-0.5 text-[11px] font-bold rounded-md bg-[#E5382E] text-white">Chưa đọc</span>' : '<span class="px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-slate-100 text-slate-500">Đã xem</span>'}
              </div>
              <p class="text-xs text-[#6E6E7A] mt-1 leading-relaxed">${item.desc}</p>
              <div class="flex items-center gap-3 text-[11px] text-[#A6A6B0] mt-1.5 font-mono">
                <span class="flex items-center gap-1">
                  <span class="material-symbols-outlined text-xs">schedule</span>
                  <span>${item.time}</span>
                </span>
                <span>&bull;</span>
                <span class="capitalize text-slate-600">${item.category === 'approval' ? 'Kiểm duyệt đề cương' : (item.category === 'violations' ? 'Báo cáo vi phạm' : (item.category === 'services' ? 'Hạ tầng Microservices' : 'An ninh hệ thống'))}</span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2 self-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto justify-end">
            ${!item.read ? `
              <button onclick="markAdminNotifSingleRead('${item.id}', event)"
                class="tactile-btn px-2.5 py-1.5 text-xs text-[#6E6E7A] hover:text-[#17171C] rounded-lg border border-[#ECECF1] bg-white hover:bg-slate-50 font-medium flex items-center gap-1 cursor-pointer"
                title="Đánh dấu đã đọc">
                <span class="material-symbols-outlined text-sm">mark_email_read</span>
                <span>Đã đọc</span>
              </button>
            ` : ''}
            <button onclick="handleAdminNotifClick('${item.id}', '${item.targetTab}')"
              class="tactile-btn px-3 py-1.5 text-xs rounded-xl bg-[#A8241D] hover:bg-[#8D1D17] text-white font-bold flex items-center gap-1 cursor-pointer shadow-2xs transition-colors">
              <span>Xử lý ngay</span>
              <span class="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>
      `).join('');
    }

    function filterAdminNotifs(tabKey) {
      currentAdminNotifFilter = tabKey;
      renderAdminNotificationsModal();
    }

    function handleAdminNotifSearch(val) {
      currentAdminNotifSearch = (val || '').trim();
      renderAdminNotificationsModal();
    }

    function markAllAdminNotifsRead() {
      adminNotificationsData.forEach(n => n.read = true);
      renderAdminNotificationsDropdown();
      renderAdminNotificationsModal();
      showToast('Thông báo hệ thống', 'Đã đánh dấu toàn bộ cảnh báo là đã đọc.', 'success');
    }

    function markAdminNotifSingleRead(notifId, e) {
      if (e) e.stopPropagation();
      const notif = adminNotificationsData.find(n => n.id === notifId);
      if (notif) {
        notif.read = true;
        renderAdminNotificationsDropdown();
        renderAdminNotificationsModal();
      }
    }

    function handleAdminNotifClick(notifId, targetTab) {
      const notif = adminNotificationsData.find(n => n.id === notifId);
      if (notif) notif.read = true;
      renderAdminNotificationsDropdown();
      renderAdminNotificationsModal();

      const menu = document.getElementById('notifDropdown');
      if (menu) menu.classList.add('hidden');
      closeModal('adminNotificationsModal');

      if (targetTab) {
        switchAdminTab(targetTab);
        showToast('Điều hướng tác vụ', `Đang mở phân hệ liên quan tới thông báo [${notif?.ref || ''}].`, 'info');
      }
    }

    // Toggle Mobile Sidebar
    function toggleMobileSidebar() {
      const sidebar = document.getElementById('adminSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      if (sidebar && backdrop) {
        const isClosed = sidebar.classList.contains('-translate-x-full');
        if (isClosed) {
          sidebar.classList.remove('-translate-x-full');
          backdrop.classList.remove('hidden');
        } else {
          sidebar.classList.add('-translate-x-full');
          backdrop.classList.add('hidden');
        }
      }
    }

    // ================= 8. MODAL & APPROVAL ACTIONS =================
    function openDiffModal() {
      openModal('diffModal');
    }

    let currentRejectTarget = '';
    function openRejectModal(courseName) {
      currentRejectTarget = courseName;
      const label = document.getElementById('rejectTargetLabel');
      if (label) label.innerText = 'Đang từ chối phê duyệt: ' + courseName;
      openModal('rejectModal');
    }

    function confirmRejectCourse() {
      closeModal('rejectModal');
      showToast('Đã gửi thông báo từ chối', `Lý do từ chối khóa học "${currentRejectTarget}" đã được gửi tới Giảng viên qua hệ thống thông báo.`, 'error');
    }

    function approveCourse(courseName) {
      showToast('Phê duyệt thành công!', `Khóa học "${courseName}" đã được xuất bản chính thức lên sàn đào tạo.`, 'success');
    }

    function openCurriculumPreview(courseTitle) {
      const titleEl = document.getElementById('curriculumPreviewTitle');
      if (titleEl) titleEl.innerText = courseTitle;
      openModal('curriculumPreviewModal');
    }

    // ================= 9. VIOLATION MODAL HANDLERS =================
    let currentViolationTarget = '';
    let currentViolationRowId = '';

    function openViolationModal(courseName, rowId) {
      currentViolationTarget = courseName;
      currentViolationRowId = rowId || '';
      const label = document.getElementById('violationTargetLabel');
      if (label) label.innerText = 'Đang xử lý vi phạm cho khóa học: ' + courseName;
      openModal('violationModal');
    }

    function confirmViolationAction() {
      closeModal('violationModal');
      if (currentViolationRowId) {
        const row = document.getElementById(currentViolationRowId);
        if (row) {
          row.classList.remove('bg-rose-50/20');
          row.classList.add('bg-slate-50');
          row.setAttribute('data-status', 'HIDDEN');
          const statusCol = row.querySelector('.status-col');
          if (statusCol) statusCol.innerHTML = '<span class="badge badge-amber">ĐÃ TẠM ẨN</span>';
          const actionCol = row.querySelector('.action-col');
          if (actionCol) {
            actionCol.innerHTML = `
              <div class="flex items-center justify-end gap-2">
                <button onclick="restoreCourseViolation('${currentViolationRowId}')" class="text-emerald-700 hover:text-emerald-900 font-bold text-xs cursor-pointer">Mở lại</button>
                <span class="text-slate-300">|</span>
                <button onclick="deleteCourseViolation('${currentViolationRowId}')" class="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer">Gỡ vĩnh viễn</button>
              </div>`;
          }
        }
      }
      renderViolations();
      showToast('Đã xử lý vi phạm', `Khóa học "${currentViolationTarget}" đã được tạm ẩn khỏi kết quả tìm kiếm công khai.`, 'warning');
    }

    function restoreCourseViolation(rowId) {
      const row = document.getElementById(rowId);
      if (row) {
        row.classList.remove('bg-slate-50');
        row.setAttribute('data-status', 'PUBLISHED');
        const statusCol = row.querySelector('.status-col');
        if (statusCol) statusCol.innerHTML = '<span class="badge badge-green">ĐANG PHÁT HÀNH</span>';
        const actionCol = row.querySelector('.action-col');
        if (actionCol) {
          actionCol.innerHTML = `
            <div class="flex items-center justify-end gap-2">
              <button onclick="openViolationModal('Khóa học', '${rowId}')"
                class="tactile-btn px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[#E5382E] font-bold text-xs hover:bg-rose-100 flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-sm">block</span>
                <span>Tạm Ẩn Khóa</span>
              </button>
            </div>`;
        }
      }
      renderViolations();
      showToast('Khôi phục hiển thị', 'Khóa học đã được mở lại và hiển thị bình thường trên trang chủ.', 'success');
    }

    function deleteCourseViolation(rowId) {
      const row = document.getElementById(rowId);
      if (row) {
        row.style.transition = 'all 0.3s ease';
        row.style.opacity = '0';
        row.style.transform = 'scale(0.95)';
        setTimeout(() => {
          row.remove();
          renderViolations();
        }, 300);
      }
      showToast('Gỡ bỏ hoàn toàn', 'Khóa học đã bị gỡ vĩnh viễn khỏi danh mục toàn sàn.', 'error');
    }

    // ================= 10. CATEGORY MODAL HANDLERS & DRILLDOWN =================
    const categoryDetailsData = {
      'catCard-1': {
        name: 'Kiến Trúc Phân Tán',
        slug: 'kien-truc-phan-tan',
        parent: 'Công Nghệ & Kỹ Thuật Phần Mềm',
        icon: 'hub',
        iconBg: 'bg-red-50',
        iconColor: 'text-[#E5382E]',
        coursesCount: 14,
        studentsCount: '8,420',
        rating: '4.89',
        topics: ['Microservices Core', 'Event-Driven Architecture', 'Saga Pattern', 'Transactional Outbox', 'Kafka Event Sourcing', 'gRPC & Protocol Buffers'],
        courses: [
          { id: 'CRS-101', title: 'Thiết Kế Hệ Thống Microservices & Distributed Transactions', author: 'TS. Hoàng Minh Trí', level: 'Nâng cao', lessons: 48, students: '3,120', status: 'Published' },
          { id: 'CRS-102', title: 'Saga Pattern & Outbox Pattern Thực Chiến với Golang & Kafka', author: 'ThS. Đỗ Tuấn Kiệt', level: 'Chuyên sâu', lessons: 36, students: '2,450', status: 'Published' },
          { id: 'CRS-103', title: 'Event-Driven Architecture: Event Sourcing & CQRS Enterprise', author: 'Lê Quốc Bảo (Principal Arch)', level: 'Nâng cao', lessons: 42, students: '1,890', status: 'Published' },
          { id: 'CRS-104', title: 'Building Resilient Systems: Circuit Breaker, Rate Limiting & Mesh', author: 'Phạm Hải Nam', level: 'Trung cấp', lessons: 28, students: '960', status: 'Published' }
        ]
      },
      'catCard-2': {
        name: 'DevOps & Cloud Native',
        slug: 'devops-cloud-native',
        parent: 'Hạ Tầng & Vận Hành',
        icon: 'cloud_sync',
        iconBg: 'bg-blue-50',
        iconColor: 'text-blue-600',
        coursesCount: 10,
        studentsCount: '6,850',
        rating: '4.92',
        topics: ['Kubernetes (K8s)', 'Docker Containers', 'OpenTelemetry & Tracing', 'Grafana & Prometheus', 'Istio Service Mesh', 'GitOps & ArgoCD'],
        courses: [
          { id: 'CRS-201', title: 'Kubernetes Certified Administrator (CKA) Toàn Diện', author: 'Vũ Đình Phong', level: 'Trung cấp - Nâng cao', lessons: 54, students: '2,890', status: 'Published' },
          { id: 'CRS-202', title: 'Enterprise GitOps với ArgoCD, Helm Charts & Kustomize', author: 'Trần Minh Quân', level: 'Nâng cao', lessons: 32, students: '2,120', status: 'Published' },
          { id: 'CRS-203', title: 'Observability với OpenTelemetry, Grafana Tempo & Loki', author: 'Lê Văn Hùng', level: 'Nâng cao', lessons: 28, students: '1,840', status: 'Published' }
        ]
      },
      'catCard-3': {
        name: 'Lập Trình Di Động',
        slug: 'lap-trinh-di-dong',
        parent: 'Công Nghệ & Kỹ Thuật Phần Mềm',
        icon: 'devices',
        iconBg: 'bg-emerald-50',
        iconColor: 'text-emerald-600',
        coursesCount: 8,
        studentsCount: '5,310',
        rating: '4.85',
        topics: ['Flutter 3.x', 'React Native Architecture', 'Swift iOS Native', 'Kotlin Android & Compose', 'Offline-First Sync'],
        courses: [
          { id: 'CRS-301', title: 'Flutter Masterclass: Clean Architecture & BLoC Pattern', author: 'Nguyễn Thành Long', level: 'Nâng cao', lessons: 40, students: '2,450', status: 'Published' },
          { id: 'CRS-302', title: 'React Native Performance Optimization & Native Modules', author: 'Phan Văn Đức', level: 'Nâng cao', lessons: 35, students: '1,860', status: 'Published' },
          { id: 'CRS-303', title: 'Xây Dựng Ứng Dụng Di Động Offline-First với WatermelonDB & CRDTs', author: 'Trịnh Thùy Trang', level: 'Chuyên sâu', lessons: 26, students: '1,000', status: 'Published' }
        ]
      },
      'catCard-4': {
        name: 'Trí Tuệ Nhân Tạo & GenAI',
        slug: 'tri-tue-nhan-tao-genai',
        parent: 'Khoa Học Dữ Liệu & AI',
        icon: 'psychology',
        iconBg: 'bg-purple-50',
        iconColor: 'text-purple-600',
        coursesCount: 18,
        studentsCount: '12,940',
        rating: '4.95',
        topics: ['Machine Learning Fundamentals', 'Deep Learning & PyTorch', 'Large Language Models (LLM)', 'RAG & Vector Database', 'LangChain & AI Agents', 'Fine-tuning Models'],
        courses: [
          { id: 'CRS-401', title: 'Xây Dựng Hệ Thống RAG & AI Agent Nâng Cao với LangGraph', author: 'TS. Nguyễn Hoàng Nam', level: 'Chuyên sâu', lessons: 52, students: '4,890', status: 'Published' },
          { id: 'CRS-402', title: 'Fine-tuning LLaMA 3 & Mistral cho Doanh Nghiệp với QLoRA', author: 'ThS. Trần Thu Hà', level: 'Nâng cao', lessons: 38, students: '3,750', status: 'Published' },
          { id: 'CRS-403', title: 'Deep Learning Chuyên Sâu với PyTorch 2.0 & Transformer Architecture', author: 'Đặng Quang Huy', level: 'Nâng cao', lessons: 46, students: '4,300', status: 'Published' }
        ]
      },
      'catCard-5': {
        name: 'An Ninh Mạng & DevSecOps',
        slug: 'an-ninh-mang-devsecops',
        parent: 'Bảo Mật & Tuân Thủ',
        icon: 'security',
        iconBg: 'bg-amber-50',
        iconColor: 'text-amber-600',
        coursesCount: 9,
        studentsCount: '4,680',
        rating: '4.87',
        topics: ['OWASP Top 10 Web/API', 'DevSecOps Pipeline', 'Penetration Testing', 'Zero Trust Architecture', 'Cryptography & PKI'],
        courses: [
          { id: 'CRS-501', title: 'Bảo Mật Ứng Dụng Thực Chiến: OWASP Top 10 & API Security', author: 'Ngô Quốc Việt', level: 'Trung cấp - Nâng cao', lessons: 36, students: '2,340', status: 'Published' },
          { id: 'CRS-502', title: 'Tích Hợp DevSecOps: SAST, DAST & Container Image Scanning', author: 'Trần Bảo Long', level: 'Nâng cao', lessons: 30, students: '2,340', status: 'Published' }
        ]
      },
      'catCard-6': {
        name: 'Kỹ Thuật Dữ Liệu & Big Data',
        slug: 'ky-thuat-du-lieu-big-data',
        parent: 'Khoa Học Dữ Liệu & AI',
        icon: 'database',
        iconBg: 'bg-teal-50',
        iconColor: 'text-teal-600',
        coursesCount: 12,
        studentsCount: '7,820',
        rating: '4.90',
        topics: ['Apache Spark Streaming', 'Apache Kafka Architecture', 'Snowflake & Data Lakehouse', 'dbt Modern Analytics', 'Apache Airflow Orchestration'],
        courses: [
          { id: 'CRS-601', title: 'Data Engineering Masterclass: Spark, Kafka & Delta Lake', author: 'Vũ Hải Đăng', level: 'Nâng cao', lessons: 48, students: '3,890', status: 'Published' },
          { id: 'CRS-602', title: 'Data Pipeline Automation với dbt & Apache Airflow', author: 'Lê Quỳnh Mai', level: 'Trung cấp', lessons: 34, students: '3,930', status: 'Published' }
        ]
      },
      'catCard-7': {
        name: 'Frontend Hiện Đại & Web Performance',
        slug: 'frontend-hien-dai',
        parent: 'Công Nghệ & Kỹ Thuật Phần Mềm',
        icon: 'web',
        iconBg: 'bg-indigo-50',
        iconColor: 'text-indigo-600',
        coursesCount: 15,
        studentsCount: '11,200',
        rating: '4.86',
        topics: ['Next.js App Router', 'React 19 & Server Components', 'Web Performance & Core Web Vitals', 'WebAssembly (WASM)', 'Tailwind CSS & Design Systems'],
        courses: [
          { id: 'CRS-701', title: 'Next.js 15 & React 19: Server Actions, SSR & Microfrontends', author: 'Hoàng Ngọc Anh', level: 'Nâng cao', lessons: 44, students: '5,800', status: 'Published' },
          { id: 'CRS-702', title: 'Tối Ưu Hiệu Năng Web: Core Web Vitals & Chrome DevTools Deep Dive', author: 'Nguyễn Văn Hưng', level: 'Nâng cao', lessons: 30, students: '5,400', status: 'Published' }
        ]
      },
      'catCard-8': {
        name: 'Cơ Sở Dữ Liệu Chuyên Sâu',
        slug: 'co-so-du-lieu-chuyen-sau',
        parent: 'Hạ Tầng & Vận Hành',
        icon: 'storage',
        iconBg: 'bg-slate-200',
        iconColor: 'text-slate-600',
        coursesCount: 7,
        studentsCount: '3,950',
        rating: '4.81',
        topics: ['PostgreSQL Internals', 'Redis Clustering & High Availability', 'MongoDB Sharding & Scaling', 'Query Optimization & Indexing', 'Database Replication & Tuning'],
        courses: [
          { id: 'CRS-801', title: 'PostgreSQL Internals & Performance Tuning: Indexing, EXPLAIN ANALYZE', author: 'Phan Đình Luật', level: 'Chuyên sâu', lessons: 38, students: '2,450', status: 'Published' },
          { id: 'CRS-802', title: 'Redis In-Depth: Caching Patterns, Cluster Mode & Pub/Sub', author: 'Đỗ Thanh Bình', level: 'Trung cấp', lessons: 24, students: '1,500', status: 'Published' }
        ]
      }
    };

    let currentDetailCardId = 'catCard-1';

    function openCategoryDetailModal(cardId) {
      currentDetailCardId = cardId;
      const card = document.getElementById(cardId);
      if (!card) return;

      if (!categoryDetailsData[cardId]) {
        const title = card.getAttribute('data-title') || 'Danh Mục Đào Tạo';
        categoryDetailsData[cardId] = {
          name: title,
          slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          parent: 'Chương Trình Đào Tạo Chung',
          icon: 'folder',
          iconBg: 'bg-indigo-50',
          iconColor: 'text-indigo-600',
          coursesCount: 0,
          studentsCount: '0',
          rating: '5.0',
          topics: ['Tổng quan', 'Cơ bản'],
          courses: []
        };
      }

      const data = categoryDetailsData[cardId];
      const isHidden = card.getAttribute('data-status') === 'HIDDEN';

      // Set header
      document.getElementById('detailCatTitle').innerText = data.name;
      document.getElementById('detailCatSlug').innerText = '/' + data.slug;
      document.getElementById('detailCatParent').innerText = data.parent;
      document.getElementById('detailCatIcon').innerText = data.icon;
      document.getElementById('detailCatIconBg').className = `w-10 h-10 rounded-xl ${data.iconBg} ${data.iconColor} flex items-center justify-center font-bold`;

      // Status badge
      const badgeEl = document.getElementById('detailCatStatusBadge');
      const toggleHideBtn = document.getElementById('detailCatToggleHideBtn');
      if (isHidden) {
        badgeEl.className = 'badge badge-amber font-mono text-[11px]';
        badgeEl.innerText = 'Đang tạm ẩn';
        toggleHideBtn.innerText = 'Mở lại hiển thị';
      } else {
        badgeEl.className = 'badge badge-green font-mono text-[11px]';
        badgeEl.innerText = 'Hiển thị công khai';
        toggleHideBtn.innerText = 'Tạm ẩn danh mục';
      }

      // Set KPIs
      document.getElementById('detailCatCoursesCount').innerText = data.courses.length;
      document.getElementById('detailCatStudentsCount').innerText = data.studentsCount;
      document.getElementById('detailCatRating').innerText = data.rating;
      document.getElementById('detailCatTopicsCount').innerText = data.topics.length;

      // Render topics
      renderDetailTopics(data);

      // Render courses table
      renderDetailCoursesTable(data);

      openModal('categoryDetailModal');
    }

    function renderDetailTopics(data) {
      const container = document.getElementById('detailCatTopicsContainer');
      if (!container) return;
      if (data.topics.length === 0) {
        container.innerHTML = '<span class="text-xs text-[#6E6E7A] italic">Chưa có chủ đề con nào. Nhập chủ đề bên dưới để thêm mới.</span>';
        return;
      }
      container.innerHTML = data.topics.map((t, idx) => `
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-[#0E1424] text-xs font-medium border border-[#ECECF1] hover:bg-slate-200 transition-colors">
          <span>#${t}</span>
          <button onclick="removeTopicFromCategory(${idx})" title="Xóa chủ đề" class="w-4 h-4 rounded-full flex items-center justify-center text-[#6E6E7A] hover:bg-red-100 hover:text-red-700 cursor-pointer">
            <span class="material-symbols-outlined text-xs">close</span>
          </button>
        </span>
      `).join('');
    }

    function addNewTopicToCategory() {
      const input = document.getElementById('newTopicInput');
      if (!input) return;
      const topicName = input.value.trim();
      if (!topicName) return;

      const data = categoryDetailsData[currentDetailCardId];
      if (data) {
        if (data.topics.includes(topicName)) {
          showToast('Trùng lặp', `Chủ đề "${topicName}" đã tồn tại trong danh mục này.`, 'warning');
          return;
        }
        data.topics.push(topicName);
        input.value = '';
        renderDetailTopics(data);
        document.getElementById('detailCatTopicsCount').innerText = data.topics.length;
        showToast('Thêm chủ đề', `Đã thêm từ khóa phân ngành "${topicName}" thành công!`, 'success');
      }
    }

    function removeTopicFromCategory(idx) {
      const data = categoryDetailsData[currentDetailCardId];
      if (data && data.topics[idx] !== undefined) {
        const removed = data.topics.splice(idx, 1)[0];
        renderDetailTopics(data);
        document.getElementById('detailCatTopicsCount').innerText = data.topics.length;
        showToast('Đã gỡ chủ đề', `Đã xóa từ khóa "${removed}" khỏi danh mục.`, 'info');
      }
    }

    function renderDetailCoursesTable(data) {
      const tbody = document.getElementById('detailCatCoursesTableBody');
      if (!tbody) return;
      if (data.courses.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="py-8 text-center text-xs text-[#6E6E7A] italic">
              Danh mục này hiện chưa có khóa học nào. Quản trị viên có thể chuyển khóa học từ danh mục khác sang hoặc tạo mới khóa học.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = data.courses.map(crs => `
        <tr class="hover:bg-[#FDFDFE] transition-colors">
          <td class="py-2.5 px-4 font-semibold text-[#0E1424]">
            <div class="flex items-center gap-2">
              <span class="font-mono text-[11px] text-[#6E6E7A] bg-[#F4F4F6] px-1.5 py-0.5 rounded">${crs.id}</span>
              <span class="line-clamp-1 max-w-xs">${crs.title}</span>
            </div>
          </td>
          <td class="py-2.5 px-4 text-[#3F3F49] whitespace-nowrap">${crs.author}</td>
          <td class="py-2.5 px-4 text-[#6E6E7A] whitespace-nowrap">
            <span class="badge badge-navy text-[11px] font-mono mr-1">${crs.level}</span>
            <span>${crs.lessons} bài</span>
          </td>
          <td class="py-2.5 px-4 font-mono font-bold text-[#0E1424] whitespace-nowrap">${crs.students}</td>
          <td class="py-2.5 px-4 whitespace-nowrap">
            <span class="cat-status text-emerald-600 font-semibold flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> ${crs.status}
            </span>
          </td>
          <td class="py-2.5 px-4 text-right whitespace-nowrap">
            <button onclick="openCategoryTransferModal('${crs.id}', '${crs.title.replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-lg border border-[#ECECF1] bg-white text-[#E5382E] font-bold text-xs hover:bg-red-50 flex items-center gap-1 inline-flex cursor-pointer shadow-2xs">
              <span class="material-symbols-outlined text-sm">drive_file_move</span>
              <span>Chuyển</span>
            </button>
          </td>
        </tr>
      `).join('');
    }

    function editCurrentCategoryFromDetail() {
      closeModal('categoryDetailModal');
      const data = categoryDetailsData[currentDetailCardId];
      if (data) {
        openEditCategoryModal(currentDetailCardId, data.name, data.slug, 'Chủ đề: ' + data.topics.join(', ') + '.');
      }
    }

    function toggleCurrentCategoryHide() {
      toggleCategoryHide(currentDetailCardId);
      const card = document.getElementById(currentDetailCardId);
      const isHidden = card.getAttribute('data-status') === 'HIDDEN';
      const badgeEl = document.getElementById('detailCatStatusBadge');
      const toggleHideBtn = document.getElementById('detailCatToggleHideBtn');
      if (isHidden) {
        badgeEl.className = 'badge badge-amber font-mono text-[11px]';
        badgeEl.innerText = 'Đang tạm ẩn';
        toggleHideBtn.innerText = 'Mở lại hiển thị';
      } else {
        badgeEl.className = 'badge badge-green font-mono text-[11px]';
        badgeEl.innerText = 'Hiển thị công khai';
        toggleHideBtn.innerText = 'Tạm ẩn danh mục';
      }
    }

    function openCategoryTransferModal(courseId, courseTitle) {
      const data = categoryDetailsData[currentDetailCardId];
      if (!courseId) {
        if (!data || data.courses.length === 0) {
          showToast('Thông báo', 'Danh mục hiện tại không có khóa học nào để chuyển.', 'info');
          return;
        }
        courseId = data.courses[0].id;
        courseTitle = data.courses[0].title;
      }
      document.getElementById('transferCourseId').value = courseId;
      document.getElementById('transferCourseTitleDisplay').innerText = `[${courseId}] ${courseTitle}`;
      document.getElementById('transferCourseReason').value = '';
      
      // Select appropriate options excluding current
      const sel = document.getElementById('targetCategorySelect');
      Array.from(sel.options).forEach(opt => {
        opt.disabled = (opt.value === currentDetailCardId);
      });
      for (let opt of sel.options) {
        if (!opt.disabled) {
          sel.value = opt.value;
          break;
        }
      }

      openModal('transferCourseModal');
    }

    function confirmTransferCourse() {
      const courseId = document.getElementById('transferCourseId').value;
      const targetCatId = document.getElementById('targetCategorySelect').value;
      const sourceData = categoryDetailsData[currentDetailCardId];
      const targetData = categoryDetailsData[targetCatId];

      if (!sourceData || !targetData) {
        closeModal('transferCourseModal');
        return;
      }

      const crsIndex = sourceData.courses.findIndex(c => c.id === courseId);
      if (crsIndex !== -1) {
        const movedCourse = sourceData.courses.splice(crsIndex, 1)[0];
        targetData.courses.push(movedCourse);

        // Update badge counts on source and target cards
        const sourceCard = document.getElementById(currentDetailCardId);
        if (sourceCard) {
          const cnt = sourceCard.querySelector('.cat-count');
          if (cnt) cnt.innerText = `${sourceData.courses.length} khóa học`;
        }
        const targetCard = document.getElementById(targetCatId);
        if (targetCard) {
          const cnt = targetCard.querySelector('.cat-count');
          if (cnt) cnt.innerText = `${targetData.courses.length} khóa học`;
        }

        // Refresh detail view
        document.getElementById('detailCatCoursesCount').innerText = sourceData.courses.length;
        renderDetailCoursesTable(sourceData);

        closeModal('transferCourseModal');
        showToast('Chuyển danh mục thành công', `Đã chuyển khóa học [${courseId}] sang danh mục "${targetData.name}".`, 'success');
      } else {
        closeModal('transferCourseModal');
      }
    }

    function openAddCategoryModal() {
      const nameInput = document.getElementById('categoryNameInput');
      if (nameInput) nameInput.value = '';
      openModal('addCategoryModal');
    }

    let newCategoryIndex = 9;
    function confirmAddCategory() {
      const nameInput = document.getElementById('categoryNameInput');
      const name = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'Danh Mục Mới';
      const grid = document.getElementById('categoryGrid');
      if (grid) {
        const catId = 'catCard-' + newCategoryIndex++;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        categoryDetailsData[catId] = {
          name: name,
          slug: slug,
          parent: 'Chương Trình Đào Tạo Mở Rộng',
          icon: 'folder',
          iconBg: 'bg-indigo-50',
          iconColor: 'text-indigo-600',
          coursesCount: 0,
          studentsCount: '0',
          rating: '5.0',
          topics: ['Cơ bản', 'Chuyên sâu'],
          courses: []
        };

        const cardHtml = `
          <div id="${catId}" class="category-card bg-white rounded-2xl border border-[#ECECF1] p-5 shadow-xs space-y-3 animate-pop-in cursor-pointer hover:border-[#E5382E] hover:shadow-md transition-all group"
               onclick="openCategoryDetailModal('${catId}')"
               data-title="${name}"
               data-desc="Chủ đề mới được thiết lập cho kỳ tuyển sinh tiếp theo"
               data-status="VISIBLE">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <span class="material-symbols-outlined text-base">folder</span>
                </span>
                <span class="font-bold text-sm text-[#0E1424] cat-title">${name}</span>
              </div>
              <span class="badge badge-navy font-mono cat-count">0 khóa học</span>
            </div>
            <p class="text-xs text-[#6E6E7A] cat-desc">Chủ đề mới được thiết lập cho kỳ tuyển sinh tiếp theo.</p>
            <div class="flex items-center justify-between pt-2 border-t border-[#ECECF1] text-xs">
              <span class="cat-status text-emerald-600 font-semibold flex items-center gap-1">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai
              </span>
              <div class="flex items-center gap-2" onclick="event.stopPropagation()">
                <button onclick="openEditCategoryModal('${catId}', '${name}', '${slug}', 'Chủ đề mới'); event.stopPropagation();" class="text-blue-600 font-bold hover:underline cursor-pointer">Sửa</button>
                <button onclick="toggleCategoryHide('${catId}'); event.stopPropagation();" class="cat-hide-btn text-[#6E6E7A] font-semibold hover:text-[#17171C] cursor-pointer">Tạm ẩn</button>
              </div>
            </div>
            <div class="flex items-center justify-between pt-1 text-xs text-[#E5382E] font-bold group-hover:text-red-700 transition-colors">
              <span class="flex items-center gap-1">Xem chi tiết &amp; khóa học <span class="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
              <span class="text-[11px] font-mono text-[#6E6E7A] font-normal">Nhấp để mở</span>
            </div>
          </div>`;
        grid.insertAdjacentHTML('beforeend', cardHtml);
        renderCategories();
      }
      closeModal('addCategoryModal');
      showToast('Thêm danh mục', `Đã tạo mới danh mục "${name}" thành công!`, 'success');
    }

    function openEditCategoryModal(cardId, name, slug, desc) {
      document.getElementById('editCatCardId').value = cardId;
      document.getElementById('editCatName').value = name;
      document.getElementById('editCatSlug').value = slug;
      document.getElementById('editCatDesc').value = desc;
      openModal('editCategoryModal');
    }

    function saveEditCategory() {
      const cardId = document.getElementById('editCatCardId').value;
      const newName = document.getElementById('editCatName').value;
      const newDesc = document.getElementById('editCatDesc').value;
      const newSlug = document.getElementById('editCatSlug').value;
      const card = document.getElementById(cardId);
      if (card) {
        const titleEl = card.querySelector('.cat-title');
        const descEl = card.querySelector('.cat-desc');
        if (titleEl) titleEl.innerText = newName;
        if (descEl) descEl.innerText = newDesc;
        card.setAttribute('data-title', newName);
        card.setAttribute('data-desc', newDesc);
      }
      if (categoryDetailsData[cardId]) {
        categoryDetailsData[cardId].name = newName;
        categoryDetailsData[cardId].slug = newSlug;
      }
      closeModal('editCategoryModal');
      renderCategories();
      showToast('Cập nhật thành công', `Đã lưu thay đổi cho danh mục "${newName}".`, 'success');
    }

    function confirmDeleteCategory() {
      const cardId = document.getElementById('editCatCardId').value;
      const data = categoryDetailsData[cardId];
      if (data && data.courses && data.courses.length > 0) {
        showToast('Từ chối xóa', `Không thể xóa: Danh mục đang chứa ${data.courses.length} khóa học hoạt động! Vui lòng chuyển các khóa học sang danh mục khác trước khi xóa.`, 'error');
        return;
      }
      const card = document.getElementById(cardId);
      if (card) {
        card.style.transition = 'all 0.3s ease';
        card.style.opacity = '0';
        card.style.transform = 'scale(0.95)';
        setTimeout(() => {
          card.remove();
          renderCategories();
        }, 300);
      }
      closeModal('editCategoryModal');
      showToast('Đã xóa danh mục', 'Danh mục đào tạo đã được xóa khỏi hệ thống.', 'error');
    }

    function toggleCategoryHide(cardId) {
      const card = document.getElementById(cardId);
      if (!card) return;
      const statusEl = card.querySelector('.cat-status');
      const btnEl = card.querySelector('.cat-hide-btn');
      if (statusEl && btnEl) {
        const isHidden = statusEl.classList.contains('text-amber-600') || card.getAttribute('data-status') === 'HIDDEN';
        if (isHidden) {
          card.setAttribute('data-status', 'VISIBLE');
          card.classList.remove('bg-slate-50/70');
          statusEl.className = 'cat-status text-emerald-600 font-semibold flex items-center gap-1';
          statusEl.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Hiển thị công khai';
          btnEl.innerText = 'Tạm ẩn';
          showToast('Hiển thị danh mục', 'Danh mục đã hiển thị công khai trên giao diện người học.', 'success');
        } else {
          card.setAttribute('data-status', 'HIDDEN');
          card.classList.add('bg-slate-50/70');
          statusEl.className = 'cat-status text-amber-600 font-semibold flex items-center gap-1';
          statusEl.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Đang tạm ẩn';
          btnEl.innerText = 'Mở lại';
          showToast('Tạm ẩn danh mục', 'Danh mục đã được tạm ẩn khỏi menu điều hướng học tập.', 'warning');
        }
      }
      renderCategories();
    }

    // ================= 11. USER & ROLE MODAL HANDLERS =================
    let currentTargetUser = '';
    let currentTargetUserRowId = '';

    function openCreateUserModal() {
      document.getElementById('createUserName').value = '';
      document.getElementById('createUserEmail').value = '';
      openModal('createUserModal');
    }

    let newUserCounter = 9;
    function confirmCreateUser() {
      const name = document.getElementById('createUserName').value.trim();
      const email = document.getElementById('createUserEmail').value.trim();
      const role = document.getElementById('createUserRole').value;

      if (!name || !email) {
        showToast('Thiếu thông tin', 'Vui lòng nhập họ tên và địa chỉ email.', 'error');
        return;
      }

      const tbody = document.getElementById('userTableBody');
      const rowId = 'userRow-' + newUserCounter++;
      let roleBadge = '<span class="badge badge-navy">HỌC VIÊN</span>';
      if (role === 'GIẢNG VIÊN') roleBadge = '<span class="badge badge-red">GIẢNG VIÊN</span>';
      if (role === 'QUẢN TRỊ VIÊN') roleBadge = '<span class="badge badge-amber">QUẢN TRỊ VIÊN</span>';

      const newRowHtml = `
        <tr id="${rowId}" class="user-row hover:bg-slate-50/70 transition-colors animate-pop-in"
            data-name="${name}" data-email="${email}" data-role="${role}" data-status="ACTIVE">
          <td class="py-3.5 px-4">
            <div class="font-bold text-[#0E1424] user-name">${name}</div>
            <div class="text-[11px] text-[#6E6E7A] font-mono user-email">${email}</div>
          </td>
          <td class="py-3.5 px-4 user-role-col">
            ${roleBadge}
          </td>
          <td class="py-3.5 px-4 user-status-col">
            <span class="badge badge-green">HOẠT ĐỘNG</span>
          </td>
          <td class="py-3.5 px-4 font-mono">0 khóa học</td>
          <td class="py-3.5 px-4 font-mono text-[#6E6E7A]">2026-09-22</td>
          <td class="py-3.5 px-4 text-right">
            <div class="flex items-center justify-end gap-2">
              <button onclick="openRoleModal('${name}', '${role}', '${rowId}')" class="text-blue-600 hover:text-blue-800 font-bold cursor-pointer">Phân quyền</button>
              <span class="text-slate-300">|</span>
              <button onclick="toggleUserBanRow('${rowId}', '${name}')" class="user-ban-btn text-rose-600 hover:text-rose-800 font-bold cursor-pointer">Khóa</button>
            </div>
          </td>
        </tr>`;

      tbody.insertAdjacentHTML('afterbegin', newRowHtml);
      closeModal('createUserModal');
      renderUsers();
      showToast('Tạo tài khoản thành công', `Người dùng "${name}" đã được tạo với vai trò ${role}.`, 'success');
    }

    function openRoleModal(userName, currentRole, rowId) {
      currentTargetUser = userName;
      currentTargetUserRowId = rowId || '';
      const label = document.getElementById('roleModalUserLabel');
      if (label) label.innerText = `Đang điều chỉnh quyền hạn cho tài khoản: ${userName} (Vai trò hiện tại: ${currentRole})`;
      openModal('roleModal');
    }

    function confirmRoleChange() {
      const roleSelect = document.getElementById('userRoleSelect');
      const roleVal = roleSelect.value;
      const roleText = roleSelect.options[roleSelect.selectedIndex].text.split(' ')[0];

      if (currentTargetUserRowId) {
        const row = document.getElementById(currentTargetUserRowId);
        if (row) {
          const roleCol = row.querySelector('.user-role-col');
          if (roleCol) {
            if (roleVal === 'ADMIN') {
              roleCol.innerHTML = '<span class="badge badge-amber">QUẢN TRỊ VIÊN</span>';
              row.setAttribute('data-role', 'QUẢN TRỊ VIÊN');
            } else if (roleVal === 'INSTRUCTOR') {
              roleCol.innerHTML = '<span class="badge badge-red">GIẢNG VIÊN</span>';
              row.setAttribute('data-role', 'GIẢNG VIÊN');
            } else {
              roleCol.innerHTML = '<span class="badge badge-navy">HỌC VIÊN</span>';
              row.setAttribute('data-role', 'HỌC VIÊN');
            }
          }
        }
      }

      closeModal('roleModal');
      renderUsers();
      showToast('Phân quyền thành công', `Tài khoản ${currentTargetUser} đã được cấp vai trò mới: ${roleText}.`, 'success');
    }

    function toggleUserBanRow(rowId, userName) {
      const row = document.getElementById(rowId);
      if (!row) return;
      const statusCol = row.querySelector('.user-status-col');
      const banBtn = row.querySelector('.user-ban-btn');

      if (statusCol && banBtn) {
        const isBanned = statusCol.innerText.includes('KHÓA') || row.getAttribute('data-status') === 'BANNED';
        if (isBanned) {
          row.setAttribute('data-status', 'ACTIVE');
          statusCol.innerHTML = '<span class="badge badge-green">HOẠT ĐỘNG</span>';
          banBtn.innerText = 'Khóa';
          banBtn.className = 'user-ban-btn text-rose-600 hover:text-rose-800 font-bold cursor-pointer';
          row.classList.remove('bg-rose-50/20');
          showToast('Mở khóa tài khoản', `Tài khoản ${userName} đã được phục hồi quyền truy cập.`, 'success');
        } else {
          row.setAttribute('data-status', 'BANNED');
          statusCol.innerHTML = '<span class="badge badge-red">ĐÃ BỊ KHÓA</span>';
          banBtn.innerText = 'Mở khóa';
          banBtn.className = 'user-ban-btn text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer';
          row.classList.add('bg-rose-50/20');
          showToast('Đã khóa tài khoản', `Tài khoản ${userName} đã bị vô hiệu hóa quyền đăng nhập.`, 'error');
        }
      }
      renderUsers();
    }

    let currentAuditTraceId = '';
    function openAuditDetail(rowEl) {
      if (!rowEl) return;
      currentAuditTraceId = rowEl.getAttribute('data-trace') || 'TRC-UNKNOWN';
      document.getElementById('auditDetailTraceId').innerText = currentAuditTraceId;
      document.getElementById('auditDetailTime').innerText = rowEl.getAttribute('data-time') || '';
      document.getElementById('auditDetailActor').innerText = rowEl.getAttribute('data-actor') || '';
      document.getElementById('auditDetailIp').innerText = rowEl.getAttribute('data-ip') || '';
      document.getElementById('auditDetailStatus').innerText = rowEl.getAttribute('data-status') || '';
      document.getElementById('auditDetailContent').innerText = rowEl.getAttribute('data-detail') || '';

      const rawDiff = rowEl.getAttribute('data-diff');
      try {
        const parsed = JSON.parse(rawDiff);
        document.getElementById('auditDetailDiffJson').innerText = JSON.stringify(parsed, null, 2);
      } catch (e) {
        document.getElementById('auditDetailDiffJson').innerText = rawDiff || '{}';
      }

      openModal('auditDetailModal');
    }

    function copyTraceId() {
      if (navigator.clipboard && currentAuditTraceId) {
        navigator.clipboard.writeText(currentAuditTraceId);
        showToast('Sao chép thành công', `Đã sao chép Trace ID "${currentAuditTraceId}" vào bộ nhớ tạm.`, 'info');
      }
    }

    function exportAuditLogsCSV() {
      if (typeof window.__exportReactAuditLogsCSV === 'function') {
        return window.__exportReactAuditLogsCSV();
      }
      const rows = document.querySelectorAll('#auditTableBody .audit-row');
      let csvContent = '\uFEFF"Mã Trace","Thời Gian","Tác Nhân","Hành Động","Nội Dung Chi Tiết","Địa Chỉ IP","Trạng Thái"\n';

      rows.forEach(r => {
        const trace = r.getAttribute('data-trace') || '';
        const time = r.getAttribute('data-time') || '';
        const actor = r.getAttribute('data-actor') || '';
        const action = r.getAttribute('data-action') || '';
        const detail = (r.getAttribute('data-detail') || '').replace(/"/g, '""');
        const ip = r.getAttribute('data-ip') || '';
        const status = r.getAttribute('data-status') || '';
        csvContent += `"${trace}","${time}","${actor}","${action}","${detail}","${ip}","${status}"\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `StudioLMS_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('Xuất file thành công', 'File nhật ký kiểm toán CSV đã được tải xuống máy của bạn.', 'success');
    }

    // ================= 6. COMMAND PALETTE (CTRL+K) =================
    function openCommandPalette() {
      const input = document.getElementById('commandPaletteInput');
      if (input) input.value = '';
      filterCommandPalette('');
      openModal('commandPaletteModal');
      setTimeout(() => input && input.focus(), 100);
    }

    function filterCommandPalette(query) {
      const q = (query || '').toLowerCase().trim();
      const items = document.querySelectorAll('#commandPaletteList .cmd-item');
      items.forEach(it => {
        const text = it.innerText.toLowerCase();
        it.style.display = text.includes(q) ? 'flex' : 'none';
      });
    }

    function executeCommand(tabId) {
      closeModal('commandPaletteModal');
      switchAdminTab(tabId);
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandPalette();
      }
      if (e.key === 'Escape') {
        document.querySelectorAll('.lms-modal').forEach(m => {
          if (!m.classList.contains('hidden')) {
            m.classList.add('hidden');
          }
        });
      }
    });

    // ================= 7. ADMIN PROFILE & SESSIONS =================
    function openAdminProfileModal() {
      openModal('adminProfileModal');
    }

    function terminateOtherSessions() {
      closeModal('adminProfileModal');
      showToast('Thu hồi phiên', 'Đã hủy thành công 2 phiên đăng nhập khác trên cụm máy chủ PROD-VN01.', 'warning');
    }

    // ================= 8. MICROSERVICES TELEMETRY & ACTUATOR =================
    function openServiceDetail(name, port, status, latency, resources, threadPool, dbPool, stack) {
      document.getElementById('serviceDetailName').innerHTML = name;
      document.getElementById('serviceDetailPort').innerText = port;
      document.getElementById('serviceDetailStatus').innerText = status;
      document.getElementById('serviceDetailLatency').innerText = latency;
      document.getElementById('serviceDetailResources').innerText = resources;
      document.getElementById('serviceDetailThreadPool').innerText = threadPool || '24 / 200';
      document.getElementById('serviceDetailDbPool').innerText = dbPool || '12 / 30';
      document.getElementById('serviceDetailStack').innerText = stack || 'Spring Boot 3.2';
      openModal('serviceDetailModal');
    }

    function clearServiceCache() {
      closeModal('serviceDetailModal');
      showToast('Xóa Cache Redis', 'Đã gửi lệnh FLUSHDB theo key tiền tố và làm nóng lại Cache Stampede.', 'success');
    }

    function restartMicroservice() {
      closeModal('serviceDetailModal');
      showToast('Khởi động lại Pod', 'Lệnh rolling update Kubernetes đã được kích hoạt thành công (Zero Downtime).', 'info');
    }

    function refreshServicesTelemetry() {
      initLatencyChart();
      showToast('Dữ liệu viễn trắc', 'Đã cập nhật chỉ số tải và trạng thái của 6 Microservices thành công.', 'info');
    }

    // ================= 9. COURSE PERFORMANCE ANALYTICS =================
    function openCourseAnalytics(rowEl) {
      if (!rowEl) return;
      const name = rowEl.getAttribute('data-name') || '';
      const instructor = rowEl.getAttribute('data-instructor') || '';
      const category = rowEl.getAttribute('data-category') || '';
      const enrollments = rowEl.getAttribute('data-enrollments') || '';
      const completion = rowEl.getAttribute('data-completion') || '';
      const quiz = rowEl.getAttribute('data-quiz') || '';
      const rating = rowEl.getAttribute('data-rating') || '';
      const revenue = rowEl.getAttribute('data-revenue') || '';

      document.getElementById('analyticsCourseName').innerText = name;
      document.getElementById('analyticsCourseInstructor').innerText = instructor;
      document.getElementById('analyticsCourseCategory').innerText = category;
      document.getElementById('analyticsEnrollments').innerText = enrollments;
      document.getElementById('analyticsCompletion').innerText = completion;
      document.getElementById('analyticsQuizPass').innerText = quiz;
      document.getElementById('analyticsRating').innerText = rating;
      document.getElementById('analyticsRevenue').innerText = revenue;

      openModal('courseAnalyticsModal');
    }
  