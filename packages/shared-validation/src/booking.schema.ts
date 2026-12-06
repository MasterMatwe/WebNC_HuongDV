import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createBookingSchema = z
  .object({
    homestayId: z.string().trim().min(1, 'Thiếu mã homestay'),
    checkIn: z
      .string()
      .regex(isoDateRegex, 'Ngày nhận phòng phải có định dạng YYYY-MM-DD'),
    checkOut: z
      .string()
      .regex(isoDateRegex, 'Ngày trả phòng phải có định dạng YYYY-MM-DD'),
    guests: z.coerce
      .number()
      .int()
      .min(1, 'Số khách tối thiểu là 1')
      .max(30, 'Số khách tối đa là 30'),
    guestPhone: z
      .string()
      .trim()
      .max(20, 'Số điện thoại không hợp lệ')
      .optional()
      .or(z.literal('')),
    note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    path: ['checkOut'],
    message: 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm',
  });

export const updateBookingStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED', 'COMPLETED']),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
