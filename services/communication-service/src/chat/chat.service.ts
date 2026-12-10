import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChatConversation, ChatMessage } from '@homestay/shared-types';
import {
  CreateConversationInput,
  SendMessageInput,
} from '@homestay/shared-validation';
import { NotificationService } from '../notification/notification.service';
import { RealtimeService } from '../realtime/realtime.service';
import { MongoCommunicationRepository } from '../repositories/mongo-communication.repository';

@Injectable()
export class ChatService {
  constructor(
    @Inject(MongoCommunicationRepository)
    private readonly repo: MongoCommunicationRepository,
    @Inject(NotificationService)
    private readonly notificationService: NotificationService,
    @Inject(RealtimeService)
    private readonly realtime: RealtimeService
  ) {}

  async listConversationsForUser(userId: string): Promise<ChatConversation[]> {
    return this.repo.listConversationsByUser(userId);
  }

  async startOrGetConversation(
    input: CreateConversationInput,
    sender: {
      userId: string;
      userName: string;
      role: 'GUEST' | 'HOST' | 'ADMIN';
    }
  ): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
    const existing = await this.repo.findConversationByHomestayAndUsers(
      input.homestayId,
      sender.userId,
      input.recipientId
    );

    if (existing) {
      if (input.initialMessage?.trim()) {
        await this.sendMessage(
          existing.id,
          { content: input.initialMessage },
          sender
        );
      }
      const updatedConv =
        (await this.repo.findConversationById(existing.id)) || existing;
      const messages = await this.repo.listMessagesByConversation(existing.id);
      return { conversation: updatedConv, messages };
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

    await this.repo.createConversation(conversation);

    if (input.initialMessage?.trim()) {
      await this.sendMessage(id, { content: input.initialMessage }, sender);
    }

    const latestConv = (await this.repo.findConversationById(id)) || conversation;
    const messages = await this.repo.listMessagesByConversation(id);
    return { conversation: latestConv, messages };
  }

  async canAccessConversation(
    conversationId: string,
    actor: { userId: string; role: string }
  ): Promise<boolean> {
    const conv = await this.repo.findConversationById(conversationId);
    if (!conv) return false;
    return (
      actor.role === 'ADMIN' ||
      conv.participants.some((p) => p.userId === actor.userId)
    );
  }

  async getConversationMessages(
    conversationId: string,
    actor: { userId: string; role: string }
  ): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
    const conv = await this.repo.findConversationById(conversationId);
    if (!conv) {
      throw new NotFoundException('Không tìm thấy cuộc trò chuyện');
    }

    const isMember = conv.participants.some((p) => p.userId === actor.userId);
    if (!isMember && actor.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không thuộc cuộc trò chuyện này');
    }

    const messages = await this.repo.listMessagesByConversation(conversationId);
    return { conversation: conv, messages };
  }

  async sendMessage(
    conversationId: string,
    input: SendMessageInput,
    sender: { userId: string; userName: string; role: string }
  ): Promise<ChatMessage> {
    const conv = await this.repo.findConversationById(conversationId);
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

    await this.repo.createMessage(message);

    const updatedConv =
      (await this.repo.updateConversationLastMessage(
        conversationId,
        message.content.slice(0, 100),
        now
      )) || {
        ...conv,
        lastMessagePreview: message.content.slice(0, 100),
        lastMessageAt: now,
      };

    // Push instant real-time WebSocket message to all conversation participants
    this.realtime.emitChatMessage(updatedConv, message);

    // Notify other participants concurrently
    const recipients = updatedConv.participants.filter(
      (participant) => participant.userId !== sender.userId
    );
    await Promise.all(
      recipients.map((participant) =>
        this.notificationService.create({
          userId: participant.userId,
          type: 'NEW_MESSAGE',
          title: `Tin nhắn mới từ ${sender.userName}`,
          message: `${updatedConv.homestayTitle}: "${message.content.slice(0, 70)}${
            message.content.length > 70 ? '...' : ''
          }"`,
          link: `/messages?conversationId=${updatedConv.id}`,
        })
      )
    );

    return message;
  }

  async getStats() {
    return this.repo.getChatStats();
  }
}
