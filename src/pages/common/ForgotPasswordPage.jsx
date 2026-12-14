import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/forgot-password.css';
import { useAuth } from '../../hooks';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { forgotPassword, resendOtp, verifyOtp, verifyToken, resetPassword, loading } = useAuth();

  const [step, setStep] = useState('request'); // 'request' | 'otp' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Bộ đếm thời gian đếm ngược 60s cho phép gửi lại OTP
  useEffect(() => {
    let timer = null;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [cooldown]);

  // Mascot video autoplay qua native React ref
  const videoRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        const onInteract = () => {
          video.play();
          window.removeEventListener('click', onInteract);
          window.removeEventListener('touchstart', onInteract);
        };
        window.addEventListener('click', onInteract, { once: true });
        window.addEventListener('touchstart', onInteract, { once: true });
      });
    }
  }, []);

  const getErrorMessage = (err, defaultMsg) => {
    if (err?.code === 'ERR_NETWORK' || !err?.response) {
      return 'Không thể kết nối đến máy chủ Auth Service (http://localhost:8081). Vui lòng kiểm tra xem backend đã được khởi động chưa.';
    }
    return err?.response?.data?.message || err?.message || defaultMsg;
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setIsError(false);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setIsError(true);
      setStatusMessage('Vui lòng nhập địa chỉ email đã đăng ký.');
      return;
    }
    if (!humanVerified) {
      setIsError(true);
      setStatusMessage('Vui lòng xác minh bạn là con người.');
      return;
    }

    try {
      // POST /api/v1/auth/forgot-password (Backend gửi OTP qua RabbitMQ -> Notification Service, không trả về resetToken)
      const res = await forgotPassword({ email: cleanEmail });
      setIsError(false);
      const rawMsg = res?.message || res?.data?.message;
      const msg =
        !rawMsg || rawMsg === 'RESET_REQUEST_ACCEPTED'
          ? 'Yêu cầu đặt lại mật khẩu đã được tiếp nhận. Mã OTP đang được gửi tới email của bạn, vui lòng chờ vài giây và kiểm tra hộp thư (hoặc thư mục Spam).'
          : rawMsg;
      setStatusMessage(msg);
      // Xóa resetToken cũ nếu có, đợi verify-token thành công mới nhận resetToken
      setResetToken('');
      setStep('otp');
      setCooldown(60);
      if (window.showToast) window.showToast('Đã gửi mã OTP', msg, 'success');
    } catch (err) {
      console.error('Lỗi yêu cầu quên mật khẩu:', err);
      setIsError(true);
      const msg = getErrorMessage(err, 'Không tìm thấy tài khoản với email đã cung cấp.');
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Thất bại', msg, 'error');
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setIsError(false);

    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setIsError(true);
      setStatusMessage('Vui lòng nhập mã OTP.');
      return;
    }

    try {
      // POST /api/v1/auth/verify-otp với body { email, otp, otpType: 'PASSWORD_RESET' }
      const res = await verifyOtp({
        email: email.trim(),
        otp: cleanOtp,
        otpType: 'PASSWORD_RESET'
      });

      // Backend trả về data: { message, data } hoặc ApiResponse<TokenResponse/String>
      const responseData = res?.data !== undefined ? res.data : res;
      const extractedToken =
        responseData?.resetToken ||
        responseData?.data?.resetToken ||
        responseData?.token ||
        responseData?.data?.token ||
        (typeof responseData?.data === 'string' ? responseData.data : null) ||
        (typeof responseData === 'string' ? responseData : null) ||
        res?.resetToken;

      if (!extractedToken) {
        setIsError(true);
        setStatusMessage('Xác minh thành công nhưng hệ thống chưa trả về mã khôi phục (resetToken). Vui lòng thử lại.');
        return;
      }

      setResetToken(extractedToken);
      setIsError(false);
      const msg = res?.message || responseData?.message || 'Xác minh OTP thành công! Vui lòng nhập mật khẩu mới.';
      setStatusMessage(msg);
      setStep('reset');
      if (window.showToast) window.showToast('Thành công', 'Mã OTP hợp lệ.', 'success');
    } catch (err) {
      console.error('Lỗi xác thực OTP:', err);
      setIsError(true);
      const msg = getErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết thời hạn 15 phút.');
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Lỗi OTP', msg, 'error');
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending || loading) return;
    setStatusMessage('');
    setIsError(false);
    setResending(true);
    try {
      // Gọi API mới: POST /api/v1/auth/resend-otp với otpType = 'PASSWORD_RESET'
      await resendOtp({ email: email.trim(), otpType: 'PASSWORD_RESET' });
      setCooldown(60);
      const msg = 'Mã OTP mới đang được gửi tới email của bạn. Vui lòng chờ vài giây và kiểm tra hộp thư (hoặc thư mục Spam).';
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Đã gửi lại OTP', msg, 'success');
    } catch (err) {
      setIsError(true);
      const msg = getErrorMessage(err, 'Không thể gửi lại mã OTP. Vui lòng thử lại sau.');
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Lỗi', msg, 'error');
    } finally {
      setResending(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setIsError(false);

    if (!resetToken) {
      setIsError(true);
      setStatusMessage('Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng xác minh lại mã OTP.');
      setStep('otp');
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setIsError(true);
      setStatusMessage('Mật khẩu mới phải có tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setIsError(true);
      setStatusMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      // POST /api/v1/auth/reset-password
      await resetPassword({
        resetToken: resetToken.trim(),
        newPassword,
        confirmPassword
      });
      setIsError(false);
      setStatusMessage('Đặt lại mật khẩu thành công! Đang chuyển hướng về trang Đăng nhập...');
      if (window.showToast) window.showToast('Thành công', 'Mật khẩu đã được cập nhật!', 'success');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      console.error('Lỗi đặt lại mật khẩu:', err);
      setIsError(true);
      const msg = getErrorMessage(err, 'Không thể đặt lại mật khẩu. Token không hợp lệ hoặc đã qua sử dụng.');
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Lỗi', msg, 'error');
    }
  };

  return (
    <div className="forgotpasswordpage-wrapper">
      <main className="auth-layout">
        <section className="auth-form-side" aria-labelledby="page-title">
          <Link to="/" className="brand-logo" title="Trở về trang chủ">
            <img
              src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
              alt="StudioLMS"
            />
          </Link>

          {/* BƯỚC 1: YÊU CẦU OTP */}
          {step === 'request' && (
            <form className="auth-form" id="forgot-password-form" onSubmit={handleRequestSubmit}>
              <header className="auth-header">
                <h1 className="auth-title" id="page-title">Quên mật khẩu</h1>
                <p className="auth-sub">Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu an toàn.</p>
              </header>

              {statusMessage && (
                <div
                  className="mb-3.5 p-3 rounded-xl text-center text-xs font-semibold"
                  style={{
                    background: isError ? '#FDECEB' : '#E9F6EE',
                    border: `1.5px solid ${isError ? '#FBD8D6' : '#C6EBD5'}`,
                    color: isError ? '#CC2E25' : '#2E8B4F'
                  }}
                >
                  {statusMessage}
                </div>
              )}

              <label className="visually-hidden" htmlFor="reset-email">Email</label>
              <input
                className="form-control"
                type="email"
                id="reset-email"
                name="email"
                placeholder="Nhập địa chỉ Email của bạn"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />

              {/* Security Verification */}
              <div className="verification">
                <input
                  type="checkbox"
                  id="human-verification"
                  aria-describedby="verification-status"
                  checked={humanVerified}
                  onChange={(e) => setHumanVerified(e.target.checked)}
                  disabled={loading}
                />
                <label htmlFor="human-verification">
                  {humanVerified ? 'Xác minh thành công!' : 'Tôi xác nhận tôi là con người'}
                </label>
                <span
                  className="material-symbols-outlined text-2xl transition-colors shrink-0"
                  style={{ color: humanVerified ? '#16A34A' : '#94A3B8' }}
                  aria-hidden="true"
                >
                  {humanVerified ? 'verified_user' : 'shield'}
                </span>
                <span id="verification-status" className="visually-hidden" role="status" aria-live="polite">
                  {humanVerified ? 'Thành công!' : 'Chưa xác minh'}
                </span>
              </div>

              <button className="submit-button cursor-pointer" type="submit" disabled={loading}>
                {loading ? 'Đang gửi mã OTP...' : 'Gửi mã xác nhận OTP'}
              </button>

              <div className="text-center">
                <Link className="return-link" to="/login">
                  <i className="fa-solid fa-arrow-left" aria-hidden="true"></i> Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}

          {/* BƯỚC 2: NHẬP MÃ OTP */}
          {step === 'otp' && (
            <form className="auth-form" onSubmit={handleVerifyOtpSubmit}>
              <header className="auth-header">
                <h1 className="auth-title">Nhập mã OTP</h1>
                <p className="auth-sub">Mã OTP 6 số có hiệu lực trong 15 phút đã được gửi đến <strong>{email}</strong>.</p>
              </header>

              {statusMessage && (
                <div
                  className="mb-3.5 p-3 rounded-xl text-center text-xs font-semibold"
                  style={{
                    background: isError ? '#FDECEB' : '#E9F6EE',
                    border: `1.5px solid ${isError ? '#FBD8D6' : '#C6EBD5'}`,
                    color: isError ? '#CC2E25' : '#2E8B4F'
                  }}
                >
                  {statusMessage}
                </div>
              )}

              <input
                className="form-control"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Nhập mã OTP (Ví dụ: 123456)"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.trim())}
                disabled={loading}
              />

              <button className="submit-button cursor-pointer" type="submit" disabled={loading}>
                {loading ? 'Đang kiểm tra...' : 'Xác nhận mã OTP'}
              </button>

              <div className="text-center flex items-center justify-center gap-4 flex-wrap">
                {cooldown > 0 ? (
                  <span className="text-xs text-[#94A3B8] font-medium">
                    <i className="fa-solid fa-stopwatch me-1"></i> Gửi lại sau ({cooldown}s)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending || loading}
                    className="text-xs text-[#E5382E] font-semibold hover:underline cursor-pointer border-0 bg-transparent disabled:opacity-50"
                  >
                    {resending ? 'Đang gửi lại OTP...' : 'Gửi lại mã OTP'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setStatusMessage('');
                    setIsError(false);
                  }}
                  className="text-xs text-[#6E6E7A] hover:underline cursor-pointer border-0 bg-transparent"
                >
                  Đổi email
                </button>
                <Link className="return-link" to="/login">
                  Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}

          {/* BƯỚC 3: ĐẶT LẠI MẬT KHẨU MỚI */}
          {step === 'reset' && (
            <form className="auth-form" onSubmit={handleResetPasswordSubmit}>
              <header className="auth-header">
                <h1 className="auth-title">Đặt mật khẩu mới</h1>
                <p className="auth-sub">Tạo mật khẩu an toàn mới từ 8 đến 100 ký tự cho tài khoản của bạn.</p>
              </header>

              {statusMessage && (
                <div
                  className="mb-3.5 p-3 rounded-xl text-center text-xs font-semibold"
                  style={{
                    background: isError ? '#FDECEB' : '#E9F6EE',
                    border: `1.5px solid ${isError ? '#FBD8D6' : '#C6EBD5'}`,
                    color: isError ? '#CC2E25' : '#2E8B4F'
                  }}
                >
                  {statusMessage}
                </div>
              )}

              <input
                className="form-control"
                type="password"
                placeholder="Mật khẩu mới (tối thiểu 8 ký tự)"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
              />

              <input
                className="form-control"
                type="password"
                placeholder="Xác nhận mật khẩu mới"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />

              <button className="submit-button cursor-pointer" type="submit" disabled={loading}>
                {loading ? 'Đang cập nhật mật khẩu...' : 'Lưu mật khẩu mới'}
              </button>

              <div className="text-center">
                <Link className="return-link" to="/login">
                  Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}
        </section>

        <aside className="visual-side" aria-label="BrainZone LMS">
          <img
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/background.png"
            alt="BrainZone LMS"
          />
        </aside>
      </main>

      {/* Mascot Video (Fix cứng vị trí khi cuộn) */}
      <div className="login-mascot-box" title="BrainZone Mascot">
        <video
          ref={videoRef}
          id="mascotVideo"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-label="Mascot chào mừng"
        >
          <source
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/hello.webm"
            type="video/webm"
          />
        </video>
      </div>
    </div>
  );
}
