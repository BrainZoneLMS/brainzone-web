import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const authServiceUrl = env.VITE_AUTH_SERVICE_URL || env.VITE_API_BASE_URL || 'http://localhost:8081';
  const courseServiceUrl = env.VITE_COURSE_SERVICE_URL || 'http://localhost:8082';
  const enrollmentServiceUrl = env.VITE_ENROLLMENT_SERVICE_URL || 'http://localhost:8083';
  const assessmentServiceUrl = env.VITE_ASSESSMENT_SERVICE_URL || 'http://localhost:8084';
  const communityServiceUrl = env.VITE_COMMUNITY_SERVICE_URL || 'http://localhost:8085';
  const notificationServiceUrl = env.VITE_NOTIFICATION_SERVICE_URL || 'http://localhost:8086';

  return {
    plugins: [react()],
    build: {
      target: 'esnext',
      cssTarget: 'esnext'
    },
    server: {
      port: 5173,
      open: false,
      proxy: {
        // 1. Notification Service (cổng 8086)
        '/api/v1/notifications': {
          target: notificationServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/internal/notifications': {
          target: notificationServiceUrl,
          changeOrigin: true,
          secure: false
        },
        // 2. Course Service (cổng 8082)
        '/api/v1/courses': {
          target: courseServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/categories': {
          target: courseServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/lessons': {
          target: courseServiceUrl,
          changeOrigin: true,
          secure: false
        },
        // 3. Enrollment Service (cổng 8083)
        '/api/v1/enrollments': {
          target: enrollmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        // 4. Assessment Service (cổng 8084)
        '/api/v1/assessments': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/quizzes': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/instructor/question-banks': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/instructor/questions': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/instructor/quizzes': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/internal/quizzes': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/certificates': {
          target: assessmentServiceUrl,
          changeOrigin: true,
          secure: false
        },
        // 5. Community Service (cổng 8085)
        '/api/v1/community': {
          target: communityServiceUrl,
          changeOrigin: true,
          secure: false
        },
        '/api/v1/discussions': {
          target: communityServiceUrl,
          changeOrigin: true,
          secure: false
        },
        // 6. Hỗ trợ proxy toàn bộ các route /api còn lại sang Auth Service (cổng 8081)
        '/api': {
          target: authServiceUrl,
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
