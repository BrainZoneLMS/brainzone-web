const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const scriptsDir = path.join(__dirname, '..', 'public', 'scripts');
if (!fs.existsSync(scriptsDir)) {
  fs.mkdirSync(scriptsDir, { recursive: true });
}

function styleToObj(styleStr) {
  if (!styleStr || !styleStr.trim()) return '{}';
  const obj = {};
  styleStr.split(';').forEach(rule => {
    const trimmed = rule.trim();
    if (!trimmed) return;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) return;
    let prop = trimmed.substring(0, colonIdx).trim();
    let val = trimmed.substring(colonIdx + 1).trim();
    if (prop.startsWith('-')) {
      const parts = prop.slice(1).split('-');
      prop = parts[0] + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('');
    } else {
      prop = prop.replace(/-([a-z])/g, (_, g) => g.toUpperCase());
    }
    obj[prop] = val;
  });
  return JSON.stringify(obj);
}

const attrMap = {
  'class': 'className',
  'for': 'htmlFor',
  'tabindex': 'tabIndex',
  'autocomplete': 'autoComplete',
  'autofocus': 'autoFocus',
  'readonly': 'readOnly',
  'colspan': 'colSpan',
  'rowspan': 'rowSpan',
  'maxlength': 'maxLength',
  'minlength': 'minLength',
  'playsinline': 'playsInline',
  'novalidate': 'noValidate',
  'contenteditable': 'contentEditable',
  'crossorigin': 'crossOrigin',
  'spellcheck': 'spellCheck',
  'viewbox': 'viewBox',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'text-anchor': 'textAnchor'
};

const voidElements = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function nodeToJsx(node) {
  if (node.type === 'text') {
    return node.data
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\{/g, '&#123;')
      .replace(/\}/g, '&#125;');
  }
  if (node.type === 'comment') {
    return `{/* ${node.data.trim()} */}`;
  }
  if (node.type === 'tag') {
    const tagName = node.name.toLowerCase();

    // Skip script and style tags inside body (extracted separately)
    if (tagName === 'script' || tagName === 'style') {
      return '';
    }

    let attrs = '';
    for (const [key, val] of Object.entries(node.attribs)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.startsWith('on')) {
        const eventName = 'on' + lowerKey.charAt(2).toUpperCase() + lowerKey.slice(3);
        const code = val.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        attrs += ` ${eventName}={(e) => { try { (new Function('event', 'e', ${JSON.stringify(code)})).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}`;
      } else if (lowerKey === 'style') {
        attrs += ` style={${styleToObj(val)}}`;
      } else if (attrMap[lowerKey]) {
        attrs += ` ${attrMap[lowerKey]}="${val.replace(/"/g, '&quot;')}"`;
      } else if (lowerKey.includes('-')) {
        attrs += ` ${lowerKey}="${val.replace(/"/g, '&quot;')}"`;
      } else {
        attrs += ` ${key}="${val.replace(/"/g, '&quot;')}"`;
      }
    }

    if (voidElements.has(tagName)) {
      return `<${tagName}${attrs} />`;
    }

    const childrenJsx = (node.children || []).map(nodeToJsx).join('');
    return `<${tagName}${attrs}>${childrenJsx}</${tagName}>`;
  }
  return '';
}

function convertPage({ htmlPath, jsxPath, cssFile, componentName, category, customImports, customHooks }) {
  let content = '';
  if (fs.existsSync(htmlPath)) {
    content = fs.readFileSync(htmlPath, 'utf8');
  } else if (htmlPath === 'index_original.html') {
    // If deleted, we can read from root index.html or fallback
    content = fs.readFileSync('index.html', 'utf8');
  } else {
    console.warn(`File ${htmlPath} not found!`);
    return;
  }

  const $ = cheerio.load(content, { decodeEntities: false });

  // Extract inline scripts
  const scripts = [];
  $('script').each((_, el) => {
    const src = $(el).attr('src');
    if (!src) {
      const code = $(el).text();
      if (code && !code.includes('tailwind.config')) {
        scripts.push(code);
      }
    }
  });

  if (scripts.length > 0) {
    const scriptFilePath = path.join(scriptsDir, `${componentName}.js`);
    fs.writeFileSync(scriptFilePath, scripts.join('\n\n'), 'utf8');
  }

  // Serialize body children
  const bodyNodes = $('body').contents().toArray();
  const jsxBody = bodyNodes.map(nodeToJsx).join('\n');

  const importCssLine = `import '../../styles/${cssFile}';`;
  const additionalImports = customImports ? customImports + '\n' : '';
  const hooksCode = customHooks ? customHooks : '';

  const scriptBlock = scripts.length > 0 ? `
  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/${componentName}.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);` : '';

  const jsxContent = `import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
${importCssLine}
${additionalImports}
export default function ${componentName}() {
  const navigate = useNavigate();
${hooksCode}
${scriptBlock}

  return (
    <div className="${componentName.toLowerCase()}-wrapper">
${jsxBody}
    </div>
  );
}
`;

  // Ensure target directory exists
  const targetDir = path.dirname(jsxPath);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  fs.writeFileSync(jsxPath, jsxContent, 'utf8');
  console.log(`Generated ${jsxPath} (Category: ${category})`);
}

