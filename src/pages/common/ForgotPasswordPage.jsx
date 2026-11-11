import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/forgot-password.css';
import { useAuth } from '../../hooks';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { forgotPassword, verifyOtp, resetPassword, loading } = useAuth();

  const [step, setStep] = useState('request'); // 'request' | 'otp' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // Mascot video autoplay
  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/ForgotPasswordPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);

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
      // POST /api/v1/auth/forgot-password
      const res = await forgotPassword(cleanEmail);
      setIsError(false);
      const msg = res?.message || 'Mã xác thực OTP đã được gửi đến hộp thư email của bạn.';
      setStatusMessage(msg);
      if (res?.resetToken) {
        setResetToken(res.resetToken);
      }
      setStep('otp');
      if (window.showToast) window.showToast('Đã gửi mã OTP', msg, 'success');
    } catch (err) {
      console.error('Lỗi yêu cầu quên mật khẩu:', err);
      setIsError(true);
      const msg = err?.response?.data?.message || err?.message || 'Không tìm thấy tài khoản với email đã cung cấp.';
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Thất bại', msg, 'error');
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setIsError(false);

    if (!otp.trim()) {
      setIsError(true);
      setStatusMessage('Vui lòng nhập mã OTP gồm 6 chữ số.');
      return;
    }

    try {
      // POST /api/v1/auth/verify-otp
      const res = await verifyOtp({ email: email.trim(), otp: otp.trim() });
      setIsError(false);
      setStatusMessage('Xác minh OTP thành công! Vui lòng nhập mật khẩu mới.');
      setStep('reset');
      if (window.showToast) window.showToast('Thành công', 'Mã OTP hợp lệ.', 'success');
    } catch (err) {
      console.error('Lỗi xác thực OTP:', err);
      setIsError(true);
      const msg = err?.response?.data?.message || err?.message || 'Mã OTP không chính xác hoặc đã hết thời hạn 15 phút.';
      setStatusMessage(msg);
      if (window.showToast) window.showToast('Lỗi OTP', msg, 'error');
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setIsError(false);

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
        resetToken: resetToken || resetToken.trim(),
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
      const msg = err?.response?.data?.message || err?.message || 'Không thể đặt lại mật khẩu. Token không hợp lệ hoặc đã qua sử dụng.';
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
                  {humanVerified ? 'Thành công!' : 'Xác minh bạn là con người'}
                </label>
                <img src="https://www.cloudflare.com/img/logo-cloudflare-dark.svg" alt="Cloudflare" />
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
                placeholder="Nhập mã OTP (Ví dụ: 123456)"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={loading}
              />

              <button className="submit-button cursor-pointer" type="submit" disabled={loading}>
                {loading ? 'Đang kiểm tra...' : 'Xác nhận mã OTP'}
              </button>

              <div className="text-center space-x-4">
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="text-xs text-[#6E6E7A] hover:underline cursor-pointer border-0 bg-transparent"
                >
                  Gửi lại mã OTP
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

        <aside className="visual-side" aria-label="StudioLMS">
          <img
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/background.png"
            alt="StudioLMS"
          />
        </aside>
      </main>

      {/* Mascot Video (Fix cứng vị trí khi cuộn) */}
      <div className="login-mascot-box" title="BrainZone Mascot">
        <video id="mascotVideo" autoPlay loop muted playsInline preload="auto" aria-label="Mascot chào mừng">
          <source
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/VIDEO/hello.webm"
            type="video/webm"
          />
        </video>
      </div>
    </div>
  );
}
