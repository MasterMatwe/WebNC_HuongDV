import { Module } from '@nestjs/common';
import { NotificationController } from './notification/notification.controller';
import { NotificationService } from './notification/notification.service';
import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';
import { RealtimeService } from './realtime/realtime.service';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController, NotificationController, ChatController],
  providers: [RealtimeService, NotificationService, ChatService],
})
export class AppModule {}
