'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatDateDMY, parseDMYToIso } from '@/lib/format';

interface DateInputDMYProps {
  id?: string;
  value: string; // ISO YYYY-MM-DD or ''
  min?: string; // ISO YYYY-MM-DD
  required?: boolean;
  ariaLabel?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
  onChange: (isoDate: string) => void;
}

function autoFormatDMYTyping(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DateInputDMY({
  id,
  value,
  min,
  required,
  ariaLabel,
  placeholder = 'dd/mm/yyyy',
  compact = false,
  className = '',
  onChange,
}: DateInputDMYProps) {
  const [text, setText] = useState(() => formatDateDMY(value));
  const nativeRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setText(formatDateDMY(value));
  }, [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = autoFormatDMYTyping(e.target.value);
    setText(formatted);

    if (formatted === '') {
      onChange('');
      return;
    }

    const iso = parseDMYToIso(formatted);
    if (iso && (!min || iso >= min)) {
      onChange(iso);
    }
  };

  const handleBlur = () => {
    if (!text.trim()) {
      onChange('');
      return;
    }
    const iso = parseDMYToIso(text);
    if (iso && (!min || iso >= min)) {
      onChange(iso);
      setText(formatDateDMY(iso));
    } else {
      // Revert to last valid value
      setText(formatDateDMY(value));
    }
  };

  const openNativePicker = () => {
    const el = nativeRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // fallback below
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        required={required}
        aria-label={ariaLabel}
        placeholder={placeholder}
        maxLength={10}
        value={text}
        onChange={handleTextChange}
        onBlur={handleBlur}
        className={
          compact
            ? 'w-full bg-transparent pr-5 text-xs font-semibold text-stone-800 outline-none placeholder:text-stone-400'
            : 'w-full rounded-xl border border-stone-200 bg-[#faf8f5] py-2.5 pl-3 pr-9 text-sm font-medium text-stone-900 outline-none focus:border-[#1f4d3a] focus:bg-white placeholder:text-stone-400'
        }
      />

      <button
        type="button"
        aria-label="Mở lịch chọn ngày"
        onClick={openNativePicker}
        className={
          compact
            ? 'absolute right-0 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#1f4d3a] cursor-pointer'
            : 'absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#1f4d3a] cursor-pointer'
        }
      >
        <CalendarDays className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </button>

      {/* Hidden native picker for smooth calendar selection */}
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        min={min}
        onChange={(e) => {
          onChange(e.target.value);
          setText(formatDateDMY(e.target.value));
        }}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  );
}
