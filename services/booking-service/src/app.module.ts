import { Module } from '@nestjs/common';
import { BookingController } from './booking/booking.controller';
import { BookingService } from './booking/booking.service';
import { HealthController } from './health.controller';
import { BOOKING_REPOSITORY } from './booking/repositories/booking.repository.interface';
import { SqliteBookingRepository } from './booking/repositories/sqlite-booking.repository';
import {
  BOOKING_LOCK,
  InMemoryBookingLock,
} from './booking/locks/booking-lock.service';

@Module({
  controllers: [HealthController, BookingController],
  providers: [
    BookingService,
    {
      provide: BOOKING_REPOSITORY,
      useClass: SqliteBookingRepository,
    },
    {
      provide: BOOKING_LOCK,
      useClass: InMemoryBookingLock,
    },
  ],
})
export class AppModule {}
