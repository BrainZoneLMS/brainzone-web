import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const authServiceUrl = env.VITE_AUTH_SERVICE_URL || env.VITE_API_BASE_URL || 'http://localhost:8081';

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
        // Hỗ trợ proxy toàn bộ các route /api sang Auth Service (cổng 8081)
        '/api': {
          target: authServiceUrl,
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
