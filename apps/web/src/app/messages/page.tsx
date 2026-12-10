'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Home,
  Loader2,
  MessageCircle,
  Send,
  User as UserIcon,
} from 'lucide-react';
import { ChatConversation, ChatMessage } from '@homestay/shared-types';
import { useAuth } from '@/components/providers/auth-provider';
import { useRealtime } from '@/components/providers/realtime-provider';

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const { socket, connected, isUserOnline } = useRealtime();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get('conversationId')
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeConv, setActiveConv] = useState<ChatConversation | null>(null);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingSentRef = useRef(false);
  const latestConvIdRef = useRef<string | null>(selectedId);

  useEffect(() => {
    latestConvIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const userId = user?.id ?? null;

  const loadConversations = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch('/api/chat/conversations', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const list: ChatConversation[] = json?.data?.items || [];
        setConversations(list);
        setSelectedId((prev) => prev || list[0]?.id || null);
      }
    } finally {
      setLoadingList(false);
    }
  }, [userId]);

  const loadMessages = useCallback(async (convId: string) => {
    const res = await fetch(
      `/api/chat/conversations/${encodeURIComponent(convId)}/messages`,
      { cache: 'no-store' }
    );
    if (res.ok && latestConvIdRef.current === convId) {
      const json = await res.json();
      setActiveConv(json.data.conversation);
      setMessages(json.data.messages || []);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (userId) {
      loadConversations();
    }
  }, [userId, loadConversations]);

  // Load initial thread history + join WebSocket room for selected conversation
  useEffect(() => {
    if (!userId || !selectedId) return;
    setTypingUser(null);
    loadMessages(selectedId);

    if (socket && connected) {
      socket.emit('chat:join', { conversationId: selectedId });
    }

    return () => {
      if (socket) {
        socket.emit('chat:stop_typing', { conversationId: selectedId });
        socket.emit('chat:leave', { conversationId: selectedId });
      }
    };
  }, [userId, selectedId, socket, connected, loadMessages]);

  // Real-time WebSocket listeners for incoming messages & typing indicators
  useEffect(() => {
    if (!socket) return;

    const handleIncomingMessage = (payload: {
      conversation: ChatConversation;
      message: ChatMessage;
    }) => {
      const { conversation, message } = payload;

      // Update conversation sidebar order & preview immediately
      setConversations((prev) => {
        const without = prev.filter((c) => c.id !== conversation.id);
        return [conversation, ...without];
      });

      // Append message to active chat thread if matching
      if (message.conversationId === selectedId) {
        setActiveConv(conversation);
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        setTypingUser(null);
      }
    };

    const handleTyping = (payload: {
      conversationId: string;
      userId: string;
      userName: string;
    }) => {
      if (payload.conversationId === selectedId && payload.userId !== user?.id) {
        setTypingUser(payload.userName);
      }
    };

    const handleStopTyping = (payload: {
      conversationId: string;
      userId: string;
    }) => {
      if (payload.conversationId === selectedId && payload.userId !== user?.id) {
        setTypingUser(null);
      }
    };

    socket.on('chat:message', handleIncomingMessage);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:stop_typing', handleStopTyping);

    return () => {
      socket.off('chat:message', handleIncomingMessage);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:stop_typing', handleStopTyping);
    };
  }, [socket, selectedId, user?.id]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!socket || !connected || !selectedId) return;

    if (!isTypingSentRef.current && value.trim()) {
      socket.emit('chat:typing', { conversationId: selectedId });
      isTypingSentRef.current = true;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingSentRef.current) {
        socket.emit('chat:stop_typing', { conversationId: selectedId });
        isTypingSentRef.current = false;
      }
    }, 1500);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedId || !draft.trim()) return;

    const textToSend = draft.trim();
    setSending(true);

    if (socket && connected && isTypingSentRef.current) {
      socket.emit('chat:stop_typing', { conversationId: selectedId });
      isTypingSentRef.current = false;
    }

    const sendViaHttpFallback = async () => {
      const res = await fetch(
        `/api/chat/conversations/${encodeURIComponent(selectedId)}/messages`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-user-name': encodeURIComponent(user.fullName),
          },
          body: JSON.stringify({ content: textToSend }),
        }
      );
      if (res.ok) {
        setDraft('');
        await Promise.all([loadMessages(selectedId), loadConversations()]);
      }
    };

    try {
      if (socket && connected) {
        try {
          // Instant send over WebSocket with 5s ack timeout
          await new Promise<void>((resolve, reject) => {
            const ackTimer = setTimeout(
              () => reject(new Error('WS_TIMEOUT')),
              5000
            );
            socket.emit(
              'chat:send',
              { conversationId: selectedId, content: textToSend },
              (ack?: { ok?: boolean; error?: string }) => {
                clearTimeout(ackTimer);
                if (ack?.ok) resolve();
                else reject(new Error(ack?.error || 'Gửi thất bại'));
              }
            );
          });
          setDraft('');
        } catch {
          await sendViaHttpFallback();
        }
      } else {
        await sendViaHttpFallback();
      }
    } finally {
      setSending(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
      </div>
    );
  }

  const getOtherParticipant = (conv: ChatConversation) =>
    conv.participants.find((p) => p.userId !== user.id) || conv.participants[0];

  const activeOther = activeConv ? getOtherParticipant(activeConv) : null;
  const activeOtherOnline = isUserOnline(activeOther?.userId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Tin nhắn trực tiếp
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Trao đổi nhanh chóng giữa Khách thuê và Chủ Homestay.
        </p>
      </div>

      <div className="grid min-h-[560px] overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm lg:grid-cols-12">
        {/* Conversation List */}
        <div className="border-b border-stone-200 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-stone-500">
            <span>Hội thoại ({conversations.length})</span>
            <span
              title={connected ? 'Đã kết nối trực tuyến' : 'Đang kết nối lại...'}
              className={`h-2.5 w-2.5 rounded-full ${
                connected
                  ? 'bg-emerald-500'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
          </div>

          {loadingList ? (
            <div className="space-y-3 p-4">
              <div className="h-16 animate-pulse rounded-xl bg-stone-100" />
              <div className="h-16 animate-pulse rounded-xl bg-stone-100" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center">
              <MessageCircle className="mx-auto h-8 w-8 text-stone-300" />
              <p className="mt-2 text-xs text-stone-500">
                Bạn chưa có cuộc trò chuyện nào. Hãy mở một homestay và bấm
                &ldquo;Nhắn tin với Chủ nhà&rdquo;.
              </p>
              <Link
                href="/explore"
                className="mt-4 inline-block rounded-full bg-[#1f4d3a] px-4 py-2 text-xs font-semibold text-white"
              >
                Khám phá Homestay
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {conversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const online = isUserOnline(other?.userId);
                const active = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={`block w-full p-4 text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#1f4d3a]/8' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-stone-900">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            online ? 'bg-emerald-500' : 'bg-stone-300'
                          }`}
                          title={online ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                        />
                        {other?.name || 'Thành viên'}
                      </span>
                      <span className="text-[10px] text-stone-400">
                        {new Date(conv.lastMessageAt).toLocaleTimeString(
                          'vi-VN',
                          {
                            hour: '2-digit',
                            minute: '2-digit',
                          }
                        )}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#1f4d3a]">
                      {conv.homestayTitle}
                    </p>
                    {conv.lastMessagePreview && (
                      <p className="mt-1 line-clamp-1 text-xs text-stone-500">
                        {conv.lastMessagePreview}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Message Thread */}
        <div className="flex flex-col lg:col-span-8">
          {activeConv ? (
            <>
              <div className="flex items-center justify-between border-b border-stone-100 bg-[#faf8f5] px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f4d3a] text-white">
                      <UserIcon className="h-5 w-5" />
                    </span>
                    <span
                      className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                        activeOtherOnline ? 'bg-emerald-500' : 'bg-stone-300'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-stone-900">
                        {activeOther?.name}
                      </p>
                      <span
                        className={`text-[11px] font-semibold ${
                          activeOtherOnline
                            ? 'text-emerald-600'
                            : 'text-stone-400'
                        }`}
                      >
                        {activeOtherOnline ? '• Đang trực tuyến' : '• Ngoại tuyến'}
                      </span>
                    </div>
                    <Link
                      href={`/homestays/${activeConv.homestayId}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1f4d3a] hover:underline"
                    >
                      <Home className="h-3 w-3" />
                      {activeConv.homestayTitle}
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5 max-h-[420px]">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-stone-400">
                    Hãy gửi tin nhắn đầu tiên để bắt đầu trò chuyện trực tiếp!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === user.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#1f4d3a] text-white'
                              : 'bg-stone-100 text-stone-800'
                          }`}
                        >
                          <p>{msg.content}</p>
                        </div>
                        <span className="mt-1 px-1 text-[10px] text-stone-400">
                          {msg.senderName} •{' '}
                          {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    );
                  })
                )}

                {typingUser && (
                  <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
                    <span className="inline-flex gap-1 rounded-full bg-stone-100 px-3 py-1.5">
                      <span>{typingUser} đang nhập</span>
                      <span className="animate-pulse">...</span>
                    </span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-stone-100 p-4"
              >
                <input
                  type="text"
                  placeholder="Nhập tin nhắn trực tiếp..."
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  className="flex-1 rounded-full border border-stone-200 bg-[#faf8f5] px-4 py-2.5 text-sm outline-none focus:border-[#1f4d3a] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1f4d3a] px-5 text-sm font-semibold text-white hover:bg-[#173b2c] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  Gửi
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-stone-400">
              <MessageCircle className="h-10 w-10 text-stone-200" />
              <p className="mt-2 text-sm">
                Chọn một cuộc trò chuyện để bắt đầu Live Chat
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1f4d3a]" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
