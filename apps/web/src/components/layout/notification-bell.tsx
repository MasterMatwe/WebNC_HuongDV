'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck } from 'lucide-react';
import { NotificationItem } from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import { useRealtime } from '@/components/providers/realtime-provider';
import { formatDateTimeDMY } from '@/lib/format';

export function NotificationBell() {
  const { user } = useAuth();
  const { socket, connected } = useRealtime();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const userId = user?.id ?? null;

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setItems(json?.data?.items || []);
        setUnreadCount(json?.data?.unreadCount || 0);
      }
    } catch {
      // ignore transient errors
    }
  }, [userId]);

  // Load initial notifications on sign-in, and clear state cleanly on sign-out
  useEffect(() => {
    if (!userId) {
      setItems([]);
      setUnreadCount(0);
      setOpen(false);
      return;
    }
    fetchNotifications();
  }, [userId, fetchNotifications]);

  // Listen to live WebSocket notifications (zero polling!)
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (payload: {
      notification?: NotificationItem;
    }) => {
      const incoming = payload?.notification;
      if (!incoming) return;

      setItems((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
      if (!incoming.read) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleReadSync = (payload: { notificationId?: string }) => {
      if (!payload?.notificationId) return;
      setItems((prev) => {
        const next = prev.map((n) =>
          n.id === payload.notificationId ? { ...n, read: true } : n
        );
        setUnreadCount(next.filter((n) => !n.read).length);
        return next;
      });
    };

    const handleReadAllSync = () => {
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('notification:read', handleReadSync);
    socket.on('notification:read_all', handleReadAllSync);
    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('notification:read', handleReadSync);
      socket.off('notification:read_all', handleReadAllSync);
    };
  }, [socket]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!user) return null;

  const handleOpenItem = async (item: NotificationItem) => {
    if (!item.read) {
      await fetch(`/api/notifications/${item.id}/read`, { method: 'PATCH' });
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    setOpen(false);
    if (item.link) {
      router.push(item.link);
    }
  };

  const handleReadAll = async () => {
    await fetch('/api/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Thông báo"
        onClick={() => {
          setOpen((prev) => !prev);
          if (!open) fetchNotifications();
        }}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-colors hover:border-[#1f4d3a]/40 hover:text-[#1f4d3a] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d96b43] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl shadow-stone-300/40 z-50 sm:w-96">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-stone-900">
                Thông báo ({unreadCount})
              </p>
              {connected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleReadAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f4d3a] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
            {items.length === 0 ? (
              <p className="p-6 text-center text-xs text-stone-500">
                Bạn chưa có thông báo nào.
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenItem(item)}
                  className={`block w-full px-4 py-3 text-left transition-colors hover:bg-stone-50 cursor-pointer ${
                    item.read ? 'bg-white' : 'bg-[#1f4d3a]/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-stone-900">
                      {item.title}
                    </p>
                    {!item.read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#d96b43]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[10px] text-stone-400">
                    {formatDateTimeDMY(item.createdAt)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
