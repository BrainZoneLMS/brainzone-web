import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import { useAuth } from '../../hooks';
import courseService from '../../api/course-service';
import enrollmentService from '../../api/enrollment-service';
import recommendationService, {
  consumeRecommendationAttribution,
} from '../../api/recommendation-service';
import { getFriendlyErrorMessage } from '../../utils/errorMessages';

const PAYMENT_METHODS = [
  {
    id: 'vietqr',
    label: 'Chuyển khoản VietQR',
    desc: 'Quét mã QR bằng ứng dụng ngân hàng (mô phỏng)',
    icon: 'qr_code_2',
    badge: 'Nhanh nhất',
  },
  {
    id: 'card',
    label: 'Thẻ ATM / Visa / Mastercard',
    desc: 'Thanh toán qua cổng thẻ nội địa & quốc tế (mô phỏng)',
    icon: 'credit_card',
    badge: null,
  },
  {
    id: 'ewallet',
    label: 'Ví điện tử (MoMo / ZaloPay)',
    desc: 'Liên kết ví điện tử tiện lợi (mô phỏng)',
    icon: 'account_balance_wallet',
    badge: null,
  },
];

const DEMO_COUPONS = {
  BRAINZONE10: { percent: 10, label: 'Giảm 10% học phí' },
  SINHVIEN20: { percent: 20, label: 'Ưu đãi sinh viên giảm 20%' },
  FREE100: { percent: 100, label: 'Học bổng miễn 100% học phí' },
};

