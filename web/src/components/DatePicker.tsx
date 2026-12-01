import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { calendarDates, dateText, firstOfMonth, monthOffset, todayVN, weekdays } from '../lib/format';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
}

const MONTHS_VN = Array.from({ length: 12 }, (_, i) => `Tháng ${i + 1}`);

export function DatePicker({
  value,
  onChange,
  placeholder = 'Chọn ngày',
  required = false,
  className = '',
  min,
  max,
  disabled = false,
}: DatePickerProps) {
  const today = todayVN();
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => firstOfMonth(value || today));
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 300 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setViewMonth(firstOfMonth(value || today));
    }
  }, [open, value, today]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = Math.min(316, window.innerWidth - 20);
    const popHeight = 352;
    let left = rect.left;
    if (left + popWidth > window.innerWidth - 10) {
      left = Math.max(10, window.innerWidth - popWidth - 10);
    }
    let top = rect.bottom + 6;
    if (top + popHeight > window.innerHeight - 10 && rect.top - popHeight - 6 > 10) {
      top = rect.top - popHeight - 6;
    } else if (top + popHeight > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - popHeight - 10);
    }
    setPos({ top, left, width: popWidth });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const currentYear = Number(viewMonth.slice(0, 4));
  const currentMonthIdx = Number(viewMonth.slice(5, 7)) - 1;
  const baseYear = Number(today.slice(0, 4));
  const minYear = Math.min(baseYear - 10, currentYear - 2);
  const maxYear = Math.max(baseYear + 10, currentYear + 2);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const days = calendarDates(viewMonth);

  const isDisabledDay = (day: string) => {
    if (min && day < min) return true;
    if (max && day > max) return true;
    return false;
  };

  const selectDay = (day: string) => {
    if (isDisabledDay(day)) return;
    onChange(day);
    setOpen(false);
  };

  const setMonthYear = (year: number, monthIndex: number) => {
    const mm = String(monthIndex + 1).padStart(2, '0');
    setViewMonth(`${year}-${mm}-01`);
  };

  return (
    <div className="vn-date-wrap">
      {required && (
        <input
          className="vn-date-hidden"
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          onInvalid={(e) => {
            (e.target as HTMLInputElement).setCustomValidity('Vui lòng chọn ngày.');
          }}
          onInput={(e) => {
            (e.target as HTMLInputElement).setCustomValidity('');
          }}
        />
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        className={`vn-date-trigger ${value ? '' : 'is-empty'} ${className}`.trim()}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span>{value ? dateText(value) : placeholder}</span>
        <Calendar size={16} className="vn-date-icon" />
      </button>

      {open &&
        createPortal(
          <div
            ref={popRef}
            className="vn-date-popover"
            role="dialog"
            aria-label="Chọn ngày"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
          >
            <div className="vn-date-head">
              <button
                type="button"
                className="vn-date-nav"
                aria-label="Tháng trước"
                onClick={() => setViewMonth((m) => monthOffset(m, -1))}
              >
                <ChevronLeft size={17} />
              </button>
              <div className="vn-date-selects">
                <select
                  aria-label="Chọn tháng"
                  value={currentMonthIdx}
                  onChange={(e) => setMonthYear(currentYear, Number(e.target.value))}
                >
                  {MONTHS_VN.map((label, idx) => (
                    <option key={label} value={idx}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Chọn năm"
                  value={currentYear}
                  onChange={(e) => setMonthYear(Number(e.target.value), currentMonthIdx)}
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="vn-date-nav"
                aria-label="Tháng sau"
                onClick={() => setViewMonth((m) => monthOffset(m, 1))}
              >
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="vn-date-weekdays">
              {weekdays.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="vn-date-grid">
              {days.map((day) => {
                const outside = day.slice(0, 7) !== viewMonth.slice(0, 7);
                const selected = day === value;
                const isToday = day === today;
                const dayDisabled = isDisabledDay(day);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={dayDisabled}
                    className={`vn-date-cell ${outside ? 'outside' : ''} ${selected ? 'selected' : ''} ${isToday ? 'today' : ''}`.trim()}
                    onClick={() => selectDay(day)}
                  >
                    {Number(day.slice(8))}
                  </button>
                );
              })}
            </div>

            <div className="vn-date-foot">
              <button
                type="button"
                className="vn-date-action primary"
                disabled={isDisabledDay(today)}
                onClick={() => selectDay(today)}
              >
                Hôm nay
              </button>
              <div className="vn-date-foot-right">
                {!required && value && (
                  <button
                    type="button"
                    className="vn-date-action"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                  >
                    Xóa
                  </button>
                )}
                <button type="button" className="vn-date-action" onClick={() => setOpen(false)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
