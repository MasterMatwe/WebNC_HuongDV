import { z } from 'zod';

export const homestayCategoryValues = [
  'villa',
  'cabin',
  'bungalow',
  'apartment',
  'farmstay',
  'house',
] as const;

export const amenityKeyValues = [
  'wifi',
  'pool',
  'kitchen',
  'ac',
  'parking',
  'bbq',
  'mountain_view',
  'sea_view',
  'pet_friendly',
  'workspace',
] as const;

export const createHomestaySchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Tên homestay phải có ít nhất 5 ký tự')
    .max(100, 'Tên homestay tối đa 100 ký tự'),
  subtitle: z
    .string()
    .trim()
    .min(5, 'Mô tả ngắn phải có ít nhất 5 ký tự')
    .max(160, 'Mô tả ngắn tối đa 160 ký tự'),
  description: z
    .string()
    .trim()
    .min(20, 'Mô tả chi tiết phải có ít nhất 20 ký tự')
    .max(2000, 'Mô tả chi tiết tối đa 2000 ký tự'),
  city: z.string().trim().min(2, 'Vui lòng nhập tỉnh/thành phố').max(60),
  address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ cụ thể').max(200),
  location: z
    .object({
      lat: z.coerce.number().min(-90).max(90),
      lng: z.coerce.number().min(-180).max(180),
    })
    .optional(),
  category: z.enum(homestayCategoryValues),
  pricePerNight: z.coerce
    .number()
    .int()
    .min(100000, 'Giá phòng tối thiểu 100.000đ/đêm')
    .max(999_999_999_999_999, 'Giá phòng vượt quá giới hạn cho phép'),
  cleaningFee: z.coerce
    .number()
    .int()
    .min(0, 'Phí dọn dẹp không hợp lệ')
    .max(999_999_999_999_999, 'Phí dọn dẹp vượt quá giới hạn cho phép')
    .default(100000),
  maxGuests: z.coerce
    .number()
    .int()
    .min(1, 'Sức chứa tối thiểu 1 khách')
    .max(30, 'Sức chứa tối đa 30 khách'),
  bedrooms: z.coerce.number().int().min(1).max(20).default(1),
  bathrooms: z.coerce.number().int().min(1).max(20).default(1),
  amenities: z.array(z.enum(amenityKeyValues)).min(1, 'Chọn ít nhất 1 tiện nghi'),
  highlightTag: z.string().trim().max(40).optional().default('Mới đăng'),
  coverImageUrl: z.string().trim().optional(),
  images: z
    .array(z.string().trim().min(1))
    .max(10, 'Tối đa 10 hình ảnh minh họa cho mỗi homestay')
    .optional()
    .default([]),
  houseRules: z.array(z.string().trim().min(1)).optional().default([
    'Nhận phòng từ 14:00, trả phòng trước 12:00',
    'Không hút thuốc trong phòng ngủ',
  ]),
});

export const updateHomestaySchema = createHomestaySchema.partial().extend({
  active: z.boolean().optional(),
});

export type CreateHomestayInput = z.infer<typeof createHomestaySchema>;
export type UpdateHomestayInput = z.infer<typeof updateHomestaySchema>;
