import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <AuthShell
      title="Chào mừng bạn trở lại"
      subtitle="Đăng nhập bằng tên tài khoản và mật khẩu, hoặc tiếp tục nhanh với Google / Facebook."
    >
      <Suspense
        fallback={
          <div className="h-72 animate-pulse rounded-2xl bg-stone-100" />
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
