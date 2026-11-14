import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDaysPlainDateIso,
  addMonthsYearMonth,
  formatPlainDateDisplay,
  formatPlainDateIso,
  getCalendarMonthMeta,
  getTodayPlainDateIso,
  parseIsoPlainDate,
} from '../../utils/auditFormatters';

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/**
 * Bộ chọn khoảng ngày dạng một lịch duy nhất (chọn 2 lần):
 * - Lần click 1: chọn ngày bắt đầu (hiển thị xem trước khi di chuột).
 * - Lần click 2: chọn ngày kết thúc, tự chuẩn hóa [từ, đến], đóng lịch và lọc ngay.
 */
export default function DateRangePicker({
  id = 'auditDateRange',
  fromDate = '',
  toDate = '',
  onChange,
  placeholder = 'Chọn khoảng ngày',
  className = '',
}) {
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const todayIso = useMemo(() => getTodayPlainDateIso(), []);
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [draftStart, setDraftStart] = useState('');
  const [hoverDate, setHoverDate] = useState('');
  const [viewYearMonth, setViewYearMonth] = useState(() => {
    const initial =
      parseIsoPlainDate(fromDate) || parseIsoPlainDate(toDate) || parseIsoPlainDate(todayIso);
    return { year: initial.year, month: initial.month };
  });

  // Đồng bộ reset khi bộ lọc bên ngoài bị xóa trắng
  useEffect(() => {
    if (!fromDate && !toDate) {
      setDraftStart('');
      setHoverDate('');
    }
  }, [fromDate, toDate]);

  // Light dismiss khi nhấn ra ngoài hoặc Escape (khôi phục focus về nút mở)
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDraftStart('');
        setHoverDate('');
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDraftStart('');
        setHoverDate('');
        setOpen(false);
        queueMicrotask(() => triggerRef.current?.focus());
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const monthMeta = useMemo(
    () => getCalendarMonthMeta(viewYearMonth.year, viewYearMonth.month),
    [viewYearMonth.year, viewYearMonth.month]
  );

  const dayCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < monthMeta.startOffsetMonFirst; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= monthMeta.daysInMonth; day += 1) {
      const iso = formatPlainDateIso(viewYearMonth.year, viewYearMonth.month, day);
      cells.push({ day, iso });
    }
    return cells;
  }, [monthMeta.daysInMonth, monthMeta.startOffsetMonFirst, viewYearMonth.month, viewYearMonth.year]);

  // Tính khoảng hiển thị trên lưới lịch (ưu tiên bản nháp đang click lần 1 -> di chuột)
  const [activeStart, activeEnd] = useMemo(() => {
    if (draftStart) {
      const previewEnd = hoverDate || draftStart;
      return previewEnd < draftStart ? [previewEnd, draftStart] : [draftStart, previewEnd];
    }
    if (fromDate && toDate) {
      return fromDate <= toDate ? [fromDate, toDate] : [toDate, fromDate];
    }
    return [fromDate || '', toDate || ''];
  }, [draftStart, hoverDate, fromDate, toDate]);

  const closeAndRestoreFocus = () => {
    setDraftStart('');
    setHoverDate('');
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  };

  const handleToggle = () => {
    if (open) {
      setDraftStart('');
      setHoverDate('');
      setOpen(false);
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setAlignRight(rect.left + 320 > window.innerWidth - 16 && rect.right - 320 >= 16);
    }
    const anchor =
      parseIsoPlainDate(fromDate) || parseIsoPlainDate(toDate) || parseIsoPlainDate(todayIso);
    if (anchor) {
      setViewYearMonth({ year: anchor.year, month: anchor.month });
    }
    setDraftStart('');
    setHoverDate('');
    setOpen(true);
  };

  const handleDayClick = (dayIso) => {
    if (!draftStart) {
      // Lần click 1: giữ lịch mở, ghi nhận ngày bắt đầu
      setDraftStart(dayIso);
      setHoverDate(dayIso);
      return;
    }
    // Lần click 2: chốt khoảng [start, end], đóng lịch và cập nhật danh sách
    const [start, end] = dayIso < draftStart ? [dayIso, draftStart] : [draftStart, dayIso];
    onChange?.(start, end);
    closeAndRestoreFocus();
  };

  const handleClear = () => {
    onChange?.('', '');
    closeAndRestoreFocus();
  };

  const handlePresetRange = (startIso, endIso) => {
    onChange?.(startIso, endIso);
    closeAndRestoreFocus();
  };

  const handleStepMonth = (delta) => {
    setViewYearMonth((prev) => addMonthsYearMonth(prev.year, prev.month, delta));
  };

  const triggerLabel = useMemo(() => {
    if (draftStart) {
      return `Từ ${formatPlainDateDisplay(draftStart)} → Chọn kết thúc...`;
    }
    if (fromDate && toDate) {
      const startDisp = formatPlainDateDisplay(fromDate);
      const endDisp = formatPlainDateDisplay(toDate);
      return fromDate === toDate ? startDisp : `${startDisp} → ${endDisp}`;
    }
    if (fromDate) return `Từ ${formatPlainDateDisplay(fromDate)}`;
    if (toDate) return `Đến ${formatPlainDateDisplay(toDate)}`;
    return placeholder;
  }, [draftStart, fromDate, toDate, placeholder]);

  const hasValue = Boolean(fromDate || toDate || draftStart);

  return (
    <div ref={containerRef} className={`relative flex items-center shrink-0 w-full md:w-52 ${className}`}>
      <div
        className={`w-full flex items-center h-11 rounded-xl border bg-white shadow-2xs transition-colors ${
          open || draftStart
            ? 'border-[#D92D20]'
            : 'border-[#EAECF0] hover:border-[#D0D5DD]'
        }`}
      >
        <button
          ref={triggerRef}
          type="button"
          id={id}
          onClick={handleToggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Chọn khoảng ngày lọc nhật ký kiểm toán"
          title="Nhấp 2 lần trên lịch: lần 1 chọn ngày bắt đầu, lần 2 chọn ngày kết thúc"
          className="flex items-center justify-between w-full h-full pl-3.5 pr-2.5 text-sm font-normal text-[#101828] cursor-pointer focus:outline-none rounded-xl"
        >
          <div className="flex items-center gap-2.5 min-w-0 pr-1">
            <span
              className={`material-symbols-outlined text-lg shrink-0 ${
                hasValue ? 'text-[#D92D20]' : 'text-[#667085]'
              }`}
            >
              calendar_month
            </span>
            <span
              className={`truncate text-sm ${
                draftStart
                  ? 'text-[#D92D20] font-semibold'
                  : hasValue
                    ? 'text-[#101828] font-medium'
                    : 'text-[#344054]'
              }`}
            >
              {triggerLabel}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0 ml-1">
            {hasValue && (
              <span
                role="button"
                tabIndex={0}
                id={`${id}Clear`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    handleClear();
                  }
                }}
                aria-label="Xóa khoảng ngày"
                title="Xóa khoảng ngày"
                className="w-5 h-5 rounded-md inline-flex items-center justify-center text-[#667085] hover:text-[#D92D20] hover:bg-rose-50 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
              </span>
            )}
            <span className="material-symbols-outlined text-lg text-[#667085]">
              expand_more
            </span>
          </div>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Lịch chọn khoảng ngày"
          className={`absolute ${alignRight ? 'right-0' : 'left-0'} top-full mt-2 z-50 w-[312px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#ECECF1] shadow-xl p-3.5`}
        >
          {/* Hướng dẫn trạng thái 2 lần click */}
          <div
            className={`mb-3 px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 ${
              draftStart
                ? 'bg-[#FFF5F4] text-[#B42318] border border-[#FECDC9]'
                : 'bg-[#F8F9FA] text-[#49454F] border border-[#ECECF1]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px] shrink-0">
              {draftStart ? 'event_available' : 'touch_app'}
            </span>
            <span>
              {draftStart
                ? `Lần 2/2: Chọn ngày kết thúc (đã chọn ${formatPlainDateDisplay(draftStart)})`
                : 'Lần 1/2: Nhấp chọn ngày bắt đầu'}
            </span>
          </div>

          {/* Điều hướng tháng */}
          <div className="flex items-center justify-between mb-2.5 px-1">
            <button
              type="button"
              onClick={() => handleStepMonth(-1)}
              aria-label="Tháng trước"
              className="w-8 h-8 rounded-lg border border-[#ECECF1] hover:bg-[#F5F5F8] flex items-center justify-center text-[#17171C] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <div className="text-sm font-bold text-[#17171C]">
              Tháng {String(viewYearMonth.month).padStart(2, '0')} / {viewYearMonth.year}
            </div>
            <button
              type="button"
              onClick={() => handleStepMonth(1)}
              aria-label="Tháng sau"
              className="w-8 h-8 rounded-lg border border-[#ECECF1] hover:bg-[#F5F5F8] flex items-center justify-center text-[#17171C] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>

          {/* Tiêu đề thứ trong tuần */}
          <div className="grid grid-cols-7 mb-1 text-center">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className="py-1 text-[11px] font-bold text-[#6E6E7A] uppercase tracking-wider"
              >
                {label}
              </div>
            ))}
          </div>

          {/* Lưới ngày của tháng */}
          <div className="grid grid-cols-7 gap-y-1">
            {dayCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} aria-hidden="true" className="h-9" />;
              }
              const { day, iso } = cell;
              const hasBoth = Boolean(activeStart && activeEnd);
              const isStart = Boolean(activeStart && iso === activeStart);
              const isEnd = Boolean(activeEnd && iso === activeEnd);
              const isInRange = Boolean(hasBoth && iso > activeStart && iso < activeEnd);
              const isEndpoint = isStart || isEnd;
              const isSingleDay = isStart && isEnd;
              const isToday = iso === todayIso;

              // Nền dải nối liên tục giữa ngày bắt đầu và ngày kết thúc
              let bandClass = '';
              if (hasBoth && !isSingleDay) {
                if (isInRange) bandClass = 'bg-[#FFF0EE]';
                else if (isStart) bandClass = 'bg-[#FFF0EE] rounded-l-lg';
                else if (isEnd) bandClass = 'bg-[#FFF0EE] rounded-r-lg';
              }

              let btnClass = 'text-[#17171C] hover:bg-[#F5F5F8] rounded-lg';
              if (isEndpoint) {
                btnClass = 'bg-[#E5382E] text-white font-bold rounded-lg shadow-2xs';
              } else if (isInRange) {
                btnClass = 'text-[#9E241E] font-semibold hover:bg-[#FFE0DC] rounded-lg';
              } else if (isToday) {
                btnClass =
                  'border border-[#E5382E]/50 text-[#E5382E] font-bold hover:bg-[#FFF5F4] rounded-lg';
              }

              return (
                <div
                  key={iso}
                  className={`h-9 flex items-center justify-center ${bandClass}`}
                >
                  <button
                    type="button"
                    onClick={() => handleDayClick(iso)}
                    onMouseEnter={() => {
                      if (draftStart) setHoverDate(iso);
                    }}
                    onFocus={() => {
                      if (draftStart) setHoverDate(iso);
                    }}
                    aria-label={formatPlainDateDisplay(iso)}
                    aria-pressed={isEndpoint}
                    className={`w-full h-9 text-xs transition-colors cursor-pointer flex items-center justify-center ${btnClass}`}
                  >
                    {day}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Tác vụ nhanh & xóa */}
          <div className="mt-3 pt-2.5 border-t border-[#ECECF1] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePresetRange(todayIso, todayIso)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#17171C] bg-[#F5F5F8] hover:bg-[#EAEAEF] cursor-pointer"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => handlePresetRange(addDaysPlainDateIso(todayIso, -6), todayIso)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#17171C] bg-[#F5F5F8] hover:bg-[#EAEAEF] cursor-pointer"
              >
                7 ngày qua
              </button>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#6E6E7A] hover:text-[#E5382E] hover:bg-[#FFF5F4] cursor-pointer"
            >
              Xóa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
