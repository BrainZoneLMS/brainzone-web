import axiosClientApi, { getUserIdentityHeaders, resolveSessionIdentity } from './axiosClientApi';

const RECOMMENDATION_API_BASE = '/api/v1/recommendations';
const ATTRIBUTION_STORAGE_KEY = 'bz_rec_attribution';
const ATTRIBUTION_TTL_MS = 30 * 60 * 1000; // 30 phút

function unwrapPayload(res) {
  // axiosClientApi đã bật unwrapData: true nên res thường là JSON body phẳng { impressionId, items, ... }
  if (res && typeof res === 'object' && 'data' in res && !('items' in res) && !('status' in res)) {
    return res.data;
  }
  return res;
}

function resolveUserHeader() {
  const headers = getUserIdentityHeaders();
  return headers['X-User-Id'] ? { 'X-User-Id': headers['X-User-Id'] } : {};
}

export function rememberRecommendationAttribution({ impressionId, courseId, rankPosition, placement }) {
  if (!courseId || !impressionId) return;
  try {
    sessionStorage.setItem(
      ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({
        impressionId,
        courseId: String(courseId),
        rankPosition: Number(rankPosition) || 1,
        placement: placement || 'HOME',
        timestamp: Date.now(),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function consumeRecommendationAttribution(courseId) {
  if (!courseId) return null;
  try {
    const raw = sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || String(parsed.courseId) !== String(courseId)) return null;
    if (Date.now() - Number(parsed.timestamp || 0) > ATTRIBUTION_TTL_MS) {
      sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
      return null;
    }
    sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
    return parsed;
  } catch {
    return null;
  }
}

const recommendationService = {
  async getMyRecommendations({ limit = 4, placement = 'HOME', excludeIds = [], interests = '' } = {}) {
    const params = { limit, placement };
    if (excludeIds.length > 0) {
      params.exclude = excludeIds.join(',');
    }
    if (interests && interests.trim()) {
      params.interests = interests.trim();
    }
    const res = await axiosClientApi.get(`${RECOMMENDATION_API_BASE}/me`, {
      params,
      headers: resolveUserHeader(),
      timeout: 6000,
    });
    return unwrapPayload(res);
  },

  async getRelatedCourses(courseId, { limit = 4, excludeIds = [] } = {}) {
    const params = { limit };
    if (excludeIds.length > 0) {
      params.exclude = excludeIds.join(',');
    }
    const res = await axiosClientApi.get(
      `${RECOMMENDATION_API_BASE}/courses/${encodeURIComponent(courseId)}/related`,
      {
        params,
        headers: resolveUserHeader(),
        timeout: 6000,
      }
    );
    return unwrapPayload(res);
  },

  async logTelemetry({ impressionId, courseId, rankPosition, actionType, placement = 'HOME' }) {
    const { userId } = resolveSessionIdentity();
    const res = await axiosClientApi.post(
      `${RECOMMENDATION_API_BASE}/telemetry`,
      {
        impressionId: impressionId || 'local-fallback',
        studentId: userId || null,
        courseId: String(courseId),
        rankPosition: Math.max(1, Number(rankPosition) || 1),
        actionType,
        placement,
      },
      {
        headers: resolveUserHeader(),
        timeout: 4000,
      }
    );
    return unwrapPayload(res);
  },

  async triggerSync() {
    const res = await axiosClientApi.post(
      `${RECOMMENDATION_API_BASE}/sync`,
      {},
      {
        headers: resolveUserHeader(),
        timeout: 10000,
      }
    );
    return unwrapPayload(res);
  },
};

export default recommendationService;
