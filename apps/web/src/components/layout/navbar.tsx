'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  CalendarCheck,
  Compass,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { NotificationBell } from './notification-bell';
import { ThemeToggle } from './theme-toggle';

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push('/');
    router.refresh();
  };

  const isHost = user?.role === 'HOST';
  const isAdmin = user?.role === 'ADMIN';
  const roleLabel = isAdmin
    ? 'Quản trị viên'
    : isHost
      ? 'Chủ Homestay'
      : 'Khách thuê';

  const navLinkClass = (href: string) =>
    `flex items-center gap-1.5 transition-colors hover:text-[#1f4d3a] ${
      pathname.startsWith(href) ? 'text-[#1f4d3a] font-semibold' : ''
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#faf8f5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-stone-900 transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f4d3a] text-white shadow-sm">
            <Home className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="text-lg font-bold tracking-tight text-[#1f4d3a]">
              AnStay
            </span>
            <span className="block text-[11px] font-medium text-stone-500">
              Homestay &amp; Quản lý
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-stone-600 md:flex">
          <Link href="/explore" className={navLinkClass('/explore')}>
            <Compass className="h-4 w-4" />
            Tìm Homestay
          </Link>
          {user && (
            <Link href="/bookings" className={navLinkClass('/bookings')}>
              <CalendarCheck className="h-4 w-4" />
              Đơn đặt phòng
            </Link>
          )}
          {user && (
            <Link href="/messages" className={navLinkClass('/messages')}>
              <MessageCircle className="h-4 w-4" />
              Tin nhắn
            </Link>
          )}
          {(isHost || isAdmin) && (
            <Link
              href="/host/homestays"
              className={navLinkClass('/host/homestays')}
            >
              <Building2 className="h-4 w-4" />
              Quản lý phòng
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                pathname.startsWith('/admin')
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-900/10 text-stone-800 hover:bg-stone-900 hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          {user && <NotificationBell />}

          <div className="hidden items-center gap-2.5 md:flex">
            {loading ? (
              <div className="h-9 w-32 animate-pulse rounded-full bg-stone-200/70" />
            ) : user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2.5 rounded-full border border-stone-200 bg-white py-1.5 pl-2 pr-3.5 shadow-xs transition-colors hover:border-[#1f4d3a]/40"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1f4d3a]/10 text-xs font-bold text-[#1f4d3a]">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-semibold text-stone-800">
                      {user.fullName}
                    </p>
                    <p className="text-[10px] font-medium text-[#d96b43]">
                      {roleLabel}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 text-xs font-medium text-stone-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-200/60"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-[#1f4d3a] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#173b2c]"
                >
                  Tạo tài khoản
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Mở menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2.5 text-sm font-medium">
            <Link
              href="/explore"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-stone-700 hover:bg-stone-100"
            >
              Tìm Homestay
            </Link>
            {user && (
              <>
                <Link
                  href="/bookings"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-stone-700 hover:bg-stone-100"
                >
                  Đơn đặt phòng
                </Link>
                <Link
                  href="/messages"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-stone-700 hover:bg-stone-100"
                >
                  Tin nhắn
                </Link>
              </>
            )}
            {(isHost || isAdmin) && (
              <Link
                href="/host/homestays"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-stone-700 hover:bg-stone-100"
              >
                Quản lý phòng của tôi
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-stone-900 px-3 py-2 font-semibold text-white"
              >
                Cổng Quản trị Admin
              </Link>
            )}
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg bg-[#1f4d3a]/10 px-3 py-2 font-semibold text-[#1f4d3a]"
                >
                  <User className="h-4 w-4" />
                  {user.fullName} ({roleLabel})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-stone-200 py-2.5 text-center font-semibold text-stone-700"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#1f4d3a] py-2.5 text-center font-semibold text-white"
                >
                  Tạo tài khoản
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
