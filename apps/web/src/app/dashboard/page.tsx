'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Heart,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  MessageCircle,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useExperience } from '@/components/providers/experience-provider';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { favoriteIds } = useExperience();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-stone-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#1f4d3a]" />
          Đang tải phiên làm việc...
        </div>
      </div>
    );
  }

  const isHost = user.role === 'HOST';
  const isAdmin = user.role === 'ADMIN';

  const roleBadge = isAdmin
    ? 'Quản trị viên Hệ thống (ADMIN)'
    : isHost
      ? 'Cổng Chủ Homestay (HOST)'
      : 'Tài khoản Khách thuê (GUEST)';

  const providerLabel = (p: string) => {
    if (p === 'local') return 'Username & Mật khẩu';
    if (p === 'google') return 'Google OAuth';
    if (p === 'facebook') return 'Facebook OAuth';
    return p;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1f4d3a] via-[#265f47] to-[#173b2c] p-6 text-white shadow-lg shadow-[#1f4d3a]/15 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              {roleBadge}
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              Xin chào, {user.fullName}!
            </h1>
            <p className="mt-1 text-sm text-emerald-100/85">
              Tên đăng nhập: <code className="font-semibold">@{user.username}</code>
              {user.email ? ` • ${user.email}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full bg-[#d96b43] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#c55c36]"
              >
                <Activity className="h-4 w-4" />
                Mở Cổng Giám sát Admin
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>

      {/* Account Info + Workspace Shortcuts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2 text-stone-900">
            <UserIcon className="h-5 w-5 text-[#1f4d3a]" />
            <h2 className="text-lg font-bold">Thông tin tài khoản</h2>
          </div>

          <dl className="mt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <dt className="text-stone-500">Họ và tên</dt>
              <dd className="font-semibold text-stone-800">{user.fullName}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <dt className="text-stone-500">Tên đăng nhập</dt>
              <dd className="font-semibold text-stone-800">@{user.username}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <dt className="text-stone-500">Vai trò</dt>
              <dd>
                <span className="rounded-full bg-[#1f4d3a]/10 px-2.5 py-0.5 text-xs font-bold text-[#1f4d3a]">
                  {isAdmin
                    ? 'Quản trị viên'
                    : isHost
                      ? 'Chủ Homestay'
                      : 'Khách thuê'}
                </span>
              </dd>
            </div>
            <div>
              <dt className="mb-2 flex items-center gap-1.5 text-stone-500">
                <KeyRound className="h-4 w-4" />
                Phương thức đăng nhập đã liên kết
              </dt>
              <dd className="flex flex-wrap gap-2">
                {user.providers.map((provider) => (
                  <span
                    key={provider}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {providerLabel(provider)}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </div>

        {/* Role-tailored action cards */}
        <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2 text-stone-900">
            <Layers className="h-5 w-5 text-[#d96b43]" />
            <h2 className="text-lg font-bold">
              {isAdmin
                ? 'Lối tắt Quản trị & Vận hành'
                : isHost
                  ? 'Không gian quản lý của Chủ Homestay'
                  : 'Tiện ích dành cho Khách thuê'}
            </h2>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="group rounded-2xl border border-stone-900/20 bg-stone-900 p-4 text-white transition-all hover:bg-stone-800 sm:col-span-2"
              >
                <Activity className="h-5 w-5 text-emerald-300" />
                <h3 className="mt-2.5 font-bold">
                  Giám sát Microservices &amp; Quản lý Tài khoản →
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-300">
                  Theo dõi trạng thái hoạt động, độ trễ và dữ liệu thời gian thực
                  của toàn bộ các service (chỉ hiển thị cho Admin).
                </p>
              </Link>
            )}

            {(isHost || isAdmin) && (
              <Link
                href="/host/homestays"
                className="group rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4 transition-all hover:border-[#1f4d3a] hover:bg-white hover:shadow-sm"
              >
                <Building2 className="h-5 w-5 text-[#1f4d3a]" />
                <h3 className="mt-2.5 font-bold text-stone-900 group-hover:text-[#1f4d3a]">
                  Quản lý Homestay &amp; Đăng phòng →
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  Đăng homestay mới, cập nhật giá, tiện nghi và phản hồi đánh giá
                  từ khách lưu trú.
                </p>
              </Link>
            )}

            <Link
              href="/explore"
              className="group rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4 transition-all hover:border-[#1f4d3a] hover:bg-white hover:shadow-sm"
            >
              <Compass className="h-5 w-5 text-[#d96b43]" />
              <h3 className="mt-2.5 font-bold text-stone-900 group-hover:text-[#1f4d3a]">
                Tìm kiếm &amp; Đặt Homestay →
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                Lọc homestay theo điểm đến, ngày trống thực tế, tiện nghi và đọc
                đánh giá từ khách trước.
              </p>
            </Link>

            <Link
              href="/bookings"
              className="group rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4 transition-all hover:border-[#1f4d3a] hover:bg-white hover:shadow-sm"
            >
              <CalendarCheck className="h-5 w-5 text-[#1f4d3a]" />
              <h3 className="mt-2.5 font-bold text-stone-900 group-hover:text-[#1f4d3a]">
                {isHost ? 'Duyệt & Quản lý Đơn đặt phòng →' : 'Chuyến đi của tôi →'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                Theo dõi mã đặt phòng, trạng thái xác nhận từ chủ nhà hoặc hủy
                lịch khi cần.
              </p>
            </Link>

            <Link
              href="/explore?favorites=1"
              className="group rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4 transition-all hover:border-rose-300 hover:bg-white hover:shadow-sm"
            >
              <Heart className="h-5 w-5 text-rose-500" />
              <h3 className="mt-2.5 font-bold text-stone-900 group-hover:text-rose-600">
                Homestay đã lưu ({favoriteIds.length}) →
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                Xem lại những homestay bạn đã thả tim để so sánh và lên kế hoạch
                cho chuyến đi sắp tới.
              </p>
            </Link>

            <Link
              href="/messages"
              className="group rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4 transition-all hover:border-[#1f4d3a] hover:bg-white hover:shadow-sm"
            >
              <MessageCircle className="h-5 w-5 text-[#d96b43]" />
              <h3 className="mt-2.5 font-bold text-stone-900 group-hover:text-[#1f4d3a]">
                Tin nhắn trao đổi →
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                Nhắn tin trực tiếp với chủ nhà hoặc khách thuê về giờ check-in
                và yêu cầu đặc biệt.
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
