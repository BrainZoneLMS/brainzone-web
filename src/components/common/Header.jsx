import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { prefetchRoute } from '../../utils/routePrefetch';

/**
 * Global Header Component (BrainZone / StudioLMS)
 * Dùng chung cho toàn bộ trang public (qua MainLayout cố định không unmount)
 * và tái sử dụng được cho StudentDashboardPage thông qua các slot tùy chọn.
 */
export default function Header({
  activeNav,
  className = '',
  leftSlot = null,
  rightSlot = null,
  showDefaultMobileMenu = true,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, getRoleRedirectPath } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const isHomePage = location.pathname === '/';
  const isCoursesPage = location.pathname === '/courses';

  // Đóng mobile menu tự động khi điều hướng sang route/hash khác
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Tính trực tiếp active nav từ URL hiện tại để tránh nháy state 1 frame
  const currentActive = (() => {
    if (activeNav) return activeNav;
    if (location.pathname.startsWith('/certificate-verify')) return 'certificate';
    if (location.pathname.startsWith('/student-dashboard')) return 'student';
    if (location.hash === '#lien-he' && (isHomePage || isCoursesPage)) return 'contact';
    if (location.pathname.startsWith('/course-detail') || isCoursesPage) return 'courses';
    if (isHomePage && (location.hash === '#khoa-hoc' || location.hash === '#danh-sach')) return 'courses';
    if (isHomePage) return 'home';
    return 'home';
  })();

  const handleSameRouteScrollTop = (targetPath, e) => {
    if (location.pathname === targetPath && !location.hash) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  const handleContactClick = (e) => {
    const footerEl = document.getElementById('lien-he');
    if (footerEl && (isHomePage || isCoursesPage)) {
      e.preventDefault();
      footerEl.scrollIntoView({ behavior: 'smooth' });
      if (location.hash !== '#lien-he') {
        navigate(`${location.pathname}#lien-he`, { replace: true });
      }
    }
    setIsMobileMenuOpen(false);
  };

  const displayName = user?.fullName || 'Tài khoản';
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .slice(-2)
      .join('')
      .toUpperCase() || 'BZ';

  const dashboardPath = getRoleRedirectPath(user?.roles);

  const navLinkClass = (key, extra = '') =>
    `navlink cursor-pointer whitespace-nowrap ${currentActive === key ? 'active' : ''} ${extra}`.trim();

  return (
    <header
      className={`sticky top-0 z-50 h-20 bg-white/95 backdrop-blur border-b border-[#ECECF1] ${className}`.trim()}
    >
      <div className="wrap h-20 flex items-center justify-between gap-6">
        {/* Brand Logo + optional leftSlot (vd: mobile sidebar trigger trên dashboard) */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/"
            onClick={(e) => handleSameRouteScrollTop('/', e)}
            onMouseEnter={() => prefetchRoute('/')}
            className="flex items-center shrink-0 cursor-pointer"
            title="BrainZone"
            aria-label="BrainZone"
          >
            {!logoFailed ? (
              <img
                src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
                alt="BrainZone"
                className="h-12 sm:h-14 w-auto object-contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="font-mono font-bold text-2xl text-navy-900">
                BRAIN<span className="text-brand-500">ZONE</span>
              </span>
            )}
          </Link>
          {leftSlot}
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" id="mainNav" aria-label="Điều hướng chính">
          <Link
            to="/"
            data-nav="home"
            onMouseEnter={() => prefetchRoute('/')}
            onClick={(e) => handleSameRouteScrollTop('/', e)}
            className={navLinkClass('home')}
          >
            Trang chủ
          </Link>
          <Link
            to="/courses"
            data-nav="courses"
            onMouseEnter={() => prefetchRoute('/courses')}
            onClick={(e) => handleSameRouteScrollTop('/courses', e)}
            className={navLinkClass('courses')}
          >
            Khóa học
          </Link>
          <Link
            to={dashboardPath}
            data-nav="student"
            onMouseEnter={() => prefetchRoute(dashboardPath)}
            className={navLinkClass('student')}
          >
            Góc học tập
          </Link>
          <Link
            to="/certificate-verify"
            data-nav="certificate"
            onMouseEnter={() => prefetchRoute('/certificate-verify')}
            className={navLinkClass('certificate')}
          >
            Thẩm định chứng chỉ
          </Link>
          <Link
            to="/#lien-he"
            data-nav="contact"
            onClick={handleContactClick}
            className={navLinkClass('contact')}
          >
            Liên hệ
          </Link>
        </nav>

        {/* Action Area: Auth / Profile or custom rightSlot */}
        <div className="flex items-center gap-3.5 shrink-0">
          {rightSlot ? (
            rightSlot
          ) : isAuthenticated ? (
            <>
              <Link
                to={dashboardPath}
                className="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] text-sm font-bold shadow-2xs"
                title="Truy cập Bảng điều khiển"
              >
                <div className="w-7 h-7 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {initials}
                </div>
                <span className="hidden sm:inline whitespace-nowrap">{displayName}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="tactile-btn p-1.5 sm:px-3 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 text-[#CC2E25] hover:bg-rose-100 flex items-center gap-1.5 text-xs font-bold cursor-pointer shadow-2xs"
                title="Đăng xuất"
              >
                <span className="material-symbols-outlined text-sm">logout</span>
                <span className="hidden sm:inline whitespace-nowrap">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:inline text-sm sm:text-base font-semibold hover:text-brand-500 whitespace-nowrap"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="tactile-btn px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm sm:text-base font-bold shadow-sm whitespace-nowrap"
              >
                Đăng ký
              </Link>
            </>
          )}

          {/* Mobile hamburger button */}
          {showDefaultMobileMenu && (
            <button
              type="button"
              className="md:hidden p-2 text-navy-900 cursor-pointer"
              aria-label={isMobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mNav"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            >
              <span className="material-symbols-outlined text-2xl">
                {isMobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {showDefaultMobileMenu && isMobileMenuOpen && (
        <div
          id="mNav"
          className="md:hidden border-t border-[#ECECF1] bg-white px-6 py-4 flex flex-col gap-3 text-base shadow-lg"
        >
          <Link
            to="/"
            data-nav="home"
            onClick={(e) => handleSameRouteScrollTop('/', e)}
            className={navLinkClass('home', 'text-base')}
          >
            Trang chủ
          </Link>
          <Link
            to="/courses"
            data-nav="courses"
            onClick={(e) => handleSameRouteScrollTop('/courses', e)}
            className={navLinkClass('courses', 'text-base')}
          >
            Khóa học
          </Link>
          <Link
            to={dashboardPath}
            data-nav="student"
            onClick={() => setIsMobileMenuOpen(false)}
            className={navLinkClass('student', 'text-base')}
          >
            Góc học tập
          </Link>
          <Link
            to="/certificate-verify"
            data-nav="certificate"
            onClick={() => setIsMobileMenuOpen(false)}
            className={navLinkClass('certificate', 'text-base')}
          >
            Thẩm định chứng chỉ
          </Link>
          <Link
            to="/#lien-he"
            data-nav="contact"
            onClick={handleContactClick}
            className={navLinkClass('contact', 'text-base')}
          >
            Liên hệ
          </Link>

          {!rightSlot && isAuthenticated && (
            <div className="pt-2 border-t border-[#ECECF1] flex items-center justify-between">
              <span className="font-bold text-xs text-[#6E6E7A]">{displayName}</span>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="text-xs text-rose-600 font-bold cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
