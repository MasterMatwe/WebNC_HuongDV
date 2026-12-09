import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Review, ReviewHostReply } from '@homestay/shared-types';
import { getSqliteDatabase, SqliteMap } from '@homestay/shared-database';
import { IReviewRepository } from './review.repository.interface';

@Injectable()
export class SqliteReviewRepository
  implements IReviewRepository, OnModuleInit
{
  private readonly logger = new Logger(SqliteReviewRepository.name);
  private readonly reviews = new SqliteMap<Review>(
    'reviews',
    ['homestayId', 'guestId', 'createdAt', 'updatedAt'],
    ['bookingId']
  );

  constructor() {
    getSqliteDatabase().exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS "idx_reviews_bookingId_unique" ' +
        'ON "reviews"("bookingId") WHERE "bookingId" IS NOT NULL;'
    );
  }

  onModuleInit(): void {
    this.seedReviews();
  }

  getDriverName(): string {
    return 'SQLite';
  }

  async findByHomestayId(homestayId: string): Promise<Review[]> {
    return Array.from(this.reviews.values())
      .filter((r) => r.homestayId === homestayId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async findById(id: string): Promise<Review | null> {
    return this.reviews.get(id) ?? null;
  }

  async findByBookingId(bookingId: string): Promise<Review | null> {
    return (
      Array.from(this.reviews.values()).find(
        (review) => review.bookingId === bookingId
      ) ?? null
    );
  }

  async create(review: Review): Promise<Review> {
    this.reviews.set(review.id, review);
    return review;
  }

  async addHostReply(
    id: string,
    reply: ReviewHostReply
  ): Promise<Review | null> {
    const existing = this.reviews.get(id);
    if (!existing) return null;
    const updated: Review = {
      ...existing,
      hostReply: reply,
      updatedAt: new Date().toISOString(),
    };
    this.reviews.set(id, updated);
    return updated;
  }

  async count(): Promise<number> {
    return this.reviews.size;
  }

  private seedReviews(): void {
    if (this.reviews.size > 0) return;

    const now = Date.now();
    const seeds: Review[] = [
      {
        id: 'rev_seed_01',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        guestId: 'usr_demo_guest_01',
        guestName: 'Nguyễn Minh Anh',
        overallRating: 5.0,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 5 },
        comment:
          'Căn nhà gỗ thơm mùi thông, sạch sẽ và cực kỳ ấm cúng. Buổi sáng ngồi ban công uống cà phê nhìn sương mù rất thư giãn. Anh chủ nhiệt tình hỗ trợ chuẩn bị bếp BBQ.',
        hostReply: {
          hostId: 'usr_demo_host_01',
          hostName: 'Trần Quốc Bảo',
          content:
            'Cảm ơn Minh Anh và gia đình đã ghé thăm Nhà Gỗ Thông Reo! Rất mong được đón bạn quay lại Đà Lạt vào mùa hoa dã quỳ tới.',
          repliedAt: new Date(now - 2 * 86_400_000).toISOString(),
        },
        createdAt: new Date(now - 3 * 86_400_000).toISOString(),
        updatedAt: new Date(now - 2 * 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_02',
        homestayId: 'hst_dalat_01',
        homestayTitle: 'Nhà Gỗ Thông Reo',
        guestId: 'usr_seed_guest_02',
        guestName: 'Lê Thanh Hà',
        overallRating: 4.8,
        criteria: { cleanliness: 5, location: 4, communication: 5, value: 5 },
        comment:
          'Không gian yên tĩnh, đầy đủ tiện nghi nấu nướng. Đường lên đồi hơi dốc nhẹ nhưng bù lại view rất đẹp và đáng tiền.',
        createdAt: new Date(now - 6 * 86_400_000).toISOString(),
        updatedAt: new Date(now - 6 * 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_03',
        homestayId: 'hst_hoian_02',
        homestayTitle: 'An Nhiên Riverside Villa',
        guestId: 'usr_demo_guest_01',
        guestName: 'Nguyễn Minh Anh',
        overallRating: 5.0,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 5 },
        comment:
          'Hồ bơi riêng sạch sẽ, tụi nhỏ cực thích. Có sẵn xe đạp đi dạo phố cổ Hội An buổi chiều rất tiện.',
        createdAt: new Date(now - 5 * 86_400_000).toISOString(),
        updatedAt: new Date(now - 5 * 86_400_000).toISOString(),
      },
      {
        id: 'rev_seed_04',
        homestayId: 'hst_sapa_03',
        homestayTitle: 'Mây Trắng Cloud House',
        guestId: 'usr_seed_guest_03',
        guestName: 'Phạm Đức Duy',
        overallRating: 4.8,
        criteria: { cleanliness: 5, location: 5, communication: 5, value: 4 },
        comment:
          'Sáng mở rèm là thấy mây bay ngang cửa kính, trải nghiệm khó quên. Bồn tắm gỗ ấm và bữa sáng rất ngon.',
        createdAt: new Date(now - 4 * 86_400_000).toISOString(),
        updatedAt: new Date(now - 4 * 86_400_000).toISOString(),
      },
    ];

    for (const r of seeds) {
      this.reviews.set(r.id, r);
    }

    this.logger.log(
      `SQLite Review Repository initialized with ${seeds.length} sample reviews`
    );
  }
}
