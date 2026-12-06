import { Module } from '@nestjs/common';
import { HomestayController } from './homestay/homestay.controller';
import { HomestayService } from './homestay/homestay.service';
import { HOMESTAY_REPOSITORY } from './homestay/repositories/homestay.repository.interface';
import { InMemoryHomestayRepository } from './homestay/repositories/in-memory-homestay.repository';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController, HomestayController],
  providers: [
    HomestayService,
    {
      provide: HOMESTAY_REPOSITORY,
      useClass: InMemoryHomestayRepository,
    },
  ],
})
export class AppModule {}