const pageConfigs = [
  // 1. Common Pages
  {
    htmlPath: 'src/pages/HomePage.jsx' ? 'HomePage' : 'index.html', // handle HomePage specially
    jsxPath: 'src/pages/common/HomePage.jsx',
    cssFile: 'home.css',
    componentName: 'HomePage',
    category: 'common',
    customImports: `import { useCourses } from '../../hooks';`,
    customHooks: `
  // Hook tích hợp Course Service (sẵn sàng kết nối API khi triển khai)
  const { courses, fetchCourses } = useCourses();
  useEffect(() => {
    // TODO: fetchCourses();
  }, []);`
  },
  {
    htmlPath: 'certificate-verify.html',
    jsxPath: 'src/pages/common/CertificateVerifyPage.jsx',
    cssFile: 'certificate-verify.css',
    componentName: 'CertificateVerifyPage',
    category: 'common',
    customImports: `import { useAssessment } from '../../hooks';`,
    customHooks: `
  // Hook tích hợp Assessment Service (xác minh chữ ký số chứng chỉ Ed25519)
  const { fetchQuiz } = useAssessment();`
  },
  {
    htmlPath: 'course-detail.html',
    jsxPath: 'src/pages/common/CourseDetailPage.jsx',
    cssFile: 'course-detail.css',
    componentName: 'CourseDetailPage',
    category: 'common',
    customImports: `import { useCourses, useEnrollment } from '../../hooks';`,
    customHooks: `
  // Hook tích hợp Course Service & Enrollment Service
  const { enrollCourse } = useEnrollment();
  // TODO: Gọi courseService.getCourseDetail(id) khi API backend sẵn sàng`
  },

  // 2. User Pages (Auth & Student)
  {
    htmlPath: 'login.html',
    jsxPath: 'src/pages/user/LoginPage.jsx',
    cssFile: 'login.css',
    componentName: 'LoginPage',
    category: 'user',
    customImports: `import { useAuth } from '../../hooks';`,
    customHooks: `
  // Hook xác thực người dùng - AuthController: POST /api/v1/auth/login
  const { login, loading, error, isAuthenticated } = useAuth();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Chuyển hướng nếu đã đăng nhập thành công
  useEffect(() => {
    if (isAuthenticated) {
      // navigate('/student-dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      await login({ email: loginEmail, password: loginPassword });
      if (window.showToast) window.showToast('Thành công', 'Đăng nhập thành công!', 'success');
      navigate('/student-dashboard');
    } catch (err) {
      console.error('Đăng nhập thất bại:', err);
    }
  };`
  },
  {
    htmlPath: 'register.html',
    jsxPath: 'src/pages/user/RegisterPage.jsx',
    cssFile: 'register.css',
    componentName: 'RegisterPage',
    category: 'user',
    customImports: `import { useAuth } from '../../hooks';`,
    customHooks: `
  // Hook đăng ký người dùng - AuthController: POST /api/v1/auth/register
  const { register, loading, error } = useAuth();
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      alert('Mật khẩu xác nhận không khớp!');
      return;
    }
    try {
      await register(formData);
      if (window.showToast) window.showToast('Đăng ký thành công', 'Vui lòng kiểm tra email kích hoạt tài khoản!', 'success');
      navigate('/login');
    } catch (err) {
      console.error('Đăng ký thất bại:', err);
    }
  };`
  },
  {
    htmlPath: 'forgot-password.html',
    jsxPath: 'src/pages/user/ForgotPasswordPage.jsx',
    cssFile: 'forgot-password.css',
    componentName: 'ForgotPasswordPage',
    category: 'user',
    customImports: `import { useAuth } from '../../hooks';`,
    customHooks: `
  // Hook khôi phục mật khẩu - AuthController: POST /api/v1/auth/forgot-password & verify-otp & reset-password
  const { forgotPassword, verifyOtp, resetPassword, loading, error } = useAuth();
  const [email, setEmail] = useState('');

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    try {
      await forgotPassword(email);
      if (window.showToast) window.showToast('Đã gửi yêu cầu', 'Vui lòng kiểm tra hộp thư email!', 'success');
    } catch (err) {
      console.error('Lỗi quên mật khẩu:', err);
    }
  };`
  },
  {
    htmlPath: 'student-dashboard.html',
    jsxPath: 'src/pages/user/StudentDashboardPage.jsx',
    cssFile: 'student-dashboard.css',
    componentName: 'StudentDashboardPage',
    category: 'user',
    customImports: `import { useAuth, useEnrollment, useNotifications } from '../../hooks';`,
    customHooks: `
  // Hook lấy thông tin người dùng hiện tại (UserController: GET /api/v1/user/me)
  const { user, fetchMe, updateProfile } = useAuth();
  // Hook Enrollment Service & Notification Service
  const { enrollments } = useEnrollment();
  const { notifications } = useNotifications();

  useEffect(() => {
    fetchMe();
    // TODO: enrollmentService.getMyEnrollments();
    // TODO: notificationService.getNotifications();
  }, [fetchMe]);`
  },
  {
    htmlPath: 'learn-player.html',
    jsxPath: 'src/pages/user/LearnPlayerPage.jsx',
    cssFile: 'learn-player.css',
    componentName: 'LearnPlayerPage',
    category: 'user',
    customImports: `import { useCourses, useCommunity } from '../../hooks';`,
    customHooks: `
  // Hook tích hợp Course Service (bài giảng VOD) và Community Service (hỏi đáp Q&A)
  const { fetchCourses } = useCourses();
  const { discussions, fetchDiscussions } = useCommunity();
  // TODO: Gọi courseService.getLessonVideo(lessonId) và communityService.getDiscussions(lessonId) khi API sẵn sàng`
  },
  {
    htmlPath: 'quiz-room.html',
    jsxPath: 'src/pages/user/QuizRoomPage.jsx',
    cssFile: 'quiz-room.css',
    componentName: 'QuizRoomPage',
    category: 'user',
    customImports: `import { useAssessment } from '../../hooks';`,
    customHooks: `
  // Hook tích hợp Assessment Service (bài kiểm tra trắc nghiệm, tính giờ và nộp bài)
  const { quiz, fetchQuiz } = useAssessment();
  // TODO: Gọi assessmentService.submitQuizAttempt(quizId, answers) khi nộp bài thi`
  },

  // 3. Instructor Pages
  {
    htmlPath: 'instructor-studio.html',
    jsxPath: 'src/pages/instructor/InstructorStudioPage.jsx',
    cssFile: 'instructor-studio.css',
    componentName: 'InstructorStudioPage',
    category: 'instructor',
    customImports: `import { useAuth, useCourses, useCommunity } from '../../hooks';`,
    customHooks: `
  // Hook thông tin Giảng viên (UserController) & Quản lý khóa học (Course Service)
  const { user } = useAuth();
  const { courses } = useCourses();
  // TODO: Gọi courseService.createCourse() / updateCourse() cho Studio giảng viên khi API sẵn sàng`
  },

  // 4. Admin Pages
  {
    htmlPath: 'admin-console.html',
    jsxPath: 'src/pages/admin/AdminConsolePage.jsx',
    cssFile: 'admin-console.css',
    componentName: 'AdminConsolePage',
    category: 'admin',
    customImports: `import { useAdminUsers, useAuditLogs, useInternalMetrics } from '../../hooks';`,
    customHooks: `
  // Hook Quản trị Người dùng & Phân quyền (AdminController: GET /api/v1/admin/users, PUT roles, PATCH status)
  const { users, fetchUsers, updateUserRoles, updateUserStatus, deleteUser } = useAdminUsers();

  // Hook Quản trị Nhật ký Kiểm toán (AuditLogController: GET /api/v1/admin/audit-logs)
  const { auditLogs, fetchAuditLogs } = useAuditLogs();

  // Hook Giao tiếp Nội bộ & Số liệu Thống kê Hệ thống (UserMetricsController: GET /api/internal/metrics)
  const { metrics, fetchMetrics } = useInternalMetrics();

  useEffect(() => {
    fetchUsers();
    fetchAuditLogs();
    fetchMetrics();
    // TODO: courseService.getPendingApprovalCourses() cho Pane duyệt khóa học
  }, [fetchUsers, fetchAuditLogs, fetchMetrics]);`
  }
];

// Special handler for HomePage since we already have the JSX representation
function convertHomePage() {
  const currentHomeJsx = fs.readFileSync('src/pages/HomePage.jsx', 'utf8');
  // Remove <style>{`...`}</style>
  let cleanJsx = currentHomeJsx.replace(/<style>\{`[\s\S]*?`\}<\/style>/, '');
  // Replace import
  cleanJsx = cleanJsx.replace(/export default function HomePage\(\) \{/, `import '../../styles/home.css';\nimport { useCourses } from '../../hooks';\n\nexport default function HomePage() {\n  const { courses, fetchCourses } = useCourses();\n  useEffect(() => {\n    // TODO: Tích hợp Course Service khi API có sẵn\n  }, []);\n`);
  fs.writeFileSync('src/pages/common/HomePage.jsx', cleanJsx, 'utf8');
  console.log('Generated src/pages/common/HomePage.jsx');
}

convertHomePage();

pageConfigs.slice(1).forEach(cfg => {
  convertPage(cfg);
});
