import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PaymentController } from './payment/payment.controller';
import { PaymentService } from './payment/payment.service';
import { PAYMENT_REPOSITORY } from './payment/repositories/payment.repository.interface';
import { SqlitePaymentRepository } from './payment/repositories/sqlite-payment.repository';

@Module({
  controllers: [HealthController, PaymentController],
  providers: [
    PaymentService,
    {
      provide: PAYMENT_REPOSITORY,
      useClass: SqlitePaymentRepository,
    },
  ],
})
export class AppModule {}
