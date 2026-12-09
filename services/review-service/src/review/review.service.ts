import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  HomestayReviewsResponse,
  Review,
  ReviewCriteriaScores,
} from '@homestay/shared-types';
import {
  CreateReviewInput,
  ReplyReviewInput,
} from '@homestay/shared-validation';
import {
  IReviewRepository,
  REVIEW_REPOSITORY,
} from './repositories/review.repository.interface';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);
  private readonly bookingServiceUrl =
    process.env.BOOKING_SERVICE_URL || 'http://localhost:4004';
  private readonly commServiceUrl =
    process.env.COMMUNICATION_SERVICE_URL || 'http://localhost:4006';

  constructor(
    @Inject(REVIEW_REPOSITORY) private readonly repo: IReviewRepository
  ) {}

  async listByHomestay(homestayId: string): Promise<HomestayReviewsResponse> {
    const items = await this.repo.findByHomestayId(homestayId);
    const total = items.length;

    if (total === 0) {
      return {
        summary: {
          homestayId,
          totalReviews: 0,
          averageRating: 0,
          criteriaAverages: {
            cleanliness: 0,
            location: 0,
            communication: 0,
            value: 0,
          },
        },
        items: [],
      };
    }

    const sums: ReviewCriteriaScores = {
      cleanliness: 0,
      location: 0,
      communication: 0,
      value: 0,
    };
    let overallSum = 0;

    for (const r of items) {
      sums.cleanliness += r.criteria.cleanliness;
      sums.location += r.criteria.location;
      sums.communication += r.criteria.communication;
      sums.value += r.criteria.value;
      overallSum += r.overallRating;
    }

    return {
      summary: {
        homestayId,
        totalReviews: total,
        averageRating: round1(overallSum / total),
        criteriaAverages: {
          cleanliness: round1(sums.cleanliness / total),
          location: round1(sums.location / total),
          communication: round1(sums.communication / total),
          value: round1(sums.value / total),
        },
      },
      items,
    };
  }

  async createReview(
    input: CreateReviewInput,
    author: { userId: string; userName: string }
  ): Promise<Review> {
    const bookingContext = await this.verifyCompletedBooking(
      input.bookingId,
      input.homestayId,
      author.userId
    );
    if (await this.repo.findByBookingId(input.bookingId)) {
      throw new ConflictException('Đơn đặt phòng này đã được đánh giá');
    }

    const avg =
      (input.criteria.cleanliness +
        input.criteria.location +
        input.criteria.communication +
        input.criteria.value) /
      4;

    const now = new Date().toISOString();
    const review: Review = {
      id: `rev_${randomUUID().slice(0, 12)}`,
      bookingId: input.bookingId,
      homestayId: input.homestayId,
      homestayTitle: bookingContext.homestayTitle,
      guestId: author.userId,
      guestName: author.userName,
      overallRating: round1(avg),
      criteria: input.criteria,
      comment: input.comment,
      createdAt: now,
      updatedAt: now,
    };

    let saved: Review;
    try {
      saved = await this.repo.create(review);
    } catch (error) {
      if (await this.repo.findByBookingId(input.bookingId)) {
        throw new ConflictException('Đơn đặt phòng này đã được đánh giá');
      }
      throw error;
    }

    this.logger.log(
      `[EVENT EMITTED] review.rating.submitted -> homestay=${saved.homestayId} rating=${saved.overallRating}`
    );

    if (bookingContext.hostId !== author.userId) {
      await this.pushNotification({
        userId: bookingContext.hostId,
        type: 'NEW_REVIEW',
        title: `Đánh giá mới (${saved.overallRating}★)`,
        message: `${author.userName} vừa đánh giá ${
          bookingContext.homestayTitle
        }: "${input.comment.slice(0, 70)}${input.comment.length > 70 ? '...' : ''}"`,
        link: `/homestays/${saved.homestayId}`,
      });
    }

    return saved;
  }

  private async verifyCompletedBooking(
    bookingId: string,
    homestayId: string,
    guestId: string
  ): Promise<{ homestayTitle: string; hostId: string }> {
    const query = new URLSearchParams({ guestId, homestayId });
    let response: Response;
    try {
      response = await fetch(
        `${this.bookingServiceUrl}/bookings/internal/${encodeURIComponent(
          bookingId
        )}/review-eligibility?${query.toString()}`
      );
    } catch {
      throw new ServiceUnavailableException(
        'Không thể xác minh đơn đặt phòng. Vui lòng thử lại.'
      );
    }

    if (!response.ok) {
      this.logger.error(
        `Booking service returned HTTP ${response.status} while validating review eligibility`
      );
      throw new ServiceUnavailableException(
        'Không thể xác minh đơn đặt phòng. Vui lòng thử lại.'
      );
    }

    const json = await response.json().catch(() => null);
    const data = (json as {
      data?: {
        eligible?: unknown;
        homestayTitle?: unknown;
        hostId?: unknown;
      };
    } | null)?.data;
    if (typeof data?.eligible !== 'boolean') {
      throw new ServiceUnavailableException(
        'Dữ liệu xác minh đơn đặt phòng không hợp lệ.'
      );
    }
    if (!data.eligible) {
      throw new ForbiddenException(
        'Chỉ khách có đơn đặt phòng đã hoàn tất mới được đánh giá homestay này'
      );
    }
    if (
      typeof data.homestayTitle !== 'string' ||
      typeof data.hostId !== 'string'
    ) {
      throw new ServiceUnavailableException(
        'Thông tin homestay trong đơn đặt phòng không hợp lệ.'
      );
    }

    return {
      homestayTitle: data.homestayTitle,
      hostId: data.hostId,
    };
  }

  async replyToReview(
    reviewId: string,
    input: ReplyReviewInput,
    actor: { userId: string; userName: string; role: string }
  ): Promise<Review> {
    if (actor.role !== 'HOST' && actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Chỉ Chủ Homestay hoặc Quản trị viên mới có thể phản hồi đánh giá'
      );
    }

    const existing = await this.repo.findById(reviewId);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đánh giá này');
    }

    const updated = await this.repo.addHostReply(reviewId, {
      hostId: actor.userId,
      hostName: actor.userName,
      content: input.content,
      repliedAt: new Date().toISOString(),
    });

    if (!updated) {
      throw new NotFoundException('Không thể lưu phản hồi');
    }

    if (existing.guestId !== actor.userId) {
      await this.pushNotification({
        userId: existing.guestId,
        type: 'REVIEW_REPLY',
        title: 'Chủ Homestay đã phản hồi đánh giá của bạn',
        message: `${actor.userName} đã trả lời nhận xét của bạn tại ${
          existing.homestayTitle || 'homestay'
        }.`,
        link: `/homestays/${existing.homestayId}`,
      });
    }

    return updated;
  }

  async getDiagnostics() {
    return {
      storageDriver: this.repo.getDriverName(),
      totalReviews: await this.repo.count(),
    };
  }

  private async pushNotification(payload: {
    userId: string;
    type: string;
    title: string;
    message: string;
    link?: string;
  }): Promise<void> {
    try {
      await fetch(`${this.commServiceUrl}/notifications/internal`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      this.logger.debug('Communication service unavailable for review notification');
    }
  }
}
