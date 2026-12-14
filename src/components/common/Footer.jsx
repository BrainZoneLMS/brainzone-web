import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks';

/**
 * Global Footer Component (BrainZone / StudioLMS)
 * Đảm bảo 100% giao diện và phong cách như thiết kế gốc
 */
export default function Footer() {
  const { isAuthenticated, roles, getRoleRedirectPath } = useAuth();
  const dashboardPath = isAuthenticated ? getRoleRedirectPath(roles) : '/student-dashboard';

  return (
    <footer id="lien-he" className="bg-navy-900 text-slate-300 text-sm">
      <div className="wrap py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3.5">
          <div className="font-mono font-bold text-xl sm:text-2xl text-white">
            BRAIN<span className="text-brand-500">ZONE</span>
          </div>
          <p className="leading-relaxed text-slate-400 text-sm">
            Nền tảng quản lý học tập trực tuyến giúp bạn học tập chủ động, theo dõi tiến độ và nâng cao kỹ năng mỗi ngày.
          </p>
          <div className="flex gap-2.5 pt-1">
            <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
              <span className="material-symbols-outlined text-lg">public</span>
            </a>
            <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
              <span className="material-symbols-outlined text-lg">smart_display</span>
            </a>
            <a href="#" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-500 flex items-center justify-center transition-colors">
              <span className="material-symbols-outlined text-lg">mail</span>
            </a>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-white mb-3.5 text-base">Khám phá</div>
          <Link to="/" className="block hover:text-white">Trang chủ</Link>
          <Link to="/khoa-hoc" className="block hover:text-white">Khóa học</Link>
          <Link to={dashboardPath} className="block hover:text-white">Góc học tập</Link>
          <Link to="/course-detail" className="block hover:text-white">Chi tiết khóa học</Link>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-white mb-3.5 text-base">Hỗ trợ</div>
          <Link to="/certificate-verify" className="block hover:text-white">Thẩm định chứng chỉ</Link>
          <Link to="/login" className="block hover:text-white">Đăng nhập</Link>
          <Link to="/register" className="block hover:text-white">Đăng ký</Link>
          <Link to="/forgot-password" className="block hover:text-white">Quên mật khẩu</Link>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-white mb-3.5 text-base">Liên hệ</div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">mail</span>contact@brainzone.vn
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">call</span>0900 000 000
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">location_on</span>TP. Hồ Chí Minh, Việt Nam
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="wrap py-5 flex flex-col sm:flex-row justify-between gap-3 text-xs sm:text-sm text-slate-400">
          <span>© 2026 BrainZone. Bảo lưu mọi quyền.</span>
          <span>Điều khoản sử dụng • Chính sách bảo mật</span>
        </div>
      </div>
    </footer>
  );
}
