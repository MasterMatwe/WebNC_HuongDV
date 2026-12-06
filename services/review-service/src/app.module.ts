import { Module } from '@nestjs/common';
import { ReviewController } from './review/review.controller';
import { ReviewService } from './review/review.service';
import { HealthController } from './health.controller';
import { REVIEW_REPOSITORY } from './review/repositories/review.repository.interface';
import { InMemoryReviewRepository } from './review/repositories/in-memory-review.repository';

@Module({
  controllers: [HealthController, ReviewController],
  providers: [
    ReviewService,
    {
      provide: REVIEW_REPOSITORY,
      useClass: InMemoryReviewRepository,
    },
  ],
})
export class AppModule {}
