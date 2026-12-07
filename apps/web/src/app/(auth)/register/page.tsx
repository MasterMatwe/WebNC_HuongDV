import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Tạo tài khoản | AnStay',
  description: 'Tạo tài khoản Khách thuê hoặc Chủ Homestay trên AnStay.',
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Tạo tài khoản AnStay"
      subtitle="Chỉ mất chưa tới 1 phút để bắt đầu đặt homestay hoặc quản lý không gian lưu trú của bạn."
    >
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl bg-stone-100" />
        }
      >
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
