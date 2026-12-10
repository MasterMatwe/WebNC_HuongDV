'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Luggage,
  UserCheck,
} from 'lucide-react';
import { OAuthPendingProfile } from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';

export default function OAuthChooseRolePage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [profile, setProfile] = useState<OAuthPendingProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'GUEST' | 'HOST' | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/oauth/onboarding', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          router.replace('/login?error=oauth_onboarding_expired');
          return;
        }
        const json = await res.json();
        if (active && json?.data?.profile) {
          setProfile(json.data.profile);
        } else if (active) {
          router.replace('/login?error=oauth_onboarding_expired');
        }
      })
      .catch(() => {
        if (active) {
          setError('Không thể tải thông tin phiên đăng nhập. Vui lòng thử lại.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      setError('Vui lòng chọn 1 trong 2 vai trò: Khách thuê hoặc Chủ Homestay.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/oauth/onboarding', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role: selectedRole }),
      });

      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/login?error=oauth_onboarding_expired');
          return;
        }
        setError(
          json?.error?.message ||
            'Không thể hoàn tất tạo tài khoản. Vui lòng thử lại.'
        );
        return;
      }

      setUser(json.data.user);
      router.replace(json.data.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Không thể kết nối tới máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    try {
      await fetch('/api/auth/oauth/onboarding', { method: 'DELETE' });
    } catch {
      // Ignore cancel cleanup failures
    }
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-stone-200/60">
          <div className="flex flex-col items-center justify-center py-10 text-stone-500">
            <Loader2 className="h-8 w-8 animate-spin text-[#1f4d3a]" />
            <p className="mt-3 text-sm font-medium">
              Đang xác thực tài khoản mạng xã hội...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  const isGoogle = profile.provider === 'google';
  const providerLabel = isGoogle ? 'Google' : 'Facebook';
  const initials = profile.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl shadow-stone-200/60">
        {/* Header */}
        <div className="bg-linear-to-r from-[#1f4d3a] to-[#2c664e] px-6 py-6 text-white sm:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <UserCheck className="h-3.5 w-3.5" />
            Hoàn tất đăng nhập lần đầu với {providerLabel}
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">
            Chọn vai trò của bạn trên AnStay
          </h1>
          <p className="mt-1.5 text-sm text-white/85">
            Vui lòng chọn 1 trong 2 vai trò dưới đây để hệ thống thiết lập không
            gian làm việc phù hợp cho tài khoản của bạn.
          </p>
        </div>

        <form onSubmit={handleConfirm} className="space-y-6 p-6 sm:p-8">
          {/* Verified social profile summary */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
            {profile.avatarUrl && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                onError={() => setAvatarFailed(true)}
                className="h-12 w-12 shrink-0 rounded-full border border-stone-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1f4d3a] text-sm font-bold text-white">
                {initials || 'AS'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-stone-900">
                {profile.fullName}
              </p>
              <p className="truncate text-xs text-stone-500">
                {profile.email || `Tài khoản ${providerLabel}`}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isGoogle
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              {providerLabel}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Role selection cards */}
          <div className="space-y-2.5">
            <label className="block text-sm font-semibold text-stone-700">
              Bạn muốn sử dụng AnStay với vai trò nào?{' '}
              <span className="text-red-500">*</span>
            </label>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('GUEST');
                  setError(null);
                }}
                aria-pressed={selectedRole === 'GUEST'}
                className={`group flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
                  selectedRole === 'GUEST'
                    ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 shadow-sm ring-4 ring-[#1f4d3a]/10'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                      selectedRole === 'GUEST'
                        ? 'bg-[#1f4d3a] text-white'
                        : 'bg-stone-100 text-stone-600 group-hover:bg-stone-200/70'
                    }`}
                  >
                    <Luggage className="h-5 w-5" />
                  </div>
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
                      selectedRole === 'GUEST'
                        ? 'border-[#1f4d3a] bg-[#1f4d3a] text-white'
                        : 'border-stone-300'
                    }`}
                  >
                    {selectedRole === 'GUEST' && (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                  </div>
                </div>
                <h2 className="mt-3.5 text-base font-bold text-stone-900">
                  Khách thuê
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  Tìm kiếm homestay theo vị trí & bản đồ, đặt phòng, thanh toán
                  trực tuyến và gửi đánh giá.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedRole('HOST');
                  setError(null);
                }}
                aria-pressed={selectedRole === 'HOST'}
                className={`group flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
                  selectedRole === 'HOST'
                    ? 'border-[#1f4d3a] bg-[#1f4d3a]/5 shadow-sm ring-4 ring-[#1f4d3a]/10'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                      selectedRole === 'HOST'
                        ? 'bg-[#1f4d3a] text-white'
                        : 'bg-stone-100 text-stone-600 group-hover:bg-stone-200/70'
                    }`}
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
                      selectedRole === 'HOST'
                        ? 'border-[#1f4d3a] bg-[#1f4d3a] text-white'
                        : 'border-stone-300'
                    }`}
                  >
                    {selectedRole === 'HOST' && (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                  </div>
                </div>
                <h2 className="mt-3.5 text-base font-bold text-stone-900">
                  Chủ Homestay
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  Đăng tải & chỉnh sửa phòng, quản lý ảnh bìa, duyệt đơn đặt
                  phòng và trò chuyện cùng khách.
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <button
              type="submit"
              disabled={!selectedRole || submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d3a] py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#173b2c] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {submitting
                ? 'Đang tạo tài khoản...'
                : selectedRole === 'HOST'
                  ? 'Tiếp tục với vai trò Chủ Homestay'
                  : selectedRole === 'GUEST'
                    ? 'Tiếp tục với vai trò Khách thuê'
                    : 'Chọn 1 vai trò để tiếp tục'}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-stone-500 transition-colors hover:text-stone-800 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Hủy và quay lại trang đăng nhập
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
