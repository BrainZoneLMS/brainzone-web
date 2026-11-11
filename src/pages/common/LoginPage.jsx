import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/login.css';
import { useAuth } from '../../hooks';
import { tokenStorage } from '../../api/axiosClientApi';
import { extractRolesFromToken } from '../../utils/roleRouting';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loading, isAuthenticated, getRoleRedirectPath, roles } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [humanVerified, setHumanVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Nếu đã đăng nhập thì tự động chuyển hướng theo vai trò đọc trực tiếp từ token
  useEffect(() => {
    if (isAuthenticated && roles.length > 0) {
      const redirectPath = getRoleRedirectPath(roles);
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, roles, getRoleRedirectPath, navigate]);

  // Mascot video autoplay
  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/LoginPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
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
      // Hiển thị thông báo lỗi từ backend, không cấp token, không chuyển hướng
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
              alt="StudioLMS"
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
                          <i className="fa-solid fa-lock"></i> CỔNG TRUY CẬP HỌC VIÊN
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

                      {/* Cloudflare Verification */}
                      <div className="auth-verification">
                        <input
                          type="checkbox"
                          id="human-verification"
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
                  alt="StudioLMS"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mascot Video (Fix cứng vị trí khi cuộn) */}
        <div className="login-mascot-box" title="BrainZone Mascot">
          <video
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
