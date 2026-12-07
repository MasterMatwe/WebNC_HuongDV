import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ProxyService } from './proxy/proxy.service';
import { AuthGatewayController } from './proxy/auth-gateway.controller';
import { HomestayGatewayController } from './proxy/homestay-gateway.controller';
import { SearchGatewayController } from './proxy/search-gateway.controller';
import { BookingGatewayController } from './proxy/booking-gateway.controller';
import { ReviewGatewayController } from './proxy/review-gateway.controller';
import { CommunicationGatewayController } from './proxy/communication-gateway.controller';
import { PaymentGatewayController } from './proxy/payment-gateway.controller';
import { AdminGatewayController } from './proxy/admin-gateway.controller';
import { HealthController } from './health/health.controller';
import { JwtAuthGuard } from './common/jwt-auth.guard';
import { AdminGuard } from './common/admin.guard';
import { LoggingInterceptor } from './common/logging.interceptor';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 150,
      },
    ]),
  ],
  controllers: [
    HealthController,
    AuthGatewayController,
    HomestayGatewayController,
    SearchGatewayController,
    BookingGatewayController,
    ReviewGatewayController,
    CommunicationGatewayController,
    PaymentGatewayController,
    AdminGatewayController,
  ],
  providers: [
    ProxyService,
    JwtAuthGuard,
    AdminGuard,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}