const formatVnd = (amount) => `${Math.max(0, Math.round(Number(amount) || 0)).toLocaleString('vi-VN')} đ`;

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const courseId = searchParams.get('courseId') || searchParams.get('id') || location.state?.course?.id || '';

  const [course, setCourse] = useState(location.state?.course || null);
  const [loading, setLoading] = useState(!location.state?.course);
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);

  const [method, setMethod] = useState('vietqr');
  const [selectedWallet, setSelectedWallet] = useState('MoMo');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [walletPhone, setWalletPhone] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState(null);

  const orderCode = useMemo(() => {
    const suffix = String(courseId || 'COURSE').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `BZ-${suffix}-${rand}`;
  }, [courseId]);

  useEffect(() => {
    if (!courseId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadData = async () => {
      setLoading(true);
      try {
        const [courseRes, enrollRes] = await Promise.allSettled([
          courseService.getCourseDetail(courseId),
          isAuthenticated ? enrollmentService.getEnrollmentStatus(courseId) : Promise.resolve(null),
        ]);

        if (cancelled) return;

        if (courseRes.status === 'fulfilled') {
          const raw = courseRes.value?.data || courseRes.value;
          if (raw) {
            const instObj = raw.instructor;
            const instructorName =
              typeof instObj === 'object' && instObj !== null
                ? instObj.fullName || instObj.name || 'Giảng viên phụ trách'
                : raw.instructorName || instObj || 'Giảng viên phụ trách';

            setCourse({
              id: raw.courseId || raw.id || courseId,
              title: raw.title || 'Khóa học BrainZone',
              shortDescription: raw.shortDescription || raw.description || '',
              thumbnailUrl: raw.thumbnailUrl || raw.coverUrl || '',
              price: Number(raw.price ?? 0),
              originalPrice: Number(raw.originalPrice ?? 0),
              instructor: instructorName,
              level: raw.level || 'ALL_LEVELS',
              totalLessons: raw.totalLessons ?? 0,
            });
          }
        }

        if (enrollRes.status === 'fulfilled' && enrollRes.value) {
          const st = enrollRes.value?.data || enrollRes.value;
          if (st?.isEnrolled || st?.enrolled || st?.status === 'ACTIVE' || st?.status === 'COMPLETED') {
            setAlreadyEnrolled(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg('Không thể tải thông tin khóa học. Vui lòng thử lại.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [courseId, isAuthenticated]);

  const basePrice = Number(course?.price || 0);
  const discountAmount = appliedCoupon ? Math.round((basePrice * appliedCoupon.percent) / 100) : 0;
  const finalPrice = Math.max(0, basePrice - discountAmount);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Vui lòng nhập mã ưu đãi.');
      return;
    }
    const found = DEMO_COUPONS[code];
    if (!found) {
      setCouponError('Mã ưu đãi không hợp lệ. Gợi ý thử: BRAINZONE10, SINHVIEN20 hoặc FREE100.');
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon({ code, ...found });
    setCouponError('');
    if (typeof window.showToast === 'function') {
      window.showToast('Áp dụng mã thành công', `${code}: ${found.label}`, 'success');
    }
  };

  const handleFillTestCard = () => {
    setCardNumber('9704 1500 1234 5678');
    setCardHolder((user?.fullName || 'NGUYEN VAN HOC VIEN').toUpperCase());
    setCardExpiry('12/29');
    setCardCvv('888');
  };

  const handleCopyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      if (typeof window.showToast === 'function') {
        window.showToast('Đã sao chép', `Đã sao chép ${label}: ${text}`, 'info');
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const handleConfirmPayment = async () => {
    setErrorMsg('');

    if (finalPrice > 0 && method === 'card') {
      if (cardNumber.replace(/\s/g, '').length < 12 || !cardHolder.trim() || !cardExpiry.trim() || cardCvv.trim().length < 3) {
        setErrorMsg('Vui lòng nhập đầy đủ thông tin thẻ mô phỏng (hoặc bấm "Điền thẻ test nhanh").');
        return;
      }
    }

    if (finalPrice > 0 && method === 'ewallet' && walletPhone.trim().length < 9) {
      setErrorMsg(`Vui lòng nhập số điện thoại ví ${selectedWallet} (mô phỏng).`);
      return;
    }

    setProcessing(true);
    try {
      // Tạo độ trễ ngắn mô phỏng xác nhận giao dịch thanh toán
      await new Promise((resolve) => setTimeout(resolve, 900));

      // Gọi API ghi danh thật vào enrollment-service để mở khóa toàn bộ bài giảng
      await enrollmentService.enrollCourse(courseId);

      const attribution = consumeRecommendationAttribution(courseId);
      if (attribution) {
        recommendationService
          .logTelemetry({
            impressionId: attribution.impressionId,
            courseId,
            rankPosition: attribution.rankPosition,
            actionType: 'ENROLL_ATTRIBUTED',
            placement: attribution.placement,
          })
          .catch(() => {});
      }

      const methodLabel =
        finalPrice === 0
          ? 'Miễn phí / Học bổng 100%'
          : method === 'vietqr'
          ? 'Chuyển khoản VietQR (Mô phỏng)'
          : method === 'card'
          ? `Thẻ ngân hàng •••• ${cardNumber.replace(/\s/g, '').slice(-4) || '5678'} (Mô phỏng)`
          : `Ví ${selectedWallet} (Mô phỏng)`;

      setReceipt({
        orderCode,
        paidAt: new Date().toLocaleString('vi-VN'),
        amount: finalPrice,
        methodLabel,
        courseTitle: course?.title || 'Khóa học BrainZone',
      });

      if (typeof window.showToast === 'function') {
        window.showToast(
          'Thanh toán thành công!',
          'Khóa học đã được mở khóa trong Góc học tập của bạn.',
          'success'
        );
      }
    } catch (err) {
      const msg = getFriendlyErrorMessage(
        err,
        'Không thể hoàn tất ghi danh khóa học lúc này. Vui lòng thử lại.'
      );
      setErrorMsg(msg);
      if (typeof window.showToast === 'function') {
        window.showToast('Giao dịch chưa hoàn tất', msg, 'error');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB]">
      <Header />

      <main className="flex-1 py-8 sm:py-10">
        <div className="wrap max-w-5xl mx-auto space-y-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#6E6E7A]">
            <Link to="/courses" className="hover:text-[#E5382E] transition-colors">Khóa học</Link>
            <span className="material-symbols-outlined text-sm">chevron_right</span>
            {courseId && (
              <>
                <Link to={`/course-detail?id=${courseId}`} className="hover:text-[#E5382E] transition-colors truncate max-w-[220px]">
                  {course?.title || 'Chi tiết khóa học'}
                </Link>
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </>
            )}
            <span className="text-[#0E1424] font-bold">Thanh toán học phí</span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-12 text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#ECECF1] border-t-[#E5382E] animate-spin" />
              <p className="text-sm font-semibold text-[#6E6E7A]">Đang chuẩn bị thông tin đơn hàng...</p>
            </div>
          ) : !courseId || !course ? (
            <div className="bg-white rounded-2xl border border-[#ECECF1] p-12 text-center space-y-4">
              <span className="material-symbols-outlined text-5xl text-[#98A2B3]">shopping_cart_off</span>
              <h2 className="text-xl font-extrabold text-[#0E1424]">Không tìm thấy khóa học để thanh toán</h2>
              <p className="text-sm text-[#6E6E7A]">Vui lòng chọn lại khóa học từ danh mục để tiến hành đăng ký.</p>
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E5382E] text-white font-bold text-sm hover:bg-[#CC2E25] transition-colors"
              >
                Khám phá khóa học
              </Link>
            </div>
          ) : alreadyEnrolled && !receipt ? (
            <div className="bg-white rounded-2xl border border-emerald-200 p-10 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-4xl">verified</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#0E1424]">Bạn đã sở hữu khóa học này</h2>
              <p className="text-sm text-[#6E6E7A] max-w-md mx-auto">
                Tài khoản của bạn đã ghi danh khóa học <strong>{course.title}</strong>. Bạn có thể vào học ngay mà không cần thanh toán lại.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/learn-player?courseId=${courseId}`)}
                  className="px-6 py-3 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm cursor-pointer"
                >
                  Vào học ngay
                </button>
                <Link
                  to="/student-dashboard"
                  className="px-6 py-3 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] font-bold text-sm"
                >
                  Về góc học tập
                </Link>
              </div>
            </div>
          ) : receipt ? (
            /* Màn hình biên lai thanh toán thành công */
            <div className="bg-white rounded-3xl border border-[#ECECF1] shadow-sm overflow-hidden max-w-2xl mx-auto">
              <div className="bg-gradient-to-r from-[#0B4B52] to-[#136F78] p-8 text-center text-white space-y-2">
                <div className="w-16 h-16 mx-auto rounded-full bg-white/15 flex items-center justify-center mb-2">
                  <span className="material-symbols-outlined text-4xl text-emerald-300">check_circle</span>
                </div>
                <h1 className="text-2xl font-extrabold">Thanh toán &amp; kích hoạt thành công!</h1>
                <p className="text-sm text-white/85">
                  Toàn bộ bài giảng, tài liệu và bài kiểm tra của khóa học đã được mở khóa.
                </p>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div className="rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] p-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#6E6E7A]">Mã giao dịch</span>
                    <span className="font-mono font-bold text-[#0E1424]">{receipt.orderCode}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#6E6E7A]">Khóa học</span>
                    <span className="font-bold text-[#0E1424] text-right">{receipt.courseTitle}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#6E6E7A]">Phương thức</span>
                    <span className="font-semibold text-[#0E1424] text-right">{receipt.methodLabel}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#6E6E7A]">Thời gian</span>
                    <span className="font-medium text-[#0E1424]">{receipt.paidAt}</span>
                  </div>
                  <div className="pt-3 border-t border-[#ECECF1] flex justify-between items-center">
                    <span className="font-bold text-[#0E1424]">Tổng đã thanh toán</span>
                    <span className="text-xl font-extrabold text-[#E5382E]">{formatVnd(receipt.amount)}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/learn-player?courseId=${courseId}`)}
                    className="flex-1 py-3.5 px-6 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <span className="material-symbols-outlined text-xl">play_circle</span>
                    <span>Bắt đầu học ngay</span>
                  </button>
                  <Link
                    to="/student-dashboard"
                    className="flex-1 py-3.5 px-6 rounded-xl border border-[#ECECF1] bg-white hover:bg-slate-50 text-[#0E1424] font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-xl">school</span>
                    <span>Về Góc học tập</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            /* Giao diện thanh toán 2 cột */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Cột trái: Phương thức thanh toán */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white rounded-2xl border border-[#ECECF1] p-6 space-y-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-[#0E1424]">Thanh toán học phí</h1>
                      <p className="text-xs sm:text-sm text-[#6E6E7A] mt-1">
                        Chọn phương thức thanh toán thuận tiện để mở khóa học ngay lập tức.
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                      <span className="material-symbols-outlined text-sm">science</span>
                      <span>Chế độ mô phỏng</span>
                    </span>
                  </div>

                  {/* Danh sách phương thức */}
                  <div className="space-y-2.5">
                    {PAYMENT_METHODS.map((item) => {
                      const active = method === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMethod(item.id);
                            setErrorMsg('');
                          }}
                          className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                            active
                              ? 'border-[#0B4B52] bg-[#0B4B52]/5'
                              : 'border-[#ECECF1] bg-white hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? 'bg-[#0B4B52] text-white' : 'bg-slate-100 text-[#6E6E7A]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-xl">{item.icon}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#0E1424]">{item.label}</span>
                              {item.badge && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#6E6E7A] mt-0.5">{item.desc}</p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active ? 'border-[#0B4B52]' : 'border-slate-300'
                            }`}
                          >
                            {active && <span className="w-2.5 h-2.5 rounded-full bg-[#0B4B52]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Chi tiết từng phương thức */}
                  {method === 'vietqr' && (
                    <div className="rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] p-5 flex flex-col sm:flex-row items-center gap-5">
                      {/* QR SVG mô phỏng */}
                      <div className="w-36 h-36 bg-white p-3 rounded-2xl border border-[#ECECF1] shadow-2xs shrink-0 flex flex-col items-center justify-center">
                        <svg viewBox="0 0 100 100" className="w-full h-full text-[#0E1424]" aria-label="Mã QR thanh toán mô phỏng">
                          <rect x="4" y="4" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                          <rect x="11" y="11" width="12" height="12" fill="currentColor" />
                          <rect x="70" y="4" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                          <rect x="77" y="11" width="12" height="12" fill="currentColor" />
                          <rect x="4" y="70" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                          <rect x="11" y="77" width="12" height="12" fill="currentColor" />
                          <path
                            d="M38 10h6v6h-6zm12 0h10v6H50zm-12 12h12v6H38zm18 6h6v12h-6zM10 38h12v6H10zm18 0h12v12H28zm18 6h12v6H46zm20-6h14v6H66zm18 0h10v14H84zM10 52h10v10H10zm28 4h14v6H38zm22-4h12v14H60zm18 10h16v6H78zM38 70h8v12h-8zm14 4h12v6H52zm18 0h12v10H70zm16 4h8v14h-8zM52 86h16v8H52zm-14 2h10v6H38z"
                            fill="currentColor"
                          />
                        </svg>
                      </div>
                      <div className="flex-1 w-full space-y-2 text-xs">
                        <div className="font-bold text-sm text-[#0E1424]">Thông tin chuyển khoản mô phỏng</div>
                        <div className="flex justify-between py-1 border-b border-slate-200/70">
                          <span className="text-[#6E6E7A]">Ngân hàng</span>
                          <span className="font-bold text-[#0E1424]">Vietcombank (Demo)</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/70">
                          <span className="text-[#6E6E7A]">Số tài khoản</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText('1029384756', 'số tài khoản')}
                            className="font-mono font-bold text-[#0B4B52] hover:underline cursor-pointer"
                          >
                            1029384756
                          </button>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/70">
                          <span className="text-[#6E6E7A]">Nội dung CK</span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(orderCode, 'nội dung chuyển khoản')}
                            className="font-mono font-bold text-[#E5382E] hover:underline cursor-pointer"
                          >
                            {orderCode}
                          </button>
                        </div>
                        <p className="text-[11px] text-[#6E6E7A] pt-1">
                          Đây là giao dịch mô phỏng — bạn không cần chuyển tiền thật, chỉ cần bấm nút xác nhận bên phải để hoàn tất.
                        </p>
                      </div>
                    </div>
                  )}

                  {method === 'card' && (
                    <div className="rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] p-5 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0E1424]">Thông tin thẻ (mô phỏng)</span>
                        <button
                          type="button"
                          onClick={handleFillTestCard}
                          className="text-xs font-bold text-[#0B4B52] hover:text-[#E5382E] cursor-pointer"
                        >
                          Điền thẻ test nhanh
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#3F3F49] mb-1">Số thẻ</label>
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="9704 1500 1234 5678"
                          maxLength={19}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono focus:outline-none focus:border-[#0B4B52]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-1">
                          <label className="block text-xs font-semibold text-[#3F3F49] mb-1">Hết hạn</label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="12/29"
                            maxLength={5}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono focus:outline-none focus:border-[#0B4B52]"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block text-xs font-semibold text-[#3F3F49] mb-1">CVV</label>
                          <input
                            type="password"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="888"
                            maxLength={4}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono focus:outline-none focus:border-[#0B4B52]"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block text-xs font-semibold text-[#3F3F49] mb-1">Chủ thẻ</label>
                          <input
                            type="text"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                            placeholder="NGUYEN VAN A"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#0B4B52]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {method === 'ewallet' && (
                    <div className="rounded-2xl bg-[#F8FAFC] border border-[#ECECF1] p-5 space-y-3.5">
                      <div className="flex gap-2.5">
                        {['MoMo', 'ZaloPay', 'VNPay'].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setSelectedWallet(w)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                              selectedWallet === w
                                ? 'bg-[#0B4B52] text-white border-[#0B4B52]'
                                : 'bg-white text-[#3F3F49] border-[#CBD5E1] hover:border-[#0B4B52]'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#3F3F49] mb-1">
                          Số điện thoại ví {selectedWallet} (mô phỏng)
                        </label>
                        <input
                          type="tel"
                          value={walletPhone}
                          onChange={(e) => setWalletPhone(e.target.value)}
                          placeholder="0912345678"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#0B4B52]"
                        />
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                      <span className="material-symbols-outlined text-base">error</span>
                      <span>{errorMsg}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Cột phải: Tóm tắt đơn hàng */}
              <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-[#ECECF1] p-6 space-y-5 shadow-xs sticky top-24">
                  <h2 className="text-lg font-extrabold text-[#0E1424]">Tóm tắt đơn hàng</h2>

                  <div className="flex gap-3.5 pb-4 border-b border-[#ECECF1]">
                    <div className="w-24 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0B4B52] to-[#136F78] flex items-center justify-center text-white">
                          <span className="material-symbols-outlined">school</span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0E1424] line-clamp-2">{course.title}</div>
                      <div className="text-xs text-[#6E6E7A] mt-1">Giảng viên: {course.instructor}</div>
                    </div>
                  </div>

                  {/* Mã ưu đãi */}
                  <form onSubmit={handleApplyCoupon} className="space-y-2">
                    <label className="block text-xs font-bold text-[#3F3F49]">Mã ưu đãi (tùy chọn)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="VD: BRAINZONE10"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-mono uppercase focus:outline-none focus:border-[#0B4B52]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Áp dụng
                      </button>
                    </div>
                    {couponError && <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="flex items-center justify-between text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-lg">
                        <span>
                          <strong>{appliedCoupon.code}</strong> — {appliedCoupon.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput('');
                          }}
                          className="text-emerald-700 hover:text-rose-600 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </form>

                  {/* Chi tiết giá */}
                  <div className="space-y-2.5 pt-2 border-t border-[#ECECF1] text-sm">
                    <div className="flex justify-between text-[#6E6E7A]">
                      <span>Học phí khóa học</span>
                      <span className="font-semibold text-[#0E1424]">{formatVnd(basePrice)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Giảm giá ({appliedCoupon?.code})</span>
                        <span className="font-bold">-{formatVnd(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline pt-3 border-t border-[#ECECF1]">
                      <span className="font-bold text-[#0E1424]">Tổng thanh toán</span>
                      <span className="text-2xl font-extrabold text-[#E5382E]">{formatVnd(finalPrice)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleConfirmPayment}
                    className="tactile-btn w-full py-3.5 px-6 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white font-bold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {processing ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                        <span>Đang xác nhận giao dịch...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-xl">lock_open</span>
                        <span>Xác nhận thanh toán &amp; mở khóa học</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-start gap-2 text-[11px] text-[#6E6E7A] bg-slate-50 rounded-xl p-3">
                    <span className="material-symbols-outlined text-base text-[#0B4B52] shrink-0">verified_user</span>
                    <span>
                      Trang thanh toán mô phỏng nội bộ: không kết nối cổng thanh toán bên thứ ba và không phát sinh chi phí thật.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
