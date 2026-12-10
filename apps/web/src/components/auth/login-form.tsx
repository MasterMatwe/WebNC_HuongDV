'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { loginSchema } from '@homestay/shared-validation';
import { useAuth } from '@/components/providers/auth-provider';
import { SocialLoginButtons } from './social-login-buttons';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    const err = searchParams.get('error');
    if (err === 'access_denied') {
      return 'Bạn đã hủy đăng nhập bằng mạng xã hội.';
    }
    if (err === 'missing_oauth_code') {
      return 'Không nhận được mã xác thực từ nhà cung cấp. Vui lòng thử lại.';
    }
    if (err === 'oauth_admin_blocked') {
      return 'Tài khoản quản trị không hỗ trợ đăng nhập qua mạng xã hội.';
    }
    if (err === 'oauth_email_conflict') {
      return 'Email này đã được sử dụng cho tài khoản khác. Vui lòng đăng nhập bằng tài khoản tương ứng.';
    }
    if (err === 'oauth_onboarding_expired') {
      return 'Phiên chọn vai trò đã hết hạn. Vui lòng đăng nhập lại bằng Google hoặc Facebook.';
    }
    if (err === 'oauth_start_failed') {
      return 'Không thể khởi tạo phiên đăng nhập mạng xã hội. Vui lòng thử lại.';
    }
    if (err === 'oauth_exchange_failed') {
      return 'Xác thực mạng xã hội không thành công. Vui lòng thử lại.';
    }
    return null;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMessage(firstIssue?.message || 'Vui lòng kiểm tra lại thông tin');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(
          json?.error?.message || 'Đăng nhập thất bại, vui lòng thử lại'
        );
        return;
      }

      setUser(json.data.user);
      const rawNext = searchParams.get('next');
      const safeNext =
        rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')
          ? rawNext
          : '/dashboard';
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMessage('Không thể kết nối tới máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-username"
            className="mb-1.5 block text-sm font-semibold text-stone-700"
          >
            Tên đăng nhập (Username)
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              placeholder="Nhập tên đăng nhập của bạn"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-4 text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-semibold text-stone-700"
          >
            Mật khẩu
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu của bạn"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-11 text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d3a] py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#173b2c] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <SocialLoginButtons
        actionLabel="Đăng nhập"
        nextUrl={searchParams.get('next') || undefined}
      />

      <p className="mt-6 text-center text-sm text-stone-500">
        Chưa có tài khoản?{' '}
        <Link
          href="/register"
          className="font-semibold text-[#1f4d3a] hover:underline"
        >
          Tạo tài khoản mới
        </Link>
      </p>
    </div>
  );
}
