import React from 'react';
import {
  buildAuditSummary,
  formatAuditDateTime,
  getAuditActionMeta,
  parseAuditMetadata,
  resolveAuditActorDisplay,
  resolveAuditTargetDisplay,
} from '../../utils/auditFormatters';

/**
 * Modal xem chi tiết bản ghi Nhật ký Kiểm toán (GET /api/v1/admin/audit-logs/{auditLogId})
 */
export default function AuditDetailModal({
  log,
  loading = false,
  userByIdMap,
  onClose,
  onFilterByActor,
  onFilterByTarget,
}) {
  if (!log) return null;

  const traceId = log.auditLogId || log.id || 'UNKNOWN';
  const actionMeta = getAuditActionMeta(log);
  const actor = resolveAuditActorDisplay(log, userByIdMap);
  const target = resolveAuditTargetDisplay(log, userByIdMap);
  const summary = buildAuditSummary(log, userByIdMap);
  const metadataObj = parseAuditMetadata(log.metadata);

  const payloadPreview = {
    auditLogId: traceId,
    action: log.action,
    resourceType: log.resourceType || null,
    resourceId: log.resourceId || null,
    actorUserId: log.actorUserId || null,
    targetUserId: log.targetUserId || null,
    userAgent: log.userAgent || null,
    metadata: metadataObj,
  };

  const handleCopyId = async () => {
    try {
      if (navigator.clipboard && traceId) {
        await navigator.clipboard.writeText(String(traceId));
        if (window.showToast) {
          window.showToast(
            'Sao chép thành công',
            `Đã sao chép Audit Log ID "${traceId}" vào bộ nhớ tạm.`,
            'info'
          );
        }
      }
    } catch {
      if (window.showToast) {
        window.showToast('Không thể sao chép', 'Trình duyệt không cho phép truy cập clipboard.', 'warning');
      }
    }
  };

  return (
    <div
      id="auditDetailModal"
      className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="bg-white rounded-2xl border border-[#ECECF1] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        <div className="p-4 border-b border-[#ECECF1] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[#E5382E] shrink-0">fingerprint</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-[#0E1424]">Chi Tiết Bản Ghi Nhật Ký Kiểm Toán</h3>
                {loading && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5382E]">
                    <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                    Đang tải API...
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#6E6E7A] break-all" id="auditDetailTraceId">
                {traceId}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E6E7A] hover:text-[#17171C] cursor-pointer p-1"
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#ECECF1] font-mono text-[11px]">
            <div>
              <div className="text-[#6E6E7A] uppercase text-[11px] font-sans">Thời Gian</div>
              <div id="auditDetailTime" className="font-bold text-[#17171C] mt-0.5">
                {formatAuditDateTime(log.createdAt)}
              </div>
            </div>
            <div>
              <div className="text-[#6E6E7A] uppercase text-[11px] font-sans">Tác Nhân</div>
              <div id="auditDetailActor" className="font-bold text-[#E5382E] mt-0.5 break-all">
                {actor.label}
              </div>
            </div>
            <div>
              <div className="text-[#6E6E7A] uppercase text-[11px] font-sans">Địa Chỉ IP</div>
              <div id="auditDetailIp" className="font-bold text-[#17171C] mt-0.5 break-all">
                {log.ipAddress || '—'}
              </div>
            </div>
            <div>
              <div className="text-[#6E6E7A] uppercase text-[11px] font-sans">Trạng Thái</div>
              <div
                id="auditDetailStatus"
                className={`font-bold mt-0.5 ${
                  actionMeta.isError ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {actionMeta.statusText}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-[#ECECF1] bg-white space-y-1">
              <div className="text-[11px] font-bold text-[#6E6E7A] uppercase">Đối tượng tác động</div>
              <div className="font-semibold text-[#0E1424] break-all">{target.label}</div>
              {log.targetUserId && (
                <div className="font-mono text-[11px] text-[#6E6E7A] break-all">{log.targetUserId}</div>
              )}
              <div className="pt-1 flex flex-wrap gap-2">
                {log.actorUserId && onFilterByActor && (
                  <button
                    type="button"
                    onClick={() => {
                      onFilterByActor(log.actorUserId);
                      onClose?.();
                    }}
                    className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    Lọc theo Tác nhân →
                  </button>
                )}
                {log.targetUserId && onFilterByTarget && (
                  <button
                    type="button"
                    onClick={() => {
                      onFilterByTarget(log.targetUserId);
                      onClose?.();
                    }}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Lọc theo Mục tiêu →
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#ECECF1] bg-white space-y-1">
              <div className="text-[11px] font-bold text-[#6E6E7A] uppercase">Tài nguyên &amp; Trình duyệt</div>
              <div className="font-mono text-[11px] text-[#0E1424]">
                <span className={`badge ${actionMeta.badgeClass} mr-1.5`}>{actionMeta.label}</span>
                {log.resourceType ? `${log.resourceType}${log.resourceId ? ` • ${log.resourceId}` : ''}` : ''}
              </div>
              <div className="text-[11px] text-[#6E6E7A] break-words">
                UA: {log.userAgent || 'Không ghi nhận User-Agent'}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-xs text-[#17171C] mb-1">Mô tả hành động</label>
            <div
              id="auditDetailContent"
              className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[#3F3F49]"
            >
              {summary}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-xs text-[#17171C]">
                Dữ liệu chi tiết (Audit Metadata JSON Payload)
              </label>
              <span className="text-[11px] text-[#6E6E7A] font-mono">Bất biến • Append-only</span>
            </div>
            <pre
              id="auditDetailDiffJson"
              className="p-3.5 rounded-xl bg-[#0E1424] text-emerald-400 font-mono text-xs overflow-x-auto border border-slate-700"
            >
              {JSON.stringify(payloadPreview, null, 2)}
            </pre>
          </div>
        </div>

        <div className="p-4 border-t border-[#ECECF1] bg-[#F8FAFC] flex justify-between items-center">
          <button
            type="button"
            onClick={handleCopyId}
            className="text-blue-600 font-semibold text-xs flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">content_copy</span>
            <span>Sao chép Audit ID</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0E1424] text-white font-bold text-xs cursor-pointer hover:bg-slate-800"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
