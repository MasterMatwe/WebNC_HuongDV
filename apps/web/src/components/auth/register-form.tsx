'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Luggage,
  Mail,
  User,
  UserCheck,
} from 'lucide-react';
import { registerFormSchema } from '@homestay/shared-validation';
import { useAuth } from '@/components/providers/auth-provider';
import { SocialLoginButtons } from './social-login-buttons';

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const initialRole =
    searchParams.get('role') === 'HOST' ? 'HOST' : 'GUEST';

  const [role, setRole] = useState<'GUEST' | 'HOST'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const parsed = registerFormSchema.safeParse({
      fullName,
      username,
      email,
      password,
      confirmPassword,
      role,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, messages] of Object.entries(flat)) {
        if (messages && messages[0]) {
          mapped[key] = messages[0];
        }
      }
      setFieldErrors(mapped);
      setErrorMessage('Vui lòng kiểm tra lại các trường được đánh dấu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fullName: parsed.data.fullName,
          username: parsed.data.username,
          email: parsed.data.email || undefined,
          password: parsed.data.password,
          role: parsed.data.role,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        if (json?.error?.details) {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(json.error.details)) {
            if (Array.isArray(v) && v[0]) {
              mapped[k] = String(v[0]);
            }
          }
          setFieldErrors(mapped);
        }
        setErrorMessage(
          json?.error?.message || 'Tạo tài khoản thất bại, vui lòng thử lại'
        );
        return;
      }

      setUser(json.data.user);
      router.push('/dashboard');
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
        {/* Account role selector */}
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-stone-700">
            Bạn muốn sử dụng AnStay với vai trò nào?
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('GUEST')}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                role === 'GUEST'
                  ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 ring-2 ring-[#1f4d3a]/15'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  role === 'GUEST'
                    ? 'bg-[#1f4d3a] text-white'
                    : 'bg-stone-100 text-stone-500'
                }`}
              >
                <Luggage className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-stone-900">Khách thuê</p>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  Tìm &amp; đặt homestay
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole('HOST')}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                role === 'HOST'
                  ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 ring-2 ring-[#1f4d3a]/15'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  role === 'HOST'
                    ? 'bg-[#1f4d3a] text-white'
                    : 'bg-stone-100 text-stone-500'
                }`}
              >
                <Building2 className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-stone-900">Chủ Homestay</p>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  Đăng &amp; quản lý phòng
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-fullname"
              className="mb-1.5 block text-sm font-semibold text-stone-700"
            >
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="reg-fullname"
                type="text"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-4 text-sm text-stone-900 outline-none transition-all focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
              />
            </div>
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-username"
              className="mb-1.5 block text-sm font-semibold text-stone-700"
            >
              Tên đăng nhập <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                placeholder="nguyenvana"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-4 text-sm text-stone-900 outline-none transition-all focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
              />
            </div>
            {fieldErrors.username && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.username}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-sm font-semibold text-stone-700"
          >
            Email <span className="text-xs font-normal text-stone-400">(Không bắt buộc)</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-4 text-sm text-stone-900 outline-none transition-all focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-password"
              className="mb-1.5 block text-sm font-semibold text-stone-700"
            >
              Mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-10 text-sm text-stone-900 outline-none transition-all focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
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
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-confirm"
              className="mb-1.5 block text-sm font-semibold text-stone-700"
            >
              Nhập lại mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Xác nhận mật khẩu"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2.5 pl-10 pr-4 text-sm text-stone-900 outline-none transition-all focus:border-[#1f4d3a] focus:bg-white focus:ring-4 focus:ring-[#1f4d3a]/10"
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d3a] py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#173b2c] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
        </button>
      </form>

      <SocialLoginButtons actionLabel="Đăng ký" />

      <p className="mt-6 text-center text-sm text-stone-500">
        Đã có tài khoản?{' '}
        <Link
          href="/login"
          className="font-semibold text-[#1f4d3a] hover:underline"
        >
          Đăng nhập ngay
        </Link>
      </p>
    </div>
  );
}
