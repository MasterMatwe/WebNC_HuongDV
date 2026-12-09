import { Review, ReviewHostReply } from '@homestay/shared-types';

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');

export interface IReviewRepository {
  getDriverName(): string;
  findByHomestayId(homestayId: string): Promise<Review[]>;
  findById(id: string): Promise<Review | null>;
  findByBookingId(bookingId: string): Promise<Review | null>;
  create(review: Review): Promise<Review>;
  addHostReply(id: string, reply: ReviewHostReply): Promise<Review | null>;
  count(): Promise<number>;
}
