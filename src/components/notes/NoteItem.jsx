import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildNoteDeepLink,
  formatNoteTimestamp,
  formatRelativeTimeVi,
} from '../../utils/notebookSelectors';

function highlightText(text, query) {
  const safeText = String(text || '');
  const trimmed = String(query || '').trim();
  if (!trimmed) return safeText;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = safeText.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === trimmed.toLowerCase() ? (
      <mark key={i} className="bg-amber-200/80 text-[#0E1424] rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

/**
 * Một dòng ghi chú gọn trong nhóm Bài học.
 * Giữ nguyên data-testid="dashboard-note-card" và data-lesson-type để không vỡ E2E P0.
 */
export default function NoteItem({
  note,
  searchQuery = '',
  onUpdateNote,
  onDeleteNote,
}) {
  const isReading = String(note?.lessonType || 'VIDEO').toUpperCase() === 'READING';
  const timeLabel = isReading ? null : formatNoteTimestamp(note?.timestampSeconds ?? 0);
  const noteBody = note?.content || note?.text || '';
  const targetUrl = buildNoteDeepLink(note);
  const relativeTime = formatRelativeTimeVi(note?.updatedAt || note?.createdAt);

  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(noteBody);
  const [isSaving, setIsSaving] = useState(false);
  const [isExpandedText, setIsExpandedText] = useState(false);

  const isLongText = noteBody.length > 220 || noteBody.split('\n').length > 3;

  const handleStartEdit = () => {
    setDraftContent(noteBody);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftContent(noteBody);
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    const trimmed = draftContent.trim();
    if (!trimmed || trimmed === noteBody) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      await onUpdateNote(note.id, trimmed);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelEdit();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit();
    }
  };

  return (
    <div
      data-testid="dashboard-note-card"
      data-note-id={note.id}
      data-lesson-type={isReading ? 'READING' : 'VIDEO'}
      className="group p-3.5 rounded-xl bg-[#FAFBFD] hover:bg-white border border-[#ECECF1] hover:border-[#D0D5DD] transition-all"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        {/* Left: Timestamp/Type chip + Content */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            {isReading ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                <span className="material-symbols-outlined text-xs">article</span>
                <span>Bài đọc</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FDECEB] text-[#E5382E] border border-[#FBD8D6] font-mono text-[11px] font-bold">
                <span className="material-symbols-outlined text-xs">play_circle</span>
                <span>{timeLabel}</span>
              </span>
            )}
            {relativeTime && (
              <span className="text-[11px] text-[#8C8C9A]">{relativeTime}</span>
            )}
          </div>

          {isEditing ? (
            <div className="space-y-2 pt-1">
              <textarea
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={3}
                autoFocus
                data-testid="notebook-edit-textarea"
                aria-label="Chỉnh sửa nội dung ghi chú"
                className="w-full p-2.5 rounded-xl border border-[#E5382E] bg-white text-xs text-[#0E1424] focus:outline-none focus:ring-2 focus:ring-[#E5382E]/20 resize-y"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving || !draftContent.trim()}
                  onClick={handleSaveEdit}
                  data-testid="notebook-edit-save"
                  className="px-3 py-1.5 rounded-lg bg-[#E5382E] hover:bg-[#C92D24] disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleCancelEdit}
                  data-testid="notebook-edit-cancel"
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#3F3F49] text-xs font-bold cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <span className="text-[10px] text-[#98A2B3] hidden sm:inline">
                  Ctrl+Enter để lưu · Esc để hủy
                </span>
              </div>
            </div>
          ) : (
            <div>
              <p
                className={`text-[#1E2433] text-xs leading-relaxed whitespace-pre-wrap break-words ${
                  !isExpandedText && isLongText ? 'line-clamp-3' : ''
                }`}
              >
                {highlightText(noteBody, searchQuery)}
              </p>
              {isLongText && (
                <button
                  type="button"
                  onClick={() => setIsExpandedText((v) => !v)}
                  className="mt-1 text-[11px] font-bold text-[#E5382E] hover:underline cursor-pointer"
                >
                  {isExpandedText ? 'Thu gọn' : 'Xem thêm'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions */}
        {!isEditing && (
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to={targetUrl}
              className={`tactile-btn px-2.5 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5382E] ${
                isReading
                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'bg-[#FDECEB] text-[#E5382E] hover:bg-[#FCD8D5]'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {isReading ? 'article' : 'play_circle'}
              </span>
              <span>{isReading ? 'Mở bài đọc' : `Mở tại mốc ${timeLabel}`}</span>
            </Link>
            <button
              type="button"
              onClick={handleStartEdit}
              data-testid="notebook-edit-btn"
              title="Chỉnh sửa ghi chú"
              aria-label="Chỉnh sửa ghi chú"
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#0E1424] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-base">edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteNote(note)}
              data-testid="notebook-delete-btn"
              title="Xóa ghi chú"
              aria-label="Xóa ghi chú"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-base">delete</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

