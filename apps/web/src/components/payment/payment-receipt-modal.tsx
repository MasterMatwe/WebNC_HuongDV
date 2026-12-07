'use client';

import { Banknote, CheckCircle2, Printer, RotateCcw, X } from 'lucide-react';
import { Booking, PaymentTransaction } from '@homestay/shared-types';
import { AnStayLogo } from '@/components/ui/brand-logo';
import {
  formatDateDMY,
  formatDateTimeDMY,
  formatVnd,
  numberToVietnameseWords,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '@/lib/format';

interface PaymentReceiptModalProps {
  open: boolean;
  onClose: () => void;
  booking: Booking;
  payment: PaymentTransaction | null;
}

export function PaymentReceiptModal({
  open,
  onClose,
  booking,
  payment,
}: PaymentReceiptModalProps) {
  if (!open) return null;

  const statusKey = payment?.status || booking.paymentStatus || 'UNPAID';
  const statusMeta = PAYMENT_STATUS_META[statusKey];
  const methodKey = payment?.method || booking.paymentMethod;

  const isRefunded = statusKey === 'REFUNDED';
  const isPayAtProperty = statusKey === 'PAY_AT_PROPERTY';

  return (
    <div
      className="anstay-receipt-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs dark:bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label="Biên lai thanh toán"
    >
      {/* Dual-palette receipt card:
          - Light mode: warm ivory paper (#fffdf9) + pine green header (#1f4d3a) + sand info block (#f6f1e7)
          - Dark mode: deep emerald-charcoal (#131917) + midnight forest header (#0d261d) + elevated slate-pine panel (#1b2420)
          - Print mode: crisp pure black/dark-ink typography on white paper (see @media print in globals.css) */}
      <div className="anstay-printable-receipt max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#dfd5c3] bg-[#fffdf9] shadow-2xl dark:border-[#2a3b34] dark:bg-[#131917] dark:shadow-black/70">
        {/* Branded header banner */}
        <div className="anstay-receipt-header flex items-start justify-between gap-4 bg-gradient-to-r from-[#1f4d3a] to-[#2a624b] px-6 py-5 text-white dark:from-[#0f2920] dark:to-[#183d2f]">
          <div>
            <AnStayLogo size="sm" showWordmark showTagline inverted />
            <p className="anstay-receipt-subtitle mt-2 text-[11px] font-medium tracking-wide text-emerald-100/85 uppercase">
              Chứng từ thanh toán điện tử
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biên lai"
            className="rounded-full bg-white/10 p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer print:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Status badge header */}
          <div className="text-center">
            <div
              className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                isRefunded
                  ? 'bg-[#ece6da] text-[#57534e] dark:bg-[#272f2c] dark:text-[#cbd5cf]'
                  : isPayAtProperty
                    ? 'bg-[#e0effc] text-[#1d4ed8] dark:bg-[#172b45] dark:text-[#7dd3fc]'
                    : 'bg-[#e3f5ec] text-[#166534] dark:bg-[#143527] dark:text-[#6ee7b7]'
              }`}
            >
              {isRefunded ? (
                <RotateCcw className="h-6 w-6" />
              ) : isPayAtProperty ? (
                <Banknote className="h-6 w-6" />
              ) : (
                <CheckCircle2 className="h-6 w-6" />
              )}
            </div>
            <h2 className="mt-2.5 text-lg font-extrabold text-[#1c1917] dark:text-[#f2f6f4]">
              Biên lai thanh toán
            </h2>
            <span
              className={`mt-2 inline-flex rounded-full border px-3 py-0.5 text-xs font-bold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
          </div>

          {/* Transaction & booking metadata panel */}
          <div className="anstay-receipt-panel mt-5 space-y-2.5 rounded-2xl border border-[#e6dcc9] bg-[#f6f1e7] p-4 text-xs dark:border-[#2a3b34] dark:bg-[#1b2420]">
            <div className="flex justify-between gap-3">
              <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                Mã đặt phòng
              </span>
              <span className="font-mono font-bold text-[#1c1917] dark:text-[#f2f6f4]">
                {booking.bookingCode}
              </span>
            </div>
            {payment?.transactionCode && (
              <div className="flex justify-between gap-3">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  Mã giao dịch
                </span>
                <span className="font-mono font-bold text-[#1f4d3a] dark:text-[#6ee7b7]">
                  {payment.transactionCode}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#6b6359] dark:text-[#9eb3aa]">Homestay</span>
              <span className="text-right font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                {booking.homestayTitle} ({booking.homestayCity})
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                Khách lưu trú
              </span>
              <span className="font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                {booking.guestName} ({booking.guests} khách)
              </span>
            </div>
            {booking.guestPhone && (
              <div className="flex justify-between gap-3">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  SĐT liên hệ
                </span>
                <span className="font-mono font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                  {booking.guestPhone}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                Thời gian lưu trú
              </span>
              <span className="text-right font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                {formatDateDMY(booking.checkIn)}
                {booking.checkInTime ? ` (${booking.checkInTime})` : ''} →{' '}
                {formatDateDMY(booking.checkOut)} ({booking.pricing.nights} đêm)
              </span>
            </div>
            {methodKey && (
              <div className="flex justify-between gap-3">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  Phương thức
                </span>
                <span className="font-semibold text-[#b8522d] dark:text-[#f4b98a]">
                  {PAYMENT_METHOD_LABELS[methodKey]}
                </span>
              </div>
            )}
            {(payment?.paidAt || booking.paidAt) && (
              <div className="flex justify-between gap-3">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  Thời điểm thanh toán
                </span>
                <span className="font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                  {formatDateTimeDMY(payment?.paidAt || booking.paidAt)}
                </span>
              </div>
            )}
            {payment?.refundCode && (
              <div className="flex justify-between gap-3 border-t border-dashed border-[#d8ccb8] pt-2.5 dark:border-[#30433b]">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  Mã hoàn tiền
                </span>
                <span className="font-mono font-bold text-[#b8522d] dark:text-[#f4b98a]">
                  {payment.refundCode}
                </span>
              </div>
            )}
            {payment?.refundedAt && (
              <div className="flex justify-between gap-3">
                <span className="text-[#6b6359] dark:text-[#9eb3aa]">
                  Thời điểm hoàn tiền
                </span>
                <span className="font-semibold text-[#1c1917] dark:text-[#f2f6f4]">
                  {formatDateTimeDMY(payment.refundedAt)}
                </span>
              </div>
            )}
          </div>

          {/* Dashed tear-line divider + itemized breakdown */}
          <div className="mt-5 space-y-2 border-t border-dashed border-[#d8ccb8] pt-4 text-xs dark:border-[#2f423a]">
            <div className="flex justify-between text-[#57534e] dark:text-[#b4c4bd]">
              <span>
                {formatVnd(booking.pricing.pricePerNight)} ×{' '}
                {booking.pricing.nights} đêm
              </span>
              <span className="font-semibold text-[#1c1917] dark:text-[#eef3f1]">
                {formatVnd(booking.pricing.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#57534e] dark:text-[#b4c4bd]">
              <span>Phí dọn dẹp</span>
              <span className="font-semibold text-[#1c1917] dark:text-[#eef3f1]">
                {formatVnd(booking.pricing.cleaningFee)}
              </span>
            </div>
            <div className="flex justify-between text-[#57534e] dark:text-[#b4c4bd]">
              <span>Phí dịch vụ AnStay (8%)</span>
              <span className="font-semibold text-[#1c1917] dark:text-[#eef3f1]">
                {formatVnd(booking.pricing.serviceFee)}
              </span>
            </div>

            {/* Highlighted total strip — distinct light pine vs dark emerald glow */}
            <div className="anstay-receipt-total mt-3 rounded-2xl border border-[#c7e0d2] bg-[#eaf4ee] px-4 py-3 dark:border-[#295c46] dark:bg-[#142d23]">
              <div className="flex items-center justify-between text-base font-extrabold text-[#164231] dark:text-[#6ee7b7]">
                <span>Tổng thanh toán</span>
                <span>{formatVnd(booking.pricing.totalPrice)}</span>
              </div>
              <p className="mt-1 text-right text-[11px] italic text-[#4a6b5c] dark:text-[#f4b98a]">
                Bằng chữ: {numberToVietnameseWords(booking.pricing.totalPrice)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center justify-end gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6cbb8] bg-[#faf6ee] px-4 py-2 text-xs font-semibold text-[#292524] transition-colors hover:bg-[#efe8da] dark:border-[#32463e] dark:bg-[#1e2924] dark:text-[#e6efeb] dark:hover:bg-[#26352e] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              In biên lai
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#1f4d3a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173b2c] dark:bg-[#2d7a59] dark:hover:bg-[#358f68] cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
