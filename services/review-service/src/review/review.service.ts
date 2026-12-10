import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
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
  private readonly homestayServiceUrl =
    process.env.HOMESTAY_SERVICE_URL || 'http://localhost:4002';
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
    const avg =
      (input.criteria.cleanliness +
        input.criteria.location +
        input.criteria.communication +
        input.criteria.value) /
      4;

    const now = new Date().toISOString();
    const review: Review = {
      id: `rev_${randomUUID().slice(0, 12)}`,
      homestayId: input.homestayId,
      homestayTitle: input.homestayTitle,
      guestId: author.userId,
      guestName: author.userName,
      overallRating: round1(avg),
      criteria: input.criteria,
      comment: input.comment,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.repo.create(review);
    this.logger.log(
      `[EVENT EMITTED] review.rating.submitted -> homestay=${saved.homestayId} rating=${saved.overallRating}`
    );

    // Sync aggregated rating & notify host concurrently
    const sideEffects: Array<Promise<void>> = [
      this.syncHomestayRating(saved.homestayId),
    ];

    if (input.hostId && input.hostId !== author.userId) {
      sideEffects.push(
        this.pushNotification({
          userId: input.hostId,
          type: 'NEW_REVIEW',
          title: `Đánh giá mới (${saved.overallRating}★)`,
          message: `${author.userName} vừa đánh giá ${
            input.homestayTitle || 'homestay của bạn'
          }: "${input.comment.slice(0, 70)}${input.comment.length > 70 ? '...' : ''}"`,
          link: `/homestays/${saved.homestayId}`,
        })
      );
    }

    await Promise.all(sideEffects);

    return saved;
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

    // Ownership RBAC check (fail-closed): HOST may only reply to reviews on their own homestay
    if (actor.role !== 'ADMIN') {
      const ownerHostId = await this.fetchHomestayHostId(existing.homestayId);
      if (!ownerHostId || ownerHostId !== actor.userId) {
        throw new ForbiddenException(
          'Bạn chỉ có thể phản hồi đánh giá thuộc homestay của mình'
        );
      }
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

  private async syncHomestayRating(homestayId: string): Promise<void> {
    try {
      const allReviews = await this.repo.findByHomestayId(homestayId);
      if (allReviews.length === 0) return;
      const sum = allReviews.reduce((acc, r) => acc + r.overallRating, 0);
      const averageRating = round1(sum / allReviews.length);

      await fetch(
        `${this.homestayServiceUrl}/homestays/internal/${encodeURIComponent(homestayId)}/rating`,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            rating: averageRating,
            reviewCount: allReviews.length,
          }),
          signal: AbortSignal.timeout(4000),
        }
      );
    } catch {
      this.logger.debug(
        `Homestay service unavailable for rating sync on ${homestayId}`
      );
    }
  }

  private async fetchHomestayHostId(homestayId: string): Promise<string | null> {
    try {
      const res = await fetch(
        `${this.homestayServiceUrl}/homestays/${encodeURIComponent(homestayId)}`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as {
        data?: { homestay?: { hostId?: string } };
      };
      return json?.data?.homestay?.hostId || null;
    } catch {
      return null;
    }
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
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      this.logger.debug('Communication service unavailable for review notification');
    }
  }
}
