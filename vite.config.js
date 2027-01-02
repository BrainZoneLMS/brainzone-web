import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // LMS API Gateway (Cổng 8080) - Điểm tiếp nhận Ingress duy nhất cho toàn bộ Microservices
  // Kiến trúc chuẩn: Frontend -> API Gateway (8080 điều phối) -> Microservices Backend
  const apiGatewayUrl =
    env.VITE_API_GATEWAY_URL ||
    env.VITE_API_BASE_URL ||
    'http://localhost:8080';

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
        // Chuyển trực tiếp API gợi ý khóa học sang Recommendation Service (Port 8087) khi chạy dev
        '/api/v1/recommendations': {
          target: env.VITE_RECOMMENDATION_SERVICE_URL || 'http://127.0.0.1:8087',
          changeOrigin: true,
          secure: false,
          configure: (proxy, options) => {
            proxy.on('error', (err, req, res) => {
              if (!res.headersSent && res.writeHead) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(
                  JSON.stringify({
                    status: 503,
                    error: 'Service Unavailable',
                    errorCode: 'SERVICE_UNAVAILABLE',
                    detail: `Recommendation Service tại ${options.target} tạm thời không khả dụng.`
                  })
                );
              }
            });
          }
        },
        // Chuyển toàn bộ các yêu cầu /api sang LMS API Gateway (Port 8080)
        // API Gateway chịu trách nhiệm duy nhất trong việc điều phối (routing) tới từng microservice
        '/api': {
          target: apiGatewayUrl,
          changeOrigin: true,
          secure: false,
          configure: (proxy, options) => {
            proxy.on('error', (err, req, res) => {
              console.error(
                `\x1b[31m[Vite Proxy Error]\x1b[0m Không thể kết nối tới API Gateway tại ${options.target}${req.url}: ${err.message}`
              );
              if (!res.headersSent && res.writeHead) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(
                  JSON.stringify({
                    status: 503,
                    error: 'Service Unavailable',
                    message: `Không thể kết nối tới API Gateway tại ${options.target}. Vui lòng kiểm tra lms-api-gateway đã được khởi động ở cổng 8080.`
                  })
                );
              }
            });
          }
        },
        // Chuyển các yêu cầu kiểm tra sức khỏe và chỉ số vận hành sang API Gateway Actuator
        '/actuator': {
          target: apiGatewayUrl,
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
