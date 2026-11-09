import { useState } from 'react';
import {
  courseService,
  enrollmentService,
  assessmentService,
  notificationService,
  communityService
} from '../api';

/**
 * Hook cho Course Service (Chưa có API chính thức - Được comment chờ bổ sung)
 */
export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCourses = async (params) => {
    setLoading(true);
    try {
      // TODO: Bỏ comment khi Course Service triển khai
      // const res = await courseService.getCourses(params);
      // setCourses(res?.data || res);
      console.info('Course Service API chưa có tài liệu đặc tả, đang sử dụng dữ liệu tĩnh');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return { courses, loading, fetchCourses };
}

/**
 * Hook cho Enrollment Service (Chưa có API chính thức - Được comment chờ bổ sung)
 */
export function useEnrollment() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(false);

  const enrollCourse = async (courseId) => {
    setLoading(true);
    try {
      // TODO: Bỏ comment khi Enrollment Service triển khai
      // return await enrollmentService.enrollCourse(courseId);
      console.info('Enrollment Service API chưa có tài liệu đặc tả');
    } finally {
      setLoading(false);
    }
  };

  return { enrollments, loading, enrollCourse };
}

/**
 * Hook cho Assessment Service (Chưa có API chính thức - Được comment chờ bổ sung)
 */
export function useAssessment() {
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchQuiz = async (quizId) => {
    setLoading(true);
    try {
      // TODO: Bỏ comment khi Assessment Service triển khai
      // const res = await assessmentService.getQuizById(quizId);
      // setQuiz(res?.data || res);
      console.info('Assessment Service API chưa có tài liệu đặc tả');
    } finally {
      setLoading(false);
    }
  };

  return { quiz, loading, fetchQuiz };
}

/**
 * Hook cho Notification Service (Chưa có API chính thức - Được comment chờ bổ sung)
 */
export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      // TODO: Bỏ comment khi Notification Service triển khai
      // const res = await notificationService.getNotifications();
      // setNotifications(res?.data || res);
      console.info('Notification Service API chưa có tài liệu đặc tả');
    } finally {
      setLoading(false);
    }
  };

  return { notifications, loading, fetchNotifications };
}

/**
 * Hook cho Community Service (Chưa có API chính thức - Được comment chờ bổ sung)
 */
export function useCommunity() {
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchDiscussions = async (lessonId) => {
    setLoading(true);
    try {
      // TODO: Bỏ comment khi Community Service triển khai
      // const res = await communityService.getDiscussions(lessonId);
      // setDiscussions(res?.data || res);
      console.info('Community Service API chưa có tài liệu đặc tả');
    } finally {
      setLoading(false);
    }
  };

  return { discussions, loading, fetchDiscussions };
}
