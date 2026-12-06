import { Controller, Get, Inject } from '@nestjs/common';
import { NotificationService } from './notification/notification.service';
import { ChatService } from './chat/chat.service';
import { RealtimeService } from './realtime/realtime.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(NotificationService)
    private readonly notificationService: NotificationService,
    @Inject(ChatService) private readonly chatService: ChatService,
    @Inject(RealtimeService) private readonly realtime: RealtimeService
  ) {}

  @Get()
  check() {
    const chatStats = this.chatService.getStats();
    return {
      service: 'communication-service',
      status: 'up',
      storageDriver: 'in-memory + Socket.IO (redis-adapter-ready)',
      onlineUsers: this.realtime.getOnlineUserCount(),
      totalNotifications: this.notificationService.count(),
      totalConversations: chatStats.totalConversations,
      totalMessages: chatStats.totalMessages,
      timestamp: new Date().toISOString(),
    };
  }
}
