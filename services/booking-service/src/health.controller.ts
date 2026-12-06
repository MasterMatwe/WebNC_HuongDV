import { Controller, Get, Inject } from '@nestjs/common';
import { BookingService } from './booking/booking.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(BookingService) private readonly bookingService: BookingService
  ) {}

  @Get()
  async check() {
    const diagnostics = await this.bookingService.getDiagnostics();
    return {
      service: 'booking-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      totalBookings: diagnostics.totalBookings,
      timestamp: new Date().toISOString(),
    };
  }
}
