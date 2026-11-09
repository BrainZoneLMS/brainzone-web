import { useAuthContext } from '../context/AuthContext';
import { authController, userController } from '../api/auth-service';

/**
 * Hook truy xuất thông tin Xác thực & Profile dùng chung toàn hệ thống
 */
export function useAuth() {
  const context = useAuthContext();

  return {
    ...context,
    // Bổ sung các phương thức phụ trợ
    forgotPassword: authController.forgotPassword,
    verifyOtp: authController.verifyOtp,
    resetPassword: authController.resetPassword,
    changePassword: authController.changePassword,
    getUserById: authController.getUserById
  };
}

export default useAuth;
