import { useAuthContext } from '../context/AuthContext';
import { authController, userController } from '../api/auth-service';

/**
 * Hook truy xuất thông tin Xác thực & Profile dùng chung toàn hệ thống
 */
export function useAuth() {
  const context = useAuthContext();

  return {
    ...context,
    // Bổ sung các phương thức phụ trợ xác thực và OTP
    resendOtp: context.resendOtp || authController.resendOtp,
    verifyLoginMfa: context.verifyLoginMfa,
    verifyRegisterOtp: context.verifyRegisterOtp,
    forgotPassword: authController.forgotPassword,
    verifyOtp: authController.verifyOtp,
    verifyToken: authController.verifyToken,
    resetPassword: authController.resetPassword,
    changePassword: context.changePassword || userController.changePassword,
    changePasswordWithUserId: authController.changePassword,
    getUserById: authController.getUserById
  };
}

export default useAuth;
