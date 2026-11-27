import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  parseQuestionCsv,
  downloadQuestionCsvTemplate
} from '../../utils/questionCsvParser';
import assessmentService from '../../api/assessment-service';

/**
 * Modal Upload File CSV Tạo Câu Hỏi Trắc Nghiệm Hàng Loạt
 * Tuân thủ bộ quy tắc nghiệp vụ của Assessment Service Backend.
 */
export default function QuestionCsvUploadModal({
  isOpen,
  onClose,
  onImportQuestions,
  currentCourseModules = ['Module 1', 'Module 2', 'Module 3']
}) {
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [fileSizeStr, setFileSizeStr] = useState('');
  const [rawFile, setRawFile] = useState(null);
  const [parseResult, setParseResult] = useState(null);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'valid' | 'invalid'
  const [isProcessing, setIsProcessing] = useState(false);
  const [showRulesGuide, setShowRulesGuide] = useState(false);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setDragActive(false);
      setSelectedFileName('');
      setFileSizeStr('');
      setRawFile(null);
      setParseResult(null);
      setFilterMode('all');
      setIsProcessing(false);
      setShowRulesGuide(false);
    }
  }, [isOpen]);

  // Keyboard accessibility: Escape to close
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const processFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      alert('Vui lòng chọn file có định dạng .csv');
      return;
    }

    setSelectedFileName(file.name);
    setFileSizeStr((file.size / 1024).toFixed(1) + ' KB');
    setRawFile(file);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result || '';
        const result = parseQuestionCsv(text);
        setParseResult(result);
      } catch (err) {
        console.error('Error parsing CSV:', err);
        alert('Không thể đọc file CSV. Vui lòng kiểm tra định dạng encoding UTF-8.');
      } finally {
        setIsProcessing(false);
      }
    };
    reader.onerror = () => {
      setIsProcessing(false);
      alert('Đã xảy ra lỗi khi đọc file từ ổ đĩa.');
    };
    reader.readAsText(file, 'UTF-8');
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = async () => {
    if (!parseResult || parseResult.validQuestions.length === 0) return;
    setIsProcessing(true);
    try {
      let uploadedQuestions = null;
      if (rawFile) {
        const formData = new FormData();
        formData.append('file', rawFile);
        const res = await assessmentService.uploadQuestionsCsv(formData);
        const data = res?.data || res;
        if (Array.isArray(data?.questions)) {
          uploadedQuestions = data.questions;
        }
      }
      onImportQuestions(uploadedQuestions || parseResult.validQuestions);
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Không thể tải lên file CSV câu hỏi lên máy chủ.';
      console.error('[QuestionCsvUploadModal] Backend CSV upload failed:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Lỗi import CSV', msg, 'error');
      } else {
        alert(`Lỗi import CSV: ${msg}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const displayedList = useMemo(() => {
    if (!parseResult) return [];
    if (filterMode === 'valid') return parseResult.validQuestions;
    if (filterMode === 'invalid') return parseResult.invalidQuestions;
    return [...parseResult.validQuestions, ...parseResult.invalidQuestions].sort(
      (a, b) => a.rowNumber - b.rowNumber
    );
  }, [parseResult, filterMode]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-pop-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white rounded-3xl border border-[#EAECF0] shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-[#101828]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAECF0] bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-[#D92D20] shrink-0">
              <span className="material-symbols-outlined text-xl">upload_file</span>
            </div>
            <div>
              <h3 id="csv-modal-title" className="text-base font-bold text-[#101828]">
                Tạo Câu Hỏi Mới Bằng File CSV
              </h3>
              <p className="text-xs text-[#475467] mt-0.5">
                Nhập hàng loạt câu hỏi trắc nghiệm theo đúng bộ quy tắc nghiệp vụ của Assessment Service
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#98A2B3] hover:text-[#101828] hover:bg-slate-100 cursor-pointer transition-colors"
            title="Đóng modal"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Top Actions & Template Download */}
          <div className="bg-slate-50 border border-[#EAECF0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-lg text-[#D92D20]">assignment_late</span>
              <div className="text-xs text-[#344054]">
                <span className="font-bold text-[#101828]">Chưa có file mẫu chuẩn?</span> Tải file mẫu CSV kèm dữ liệu mẫu (1 đáp án, nhiều đáp án, đúng/sai) để điền đúng quy tắc.
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowRulesGuide(!showRulesGuide)}
                className="px-3 py-1.5 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-100 text-xs font-semibold text-[#344054] cursor-pointer transition-colors"
              >
                {showRulesGuide ? 'Ẩn quy tắc' : 'Xem bộ quy tắc'}
              </button>
              <button
                type="button"
                onClick={downloadQuestionCsvTemplate}
                className="px-3 py-1.5 rounded-xl bg-[#D92D20] hover:bg-[#B42318] text-white text-xs font-bold shadow-2xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-sm">download</span>
                <span>Tải File CSV Mẫu</span>
              </button>
            </div>
          </div>

          {/* Backend Rules Accordion / Guide */}
          {showRulesGuide && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 space-y-2 animate-pop-in">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base text-amber-700">verified</span>
                <span>Bộ quy tắc thẩm định câu hỏi của Backend (Assessment Service):</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-amber-900/90 leading-relaxed">
                <li><strong>Nội dung câu hỏi (questionText)</strong>: Bắt buộc, không được để trống.</li>
                <li><strong>Loại câu hỏi (questionType)</strong>: Gồm <code className="bg-amber-100 px-1 rounded">SINGLE_CHOICE</code> (1 đáp án đúng), <code className="bg-amber-100 px-1 rounded">MULTIPLE_CHOICE</code> (nhiều đáp án đúng), hoặc <code className="bg-amber-100 px-1 rounded">TRUE_FALSE</code> (Đúng/Sai).</li>
                <li><strong>Phương án trả lời (answers)</strong>: Tối thiểu 2 phương án có nội dung (Phương Án A, B, C, D). Với câu hỏi Đúng/Sai, nếu để trống hệ thống sẽ tự động gán &quot;Đúng&quot; và &quot;Sai&quot;.</li>
                <li><strong>Đáp án đúng (correct_answer)</strong>: Chỉ định ký tự đại diện cho phương án đúng (ví dụ: <code className="bg-amber-100 px-1 rounded">A</code>, <code className="bg-amber-100 px-1 rounded">B</code>, hoặc <code className="bg-amber-100 px-1 rounded">A;B</code> đối với trắc nghiệm nhiều đáp án).</li>
                <li><strong>Tính nhất quán</strong>: Với loại <code className="bg-amber-100 px-1 rounded">SINGLE_CHOICE</code>, nếu chỉ định nhiều hơn 1 đáp án đúng sẽ bị báo lỗi vi phạm quy tắc.</li>
              </ul>
            </div>
          )}

          {/* Upload Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
              dragActive
                ? 'border-[#D92D20] bg-rose-50/40'
                : selectedFileName
                  ? 'border-emerald-400 bg-emerald-50/30'
                  : 'border-[#EAECF0] hover:border-[#D0D5DD] bg-white hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                selectedFileName ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span className="material-symbols-outlined text-2xl">
                {selectedFileName ? 'check_circle' : 'cloud_upload'}
              </span>
            </div>
            {selectedFileName ? (
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-[#101828] flex items-center justify-center gap-1.5">
                  <span>{selectedFileName}</span>
                  <span className="text-xs text-[#667085] font-normal">({fileSizeStr})</span>
                </div>
                <p className="text-xs text-[#475467]">
                  Nhấp hoặc kéo thả file khác để thay thế
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#101828]">
                  Kéo thả file CSV vào đây hoặc <span className="text-[#D92D20] underline">chọn từ thiết bị</span>
                </p>
                <p className="text-xs text-[#667085]">
                  Hỗ trợ định dạng .csv chuẩn mã hóa UTF-8
                </p>
              </div>
            )}
          </div>

          {/* Processing Indicator */}
          {isProcessing && (
            <div className="py-6 text-center text-xs text-[#475467] flex items-center justify-center gap-2">
              <span className="material-symbols-outlined animate-spin text-lg text-[#D92D20]">sync</span>
              <span>Đang phân tích cú pháp và kiểm định theo bộ quy tắc nghiệp vụ...</span>
            </div>
          )}

          {/* Parse Result Summary & Preview Table */}
          {parseResult && !isProcessing && (
            <div className="space-y-4">
              {/* Summary Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-[#EAECF0] flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#667085]">Tổng số dòng câu hỏi</div>
                    <div className="text-lg font-bold text-[#101828]">{parseResult.totalRows}</div>
                  </div>
                  <span className="material-symbols-outlined text-slate-400 text-2xl">format_list_numbered</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-emerald-800 font-semibold">Hợp lệ (Sẵn sàng tạo)</div>
                    <div className="text-lg font-bold text-emerald-700">{parseResult.validQuestions.length}</div>
                  </div>
                  <span className="material-symbols-outlined text-emerald-600 text-2xl">check_circle</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-rose-800 font-semibold">Vi phạm quy tắc (Lỗi)</div>
                    <div className="text-lg font-bold text-rose-700">{parseResult.invalidQuestions.length}</div>
                  </div>
                  <span className="material-symbols-outlined text-rose-600 text-2xl">error</span>
                </div>
              </div>

              {/* Table Filter Tabs */}
              <div className="flex items-center justify-between border-b border-[#EAECF0] pb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      filterMode === 'all'
                        ? 'bg-[#101828] text-white'
                        : 'text-[#667085] hover:bg-slate-100'
                    }`}
                  >
                    Tất cả ({parseResult.totalRows})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('valid')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      filterMode === 'valid'
                        ? 'bg-emerald-600 text-white'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    Hợp lệ ({parseResult.validQuestions.length})
                  </button>
                  {parseResult.invalidQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('invalid')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        filterMode === 'invalid'
                          ? 'bg-rose-600 text-white'
                          : 'text-rose-700 hover:bg-rose-50'
                      }`}
                    >
                      Bị lỗi ({parseResult.invalidQuestions.length})
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-[#667085]">
                  Hiển thị {displayedList.length} câu hỏi
                </div>
              </div>

              {/* Preview Table */}
              <div className="border border-[#EAECF0] rounded-2xl overflow-hidden max-h-72 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#EAECF0] text-[#667085] font-semibold sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3 w-16">DÒNG</th>
                      <th className="py-2.5 px-3 w-24">MODULE</th>
                      <th className="py-2.5 px-3 w-28">LOẠI</th>
                      <th className="py-2.5 px-3">NỘI DUNG & PHƯƠNG ÁN</th>
                      <th className="py-2.5 px-3 w-20">ĐIỂM</th>
                      <th className="py-2.5 px-3 w-32 text-right">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7]">
                    {displayedList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Không có câu hỏi nào trong danh sách lọc này.
                        </td>
                      </tr>
                    ) : (
                      displayedList.map((item, idx) => (
                        <tr
                          key={item.id || idx}
                          className={item.isValid ? 'hover:bg-slate-50/60' : 'bg-rose-50/30 hover:bg-rose-50/50'}
                        >
                          <td className="py-2.5 px-3 font-mono text-[#667085] whitespace-nowrap">
                            #{item.rowNumber}
                          </td>
                          <td className="py-2.5 px-3 text-[#344054] font-medium whitespace-nowrap">
                            {item.module}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                item.type === 'single'
                                  ? 'bg-blue-50 text-blue-700'
                                  : item.type === 'multiple'
                                    ? 'bg-purple-50 text-purple-700'
                                    : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {item.type === 'single'
                                ? 'Một đáp án'
                                : item.type === 'multiple'
                                  ? 'Nhiều đáp án'
                                  : 'Đúng / Sai'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 space-y-1.5">
                            <div className="font-semibold text-[#101828] leading-tight">
                              {item.content || <span className="italic text-rose-500">(Nội dung rỗng)</span>}
                            </div>
                            {item.options && item.options.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {item.options.map((opt, optIdx) => (
                                  <span
                                    key={optIdx}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border ${
                                      opt.isCorrect
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold'
                                        : 'bg-white text-[#475467] border-[#EAECF0]'
                                    }`}
                                  >
                                    {opt.isCorrect && (
                                      <span className="material-symbols-outlined text-[13px] text-emerald-600">
                                        check_circle
                                      </span>
                                    )}
                                    <span>{opt.text}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                            {item.errors && item.errors.length > 0 && (
                              <div className="text-[11px] text-rose-600 font-semibold space-y-0.5 pt-1">
                                {item.errors.map((err, errIdx) => (
                                  <div key={errIdx} className="flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[13px]">warning</span>
                                    <span>{err}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#344054] whitespace-nowrap">
                            {item.points}đ
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            {item.isValid ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="material-symbols-outlined text-xs">check</span>
                                <span>Hợp lệ</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span className="material-symbols-outlined text-xs">close</span>
                                <span>Lỗi quy tắc</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#EAECF0] bg-slate-50 shrink-0">
          <div className="text-xs text-[#667085]">
            {parseResult && parseResult.validQuestions.length > 0 ? (
              <span>
                Sẵn sàng tạo <strong>{parseResult.validQuestions.length}</strong> câu hỏi vào Ngân hàng đề thi
              </span>
            ) : (
              <span>Vui lòng tải lên file CSV để xem kết quả kiểm định</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-slate-100 text-xs font-bold text-[#344054] cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!parseResult || parseResult.validQuestions.length === 0}
              onClick={handleConfirmImport}
              className={`px-5 py-2 rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                parseResult && parseResult.validQuestions.length > 0
                  ? 'bg-[#D92D20] hover:bg-[#B42318] text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-base">add_task</span>
              <span>
                Xác Nhận Tạo {parseResult?.validQuestions?.length ? `${parseResult.validQuestions.length} ` : ''}Câu Hỏi
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
