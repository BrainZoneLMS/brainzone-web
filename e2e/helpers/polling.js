import { MAILPIT_URL } from './auth.js';

/**
 * Lặp kiểm tra điều kiện bất đồng bộ (phù hợp cho Outbox/RabbitMQ poll cycle 5s).
 */
export async function pollUntil(
  fn,
  { timeout = 20_000, interval = 1_000, message = 'Điều kiện pollUntil không đạt trong thời gian chờ' } = {}
) {
  const deadline = Date.now() + timeout;
  let lastError = null;
  let lastValue = null;

  while (Date.now() < deadline) {
    try {
      const result = await fn();
      lastValue = result;
      if (result) {
        return result;
      }
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, interval));
  }

  const detail = lastError ? `Last error: ${lastError.message}` : `Last value: ${JSON.stringify(lastValue)}`;
  throw new Error(`${message} (timeout ${timeout}ms). ${detail}`);
}

/**
 * Chờ email thông báo xuất hiện trong Mailpit theo người nhận và từ khóa.
 */
export async function waitForMailpitMessage(
  request,
  { toEmail, keyword = '', timeout = 15_000, interval = 1_000 }
) {
  const target = String(toEmail || '').toLowerCase();
  const kw = String(keyword || '').toLowerCase();

  return pollUntil(
    async () => {
      const res = await request.get(`${MAILPIT_URL}/api/v1/messages`);
      if (!res.ok()) return false;
      const data = await res.json();
      const messages = Array.isArray(data?.messages) ? data.messages : [];
      const found = messages.find((m) => {
        const recipients = (m?.To || []).map((r) => String(r?.Address || '').toLowerCase());
        if (!recipients.includes(target)) return false;
        if (!kw) return true;
        const haystack = `${m?.Subject || ''} ${m?.Snippet || ''}`.toLowerCase();
        return haystack.includes(kw);
      });
      return found || false;
    },
    {
      timeout,
      interval,
      message: `Không thấy email gửi tới ${toEmail} chứa từ khóa "${keyword}" trong Mailpit`,
    }
  );
}
