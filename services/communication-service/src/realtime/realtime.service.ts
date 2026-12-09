import { Injectable, Logger } from '@nestjs/common';
import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';
import {
  ChatConversation,
  ChatMessage,
  JwtUserPayload,
  NotificationItem,
} from '@homestay/shared-types';

export interface SocketUserData {
  userId: string;
  username: string;
  fullName: string;
  role: 'GUEST' | 'HOST' | 'ADMIN';
}

export interface RealtimeChatHandlers {
  canJoinConversation: (
    conversationId: string,
    user: SocketUserData
  ) => Promise<boolean> | boolean;
  sendMessage: (
    conversationId: string,
    content: string,
    user: SocketUserData
  ) => Promise<ChatMessage> | ChatMessage;
}

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  private readonly accessSecret =
    process.env.JWT_ACCESS_SECRET ||
    'homestay-dev-access-secret-change-in-prod-32chars';

  private io: SocketIOServer | null = null;
  private readonly onlineSockets = new Map<string, Set<string>>();

  attach(httpServer: HttpServer, handlers: RealtimeChatHandlers): void {
    const webOrigin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: [webOrigin, 'http://127.0.0.1:3000'],
        credentials: true,
      },
      path: '/socket.io',
    });

    // JWT authentication middleware on WebSocket handshake
    this.io.use((socket, next) => {
      const token =
        (typeof socket.handshake.auth?.token === 'string' &&
          socket.handshake.auth.token) ||
        '';
      if (!token) {
        return next(new Error('UNAUTHORIZED: Thiếu token xác thực WebSocket'));
      }

      try {
        const payload = jwt.verify(token, this.accessSecret) as JwtUserPayload;
        if (payload.type !== 'access') {
          return next(new Error('UNAUTHORIZED: Token không hợp lệ'));
        }
        const fullName =
          (typeof socket.handshake.auth?.fullName === 'string' &&
            socket.handshake.auth.fullName.trim()) ||
          payload.username;

        socket.data.user = {
          userId: payload.sub,
          username: payload.username,
          fullName,
          role: payload.role,
        } satisfies SocketUserData;

        return next();
      } catch {
        return next(new Error('UNAUTHORIZED: Phiên đăng nhập đã hết hạn'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = socket.data.user as SocketUserData;
      this.registerOnlineSocket(user.userId, socket.id);

      // Personal room for notifications & direct chat updates
      socket.join(`user:${user.userId}`);

      // Send current online user snapshot to this client & broadcast update
      socket.emit('presence:update', {
        onlineUserIds: this.getOnlineUserIds(),
      });
      this.io?.emit('presence:update', {
        onlineUserIds: this.getOnlineUserIds(),
      });

      this.logger.log(
        `WS Connected: ${user.username} (${user.userId}) [socket=${socket.id}]`
      );

      socket.on(
        'chat:join',
        async (
          payload: { conversationId?: string },
          ack?: (res: unknown) => void
        ) => {
          const convId = payload?.conversationId;
          const allowed = convId
            ? await handlers.canJoinConversation(convId, user)
            : false;
          if (!convId || !allowed) {
            ack?.({ ok: false, error: 'Không có quyền tham gia phòng chat' });
            return;
          }
          socket.join(`conv:${convId}`);
          ack?.({ ok: true, conversationId: convId });
        }
      );

      socket.on('chat:leave', (payload: { conversationId?: string }) => {
        if (payload?.conversationId) {
          socket.leave(`conv:${payload.conversationId}`);
        }
      });

      socket.on('chat:typing', (payload: { conversationId?: string }) => {
        const convId = payload?.conversationId;
        if (!convId) return;
        socket.to(`conv:${convId}`).emit('chat:typing', {
          conversationId: convId,
          userId: user.userId,
          userName: user.fullName,
        });
      });

      socket.on('chat:stop_typing', (payload: { conversationId?: string }) => {
        const convId = payload?.conversationId;
        if (!convId) return;
        socket.to(`conv:${convId}`).emit('chat:stop_typing', {
          conversationId: convId,
          userId: user.userId,
        });
      });

      socket.on(
        'chat:send',
        async (
          payload: { conversationId?: string; content?: string },
          ack?: (res: unknown) => void
        ) => {
          try {
            const convId = payload?.conversationId?.trim();
            const content = payload?.content?.trim();
            if (!convId || !content) {
              ack?.({ ok: false, error: 'Nội dung tin nhắn không hợp lệ' });
              return;
            }
            const message = await handlers.sendMessage(convId, content, user);
            ack?.({ ok: true, message });
          } catch (err) {
            ack?.({
              ok: false,
              error:
                err instanceof Error ? err.message : 'Không thể gửi tin nhắn',
            });
          }
        }
      );

      socket.on('disconnect', () => {
        this.unregisterOnlineSocket(user.userId, socket.id);
        this.io?.emit('presence:update', {
          onlineUserIds: this.getOnlineUserIds(),
        });
        this.logger.log(
          `WS Disconnected: ${user.username} [socket=${socket.id}]`
        );
      });
    });

    this.logger.log('Socket.IO Realtime Gateway attached (path=/socket.io)');
  }

  emitNotification(notification: NotificationItem): void {
    this.io?.to(`user:${notification.userId}`).emit('notification:new', {
      notification,
    });
  }

  emitNotificationRead(userId: string, notificationId: string): void {
    this.io?.to(`user:${userId}`).emit('notification:read', {
      notificationId,
    });
  }

  emitNotificationsReadAll(userId: string): void {
    this.io?.to(`user:${userId}`).emit('notification:read_all', {});
  }

  emitChatMessage(conversation: ChatConversation, message: ChatMessage): void {
    if (!this.io) return;

    // Broadcast to each participant's personal room so both active chat window
    // and conversation sidebar update instantly without duplicate events
    const targetRooms = new Set<string>();
    for (const p of conversation.participants) {
      targetRooms.add(`user:${p.userId}`);
    }

    let emitter = this.io.to(Array.from(targetRooms));
    emitter.emit('chat:message', {
      conversation,
      message,
    });
  }

  getOnlineUserIds(): string[] {
    return Array.from(this.onlineSockets.keys());
  }

  getOnlineUserCount(): number {
    return this.onlineSockets.size;
  }

  private registerOnlineSocket(userId: string, socketId: string): void {
    const existing = this.onlineSockets.get(userId) || new Set<string>();
    existing.add(socketId);
    this.onlineSockets.set(userId, existing);
  }

  private unregisterOnlineSocket(userId: string, socketId: string): void {
    const existing = this.onlineSockets.get(userId);
    if (!existing) return;
    existing.delete(socketId);
    if (existing.size === 0) {
      this.onlineSockets.delete(userId);
    }
  }
}
