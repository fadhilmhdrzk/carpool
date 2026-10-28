import { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X, ArrowRight } from 'lucide-react';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * DateRangePicker
 * Props:
 *   startDate: string (YYYY-MM-DD) | ''
 *   endDate:   string (YYYY-MM-DD) | ''
 *   onChange:  ({ startDate, endDate }) => void
 *   placeholder: string
 *   align: 'left' | 'right'
 */
export default function DateRangePicker({
  startDate = '',
  endDate = '',
  onChange,
  placeholder = 'Filter Rentang Tanggal',
  align = 'left'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoverDay, setHoverDay] = useState(null);
  const containerRef = useRef(null);

  const today = new Date();
  const initDate = startDate ? new Date(startDate + 'T00:00:00') : today;

  const [viewYear, setViewYear] = useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getMonth());

  // Selecting state: first click = startDate, second click = endDate
  const [selecting, setSelecting] = useState(null); // 'start' | 'end' | null

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSelecting(null);
        setHoverDay(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calendar math
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const handlePrevMonth = (e) => {
    e.preventDefault();
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };

  const handleNextMonth = (e) => {
    e.preventDefault();
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };

  const toDateStr = (day) => {
    const m = String(viewMonth + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${viewYear}-${m}-${d}`;
  };

  const handleSelectDay = (day) => {
    const dateStr = toDateStr(day);

    if (!selecting || selecting === 'start') {
      // Start a new range
      onChange({ startDate: dateStr, endDate: '' });
      setSelecting('end');
    } else {
      // selecting === 'end'
      if (dateStr < startDate) {
        // If end is before start, swap
        onChange({ startDate: dateStr, endDate: startDate });
      } else {
        onChange({ startDate, endDate: dateStr });
      }
      setSelecting(null);
      setIsOpen(false);
      setHoverDay(null);
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({ startDate: '', endDate: '' });
    setSelecting(null);
    setHoverDay(null);
  };

  const handleToday = (e) => {
    e.preventDefault();
    const t = new Date();
    const y = t.getFullYear();
    const m = String(t.getMonth() + 1).padStart(2, '0');
    const d = String(t.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    onChange({ startDate: dateStr, endDate: dateStr });
    setViewYear(y);
    setViewMonth(t.getMonth());
    setSelecting(null);
    setIsOpen(false);
    setHoverDay(null);
  };

  // Determine range highlight for a day
  const getDayState = (day) => {
    const dateStr = toDateStr(day);
    const isStart = dateStr === startDate;
    const isEnd = dateStr === endDate;

    // Effective end for hover preview
    const effectiveEnd = selecting === 'end' && hoverDay
      ? toDateStr(hoverDay)
      : endDate;

    const inRange =
      startDate &&
      effectiveEnd &&
      dateStr > (startDate < effectiveEnd ? startDate : effectiveEnd) &&
      dateStr < (startDate < effectiveEnd ? effectiveEnd : startDate);

    const isRangeStart = dateStr === (startDate < effectiveEnd ? startDate : effectiveEnd);
    const isRangeEnd = dateStr === (startDate < effectiveEnd ? effectiveEnd : startDate);

    const isToday =
      day === today.getDate() &&
      viewMonth === today.getMonth() &&
      viewYear === today.getFullYear();

    return { isStart, isEnd, inRange, isRangeStart, isRangeEnd, isToday };
  };

  // Display text
  const formatShort = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const displayText = startDate
    ? endDate && endDate !== startDate
      ? `${formatShort(startDate)} – ${formatShort(endDate)}`
      : formatShort(startDate)
    : placeholder;

  const hasValue = !!(startDate || endDate);

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', display: 'inline-block' }}
    >
      {/* Trigger Button */}
      <div
        onClick={() => { setIsOpen(!isOpen); if (!isOpen) setSelecting('start'); }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.55rem',
          padding: '0.55rem 0.9rem',
          borderRadius: '8px',
          border: `1.5px solid ${hasValue ? '#2563eb' : '#cbd5e1'}`,
          background: hasValue ? '#eff6ff' : '#ffffff',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
          transition: 'all 0.15s ease',
          userSelect: 'none'
        }}
      >
        <CalendarIcon size={16} style={{ color: hasValue ? '#2563eb' : '#64748b', flexShrink: 0 }} />
        <span style={{
          fontSize: '0.835rem',
          fontWeight: hasValue ? 700 : 500,
          color: hasValue ? '#1e40af' : '#64748b'
        }}>
          {displayText}
        </span>
        {hasValue && (
          <div
            onClick={handleClear}
            title="Hapus Filter"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: '16px', height: '16px', borderRadius: '50%',
              background: '#dbeafe', color: '#1e40af', cursor: 'pointer', flexShrink: 0
            }}
          >
            <X size={10} />
          </div>
        )}
      </div>

      {/* Popover */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: align === 'right' ? 'auto' : 0,
            right: align === 'right' ? 0 : 'auto',
            zIndex: 9999,
            background: '#ffffff',
            borderRadius: '14px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.08)',
            border: '1px solid #e2e8f0',
            minWidth: '290px',
            overflow: 'hidden'
          }}
        >
          {/* Range indicator bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 1rem 0',
            fontSize: '0.775rem',
            fontWeight: 600,
            color: '#64748b'
          }}>
            <span style={{
              padding: '3px 8px', borderRadius: '6px',
              background: startDate ? '#dbeafe' : '#f1f5f9',
              color: startDate ? '#1e40af' : '#94a3b8',
              border: selecting === 'start' ? '1.5px solid #2563eb' : '1.5px solid transparent',
              transition: 'all 0.15s'
            }}>
              {startDate ? formatShort(startDate) : 'Dari Tanggal'}
            </span>
            <ArrowRight size={13} style={{ color: '#94a3b8', flexShrink: 0 }} />
            <span style={{
              padding: '3px 8px', borderRadius: '6px',
              background: endDate ? '#dbeafe' : '#f1f5f9',
              color: endDate ? '#1e40af' : '#94a3b8',
              border: selecting === 'end' ? '1.5px solid #2563eb' : '1.5px solid transparent',
              transition: 'all 0.15s'
            }}>
              {endDate ? formatShort(endDate) : 'Sampai Tanggal'}
            </span>
          </div>

          {selecting === 'start' && (
            <p style={{ margin: '4px 1rem 0', fontSize: '0.72rem', color: '#2563eb', fontWeight: 500 }}>
              ✦ Pilih tanggal mulai
            </p>
          )}
          {selecting === 'end' && (
            <p style={{ margin: '4px 1rem 0', fontSize: '0.72rem', color: '#7c3aed', fontWeight: 500 }}>
              ✦ Pilih tanggal akhir
            </p>
          )}

          {/* Calendar Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0.6rem 1rem 0.4rem'
          }}>
            <button
              onClick={handlePrevMonth}
              style={{
                background: 'none', border: '1px solid #e2e8f0', borderRadius: '7px',
                width: '28px', height: '28px', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#475569'
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              onClick={handleNextMonth}
              style={{
                background: 'none', border: '1px solid #e2e8f0', borderRadius: '7px',
                width: '28px', height: '28px', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#475569'
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Day Names */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
            padding: '0 0.75rem', gap: '1px', marginBottom: '2px'
          }}>
            {DAY_NAMES.map((d, i) => (
              <div key={i} style={{
                textAlign: 'center', fontSize: '0.7rem', fontWeight: 700,
                color: '#94a3b8', padding: '4px 0'
              }}>
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
            padding: '0 0.75rem 0.75rem', gap: '2px'
          }}>
            {/* Prev month filler */}
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`prev-${idx}`} style={{
                textAlign: 'center', fontSize: '0.8rem', padding: '6px 0',
                color: '#cbd5e1'
              }}>
                {daysInPrevMonth - firstDayOfMonth + idx + 1}
              </div>
            ))}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const { isRangeStart, isRangeEnd, inRange, isToday } = getDayState(day);

              const isEdge = isRangeStart || isRangeEnd;
              const bgColor = isEdge ? '#2563eb' : inRange ? '#dbeafe' : 'transparent';
              const textColor = isEdge ? '#ffffff' : inRange ? '#1e40af' : isToday ? '#2563eb' : '#0f172a';
              const borderRadius = isRangeStart && isRangeEnd
                ? '8px'
                : isRangeStart
                  ? '8px 0 0 8px'
                  : isRangeEnd
                    ? '0 8px 8px 0'
                    : inRange
                      ? '0'
                      : '8px';

              return (
                <button
                  key={`day-${day}`}
                  onClick={() => handleSelectDay(day)}
                  onMouseEnter={() => selecting === 'end' && setHoverDay(day)}
                  onMouseLeave={() => setHoverDay(null)}
                  style={{
                    background: bgColor,
                    color: textColor,
                    border: isToday && !isEdge ? '1.5px solid #2563eb' : '1.5px solid transparent',
                    borderRadius,
                    padding: '6px 0',
                    fontSize: '0.82rem',
                    fontWeight: isEdge ? 700 : isToday ? 700 : 400,
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.1s ease',
                    position: 'relative'
                  }}
                  onMouseOver={(e) => {
                    if (!isEdge && !inRange) {
                      e.currentTarget.style.background = '#f1f5f9';
                    }
                  }}
                  onMouseOut={(e) => {
                    if (!isEdge && !inRange) {
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{
            display: 'flex', gap: '0.5rem', padding: '0.65rem 0.75rem',
            borderTop: '1px solid #f1f5f9'
          }}>
            <button
              onClick={handleToday}
              style={{
                flex: 1, padding: '0.45rem 0', borderRadius: '7px',
                border: '1px solid #dbeafe', background: '#eff6ff',
                color: '#1e40af', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer'
              }}
            >
              Hari Ini
            </button>
            {hasValue && (
              <button
                onClick={handleClear}
                style={{
                  flex: 1, padding: '0.45rem 0', borderRadius: '7px',
                  border: '1px solid #fecaca', background: '#fef2f2',
                  color: '#dc2626', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer'
                }}
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
