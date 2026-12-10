'use client';

import { useEffect, useState } from 'react';
import { OAuthProviderStatus } from '@homestay/shared-types';

interface SocialLoginButtonsProps {
  actionLabel?: 'Đăng nhập' | 'Đăng ký';
  nextUrl?: string;
}

export function SocialLoginButtons({
  actionLabel = 'Đăng nhập',
  nextUrl,
}: SocialLoginButtonsProps) {
  const [providers, setProviders] = useState<OAuthProviderStatus[]>([
    { provider: 'google', label: 'Google', enabled: true, mode: 'demo' },
    { provider: 'facebook', label: 'Facebook', enabled: true, mode: 'demo' },
  ]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/providers', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.data)) {
          setProviders(json.data);
        }
      })
      .catch(() => {
        // Keep default fallback list
      });
    return () => {
      active = false;
    };
  }, []);

  const getMode = (name: 'google' | 'facebook') =>
    providers.find((p) => p.provider === name)?.mode ?? 'demo';

  const buildStartHref = (name: 'google' | 'facebook') => {
    const base = `/api/auth/oauth/${name}/start`;
    if (nextUrl && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
      return `${base}?next=${encodeURIComponent(nextUrl)}`;
    }
    return base;
  };

  return (
    <div className="space-y-3">
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-stone-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-3 font-medium text-stone-400">
            Hoặc {actionLabel.toLowerCase()} nhanh bằng
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <a
          href={buildStartHref('google')}
          className="group relative flex items-center justify-center gap-2.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-xs transition-all hover:border-stone-300 hover:bg-stone-50"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Google</span>
          {getMode('google') === 'demo' && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Demo
            </span>
          )}
        </a>

        <a
          href={buildStartHref('facebook')}
          className="group relative flex items-center justify-center gap-2.5 rounded-xl border border-[#1877F2]/25 bg-[#1877F2]/5 px-4 py-2.5 text-sm font-semibold text-[#1877F2] shadow-xs transition-all hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10"
        >
          <svg
            className="h-5 w-5 fill-[#1877F2]"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          <span>Facebook</span>
          {getMode('facebook') === 'demo' && (
            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
              Demo
            </span>
          )}
        </a>
      </div>

      {(getMode('google') === 'demo' || getMode('facebook') === 'demo') && (
        <p className="text-center text-[11px] text-stone-400">
          Chế độ Demo OAuth đang bật sẵn để kiểm thử nhanh. Điền OAuth Client ID/Secret
          trong <code className="rounded bg-stone-100 px-1">.env</code> để kết nối thật.
        </p>
      )}
    </div>
  );
}
