import axiosClientApi, { tokenStorage } from './axiosClientApi';
import authService, {
  authController,
  userController,
  adminController,
  auditLogController,
  internalController
} from './auth-service';
import notificationService, { notificationClient } from './notification-service';
import enrollmentService, { enrollmentClient } from './enrollment-service';
import courseService, { courseClient } from './course-service';
import assessmentService, { assessmentClient } from './assessment-service';
import communityService, { communityClient } from './community-service';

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
  notificationClient,
  enrollmentService,
  enrollmentClient,
  courseService,
  courseClient,
  assessmentService,
  assessmentClient,
  communityService,
  communityClient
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
