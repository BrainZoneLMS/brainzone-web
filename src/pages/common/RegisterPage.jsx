import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/register.css';
import { useAuth } from '../../hooks';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, verifyRegisterOtp, resendOtp, loading } = useAuth();

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [humanVerified, setHumanVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // State quản lý OTP xác thực đăng ký
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      setErrorMessage('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!password || password.length < 8) {
      setErrorMessage('Mật khẩu phải có độ dài tối thiểu từ 8 đến 100 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp. Vui lòng kiểm tra lại.');
      return;
    }
    if (!agreeTerms) {
      setErrorMessage('Vui lòng đồng ý với điều khoản dịch vụ để tiếp tục.');
      return;
    }
    if (!humanVerified) {
      setErrorMessage('Vui lòng đánh dấu xác minh bạn là con người.');
      return;
    }

    try {
      // Gọi trực tiếp AuthController: POST /api/v1/auth/register
      const res = await register({
        fullName: cleanName,
        email: cleanEmail,
        password,
        confirmPassword
      });

      const successMsg =
        res?.message ||
        'Đăng ký tài khoản học viên thành công! Mã OTP kích hoạt đã được gửi đến email của bạn.';

      setRegisteredEmail(cleanEmail);
      setStep('otp');
      setOtp('');
      setCooldown(60);
      setSuccessMessage(successMsg);

      if (window.showToast) {
        window.showToast('Đăng ký thành công', 'Vui lòng nhập mã OTP để kích hoạt tài khoản.', 'success');
      }
    } catch (err) {
      console.error('Lỗi đăng ký tài khoản:', err);
      const backendMessage =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể hoàn tất đăng ký. Email có thể đã tồn tại trong hệ thống.';
      setErrorMessage(backendMessage);

      if (window.showToast) {
        window.showToast('Đăng ký thất bại', backendMessage, 'error');
      }
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrorMessage('Vui lòng nhập đầy đủ mã OTP gồm 6 chữ số.');
      return;
    }

    try {
      // Gọi POST /api/v1/auth/verify-otp với otpType = 'REGISTER'
      const res = await verifyRegisterOtp({
        email: registeredEmail,
        otp: cleanOtp
      });

      const successMsg =
        res?.message ||
        res?.data?.message ||
        'Kích hoạt tài khoản thành công! Đang chuyển hướng về trang Đăng nhập...';
      setSuccessMessage(successMsg);

      if (window.showToast) {
        window.showToast('Kích hoạt thành công', 'Tài khoản của bạn đã sẵn sàng!', 'success');
      }

      // Tự động chuyển hướng về trang Đăng nhập và điền sẵn email
      setTimeout(() => {
        navigate('/login', { state: { prefilledEmail: registeredEmail } });
      }, 1800);
    } catch (err) {
      console.error('Lỗi xác thực kích hoạt tài khoản:', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Mã OTP không hợp lệ hoặc đã hết thời hạn 15 phút. Vui lòng kiểm tra lại.';
      setErrorMessage(msg);

      if (window.showToast) {
        window.showToast('Xác thực thất bại', msg, 'error');
      }
    }
  };

  const handleResendRegisterOtp = async () => {
    if (cooldown > 0 || resending || loading) return;
    setErrorMessage('');
    setResending(true);

    try {
      // Gọi POST /api/v1/auth/resend-otp với otpType = 'REGISTER'
      await resendOtp({ email: registeredEmail, otpType: 'REGISTER' });
      setCooldown(60);

      const msg = 'Mã OTP kích hoạt mới đã được gửi đến email của bạn.';
      setSuccessMessage(msg);

      if (window.showToast) {
        window.showToast('Đã gửi lại OTP', msg, 'success');
      }
    } catch (err) {
      console.error('Lỗi gửi lại mã OTP đăng ký:', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể gửi lại mã OTP. Vui lòng thử lại sau.';
      setErrorMessage(msg);

      if (window.showToast) {
        window.showToast('Gửi lại thất bại', msg, 'error');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="registerpage-wrapper">
      <div className="page_login">
        {/* Brand Logo Top Left */}
        <div className="logo_abs">
          <Link to="/" className="logo_site" title="Trở về Trang chủ">
            <img
              src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
              className="img-fluid"
              style={{ height: '48px', width: 'auto', maxHeight: '48px', objectFit: 'contain' }}
              alt="BrainZone LMS"
            />
          </Link>
        </div>

        <div className="container-fluid">
          <div className="row gx-0">
            {/* Left Column: Form */}
            <div className="col-lg-6">
              <div className="h-100 d-flex flex-column justify-content-center">
                <div className="row justify-content-center">
                  <div className="col-lg-6 col-md-8 col-11">
                    {/* BƯỚC 1: ĐIỀN THÔNG TIN ĐĂNG KÝ */}
                    {step === 'form' && (
                      <div>
                        {/* Header */}
                        <div className="auth-header">
                          <div className="auth-tag">
                            <i className="fa-solid fa-user-plus"></i> THÀNH VIÊN MỚI
                          </div>
                          <h1 className="auth-title">Đăng ký</h1>
                          <div className="auth-sub">
                            Đã có tài khoản? <Link to="/login">Đăng nhập!</Link>
                          </div>
                        </div>

                        <form
                          id="registerform"
                          className="needs-validation"
                          noValidate
                          onSubmit={handleRegisterSubmit}
                        >
                          {/* Hiển thị lỗi nếu có */}
                          {errorMessage && (
                            <div
                              className="alert alert-danger py-2.5 px-3 text-center mb-3.5 flex items-center justify-center gap-2"
                              style={{
                                fontSize: '13px',
                                borderRadius: '10px',
                                background: '#FDECEB',
                                border: '1.5px solid #FBD8D6',
                                color: '#CC2E25',
                                fontWeight: '600'
                              }}
                            >
                              <i className="fa-solid fa-triangle-exclamation"></i>
                              <span>{errorMessage}</span>
                            </div>
                          )}

                          {/* Full Name Input */}
                          <div className="mb-3">
                            <input
                              type="text"
                              className="form-control"
                              name="fullname"
                              id="reg_fullname"
                              placeholder="Họ và tên"
                              required
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              disabled={loading}
                            />
                          </div>

                          {/* Email Input */}
                          <div className="mb-3">
                            <input
                              type="email"
                              className="form-control"
                              name="email"
                              id="reg_email"
                              placeholder="Địa chỉ Email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              disabled={loading}
                            />
                          </div>

                          {/* Password Input */}
                          <div className="password_box">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              name="password"
                              id="user_pass"
                              className="form-control"
                              autoComplete="new-password"
                              required
                              placeholder="Mật khẩu (từ 8 đến 100 ký tự)"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={loading}
                            />
                            <button
                              type="button"
                              className="btn-toggle-pwd"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label="Hiện hoặc ẩn mật khẩu"
                              title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            >
                              {showPassword ? (
                                <svg
                                  className="eye-icon"
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="22"
                                  height="22"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                  <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                              ) : (
                                <svg
                                  className="eye-slash-icon"
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="22"
                                  height="22"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                  <line x1="1" y1="1" x2="23" y2="23"></line>
                                </svg>
                              )}
                            </button>
                          </div>

                          {/* Confirm Password Input */}
                          <div className="password_box">
                            <input
                              type={showConfirmPassword ? 'text' : 'password'}
                              name="confirm_password"
                              id="user_repass"
                              className="form-control"
                              autoComplete="new-password"
                              required
                              placeholder="Nhập lại mật khẩu"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              disabled={loading}
                            />
                            <button
                              type="button"
                              className="btn-toggle-pwd"
                              onClick={() => setShowConfirmPassword((prev) => !prev)}
                              aria-label="Hiện hoặc ẩn mật khẩu"
                              title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            >
                              {showConfirmPassword ? (
                                <svg
                                  className="eye-icon"
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="22"
                                  height="22"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"></path>
                                  <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                              ) : (
                                <svg
                                  className="eye-slash-icon"
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="22"
                                  height="22"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                  <line x1="1" y1="1" x2="23" y2="23"></line>
                                </svg>
                              )}
                            </button>
                          </div>

                          {/* Terms of Service Checkbox */}
                          <div className="remember_box forgetmenot mb-3">
                            <input
                              type="checkbox"
                              name="agree_terms"
                              id="agree_terms"
                              checked={agreeTerms}
                              onChange={(e) => setAgreeTerms(e.target.checked)}
                              disabled={loading}
                            />
                            <label htmlFor="agree_terms">Tôi đồng ý với điều khoản dịch vụ và chính sách bảo mật</label>
                          </div>

                          {/* Security Verification */}
                          <div className="register-verification">
                            <input
                              type="checkbox"
                              id="register-human-verification"
                              checked={humanVerified}
                              onChange={(e) => setHumanVerified(e.target.checked)}
                              disabled={loading}
                            />
                            <label htmlFor="register-human-verification">
                              {humanVerified ? 'Xác minh thành công!' : 'Tôi xác nhận tôi là con người'}
                            </label>
                            <span
                              className="material-symbols-outlined text-2xl transition-colors shrink-0"
                              style={{ color: humanVerified ? '#16A34A' : '#94A3B8' }}
                              aria-hidden="true"
                            >
                              {humanVerified ? 'verified_user' : 'shield'}
                            </span>
                            <span id="register-verification-status" className="visually-hidden" role="status" aria-live="polite">
                              {humanVerified ? 'Thành công!' : 'Chưa xác minh'}
                            </span>
                          </div>

                          {/* Submit Button */}
                          <button
                            type="submit"
                            name="custom_register_submit"
                            disabled={loading}
                            className="btn btn-auth-submit d-block text-center w-100 ls-1 cursor-pointer"
                            style={{ opacity: loading ? 0.75 : 1 }}
                          >
                            {loading ? (
                              <span>
                                <i className="fa-solid fa-circle-notch fa-spin me-2"></i> Đang đăng ký tài khoản...
                              </span>
                            ) : (
                              <span>
                                Đăng ký tài khoản <i className="fa-solid fa-arrow-right ms-2"></i>
                              </span>
                            )}
                          </button>

                          {/* Back to Home Link */}
                          <div className="turn_back text-center">
                            <Link to="/" className="auth-back-link">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M19 12H5M12 19l-7-7 7-7"></path>
                              </svg>{' '}
                              Quay lại trang chủ
                            </Link>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* BƯỚC 2: XÁC THỰC MÃ OTP KÍCH HOẠT TÀI KHOẢN HỌC VIÊN */}
                    {step === 'otp' && (
                      <div>
                        {/* Header */}
                        <div className="auth-header">
                          <div className="auth-tag">
                            <i className="fa-solid fa-envelope-circle-check"></i> XÁC THỰC TÀI KHOẢN
                          </div>
                          <h1 className="auth-title">Kích hoạt</h1>
                          <div className="auth-sub">
                            Mã xác thực OTP 6 số đã được gửi đến email đăng ký:
                          </div>
                          <div className="auth-mfa-email-chip">
                            <i className="fa-regular fa-envelope text-danger"></i>
                            <span>{registeredEmail}</span>
                          </div>
                        </div>

                        <form
                          id="verifyregisterform"
                          className="needs-validation"
                          noValidate
                          onSubmit={handleVerifyOtpSubmit}
                        >
                          {/* Hiển thị lỗi nếu có */}
                          {errorMessage && (
                            <div
                              className="alert alert-danger py-2.5 px-3 text-center mb-3.5 flex items-center justify-center gap-2"
                              style={{
                                fontSize: '13px',
                                borderRadius: '10px',
                                background: '#FDECEB',
                                border: '1.5px solid #FBD8D6',
                                color: '#CC2E25',
                                fontWeight: '600'
                              }}
                            >
                              <i className="fa-solid fa-triangle-exclamation"></i>
                              <span>{errorMessage}</span>
                            </div>
                          )}

                          {/* Hiển thị thông báo thành công */}
                          {successMessage && (
                            <div
                              className="alert alert-success py-2.5 px-3 text-center mb-3.5 flex items-center justify-center gap-2"
                              style={{
                                fontSize: '13px',
                                borderRadius: '10px',
                                background: '#E9F6EE',
                                border: '1.5px solid #C6EBD5',
                                color: '#2E8B4F',
                                fontWeight: '600'
                              }}
                            >
                              <i className="fa-solid fa-circle-check"></i>
                              <span>{successMessage}</span>
                            </div>
                          )}

                          {/* Input OTP 6 số */}
                          <div className="mb-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              className="form-control auth-otp-input"
                              placeholder="••••••"
                              maxLength={6}
                              required
                              autoFocus
                              value={otp}
                              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              disabled={loading}
                            />
                          </div>

                          {/* Row Resend OTP sau 60s */}
                          <div className="auth-resend-row">
                            <span className="text-xs text-[#718096]">
                              <i className="fa-regular fa-clock me-1"></i> Mã có hiệu lực trong 15 phút
                            </span>

                            {cooldown > 0 ? (
                              <button
                                type="button"
                                disabled
                                className="btn-resend-otp"
                                title={`Vui lòng đợi ${cooldown} giây trước khi gửi lại`}
                              >
                                <i className="fa-solid fa-stopwatch me-1"></i>
                                <span>Gửi lại sau ({cooldown}s)</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleResendRegisterOtp}
                                disabled={resending || loading}
                                className="btn-resend-otp"
                                title="Gửi lại mã OTP qua email"
                              >
                                {resending ? (
                                  <>
                                    <i className="fa-solid fa-circle-notch fa-spin me-1"></i>
                                    <span>Đang gửi lại...</span>
                                  </>
                                ) : (
                                  <>
                                    <i className="fa-solid fa-rotate-right me-1"></i>
                                    <span>Gửi lại mã OTP</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {/* Submit Button */}
                          <button
                            type="submit"
                            disabled={loading || otp.length < 6}
                            className="btn btn-auth-submit d-block text-center w-100 ls-1 cursor-pointer"
                            style={{ opacity: loading || otp.length < 6 ? 0.75 : 1 }}
                          >
                            {loading ? (
                              <span>
                                <i className="fa-solid fa-circle-notch fa-spin me-2"></i> Đang kích hoạt tài khoản...
                              </span>
                            ) : (
                              <span>
                                Kích hoạt tài khoản <i className="fa-solid fa-arrow-right ms-2"></i>
                              </span>
                            )}
                          </button>

                          {/* Nút quay lại sửa thông tin đăng ký */}
                          <div className="turn_back text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setStep('form');
                                setOtp('');
                                setErrorMessage('');
                                setSuccessMessage('');
                              }}
                              className="auth-back-link border-0 bg-transparent cursor-pointer"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M19 12H5M12 19l-7-7 7-7"></path>
                              </svg>{' '}
                              Đổi thông tin đăng ký
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Image */}
            <div className="col-lg-6">
              <div className="img_login">
                <img
                  src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/background.png"
                  className="img-fluid"
                  alt="BrainZone LMS"
                />
              </div>
            </div>
          </div>
        </div>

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
    </div>
  );
}
