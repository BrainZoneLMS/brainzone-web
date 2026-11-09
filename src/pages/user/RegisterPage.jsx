import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/register.css';
import { useAuth } from '../../hooks';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, loading } = useAuth();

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

  // Mascot video autoplay
  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/RegisterPage.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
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
        'Đăng ký tài khoản học viên thành công! Vui lòng kiểm tra hộp thư email để kích hoạt tài khoản.';
      setSuccessMessage(successMsg);

      if (window.showToast) {
        window.showToast('Đăng ký thành công', successMsg, 'success');
      }

      // Chuyển hướng về đăng nhập sau 1.8 giây
      setTimeout(() => {
        navigate('/login');
      }, 1800);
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

                      {/* Cloudflare Verification */}
                      <div className="register-verification">
                        <input
                          type="checkbox"
                          id="register-human-verification"
                          checked={humanVerified}
                          onChange={(e) => setHumanVerified(e.target.checked)}
                          disabled={loading}
                        />
                        <label htmlFor="register-human-verification">
                          {humanVerified ? 'Thành công!' : 'Xác minh bạn là con người'}
                        </label>
                        <img src="https://www.cloudflare.com/img/logo-cloudflare-dark.svg" alt="Cloudflare" />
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
