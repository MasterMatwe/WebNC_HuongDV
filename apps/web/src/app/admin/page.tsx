'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Lock,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  GatewayHealthResponse,
  UserPublicProfile,
} from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';

const METRIC_LABELS: Record<string, string> = {
  totalUsers: 'Người dùng',
  totalHomestays: 'Homestay',
  totalBookings: 'Đơn đặt',
  totalReviews: 'Đánh giá',
  onlineUsers: 'Đang online (WS)',
  totalNotifications: 'Thông báo',
  totalConversations: 'Hội thoại',
  totalMessages: 'Tin nhắn',
  totalPayments: 'Giao dịch thanh toán',
};

export default function AdminPortalPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [health, setHealth] = useState<GatewayHealthResponse | null>(null);
  const [users, setUsers] = useState<UserPublicProfile[]>([]);
  const [refreshing, setRefreshing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setRefreshing(true);
    setError(null);
    try {
      const [hRes, uRes] = await Promise.all([
        fetch('/api/admin/health', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);

      if (!hRes.ok) {
        const errJson = await hRes.json();
        setError(
          errJson?.error?.message || 'Không thể tải dữ liệu giám sát hệ thống'
        );
      } else {
        const hJson = await hRes.json();
        setHealth(hJson.data);
      }

      if (uRes.ok) {
        const uJson = await uRes.json();
        setUsers(uJson?.data?.users || []);
      }
    } catch {
      setError('Không thể kết nối tới API Gateway.');
    } finally {
      setRefreshing(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    } else if (!loading) {
      setRefreshing(false);
    }
  }, [isAdmin, loading, loadAdminData]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-stone-900">
          Không có quyền truy cập
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Trang quản trị và giám sát Microservices chỉ dành riêng cho tài khoản{' '}
          <strong>Quản trị viên (ADMIN)</strong>. Khách thuê và Chủ Homestay
          không thể xem thông tin vận hành hệ thống.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-full bg-[#1f4d3a] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Về trang tài khoản
          </Link>
        </div>
      </div>
    );
  }

  const allServices = health ? [health.gateway, ...health.services] : [];
  const upCount = allServices.filter((s) => s.status === 'up').length;
  const downCount = allServices.filter(
    (s) => s.status === 'down' || s.status === 'degraded'
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Admin Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-stone-900 via-[#1f4d3a] to-stone-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Khu vực Quản trị viên (ADMIN ONLY)
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              Trung tâm Giám sát Microservices &amp; Quản trị
            </h1>
            <p className="mt-1 text-sm text-stone-300">
              Theo dõi tình trạng hoạt động, độ trễ và thống kê thời gian thực
              của toàn bộ các service trong hệ thống.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAdminData}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
            Làm mới trạng thái
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
            <p className="text-xs text-stone-300">Service đang hoạt động</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-300">
              {upCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
            <p className="text-xs text-stone-300">Service cảnh báo / lỗi</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-300">
              {downCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
            <p className="text-xs text-stone-300">Tổng số tài khoản</p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {users.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
            <p className="text-xs text-stone-300">Cập nhật lần cuối</p>
            <p className="mt-1 text-sm font-bold text-stone-100">
              {health
                ? new Date(health.timestamp).toLocaleTimeString('vi-VN')
                : '—'}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Microservices Grid */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#1f4d3a]" />
          <h2 className="text-lg font-bold text-stone-900">
            Trạng thái chi tiết từng Microservice
          </h2>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allServices.map((svc) => {
            const badgeClass =
              svc.status === 'up'
                ? 'bg-emerald-100 text-emerald-800'
                : svc.status === 'planned'
                  ? 'bg-stone-100 text-stone-600'
                  : 'bg-red-100 text-red-700';

            const statusText =
              svc.status === 'up'
                ? 'Đang hoạt động'
                : svc.status === 'planned'
                  ? 'Kế hoạch mở rộng'
                  : 'Ngoại tuyến';

            return (
              <div
                key={svc.name}
                className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-[#faf8f5] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-stone-900">
                      <Server className="h-3.5 w-3.5 text-[#1f4d3a]" />
                      {svc.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-stone-600">
                    {svc.description}
                  </p>
                </div>

                <div className="mt-3 space-y-2 border-t border-stone-200/60 pt-3">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium text-stone-600">
                    {svc.storageDriver && (
                      <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5">
                        {svc.storageDriver}
                      </span>
                    )}
                    {svc.latencyMs !== undefined && (
                      <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5">
                        {svc.latencyMs}ms
                      </span>
                    )}
                    {svc.url && (
                      <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5 font-mono text-[10px]">
                        {svc.url}
                      </span>
                    )}
                  </div>

                  {svc.metrics && (
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(svc.metrics).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md bg-[#1f4d3a]/10 px-2 py-0.5 text-[11px] font-bold text-[#1f4d3a]"
                        >
                          {METRIC_LABELS[k] || k}: {v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* User Management Table */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#d96b43]" />
          <h2 className="text-lg font-bold text-stone-900">
            Quản lý Tài khoản hệ thống ({users.length})
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <th className="py-3 pr-4">Họ tên</th>
                <th className="py-3 pr-4">Username</th>
                <th className="py-3 pr-4">Vai trò</th>
                <th className="py-3 pr-4">Đăng nhập qua</th>
                <th className="py-3">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-stone-50/70">
                  <td className="py-3 pr-4 font-semibold text-stone-900">
                    {u.fullName}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-stone-600">
                    @{u.username}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        u.role === 'ADMIN'
                          ? 'bg-stone-900 text-white'
                          : u.role === 'HOST'
                            ? 'bg-[#d96b43]/15 text-[#d96b43]'
                            : 'bg-[#1f4d3a]/10 text-[#1f4d3a]'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-stone-600">
                    {u.providers.join(', ')}
                  </td>
                  <td className="py-3 text-xs text-stone-500">
                    {u.email || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
