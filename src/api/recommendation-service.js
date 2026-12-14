import axiosClientApi, { tokenStorage } from './axiosClientApi';

const RECOMMENDATION_API_BASE = '/api/v1/recommendations';

function resolveUserHeader() {
  const user = tokenStorage.getCurrentUser();
  const userId = user?.userId || user?.id;
  return userId ? { 'X-User-Id': String(userId) } : {};
}

const recommendationService = {
  async getMyRecommendations({ limit = 4, placement = 'HOME', excludeIds = [] } = {}) {
    const params = { limit, placement };
    if (excludeIds.length > 0) {
      params.exclude = excludeIds.join(',');
    }
    const res = await axiosClientApi.get(`${RECOMMENDATION_API_BASE}/me`, {
      params,
      headers: resolveUserHeader(),
      timeout: 3000,
    });
    return res.data;
  },

  async getRelatedCourses(courseId, { limit = 4 } = {}) {
    const res = await axiosClientApi.get(
      `${RECOMMENDATION_API_BASE}/courses/${encodeURIComponent(courseId)}/related`,
      {
        params: { limit },
        headers: resolveUserHeader(),
        timeout: 3000,
      }
    );
    return res.data;
  },

  async logTelemetry({ impressionId, courseId, rankPosition, actionType, placement = 'HOME' }) {
    const user = tokenStorage.getCurrentUser();
    const res = await axiosClientApi.post(
      `${RECOMMENDATION_API_BASE}/telemetry`,
      {
        impressionId: impressionId || 'local-fallback',
        studentId: user?.userId || user?.id || null,
        courseId,
        rankPosition,
        actionType,
        placement,
      },
      {
        headers: resolveUserHeader(),
        timeout: 2500,
      }
    );
    return res.data;
  },
};

export default recommendationService;
