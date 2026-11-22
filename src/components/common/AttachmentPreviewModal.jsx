import React from 'react';

/**
 * Chuẩn hóa URL tệp đính kèm để xem trước và tải xuống
 */
export const resolveAttachmentUrl = (attachment) => {
  if (!attachment) return null;
  const raw =
    attachment.url ||
    attachment.downloadUrl ||
    attachment.download_url ||
    attachment.storagePath ||
    attachment.storage_path ||
    attachment.filePath ||
    attachment.file_path ||
    null;

  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let directUrl = trimmed;
  if (directUrl.includes('minio:9000')) {
    directUrl = directUrl.replace('http://minio:9000', 'http://localhost:9000');
  }

  if (
    directUrl.startsWith('http://') ||
    directUrl.startsWith('https://') ||
    directUrl.startsWith('blob:') ||
    directUrl.startsWith('data:')
  ) {
    return directUrl;
  }

  // MinIO object key
  const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
  const minioBucket = import.meta.env?.VITE_MINIO_BUCKET || 'lms-docs';
  return `${minioEndpoint}/${minioBucket}/${directUrl.replace(/^\/+/, '')}`;
};

/**
 * Modal Xem Trước Tệp Đính Kèm (Attachment Preview Modal)
 * Hỗ trợ xem trước trực tiếp:
 * - Hình ảnh (PNG, JPG, JPEG, SVG, WebP, GIF)
 * - Tài liệu PDF (nhúng trực tiếp bằng iframe)
 * - Văn bản / Code / Khác (hiển thị thẻ xem trước & link tải về)
 */
export default function AttachmentPreviewModal({ isOpen, onClose, attachment }) {
  if (!isOpen || !attachment) return null;

  const fileName = attachment.name || attachment.fileName || 'Tài liệu đính kèm';
  const fileExt = (attachment.ext || fileName.split('.').pop() || '').toLowerCase();
  const fileSize = attachment.size || (attachment.fileSizeBytes ? `${Math.round(attachment.fileSizeBytes / 1024)} KB` : 'N/A');
  const fileUrl = resolveAttachmentUrl(attachment);

  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(fileExt);
  const isPdf = fileExt === 'pdf';

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-pop-in">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <span className="material-symbols-outlined text-2xl text-[#E5382E] shrink-0">
              {isImage ? 'image' : isPdf ? 'picture_as_pdf' : 'description'}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#101828] truncate">{fileName}</h3>
              <p className="text-xs text-[#667085] flex items-center gap-2">
                <span className="uppercase font-mono font-semibold">{fileExt}</span>
                <span>•</span>
                <span>{fileSize}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl border border-[#EAECF0] text-xs font-bold text-[#344054] hover:bg-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Mở trong tab mới"
              >
                <span className="material-symbols-outlined text-sm">open_in_new</span>
                <span className="hidden sm:inline">Mở toàn màn hình</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>

        {/* Preview Content Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-100/70 flex items-center justify-center min-h-[360px]">
          {isImage && fileUrl ? (
            <div className="max-w-full max-h-[70vh] flex items-center justify-center">
              <img
                src={fileUrl}
                alt={fileName}
                className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-md border border-slate-200"
              />
            </div>
          ) : isPdf && fileUrl ? (
            <iframe
              src={`${fileUrl}#toolbar=1`}
              title={fileName}
              className="w-full h-[65vh] rounded-xl border border-slate-200 shadow-xs bg-white"
            />
          ) : (
            <div className="text-center p-8 max-w-md bg-white rounded-2xl border border-[#EAECF0] shadow-xs space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#E5382E] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-4xl">folder_zip</span>
              </div>
              <div>
                <h4 className="text-base font-bold text-[#101828]">{fileName}</h4>
                <p className="text-xs text-[#667085] mt-1">
                  Định dạng tệp này không hỗ trợ hiển thị trực tiếp trong khung xem nhanh. Bạn có thể tải tệp về để xem trên máy.
                </p>
              </div>
              {fileUrl ? (
                <a
                  href={fileUrl}
                  download={fileName}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5382E] hover:bg-[#CC2E25] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-base">download</span>
                  <span>Tải tệp xuống ({fileSize})</span>
                </a>
              ) : (
                <div className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200 font-semibold">
                  Tệp đính kèm mẫu (chưa tải lên máy chủ lưu trữ).
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#EAECF0] bg-white flex items-center justify-between text-xs text-[#667085]">
          <span>Xem trước tài liệu dành cho Giảng viên / Quản trị viên</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#344054] font-bold cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
