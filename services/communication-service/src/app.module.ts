import { Module } from '@nestjs/common';
import { NotificationController } from './notification/notification.controller';
import { NotificationService } from './notification/notification.service';
import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';
import { RealtimeService } from './realtime/realtime.service';
import { HealthController } from './health.controller';
import { MongoCommunicationRepository } from './repositories/mongo-communication.repository';

@Module({
  controllers: [HealthController, NotificationController, ChatController],
  providers: [
    MongoCommunicationRepository,
    RealtimeService,
    NotificationService,
    ChatService,
  ],
})
export class AppModule {}
