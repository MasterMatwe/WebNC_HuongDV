import { Controller, Get, Inject } from '@nestjs/common';
import { HomestayService } from './homestay/homestay.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(HomestayService) private readonly homestayService: HomestayService
  ) {}

  @Get()
  async check() {
    const diagnostics = await this.homestayService.getDiagnostics();
    return {
      service: 'homestay-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      totalHomestays: diagnostics.totalHomestays,
      timestamp: new Date().toISOString(),
    };
  }
}
