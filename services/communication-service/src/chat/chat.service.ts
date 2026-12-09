import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChatConversation, ChatMessage } from '@homestay/shared-types';
import { SqliteMap } from '@homestay/shared-database';
import {
  CreateConversationInput,
  SendMessageInput,
} from '@homestay/shared-validation';
import { NotificationService } from '../notification/notification.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class ChatService implements OnModuleInit {
  private readonly logger = new Logger(ChatService.name);
  private readonly conversations = new SqliteMap<ChatConversation>(
    'chat_conversations',
    ['homestayId', 'lastMessageAt']
  );
  private readonly messagesByConv = new SqliteMap<ChatMessage[]>(
    'chat_messages'
  );

  constructor(
    @Inject(NotificationService)
    private readonly notificationService: NotificationService,
    @Inject(RealtimeService)
    private readonly realtime: RealtimeService
  ) {}

  onModuleInit(): void {
    if (this.conversations.size > 0) return;

    const now = Date.now();
    const convId = 'conv_seed_01';
    const conv: ChatConversation = {
      id: convId,
      homestayId: 'hst_dalat_01',
      homestayTitle: 'Nhà Gỗ Thông Reo',
      participants: [
        { userId: 'usr_demo_guest_01', name: 'Nguyễn Minh Anh', role: 'GUEST' },
        { userId: 'usr_demo_host_01', name: 'Trần Quốc Bảo', role: 'HOST' },
      ],
      lastMessagePreview:
        'Dạ anh chuẩn bị sẵn bếp than BBQ cho gia đình mình vào buổi tối nhé!',
      lastMessageAt: new Date(now - 1800_000).toISOString(),
      createdAt: new Date(now - 7200_000).toISOString(),
    };

    const seedMsgs: ChatMessage[] = [
      {
        id: 'msg_seed_01',
        conversationId: convId,
        senderId: 'usr_demo_guest_01',
        senderName: 'Nguyễn Minh Anh',
        content:
          'Chào anh Bảo, Nhà Gỗ Thông Reo có sẵn bếp nướng BBQ ngoài sân vườn không ạ?',
        createdAt: new Date(now - 3600_000).toISOString(),
      },
      {
        id: 'msg_seed_02',
        conversationId: convId,
        senderId: 'usr_demo_host_01',
        senderName: 'Trần Quốc Bảo',
        content:
          'Dạ anh chuẩn bị sẵn bếp than BBQ cho gia đình mình vào buổi tối nhé!',
        createdAt: new Date(now - 1800_000).toISOString(),
      },
    ];

    this.conversations.set(convId, conv);
    this.messagesByConv.set(convId, seedMsgs);
    this.logger.log(
      'In-Memory Chat Store initialized with 1 sample conversation (khachhang <-> chuhomestay)'
    );
  }

  listConversationsForUser(userId: string): ChatConversation[] {
    return Array.from(this.conversations.values())
      .filter((c) => c.participants.some((p) => p.userId === userId))
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime()
      );
  }

  startOrGetConversation(
    input: CreateConversationInput,
    sender: { userId: string; userName: string; role: 'GUEST' | 'HOST' | 'ADMIN' }
  ): { conversation: ChatConversation; messages: ChatMessage[] } {
    // Reuse existing conversation for the same homestay and pair of users
    for (const conv of this.conversations.values()) {
      const sameHomestay = conv.homestayId === input.homestayId;
      const hasSender = conv.participants.some((p) => p.userId === sender.userId);
      const hasRecipient = conv.participants.some(
        (p) => p.userId === input.recipientId
      );
      if (sameHomestay && hasSender && hasRecipient) {
        if (input.initialMessage?.trim()) {
          this.sendMessage(conv.id, { content: input.initialMessage }, sender);
        }
        const currentConversation =
          this.conversations.get(conv.id) || conv;
        return {
          conversation: currentConversation,
          messages: this.messagesByConv.get(conv.id) || [],
        };
      }
    }

    const now = new Date().toISOString();
    const id = `conv_${randomUUID().slice(0, 10)}`;
    const conversation: ChatConversation = {
      id,
      homestayId: input.homestayId,
      homestayTitle: input.homestayTitle,
      participants: [
        { userId: sender.userId, name: sender.userName, role: sender.role },
        {
          userId: input.recipientId,
          name: input.recipientName,
          role: input.recipientRole,
        },
      ],
      lastMessageAt: now,
      createdAt: now,
    };

    this.conversations.set(id, conversation);
    this.messagesByConv.set(id, []);

    if (input.initialMessage?.trim()) {
      this.sendMessage(id, { content: input.initialMessage }, sender);
    }

    return {
      conversation,
      messages: this.messagesByConv.get(id) || [],
    };
  }

  canAccessConversation(
    conversationId: string,
    actor: { userId: string; role: string }
  ): boolean {
    const conv = this.conversations.get(conversationId);
    if (!conv) return false;
    return (
      actor.role === 'ADMIN' ||
      conv.participants.some((p) => p.userId === actor.userId)
    );
  }

  getConversationMessages(
    conversationId: string,
    actor: { userId: string; role: string }
  ): { conversation: ChatConversation; messages: ChatMessage[] } {
    const conv = this.conversations.get(conversationId);
    if (!conv) {
      throw new NotFoundException('Không tìm thấy cuộc trò chuyện');
    }

    const isMember = conv.participants.some((p) => p.userId === actor.userId);
    if (!isMember && actor.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không thuộc cuộc trò chuyện này');
    }

    return {
      conversation: conv,
      messages: this.messagesByConv.get(conversationId) || [],
    };
  }

  sendMessage(
    conversationId: string,
    input: SendMessageInput,
    sender: { userId: string; userName: string; role: string }
  ): ChatMessage {
    const conv = this.conversations.get(conversationId);
    if (!conv) {
      throw new NotFoundException('Không tìm thấy cuộc trò chuyện');
    }

    const isMember = conv.participants.some((p) => p.userId === sender.userId);
    if (!isMember && sender.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền nhắn tin trong phòng này');
    }

    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: `msg_${randomUUID().slice(0, 12)}`,
      conversationId,
      senderId: sender.userId,
      senderName: sender.userName,
      content: input.content.trim(),
      createdAt: now,
    };

    const list = this.messagesByConv.get(conversationId) || [];
    list.push(message);
    this.messagesByConv.set(conversationId, list);

    conv.lastMessagePreview = message.content.slice(0, 100);
    conv.lastMessageAt = now;
    this.conversations.set(conv.id, conv);

    // Push instant real-time WebSocket message to all conversation participants
    this.realtime.emitChatMessage(conv, message);

    // Notify other participants
    for (const participant of conv.participants) {
      if (participant.userId !== sender.userId) {
        this.notificationService.create({
          userId: participant.userId,
          type: 'NEW_MESSAGE',
          title: `Tin nhắn mới từ ${sender.userName}`,
          message: `${conv.homestayTitle}: "${message.content.slice(0, 70)}${
            message.content.length > 70 ? '...' : ''
          }"`,
          link: `/messages?conversationId=${conv.id}`,
        });
      }
    }

    return message;
  }

  getStats() {
    let totalMessages = 0;
    for (const list of this.messagesByConv.values()) {
      totalMessages += list.length;
    }
    return {
      totalConversations: this.conversations.size,
      totalMessages,
    };
  }
}
