import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import { Review, ReviewHostReply } from '@homestay/shared-types';
import { IReviewRepository } from './review.repository.interface';

const criteriaSchema = new Schema<Review['criteria']>(
  {
    cleanliness: { type: Number, required: true, min: 1, max: 5 },
    location: { type: Number, required: true, min: 1, max: 5 },
    communication: { type: Number, required: true, min: 1, max: 5 },
    value: { type: Number, required: true, min: 1, max: 5 },
  },
  { _id: false }
);

const hostReplySchema = new Schema<ReviewHostReply>(
  {
    hostId: { type: String, required: true },
    hostName: { type: String, required: true },
    content: { type: String, required: true },
    repliedAt: { type: String, required: true },
  },
  { _id: false }
);

const reviewSchema = new Schema<Review>(
  {
    id: { type: String, required: true, unique: true, index: true },
    homestayId: { type: String, required: true, index: true },
    homestayTitle: { type: String, required: true },
    guestId: { type: String, required: true, index: true },
    guestName: { type: String, required: true },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    criteria: { type: criteriaSchema, required: true },
    comment: { type: String, required: true, trim: true },
    hostReply: { type: hostReplySchema, required: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'reviews', versionKey: false }
);

reviewSchema.index({ homestayId: 1, createdAt: -1 });

function toReview(doc: unknown): Review | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as Review;
}

@Injectable()
export class MongoReviewRepository
  implements IReviewRepository, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoReviewRepository.name);
  private connection!: Connection;
  private model!: Model<Review>;

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.REVIEW_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.model = this.connection.model<Review>('Review', reviewSchema);
    await this.model.createIndexes();
    this.logger.log('MongoDB Review Repository connected (collection: reviews)');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose)';
  }

  async findByHomestayId(homestayId: string): Promise<Review[]> {
    const docs = await this.model
      .find({ homestayId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toReview(d))
      .filter((r): r is Review => r !== null);
  }

  async findById(id: string): Promise<Review | null> {
    const doc = await this.model.findOne({ id }).lean();
    return toReview(doc);
  }

  async create(review: Review): Promise<Review> {
    await this.model.create(review);
    return review;
  }

  async addHostReply(
    id: string,
    reply: ReviewHostReply
  ): Promise<Review | null> {
    const updated = await this.model
      .findOneAndUpdate(
        { id },
        {
          $set: {
            hostReply: reply,
            updatedAt: new Date().toISOString(),
          },
        },
        { new: true }
      )
      .lean();
    return toReview(updated);
  }

  async count(): Promise<number> {
    return this.model.countDocuments();
  }
}
