import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { prefetchRoute } from '../../utils/routePrefetch';

/**
 * Global Header Component (BrainZone / StudioLMS)
 * Đảm bảo 100% giao diện và phong cách thiết kế gốc
 * Hỗ trợ chuyển đổi view Trang chủ <-> Khóa học, cuộn đến Liên hệ, và làm nổi bật (active) đúng mục đang chọn
 */
export default function Header({ activeNav }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, getRoleRedirectPath } = useAuth();

  const isHomePage = location.pathname === '/';
  const isCoursesPage = location.pathname === '/courses';
  const isAboutPage = location.pathname.startsWith('/about');

  const getComputedActive = () => {
    if (activeNav) return activeNav;
    const h = window.location.hash || location.hash;
    if (location.pathname.startsWith('/certificate-verify')) return 'certificate';
    if (isAboutPage) return h === '#lien-he' ? 'contact' : 'about';
    if (isCoursesPage) return h === '#lien-he' ? 'contact' : 'courses';
    if (location.pathname.startsWith('/course-detail')) return 'courses';
    if (isHomePage) {
      if (h === '#khoa-hoc' || h === '#danh-sach') return 'courses';
      if (h === '#lien-he') return 'contact';
      return 'home';
    }
    return '';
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
    if (target === 'home') {
      setCurrentActive('home');
      if (isHomePage) {
        e?.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (target === 'courses') {
      setCurrentActive('courses');
      if (isCoursesPage) {
        e?.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (target === 'contact') {
      e?.preventDefault();
      setCurrentActive('contact');
      const footerEl = document.getElementById('lien-he');
      if (footerEl && (isHomePage || isCoursesPage || isAboutPage)) {
        footerEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/#lien-he');
      }
    }
  };

  const dashboardPath = getRoleRedirectPath(user?.roles);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#ECECF1]">
      <div className="wrap h-20 flex items-center justify-between gap-6">
        {/* Brand Logo */}
        <Link
          to="/"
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
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" id="mainNav">
          <Link
            to="/"
            data-nav="home"
            onMouseEnter={() => prefetchRoute('/')}
            onClick={(e) => handleNavClick('home', e)}
            className={`navlink cursor-pointer ${currentActive === 'home' ? 'active' : ''}`}
          >
            Trang chủ
          </Link>
          <Link
            to="/courses"
            data-nav="courses"
            onMouseEnter={() => prefetchRoute('/courses')}
            onClick={(e) => handleNavClick('courses', e)}
            className={`navlink cursor-pointer ${currentActive === 'courses' ? 'active' : ''}`}
          >
            Khóa học
          </Link>
          <Link
            to="/about"
            data-nav="about"
            onMouseEnter={() => prefetchRoute('/about')}
            className={`navlink ${currentActive === 'about' ? 'active' : ''}`}
          >
            Về chúng tôi
          </Link>
          <Link
            to="/certificate-verify"
            data-nav="certificate"
            onMouseEnter={() => prefetchRoute('/certificate-verify')}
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
                className="tactile-btn inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#881B15] to-[#C82E25] hover:from-[#6B140F] hover:to-[#A8241D] text-white text-xs font-bold shadow-2xs transition-colors whitespace-nowrap"
                title="Về trang làm việc"
              >
                <span className="material-symbols-outlined text-[18px]">space_dashboard</span>
                <span className="hidden sm:inline">Về trang làm việc</span>
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="tactile-btn p-1.5 sm:px-3 sm:py-2 rounded-xl bg-white text-[#CC2E25] hover:text-[#881B15] flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors"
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
        <Link
          to="/"
          data-nav="home"
          onClick={(e) => handleNavClick('home', e)}
          className={`navlink text-base cursor-pointer ${currentActive === 'home' ? 'active' : ''}`}
        >
          Trang chủ
        </Link>
        <Link
          to="/courses"
          data-nav="courses"
          onClick={(e) => handleNavClick('courses', e)}
          className={`navlink text-base cursor-pointer ${currentActive === 'courses' ? 'active' : ''}`}
        >
          Khóa học
        </Link>
        <Link
          to="/about"
          data-nav="about"
          className={`navlink text-base ${currentActive === 'about' ? 'active' : ''}`}
        >
          Về chúng tôi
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
            <Link
              to={dashboardPath}
              className="font-bold text-xs text-[#17171C] hover:text-brand-500 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base text-brand-500">space_dashboard</span>
              Về trang làm việc
            </Link>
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
