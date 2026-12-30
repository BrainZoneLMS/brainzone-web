import React, { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';

const TopRouteProgressBar = () => (
  <div
    className="fixed top-0 inset-x-0 z-[200] h-[3px] bg-[#FDECEB] overflow-hidden pointer-events-none"
    role="progressbar"
    aria-label="Đang tải trang"
  >
    <div className="h-full w-1/2 bg-[#E5382E] bz-top-progress-bar" />
  </div>
);

/**
 * Shared persistent layout for public routes (/, /courses, /course-detail, /certificate-verify).
 * Header stays mounted across route changes so only the page content transitions.
 */
export default function MainLayout() {
  const { pathname, state } = useLocation();
  const isViewTransition = Boolean(state?.vt);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <Suspense fallback={<TopRouteProgressBar />}>
        <div
          key={pathname}
          className={`${isViewTransition ? '' : 'bz-page-enter'} flex-1 flex flex-col min-w-0`}
        >
          <Outlet />
        </div>
      </Suspense>
    </div>
  );
}
