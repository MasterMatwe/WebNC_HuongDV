import { Controller, Get, Inject } from '@nestjs/common';
import { NotificationService } from './notification/notification.service';
import { ChatService } from './chat/chat.service';
import { RealtimeService } from './realtime/realtime.service';
import { MongoCommunicationRepository } from './repositories/mongo-communication.repository';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(MongoCommunicationRepository)
    private readonly repo: MongoCommunicationRepository,
    @Inject(NotificationService)
    private readonly notificationService: NotificationService,
    @Inject(ChatService) private readonly chatService: ChatService,
    @Inject(RealtimeService) private readonly realtime: RealtimeService
  ) {}

  @Get()
  async check() {
    const [chatStats, totalNotifications] = await Promise.all([
      this.chatService.getStats(),
      this.notificationService.count(),
    ]);
    return {
      service: 'communication-service',
      status: 'up',
      storageDriver: this.repo.getDriverName(),
      onlineUsers: this.realtime.getOnlineUserCount(),
      totalNotifications,
      totalConversations: chatStats.totalConversations,
      totalMessages: chatStats.totalMessages,
      timestamp: new Date().toISOString(),
    };
  }
}
