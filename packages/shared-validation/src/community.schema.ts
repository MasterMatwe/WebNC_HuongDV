import { z } from 'zod';

const scoreField = z.coerce
  .number()
  .int()
  .min(1, 'Điểm đánh giá từ 1 đến 5')
  .max(5, 'Điểm đánh giá từ 1 đến 5');

export const createReviewSchema = z.object({
  homestayId: z.string().trim().min(1, 'Thiếu mã homestay'),
  homestayTitle: z.string().trim().optional(),
  hostId: z.string().trim().optional(),
  criteria: z.object({
    cleanliness: scoreField,
    location: scoreField,
    communication: scoreField,
    value: scoreField,
  }),
  comment: z
    .string()
    .trim()
    .min(10, 'Nhận xét cần tối thiểu 10 ký tự để hữu ích cho người khác')
    .max(1500, 'Nhận xét tối đa 1500 ký tự'),
});

export const replyReviewSchema = z.object({
  content: z
    .string()
    .trim()
    .min(5, 'Phản hồi cần tối thiểu 5 ký tự')
    .max(1000, 'Phản hồi tối đa 1000 ký tự'),
});

export const createConversationSchema = z.object({
  homestayId: z.string().trim().min(1, 'Thiếu mã homestay'),
  homestayTitle: z.string().trim().min(1, 'Thiếu tên homestay'),
  recipientId: z.string().trim().min(1, 'Thiếu người nhận'),
  recipientName: z.string().trim().min(1, 'Thiếu tên người nhận'),
  recipientRole: z.enum(['GUEST', 'HOST', 'ADMIN']).default('HOST'),
  initialMessage: z.string().trim().max(1000).optional(),
});

export const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập nội dung tin nhắn')
    .max(1500, 'Tin nhắn tối đa 1500 ký tự'),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReplyReviewInput = z.infer<typeof replyReviewSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
