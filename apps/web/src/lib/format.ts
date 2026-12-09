import {
  AmenityKey,
  BookingStatus,
  HomestayCategory,
  PaymentMethod,
  PaymentStatus,
} from '@homestay/shared-types';

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('en-US')}đ`;
}

const VI_DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
];

function readThreeDigits(num: number, fullHundred: boolean): string {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const ones = num % 10;
  const parts: string[] = [];

  if (hundreds > 0 || fullHundred) {
    parts.push(`${VI_DIGITS[hundreds]} trăm`);
  }

  if (tens === 0 && ones > 0 && (hundreds > 0 || fullHundred)) {
    parts.push('linh');
  } else if (tens === 1) {
    parts.push('mười');
  } else if (tens > 1) {
    parts.push(`${VI_DIGITS[tens]} mươi`);
  }

  if (ones > 0) {
    if (ones === 1 && tens > 1) {
      parts.push('mốt');
    } else if (ones === 5 && tens >= 1) {
      parts.push('lăm');
    } else {
      parts.push(VI_DIGITS[ones]);
    }
  }

  return parts.join(' ');
}

function readUnderBillion(num: number, hasHigherGroup: boolean): string {
  if (num === 0) return '';
  const millions = Math.floor(num / 1_000_000);
  const thousands = Math.floor((num % 1_000_000) / 1_000);
  const units = num % 1_000;
  const parts: string[] = [];

  if (millions > 0) {
    parts.push(`${readThreeDigits(millions, hasHigherGroup)} triệu`);
  }

  if (thousands > 0) {
    const needFull = hasHigherGroup || millions > 0;
    parts.push(`${readThreeDigits(thousands, needFull)} nghìn`);
  }

  if (units > 0) {
    const needFull = hasHigherGroup || millions > 0 || thousands > 0;
    parts.push(readThreeDigits(units, needFull));
  }

  return parts.join(' ');
}

/**
 * Chuyển số tiền (hỗ trợ chuẩn đến hàng trăm nghìn tỷ, 15 chữ số) sang dạng chữ tiếng Việt.
 */
export function numberToVietnameseWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Không đồng';
  }

  const whole = Math.floor(amount);
  const str = String(whole);

  // Split into 9-digit chunks from the right (each chunk = 1 "tỷ" cycle)
  const billionChunks: number[] = [];
  for (let end = str.length; end > 0; end -= 9) {
    const start = Math.max(0, end - 9);
    billionChunks.unshift(Number(str.slice(start, end)));
  }

  const parts: string[] = [];
  const totalChunks = billionChunks.length;

  for (let i = 0; i < totalChunks; i++) {
    const chunkVal = billionChunks[i];
    if (chunkVal === 0) continue;

    const hasHigher = parts.length > 0;
    const text = readUnderBillion(chunkVal, hasHigher);
    const billionPower = totalChunks - 1 - i;

    if (billionPower > 0) {
      const tySuffix = Array(billionPower).fill('tỷ').join(' ');
      parts.push(`${text} ${tySuffix}`);
    } else {
      parts.push(text);
    }
  }

  const sentence = `${parts.join(' ').trim()} đồng`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export const CATEGORY_LABELS: Record<HomestayCategory, string> = {
  villa: 'Biệt thự (Villa)',
  cabin: 'Nhà gỗ (Cabin)',
  bungalow: 'Bungalow',
  apartment: 'Căn hộ',
  farmstay: 'Farmstay',
  house: 'Nhà nguyên căn',
};

export const AMENITY_LABELS: Record<AmenityKey, string> = {
  wifi: 'Wi-Fi tốc độ cao',
  pool: 'Hồ bơi',
  kitchen: 'Bếp riêng',
  ac: 'Điều hòa',
  parking: 'Bãi đỗ xe',
  bbq: 'Tiệc nướng BBQ',
  mountain_view: 'View núi / rừng',
  sea_view: 'View biển',
  pet_friendly: 'Thân thiện thú cưng',
  workspace: 'Góc làm việc',
};

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Chờ chủ nhà xác nhận',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-red-100 text-red-700 border-red-200',
  },
  COMPLETED: {
    label: 'Đã hoàn thành',
    className: 'bg-stone-100 text-stone-700 border-stone-200',
  },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  VIETQR: 'VietQR / Chuyển khoản',
  MOMO: 'Ví MoMo',
  VNPAY: 'VNPay',
  CASH_ON_ARRIVAL: 'Tiền mặt khi nhận phòng',
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  UNPAID: {
    label: 'Chưa thanh toán',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  PENDING: {
    label: 'Đang chờ thanh toán',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  PAID: {
    label: 'Đã thanh toán',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  PAY_AT_PROPERTY: {
    label: 'Thanh toán khi nhận phòng',
    className: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  FAILED: {
    label: 'Thanh toán thất bại',
    className: 'bg-red-100 text-red-700 border-red-200',
  },
  REFUNDED: {
    label: 'Đã hoàn tiền',
    className: 'bg-stone-100 text-stone-700 border-stone-200',
  },
  EXPIRED: {
    label: 'Hết hạn giữ chỗ',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

/**
 * Format a Date object into local calendar ISO date "YYYY-MM-DD"
 * (avoids UTC off-by-one shift between 00:00 and 06:59 Vietnam time).
 */
export function toLocalIsoDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getDefaultDates(): { checkIn: string; checkOut: string } {
  const now = new Date();
  const inDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  const outDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4);
  return {
    checkIn: toLocalIsoDate(inDate),
    checkOut: toLocalIsoDate(outDate),
  };
}

/**
 * Format ISO date ("YYYY-MM-DD" or ISO timestamp) or Date strictly as "dd/mm/yyyy".
 */
export function formatDateDMY(input?: string | Date | null): string {
  if (!input) return '';
  if (typeof input === 'string') {
    const isoDateOnly = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoDateOnly) {
      return `${isoDateOnly[3]}/${isoDateOnly[2]}/${isoDateOnly[1]}`;
    }
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return typeof input === 'string' ? input : '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Format timestamp strictly as "HH:mm dd/mm/yyyy".
 */
export function formatDateTimeDMY(input?: string | Date | null): string {
  if (!input) return '';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min} ${formatDateDMY(d)}`;
}

/**
 * Parse "dd/mm/yyyy" string into valid ISO "YYYY-MM-DD" or return null if invalid.
 */
export function parseDMYToIso(dmy: string): string | null {
  const match = dmy.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}
