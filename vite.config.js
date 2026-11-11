import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const authServiceUrl = env.VITE_AUTH_SERVICE_URL || env.VITE_API_BASE_URL || 'http://localhost:8081';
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
        // Hỗ trợ proxy các route Notification Service (cổng 8086)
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
        // Hỗ trợ proxy toàn bộ các route /api còn lại sang Auth Service (cổng 8081)
        '/api': {
          target: authServiceUrl,
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
