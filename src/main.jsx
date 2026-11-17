import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './styles/style.css';

// API Services
import {
  axiosClientApi,
  tokenStorage,
  authService,
  authController,
  userController,
  adminController,
  auditLogController,
  internalController,
  notificationService,
  enrollmentService,
  courseService,
  assessmentService,
  communityService
} from './api';

// Expose on window for runtime access across vanilla scripts & React components
window.axiosClientApi = axiosClientApi;
window.tokenStorage = tokenStorage;
window.authService = authService;
window.authController = authController;
window.userController = userController;
window.adminController = adminController;
window.auditLogController = auditLogController;
window.internalController = internalController;
window.notificationService = notificationService;
window.enrollmentService = enrollmentService;
window.courseService = courseService;
window.assessmentService = assessmentService;
window.communityService = communityService;

// Fallback showToast dispatching lms:toast event
if (typeof window !== 'undefined' && !window.showToast) {
  window.showToast = (title, message, type = 'info') => {
    window.dispatchEvent(
      new CustomEvent('lms:toast', {
        detail: { title, message, type, id: Date.now() + Math.random() }
      })
    );
  };
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
