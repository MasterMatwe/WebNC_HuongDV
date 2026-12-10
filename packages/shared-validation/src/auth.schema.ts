import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Tên đăng nhập phải có ít nhất 3 ký tự')
  .max(32, 'Tên đăng nhập tối đa 32 ký tự')
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    'Tên đăng nhập chỉ gồm chữ cái, số và các ký tự . _ -'
  );

export const passwordSchema = z
  .string()
  .min(6, 'Mật khẩu phải có ít nhất 6 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự');

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
    .max(80, 'Họ và tên tối đa 80 ký tự'),
  email: z
    .string()
    .trim()
    .email('Địa chỉ email không hợp lệ')
    .optional()
    .or(z.literal('')),
  role: z.enum(['GUEST', 'HOST']).default('GUEST'),
});

export const registerFormSchema = registerSchema
  .extend({
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  });

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const oauthCallbackSchema = z.object({
  code: z.string().min(1, 'Thiếu mã xác thực OAuth'),
  state: z.string().optional(),
  // Optional profile overrides used exclusively in Demo OAuth mode
  demoProfile: z
    .object({
      email: z.string().email().optional(),
      fullName: z.string().min(2).max(80).optional(),
      role: z.enum(['GUEST', 'HOST']).optional(),
    })
    .optional(),
});

export const oauthOnboardingInspectSchema = z.object({
  onboardingToken: z.string().min(1, 'Thiếu mã xác thực phiên chọn vai trò'),
});

export const oauthOnboardingCompleteSchema = z.object({
  onboardingToken: z.string().min(1, 'Thiếu mã xác thực phiên chọn vai trò'),
  role: z.enum(['GUEST', 'HOST'], {
    errorMap: () => ({
      message: 'Vui lòng chọn vai trò Khách thuê hoặc Chủ Homestay',
    }),
  }),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Thiếu refresh token'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterFormInput = z.infer<typeof registerFormSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OAuthCallbackInput = z.infer<typeof oauthCallbackSchema>;
export type OAuthOnboardingInspectInput = z.infer<
  typeof oauthOnboardingInspectSchema
>;
export type OAuthOnboardingCompleteInput = z.infer<
  typeof oauthOnboardingCompleteSchema
>;
