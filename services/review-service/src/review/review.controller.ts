import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createReviewSchema,
  replyReviewSchema,
} from '@homestay/shared-validation';
import { ReviewService } from './review.service';

@Controller('reviews')
export class ReviewController {
  constructor(
    @Inject(ReviewService) private readonly reviewService: ReviewService
  ) {}

  @Get('homestay/:homestayId')
  async listByHomestay(@Param('homestayId') homestayId: string) {
    const data = await this.reviewService.listByHomestay(homestayId);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post()
  async create(
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string
  ) {
    if (!userId) {
      throw new UnauthorizedException('Vui lòng đăng nhập để gửi đánh giá');
    }

    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Nội dung đánh giá chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const review = await this.reviewService.createReview(parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Khách lưu trú'),
    });

    return {
      success: true,
      data: { review },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post(':id/reply')
  async reply(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const parsed = replyReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Nội dung phản hồi chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const review = await this.reviewService.replyToReview(id, parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Chủ Homestay'),
      role,
    });

    return {
      success: true,
      data: { review },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
