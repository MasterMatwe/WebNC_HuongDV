import { Controller, Get, Inject } from '@nestjs/common';
import { PaymentService } from './payment/payment.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(PaymentService) private readonly paymentService: PaymentService
  ) {}

  @Get()
  async check() {
    const diagnostics = await this.paymentService.getDiagnostics();
    return {
      service: 'payment-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      totalPayments: diagnostics.totalPayments,
      timestamp: new Date().toISOString(),
    };
  }
}
