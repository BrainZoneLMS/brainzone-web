import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import '../../styles/login.css';
import { useAuth } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import { extractRolesFromToken } from '../../utils/roleRouting';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyLoginMfa, resendOtp, loading, isAuthenticated, getRoleRedirectPath, roles } = useAuth();

  const [step, setStep] = useState('credentials'); // 'credentials' | 'mfa'
  const [email, setEmail] = useState(() => location?.state?.prefilledEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [humanVerified, setHumanVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // State quản lý MFA OTP (cho role Instructor & Admin)
  const [mfaEmail, setMfaEmail] = useState('');
  const [pendingRoles, setPendingRoles] = useState([]);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  // Nếu đã đăng nhập thì tự động chuyển hướng theo vai trò đọc trực tiếp từ token
  useEffect(() => {
    if (isAuthenticated && roles.length > 0) {
      const redirectPath = getRoleRedirectPath(roles);
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, roles, getRoleRedirectPath, navigate]);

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

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Vui lòng nhập địa chỉ email của bạn.');
      return;
    }
    if (!password) {
      setErrorMessage('Vui lòng nhập mật khẩu tài khoản.');
      return;
    }
    if (!humanVerified) {
      setErrorMessage('Vui lòng đánh dấu xác minh bạn là con người.');
      return;
    }

    try {
      // Gọi trực tiếp AuthController: POST /api/v1/auth/login
      const result = await login({ email: cleanEmail, password });

      // Nếu hệ thống yêu cầu xác thực 2 bước (MFA) đối với Giảng viên và Quản trị viên
      if (result?.mfaRequired) {
        setMfaEmail(result.email || cleanEmail);
        setPendingRoles(result.roles || []);
        setStep('mfa');
        setOtp('');
        setCooldown(60);
        setErrorMessage('');

        if (window.showToast) {
          window.showToast(
            'Xác thực 2 bước',
            'Mã OTP bảo mật đã được gửi đến email của bạn. Vui lòng nhập mã để hoàn tất đăng nhập.',
            'info'
          );
        }
        return;
      }

      // Học viên hoặc tài khoản thường đăng nhập trực tiếp
      const userRoles =
        result?.roles?.length > 0
          ? result.roles
          : extractRolesFromToken(
              result?.data?.accessToken || tokenStorage.getAccessToken(),
              result?.isDemo ? { isDemo: true, roles: result?.roles } : { roles: result?.data?.roles }
            );

      if (window.showToast) {
        window.showToast('Đăng nhập thành công', 'Chào mừng bạn quay trở lại!', 'success');
      }

      // Điều hướng người dùng chính xác theo vai trò
      const targetPath = getRoleRedirectPath(userRoles);
      navigate(targetPath, { replace: true });
    } catch (err) {
      console.error('Lỗi đăng nhập:', err);
      // Hiển thị thông báo lỗi từ backend
      const backendMessage =
        err?.response?.data?.message ||
        err?.message ||
        'Email hoặc mật khẩu không chính xác. Vui lòng thử lại hoặc khôi phục mật khẩu.';
      setErrorMessage(backendMessage);

      if (window.showToast) {
        window.showToast('Đăng nhập thất bại', backendMessage, 'error');
      }
    }
  };

  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setErrorMessage('Vui lòng nhập đầy đủ mã OTP 6 chữ số.');
      return;
    }

    try {
      // Gọi POST /api/v1/auth/verify-otp với otpType = 'LOGIN_MFA'
      const result = await verifyLoginMfa({ email: mfaEmail, otp: cleanOtp });
      const userRoles =
        result?.roles?.length > 0
          ? result.roles
          : extractRolesFromToken(
              result?.data?.accessToken || tokenStorage.getAccessToken(),
              { roles: result?.data?.roles || pendingRoles }
            );

      if (window.showToast) {
        window.showToast('Xác thực thành công', 'Chào mừng bạn quay trở lại hệ thống quản trị!', 'success');
      }

      const targetPath = getRoleRedirectPath(userRoles);
      navigate(targetPath, { replace: true });
    } catch (err) {
      console.error('Lỗi xác thực mã OTP MFA:', err);
      const backendMessage =
        err?.response?.data?.message ||
        err?.message ||
        'Mã OTP không chính xác hoặc đã hết thời hạn 15 phút. Vui lòng thử lại.';
      setErrorMessage(backendMessage);

      if (window.showToast) {
        window.showToast('Xác thực thất bại', backendMessage, 'error');
      }
    }
  };

  const handleResendMfaOtp = async () => {
    if (cooldown > 0 || resending || loading) return;
    setErrorMessage('');
    setResending(true);

    try {
      // Gọi POST /api/v1/auth/resend-otp với otpType = 'LOGIN_MFA'
      await resendOtp({ email: mfaEmail, otpType: 'LOGIN_MFA' });
      setCooldown(60);

      if (window.showToast) {
        window.showToast(
          'Đã gửi lại OTP',
          'Mã xác thực mới đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.',
          'success'
        );
      }
    } catch (err) {
      console.error('Lỗi gửi lại mã OTP MFA:', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể gửi lại mã OTP. Vui lòng thử lại sau giây lát.';
      setErrorMessage(msg);

      if (window.showToast) {
        window.showToast('Gửi lại thất bại', msg, 'error');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="loginpage-wrapper">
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
                    {/* BƯỚC 1: NHẬP TÀI KHOẢN & MẬT KHẨU */}
                    {step === 'credentials' && (
                      <form
                        id="loginform"
                        name="loginform"
                        className="needs-validation"
                        noValidate
                        onSubmit={handleLoginSubmit}
                      >
                        {/* Header */}
                        <div className="auth-header">
                          <div className="auth-tag">
                            <i className="fa-solid fa-lock"></i> CỔNG TRUY CẬP HỆ THỐNG
                          </div>
                          <h1 className="auth-title">Đăng nhập</h1>
                          <div className="auth-sub">
                            Chưa có tài khoản? <Link to="/register">Đăng ký ngay!</Link>
                          </div>
                        </div>

                        {/* Hiển thị lỗi nếu đăng nhập thất bại */}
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

                        {/* Email Input */}
                        <div className="mb-3">
                          <input
                            type="email"
                            id="user_login"
                            name="log"
                            className="form-control"
                            required
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                          />
                        </div>

                        {/* Password Input with Show/Hide Toggle */}
                        <div className="password_box">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            name="pwd"
                            id="user_pass"
                            className="form-control"
                            autoComplete="current-password"
                            required
                            placeholder="Mật khẩu"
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

                        {/* Remember Login Checkbox */}
                        <div className="remember_box forgetmenot mb-3">
                          <input
                            type="checkbox"
                            name="rememberme"
                            id="rememberme"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            disabled={loading}
                          />
                          <label htmlFor="rememberme">Ghi nhớ đăng nhập</label>
                        </div>

                        {/* Security Verification */}
                        <div className="auth-verification">
                          <input
                            type="checkbox"
                            id="human-verification"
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

                        {/* Submit Button */}
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-auth-submit d-block text-center w-100 ls-1 cursor-pointer"
                          style={{ opacity: loading ? 0.75 : 1 }}
                        >
                          {loading ? (
                            <span>
                              <i className="fa-solid fa-circle-notch fa-spin me-2"></i> Đang xác thực...
                            </span>
                          ) : (
                            <span>
                              Đăng nhập <i className="fa-solid fa-arrow-right ms-2"></i>
                            </span>
                          )}
                        </button>

                        {/* Forgot Password Link */}
                        <div className="text-center mb-2">
                          <Link to="/forgot-password" className="auth-forgot-link">
                            Quên mật khẩu?
                          </Link>
                        </div>

                        {/* Quick Demo Account Helper (Cấu hình từ .env) */}
                        <div className="text-center mb-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEmail(import.meta.env.VITE_DEMO_EMAIL || 'demo@demo.com');
                              setPassword(import.meta.env.VITE_DEMO_PASSWORD || 'demo.demo');
                              setHumanVerified(true);
                            }}
                            className="text-xs text-[#6E6E7A] hover:text-[#E5382E] transition-colors border-0 bg-transparent cursor-pointer inline-flex items-center gap-1"
                            title="Điền tự động thông tin tài khoản Demo"
                          >
                            <i className="fa-solid fa-wand-magic-sparkles text-danger"></i>
                            <span>Điền tài khoản Demo ({import.meta.env.VITE_DEMO_EMAIL || 'demo@demo.com'})</span>
                          </button>
                        </div>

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
                    )}

                    {/* BƯỚC 2: XÁC THỰC OTP 2 BƯỚC (ROLE INSTRUCTOR & ADMIN) */}
                    {step === 'mfa' && (
                      <form
                        id="mfaloginform"
                        name="mfaloginform"
                        className="needs-validation"
                        noValidate
                        onSubmit={handleMfaSubmit}
                      >
                        {/* Header */}
                        <div className="auth-header">
                          <div className="auth-tag">
                            <i className="fa-solid fa-shield-halved"></i> BẢO MẬT 2 LỚP (MFA)
                          </div>
                          <h1 className="auth-title">Nhập mã OTP</h1>
                          <div className="auth-sub">
                            Tài khoản yêu cầu xác thực bảo mật 2 bước. Mã OTP đã được gửi đến:
                          </div>
                          <div className="auth-mfa-email-chip">
                            <i className="fa-regular fa-envelope text-danger"></i>
                            <span>{mfaEmail}</span>
                          </div>
                        </div>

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
                              onClick={handleResendMfaOtp}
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
                              <i className="fa-solid fa-circle-notch fa-spin me-2"></i> Đang xác thực OTP...
                            </span>
                          ) : (
                            <span>
                              Xác nhận đăng nhập <i className="fa-solid fa-arrow-right ms-2"></i>
                            </span>
                          )}
                        </button>

                        {/* Quay lại form credentials */}
                        <div className="turn_back text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setStep('credentials');
                              setOtp('');
                              setErrorMessage('');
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
                            Quay lại nhập mật khẩu
                          </button>
                        </div>
                      </form>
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
