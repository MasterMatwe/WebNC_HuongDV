'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CalendarCheck,
  MessageCircle,
  Star,
  X,
} from 'lucide-react';
import { NotificationItem } from '@homestay/shared-types';
import { useRealtime } from '@/components/providers/realtime-provider';

export function LiveNotificationToast() {
  const { socket } = useRealtime();
  const router = useRouter();
  const pathname = usePathname();
  const [toasts, setToasts] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!socket) return;

    const handleNew = (payload: { notification?: NotificationItem }) => {
      const item = payload?.notification;
      if (!item) return;

      // Avoid interrupting with chat toast if user is already on the Messages page
      if (item.type === 'NEW_MESSAGE' && pathname === '/messages') {
        return;
      }

      setToasts((prev) => [item, ...prev.filter((t) => t.id !== item.id)].slice(0, 3));

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 6000);
    };

    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, [socket, pathname]);

  if (toasts.length === 0) return null;

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleOpen = async (item: NotificationItem) => {
    dismiss(item.id);
    fetch(`/api/notifications/${item.id}/read`, { method: 'PATCH' }).catch(
      () => {}
    );
    if (item.link) {
      router.push(item.link);
    }
  };

  const renderIcon = (type: NotificationItem['type']) => {
    if (type === 'NEW_MESSAGE') {
      return <MessageCircle className="h-4 w-4 text-[#1f4d3a]" />;
    }
    if (type === 'NEW_REVIEW' || type === 'REVIEW_REPLY') {
      return <Star className="h-4 w-4 text-amber-500" />;
    }
    if (
      type === 'BOOKING_CREATED' ||
      type === 'BOOKING_CONFIRMED' ||
      type === 'BOOKING_CANCELLED'
    ) {
      return <CalendarCheck className="h-4 w-4 text-[#d96b43]" />;
    }
    return <Bell className="h-4 w-4 text-[#1f4d3a]" />;
  };

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2.5 sm:w-96"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl shadow-stone-300/50 transition-all"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#faf8f5] border border-stone-200/70">
            {renderIcon(item.type)}
          </span>

          <button
            type="button"
            onClick={() => handleOpen(item)}
            className="min-w-0 flex-1 text-left cursor-pointer"
          >
            <p className="text-xs font-bold text-stone-900">{item.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
              {item.message}
            </p>
          </button>

          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => dismiss(item.id)}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
