'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';

function DemoOAuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const provider =
    searchParams.get('provider') === 'facebook' ? 'facebook' : 'google';
  const state = searchParams.get('state') || undefined;

  const isGoogle = provider === 'google';
  const [fullName, setFullName] = useState(
    isGoogle ? 'Nguyễn Thảo Vy' : 'Lê Hoàng Tuấn'
  );
  const [email, setEmail] = useState(
    isGoogle ? 'thaovy.homestay@gmail.com' : 'hoangtuan.stay@facebook.vn'
  );
  const [role, setRole] = useState<'GUEST' | 'HOST'>('GUEST');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/auth/oauth/${provider}/callback`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code: `demo-code-${Date.now()}`,
          state,
          demoProfile: {
            fullName,
            email,
            role,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || 'Đăng nhập OAuth thất bại');
        return;
      }

      setUser(json.data.user);
      router.push(json.data.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Không thể hoàn tất phiên đăng nhập. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl shadow-stone-200/60">
        <div
          className={`px-6 py-5 text-white ${
            isGoogle
              ? 'bg-linear-to-r from-[#4285F4] to-[#2c6bed]'
              : 'bg-linear-to-r from-[#1877F2] to-[#0f5cc0]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
            <ShieldAlert className="h-3.5 w-3.5" />
            Chế độ OAuth Demo (Chưa cấu hình Client ID/Secret)
          </span>
          <h1 className="mt-2 text-xl font-bold">
            Tiếp tục với {isGoogle ? 'Google' : 'Facebook'}
          </h1>
          <p className="mt-1 text-xs text-white/85">
            Mô phỏng chính xác luồng OAuth2 callback về API Gateway &amp; Auth
            Service. Khi bạn thêm key thật vào file <code>.env</code>, trang này
            sẽ tự động chuyển sang trang đăng nhập chính thức của{' '}
            {isGoogle ? 'Google' : 'Facebook'}.
          </p>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-stone-700">
              Tên hiển thị từ {isGoogle ? 'Google' : 'Facebook'}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-stone-700">
              Email tài khoản {isGoogle ? 'Google' : 'Facebook'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-stone-700">
              Vai trò khi tạo tài khoản mới
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('GUEST')}
                className={`rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
                  role === 'GUEST'
                    ? 'border-[#1f4d3a] bg-[#1f4d3a]/10 text-[#1f4d3a]'
                    : 'border-stone-200 text-stone-600'
                }`}
              >
                Khách thuê
              </button>
              <button
                type="button"
                onClick={() => setRole('HOST')}
                className={`rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
                  role === 'HOST'
                    ? 'border-[#1f4d3a] bg-[#1f4d3a]/10 text-[#1f4d3a]'
                    : 'border-stone-200 text-stone-600'
                }`}
              >
                Chủ Homestay
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d3a] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#173b2c] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {submitting
              ? 'Đang xác thực với Auth Service...'
              : `Xác nhận đăng nhập bằng ${isGoogle ? 'Google' : 'Facebook'}`}
          </button>

          <Link
            href="/login"
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại trang đăng nhập
          </Link>
        </form>
      </div>
    </div>
  );
}

export default function DemoOAuthPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-12">
          <div className="h-80 animate-pulse rounded-3xl bg-stone-200/70" />
        </div>
      }
    >
      <DemoOAuthContent />
    </Suspense>
  );
}
