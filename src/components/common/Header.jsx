import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks';

/**
 * Global Header Component (BrainZone / StudioLMS)
 * Đảm bảo 100% giao diện và phong cách thiết kế gốc
 * Hỗ trợ chuyển đổi view Trang chủ <-> Khóa học, cuộn đến Liên hệ, và làm nổi bật (active) đúng mục đang chọn
 */
export default function Header({ activeNav }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, getRoleRedirectPath } = useAuth();

  const isHomePage = location.pathname === '/' || location.pathname === '/index.html';

  const getComputedActive = () => {
    if (activeNav) return activeNav;
    if (location.pathname.startsWith('/certificate-verify')) return 'certificate';
    if (location.pathname.startsWith('/student-dashboard')) return 'student';
    if (location.pathname.startsWith('/course-detail')) return 'courses';
    if (isHomePage) {
      const h = window.location.hash || location.hash;
      if (h === '#khoa-hoc' || h === '#danh-sach') return 'courses';
      if (h === '#lien-he') return 'contact';
      return 'home';
    }
    return 'home';
  };

  const [currentActive, setCurrentActive] = useState(getComputedActive);

  useEffect(() => {
    setCurrentActive(getComputedActive());
  }, [location.pathname, location.hash, activeNav]);

  useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash;
      if (h === '#khoa-hoc' || h === '#danh-sach') {
        setCurrentActive('courses');
      } else if (h === '#lien-he') {
        setCurrentActive('contact');
      } else if (h === '#trang-chu' || !h) {
        if (isHomePage) setCurrentActive('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isHomePage]);

  const handleNavClick = (target, e) => {
    if (isHomePage) {
      if (target === 'home') {
        e?.preventDefault();
        window.location.hash = '#trang-chu';
        const vHome = document.getElementById('view-home');
        const vCourses = document.getElementById('view-courses');
        if (vHome) vHome.classList.add('on');
        if (vCourses) vCourses.classList.remove('on');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setCurrentActive('home');
      } else if (target === 'courses') {
        e?.preventDefault();
        window.location.hash = '#khoa-hoc';
        const vHome = document.getElementById('view-home');
        const vCourses = document.getElementById('view-courses');
        if (vHome) vHome.classList.remove('on');
        if (vCourses) vCourses.classList.add('on');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setCurrentActive('courses');
      } else if (target === 'contact') {
        e?.preventDefault();
        window.location.hash = '#lien-he';
        const contactEl = document.getElementById('lien-he');
        if (contactEl) {
          contactEl.scrollIntoView({ behavior: 'smooth' });
        }
        setCurrentActive('contact');
      }
    } else {
      if (target === 'home') navigate('/#trang-chu');
      if (target === 'courses') navigate('/#khoa-hoc');
      if (target === 'contact') navigate('/#lien-he');
    }
  };

  const displayName = user?.fullName || 'Tài khoản';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'BZ';

  const dashboardPath = getRoleRedirectPath(user?.roles);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1]">
      <div className="wrap h-20 flex items-center justify-between gap-6">
        {/* Brand Logo */}
        <a
          href="/#trang-chu"
          onClick={(e) => handleNavClick('home', e)}
          className="flex items-center shrink-0 cursor-pointer"
          title="BrainZone"
        >
          <img
            src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/icon-header.png"
            alt="BrainZone"
            className="h-12 sm:h-14 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'block';
              }
            }}
          />
          <span style={{ display: 'none' }} className="font-mono font-bold text-2xl text-navy-900">
            BRAIN<span className="text-brand-500">ZONE</span>
          </span>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" id="mainNav">
          <a
            href="/#trang-chu"
            data-nav="home"
            onClick={(e) => handleNavClick('home', e)}
            className={`navlink cursor-pointer ${currentActive === 'home' ? 'active' : ''}`}
          >
            Trang chủ
          </a>
          <a
            href="/#khoa-hoc"
            data-nav="courses"
            onClick={(e) => handleNavClick('courses', e)}
            className={`navlink cursor-pointer ${currentActive === 'courses' ? 'active' : ''}`}
          >
            Khóa học
          </a>
          <Link
            to="/student-dashboard"
            data-nav="student"
            className={`navlink ${currentActive === 'student' ? 'active' : ''}`}
          >
            Góc học tập
          </Link>
          <Link
            to="/certificate-verify"
            data-nav="certificate"
            className={`navlink ${currentActive === 'certificate' ? 'active' : ''}`}
          >
            Thẩm định chứng chỉ
          </Link>
          <a
            href="/#lien-he"
            data-nav="contact"
            onClick={(e) => handleNavClick('contact', e)}
            className={`navlink cursor-pointer ${currentActive === 'contact' ? 'active' : ''}`}
          >
            Liên hệ
          </a>
        </nav>

        {/* Action Area: Auth / Profile */}
        <div className="flex items-center gap-3.5">
          {isAuthenticated ? (
            <>
              <Link
                to={dashboardPath}
                className="tactile-btn flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl border border-[#ECECF1] bg-[#F7F7F9] hover:bg-slate-100 text-[#17171C] text-sm font-bold shadow-2xs"
                title="Truy cập Bảng điều khiển"
              >
                <div className="w-7 h-7 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {initials}
                </div>
                <span className="hidden sm:inline">{displayName}</span>
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="tactile-btn p-1.5 sm:px-3 sm:py-2 rounded-xl border border-rose-200 bg-rose-50 text-[#CC2E25] hover:bg-rose-100 flex items-center gap-1.5 text-xs font-bold cursor-pointer shadow-2xs"
                title="Đăng xuất"
              >
                <span className="material-symbols-outlined text-sm">logout</span>
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline text-sm sm:text-base font-semibold hover:text-brand-500">
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="tactile-btn px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm sm:text-base font-bold shadow-sm"
              >
                Đăng ký
              </Link>
            </>
          )}

          {/* Mobile hamburger button */}
          <button
            className="md:hidden p-2 text-navy-900 cursor-pointer"
            aria-label="Mở menu"
            onClick={() => {
              const mNav = document.getElementById('mNav');
              if (mNav) mNav.classList.toggle('hidden');
            }}
          >
            <span className="material-symbols-outlined text-2xl">menu</span>
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <div
        id="mNav"
        className="hidden md:hidden border-t border-[#ECECF1] bg-white px-6 py-4 flex flex-col gap-3 text-base shadow-lg"
        onClick={(e) => e.currentTarget.classList.add('hidden')}
      >
        <a
          href="/#trang-chu"
          data-nav="home"
          onClick={(e) => handleNavClick('home', e)}
          className={`navlink text-base cursor-pointer ${currentActive === 'home' ? 'active' : ''}`}
        >
          Trang chủ
        </a>
        <a
          href="/#khoa-hoc"
          data-nav="courses"
          onClick={(e) => handleNavClick('courses', e)}
          className={`navlink text-base cursor-pointer ${currentActive === 'courses' ? 'active' : ''}`}
        >
          Khóa học
        </a>
        <Link
          to="/student-dashboard"
          data-nav="student"
          className={`navlink text-base ${currentActive === 'student' ? 'active' : ''}`}
        >
          Góc học tập
        </Link>
        <Link
          to="/certificate-verify"
          data-nav="certificate"
          className={`navlink text-base ${currentActive === 'certificate' ? 'active' : ''}`}
        >
          Thẩm định chứng chỉ
        </Link>
        <a
          href="/#lien-he"
          data-nav="contact"
          onClick={(e) => handleNavClick('contact', e)}
          className={`navlink text-base cursor-pointer ${currentActive === 'contact' ? 'active' : ''}`}
        >
          Liên hệ
        </a>

        {isAuthenticated && (
          <div className="pt-2 border-t border-[#ECECF1] flex items-center justify-between">
            <span className="font-bold text-xs text-[#6E6E7A]">{displayName}</span>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="text-xs text-rose-600 font-bold"
            >
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
