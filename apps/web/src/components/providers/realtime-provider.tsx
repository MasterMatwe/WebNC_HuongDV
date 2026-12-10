'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './auth-provider';

interface RealtimeContextValue {
  socket: Socket | null;
  connected: boolean;
  onlineUserIds: string[];
  isUserOnline: (userId?: string) => boolean;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  socket: null,
  connected: false,
  onlineUserIds: [],
  isUserOnline: () => false,
});

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  const userId = user?.id ?? null;
  const userFullName = user?.fullName ?? undefined;

  useEffect(() => {
    if (!userId) {
      setSocket(null);
      setConnected(false);
      setOnlineUserIds([]);
      return;
    }

    let active = true;
    let activeSocket: Socket | null = null;

    async function connect() {
      try {
        const res = await fetch('/api/chat/ws-token', { cache: 'no-store' });
        if (!res.ok || !active) return;

        const json = await res.json();
        const token = json?.data?.token as string | undefined;
        const realtimeUrl =
          (json?.data?.realtimeUrl as string | undefined) ||
          'http://localhost:4006';

        if (!token || !active) return;

        const instance = io(realtimeUrl, {
          path: '/socket.io',
          transports: ['websocket', 'polling'],
          auth: {
            token,
            fullName: userFullName,
          },
          reconnection: true,
          reconnectionDelay: 1500,
        });

        activeSocket = instance;

        instance.on('connect', () => {
          if (active) setConnected(true);
        });

        instance.on('disconnect', () => {
          if (active) setConnected(false);
        });

        instance.on(
          'presence:update',
          (payload: { onlineUserIds?: string[] }) => {
            if (active && Array.isArray(payload?.onlineUserIds)) {
              setOnlineUserIds(payload.onlineUserIds);
            }
          }
        );

        if (active) {
          setSocket(instance);
        }
      } catch {
        // Fallback silently if realtime server is temporarily unreachable
      }
    }

    connect();

    return () => {
      active = false;
      if (activeSocket) {
        activeSocket.disconnect();
      }
      setSocket(null);
      setConnected(false);
    };
  }, [userId, userFullName]);

  const onlineUserSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const isUserOnline = useCallback(
    (id?: string) => Boolean(id && onlineUserSet.has(id)),
    [onlineUserSet]
  );

  const value = useMemo(
    () => ({ socket, connected, onlineUserIds, isUserOnline }),
    [socket, connected, onlineUserIds, isUserOnline]
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
