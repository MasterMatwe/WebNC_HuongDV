import { z } from 'zod';

export const paymentMethodSchema = z.enum([
  'VIETQR',
  'MOMO',
  'VNPAY',
  'CASH_ON_ARRIVAL',
]);

export const createPaymentIntentSchema = z.object({
  bookingId: z.string().min(3, 'Mã đơn đặt phòng không hợp lệ'),
  method: paymentMethodSchema,
});

export const confirmSandboxPaymentSchema = z.object({
  outcome: z.enum(['SUCCESS', 'FAILED', 'CANCELLED']).default('SUCCESS'),
  failureReason: z.string().max(200).optional(),
});

export const refundPaymentSchema = z.object({
  reason: z.string().max(240).optional(),
});

export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type ConfirmSandboxPaymentInput = z.infer<
  typeof confirmSandboxPaymentSchema
>;
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;
