import axiosClientApi, { tokenStorage } from './axiosClientApi';
import authService, {
  authController,
  userController,
  adminController,
  auditLogController,
  internalController
} from './auth-service';
import notificationService from './notification-service';
import enrollmentService from './enrollment-service';
import courseService from './course-service';
import assessmentService from './assessment-service';
import communityService from './community-service';

export {
  axiosClientApi,
  tokenStorage,
  // Auth Service & Controllers
  authService,
  authController,
  userController,
  adminController,
  auditLogController,
  internalController,
  // Remaining 5 Microservices
  notificationService,
  enrollmentService,
  courseService,
  assessmentService,
  communityService
};

export default {
  axiosClient: axiosClientApi,
  auth: authService,
  notification: notificationService,
  enrollment: enrollmentService,
  course: courseService,
  assessment: assessmentService,
  community: communityService
};
