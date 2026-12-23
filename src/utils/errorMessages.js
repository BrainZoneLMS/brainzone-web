const TECHNICAL_ERROR_PATTERNS = [
  /^request failed with status code \d+/i,
  /^network error$/i,
  /^timeout of \d+ms exceeded/i,
  /^canceled$/i,
  /^err_[a-z0-9_]+$/i,
  /^econn[a-z]+/i,
  /^unauthorized$/i,
  /^forbidden$/i,
  /^bad request$/i,
  /^not found$/i,
  /^internal server error$/i,
  /^an unexpected internal error occurred/i,
  /^[A-Z][A-Z0-9_]{2,}$/,
];

function isTechnicalMessage(msg) {
  if (!msg || typeof msg !== 'string') return true;
  const trimmed = msg.trim();
  if (!trimmed) return true;
  return TECHNICAL_ERROR_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Chuẩn hóa thông báo từ Backend trước khi hiển thị lên UI,
 * chặn các mã trạng thái kỹ thuật dạng UPPER_SNAKE_CASE (VD: REGISTRATION_ACCEPTED, OTP_RESENT).
 */
export function getFriendlyMessage(rawMessage, fallbackMessage) {
  if (typeof rawMessage === 'string' && !isTechnicalMessage(rawMessage)) {
    return rawMessage.trim();
  }
  return fallbackMessage;
}

function extractValidationError(data) {
  if (!data || typeof data !== 'object') return null;
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === 'string' && !isTechnicalMessage(first)) return first.trim();
    if (first && typeof first === 'object') {
      const msg = first.defaultMessage || first.message || first.detail;
      if (msg && !isTechnicalMessage(msg)) return String(msg).trim();
    }
  }
  if (data.errors && typeof data.errors === 'object' && !Array.isArray(data.errors)) {
    const firstVal = Object.values(data.errors).find((v) => typeof v === 'string' && !isTechnicalMessage(v));
    if (firstVal) return firstVal.trim();
  }
  return null;
}

/**
 * Chuyển đổi lỗi Axios / ProblemDetail (RFC 7807) thành thông báo tiếng Việt thân thiện,
 * tuyệt đối không để lộ các chuỗi kỹ thuật thô như "Request failed with status code 401".
 *
 * @param {any} err
 * @param {string} fallbackMessage
 * @param {Record<number, string>} [statusOverrides]
 * @returns {string}
 */
export function getFriendlyErrorMessage(
  err,
  fallbackMessage = 'Đã có lỗi xảy ra. Vui lòng thử lại sau ít phút.',
  statusOverrides = {}
) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  // 1. Ưu tiên thông báo nghiệp vụ rõ ràng từ Backend (RFC 7807 detail / ApiResponse message / field errors)
  const candidates = [
    extractValidationError(data),
    typeof data === 'string' ? data : null,
    data?.detail,
    data?.message,
    data?.error,
    data?.title,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && !isTechnicalMessage(candidate)) {
      return candidate.trim();
    }
  }

  // 2. Nếu không có message từ backend (hoặc là message kỹ thuật), dùng map theo HTTP status
  if (status && statusOverrides[status]) {
    return statusOverrides[status];
  }

  if (err?.code === 'ERR_NETWORK' || /^network error$/i.test(String(err?.message || '').trim())) {
    return 'Không thể kết nối đến hệ thống. Vui lòng kiểm tra kết nối mạng và thử lại.';
  }
  if (err?.code === 'ECONNABORTED' || /timeout/i.test(String(err?.message || ''))) {
    return 'Hệ thống phản hồi quá lâu. Vui lòng thử lại sau giây lát.';
  }

  if (status === 401) {
    return 'Thông tin xác thực không chính xác hoặc phiên đăng nhập đã hết hạn.';
  }
  if (status === 403) {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }
  if (status === 404) {
    return 'Không tìm thấy dữ liệu được yêu cầu.';
  }
  if (status === 409) {
    return 'Dữ liệu đã tồn tại hoặc xung đột. Vui lòng kiểm tra lại.';
  }
  if (status === 429) {
    return 'Bạn thao tác quá nhanh. Vui lòng chờ một lát rồi thử lại.';
  }
  if (status >= 500) {
    return 'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau ít phút.';
  }

  // 3. Nếu err.message là thông báo tự viết (không phải lỗi kỹ thuật Axios) thì giữ lại
  if (typeof err?.message === 'string' && !isTechnicalMessage(err.message)) {
    return err.message.trim();
  }

  return fallbackMessage;
}
