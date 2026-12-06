import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { AUTH_REPOSITORY } from './repositories/auth.repository.interface';
import { InMemoryAuthRepository } from './repositories/in-memory-auth.repository';
import { GoogleOAuthProvider } from './oauth/google-oauth.provider';
import { FacebookOAuthProvider } from './oauth/facebook-oauth.provider';
import { OAuthProviderRegistry } from './oauth/oauth-provider.registry';
import {
  ConsoleEventPublisher,
  EVENT_PUBLISHER,
} from './events/event-publisher';

@Module({
  controllers: [AuthController],
  providers: [
    PasswordService,
    TokenService,
    GoogleOAuthProvider,
    FacebookOAuthProvider,
    OAuthProviderRegistry,
    AuthService,
    {
      // Swap InMemoryAuthRepository with PrismaPostgresAuthRepository when connecting DB later
      provide: AUTH_REPOSITORY,
      useClass: InMemoryAuthRepository,
    },
    {
      // Swap ConsoleEventPublisher with RabbitMqEventPublisher / KafkaEventPublisher later
      provide: EVENT_PUBLISHER,
      useClass: ConsoleEventPublisher,
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
