import { describe, expect, it } from 'vitest';
import {
  formatDateDMY,
  formatDateTimeDMY,
  formatVnd,
  numberToVietnameseWords,
  parseDMYToIso,
  toLocalIsoDate,
} from '@/lib/format';
import {
  isApiErrorResponse,
  isApiSuccessResponse,
  isBookingStatus,
  isHomestay,
  isUserRole,
} from '@homestay/shared-types';

describe('Currency & Vietnamese Number-to-Words formatting', () => {
  it('formats VND currency with comma separators', () => {
    expect(formatVnd(950000)).toBe('950,000đ');
    expect(formatVnd(1450000)).toBe('1,450,000đ');
  });

  it('converts zero and small numbers accurately', () => {
    expect(numberToVietnameseWords(0)).toBe('Không đồng');
    expect(numberToVietnameseWords(15)).toBe('Mười lăm đồng');
    expect(numberToVietnameseWords(21)).toBe('Hai mươi mốt đồng');
    expect(numberToVietnameseWords(105)).toBe('Một trăm linh năm đồng');
  });

  it('converts millions and billions accurately', () => {
    expect(numberToVietnameseWords(1_005_000)).toBe(
      'Một triệu không trăm linh năm nghìn đồng'
    );
    expect(numberToVietnameseWords(1_500_000)).toBe(
      'Một triệu năm trăm nghìn đồng'
    );
    expect(numberToVietnameseWords(1_000_000_000)).toBe('Một tỷ đồng');
  });

  it('converts trillions (nghìn tỷ) without duplicate "tỷ"', () => {
    expect(numberToVietnameseWords(1_000_000_000_000)).toBe(
      'Một nghìn tỷ đồng'
    );
    expect(numberToVietnameseWords(1_002_000_000_000)).toBe(
      'Một nghìn không trăm linh hai tỷ đồng'
    );
  });
});

describe('Date dd/mm/yyyy helpers', () => {
  it('formats YYYY-MM-DD strictly as dd/mm/yyyy', () => {
    expect(formatDateDMY('2026-12-07')).toBe('07/12/2026');
    expect(formatDateDMY('2027-02-09')).toBe('09/02/2027');
    expect(formatDateDMY('')).toBe('');
  });

  it('formats timestamps with HH:mm dd/mm/yyyy', () => {
    const sample = new Date(2026, 11, 7, 8, 5, 0);
    expect(formatDateTimeDMY(sample)).toBe('08:05 07/12/2026');
  });

  it('parses valid dd/mm/yyyy to ISO and rejects invalid calendar dates', () => {
    expect(parseDMYToIso('09/12/2026')).toBe('2026-12-09');
    expect(parseDMYToIso('31/02/2026')).toBeNull();
    expect(parseDMYToIso('99/99/2026')).toBeNull();
    expect(parseDMYToIso('invalid')).toBeNull();
  });

  it('formats local calendar dates without UTC timezone shift', () => {
    const earlyMorning = new Date(2026, 11, 10, 0, 30, 0);
    expect(toLocalIsoDate(earlyMorning)).toBe('2026-12-10');
  });
});

describe('Shared TypeScript Type Guards', () => {
  it('identifies ApiErrorResponse and ApiSuccessResponse accurately', () => {
    expect(
      isApiErrorResponse({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập' },
      })
    ).toBe(true);
    expect(isApiErrorResponse({ success: true, data: {} })).toBe(false);
    expect(isApiSuccessResponse({ success: true, data: { id: 1 } })).toBe(true);
    expect(isApiSuccessResponse(null)).toBe(false);
  });

  it('validates UserRole, BookingStatus, and Homestay shapes at runtime', () => {
    expect(isUserRole('ADMIN')).toBe(true);
    expect(isUserRole('SUPERUSER')).toBe(false);
    expect(isBookingStatus('CONFIRMED')).toBe(true);
    expect(isBookingStatus('UNKNOWN')).toBe(false);
    expect(
      isHomestay({
        id: 'hst_1',
        title: 'Test Stay',
        city: 'Đà Lạt',
        pricePerNight: 800000,
      })
    ).toBe(true);
    expect(isHomestay({ id: 123 })).toBe(false);
  });
});
