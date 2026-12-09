import { Module } from '@nestjs/common';
import { HomestayController } from './homestay/homestay.controller';
import { HomestayService } from './homestay/homestay.service';
import { HOMESTAY_REPOSITORY } from './homestay/repositories/homestay.repository.interface';
import { MongoHomestayRepository } from './homestay/repositories/mongo-homestay.repository';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController, HomestayController],
  providers: [
    HomestayService,
    {
      provide: HOMESTAY_REPOSITORY,
      useClass: MongoHomestayRepository,
    },
  ],
})
export class AppModule {}
