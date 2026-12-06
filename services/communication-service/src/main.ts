import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/http-exception.filter';
import { RealtimeService } from './realtime/realtime.service';
import { ChatService } from './chat/chat.service';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

async function bootstrap() {
  const logger = new Logger('CommunicationServiceBootstrap');
  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new ApiExceptionFilter());

  const realtimeService = app.get(RealtimeService);
  const chatService = app.get(ChatService);

  realtimeService.attach(app.getHttpServer(), {
    canJoinConversation: (conversationId, user) =>
      chatService.canAccessConversation(conversationId, user),
    sendMessage: (conversationId, content, user) =>
      chatService.sendMessage(conversationId, { content }, {
        userId: user.userId,
        userName: user.fullName,
        role: user.role,
      }),
  });

  const port = Number(process.env.COMMUNICATION_SERVICE_PORT || 4006);
  await app.listen(port);

  logger.log(
    `Notification & Live Chat Service (HTTP + Socket.IO) is running on http://localhost:${port}`
  );
}

bootstrap();
