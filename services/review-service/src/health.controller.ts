import { Controller, Get, Inject } from '@nestjs/common';
import { ReviewService } from './review/review.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(ReviewService) private readonly reviewService: ReviewService
  ) {}

  @Get()
  async check() {
    const diagnostics = await this.reviewService.getDiagnostics();
    return {
      service: 'review-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      totalReviews: diagnostics.totalReviews,
      timestamp: new Date().toISOString(),
    };
  }
}
