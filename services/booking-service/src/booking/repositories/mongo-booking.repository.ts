import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import {
  Booking,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
  PriceBreakdown,
} from '@homestay/shared-types';
import { IBookingRepository } from './booking.repository.interface';

const pricingSchema = new Schema<PriceBreakdown>(
  {
    nights: { type: Number, required: true },
    pricePerNight: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    cleaningFee: { type: Number, required: true },
    serviceFee: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    currency: { type: String, enum: ['VND'], default: 'VND' },
  },
  { _id: false }
);

const bookingSchema = new Schema<Booking>(
  {
    id: { type: String, required: true, unique: true, index: true },
    bookingCode: { type: String, required: true, unique: true, index: true },
    homestayId: { type: String, required: true, index: true },
    homestayTitle: { type: String, required: true },
    homestayCity: { type: String, required: true },
    homestayGradient: { type: String, required: true },
    hostId: { type: String, required: true, index: true },
    guestId: { type: String, required: true, index: true },
    guestName: { type: String, required: true },
    guestPhone: { type: String, required: true },
    checkIn: { type: String, required: true },
    checkOut: { type: String, required: true },
    checkInTime: { type: String, required: true },
    guests: { type: Number, required: true },
    note: { type: String },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'],
      required: true,
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: [
        'UNPAID',
        'PENDING',
        'PAID',
        'PAY_AT_PROPERTY',
        'FAILED',
        'REFUNDED',
        'EXPIRED',
      ],
      default: 'UNPAID',
    },
    paymentMethod: {
      type: String,
      enum: ['VIETQR', 'MOMO', 'VNPAY', 'CASH_ON_ARRIVAL'],
    },
    paymentId: { type: String },
    paidAt: { type: String },
    pricing: { type: pricingSchema, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'bookings', versionKey: false }
);

bookingSchema.index({ homestayId: 1, status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ guestId: 1, createdAt: -1 });
bookingSchema.index({ hostId: 1, createdAt: -1 });

function toBooking(doc: unknown): Booking | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as Booking;
}

@Injectable()
export class MongoBookingRepository
  implements IBookingRepository, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoBookingRepository.name);
  private connection!: Connection;
  private model!: Model<Booking>;

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.BOOKING_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.model = this.connection.model<Booking>('Booking', bookingSchema);
    await this.model.createIndexes();
    this.logger.log('MongoDB Booking Repository connected (collection: bookings)');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose)';
  }

  async findById(id: string): Promise<Booking | null> {
    const doc = await this.model.findOne({ id }).lean();
    return toBooking(doc);
  }

  async findByGuestId(guestId: string): Promise<Booking[]> {
    const docs = await this.model
      .find({ guestId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toBooking(d))
      .filter((b): b is Booking => b !== null);
  }

  async findByHostId(hostId: string): Promise<Booking[]> {
    const docs = await this.model
      .find({ hostId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toBooking(d))
      .filter((b): b is Booking => b !== null);
  }

  async findActiveByHomestayId(homestayId: string): Promise<Booking[]> {
    const docs = await this.model
      .find({
        homestayId,
        status: { $in: ['PENDING', 'CONFIRMED'] },
      })
      .lean();
    return docs
      .map((d) => toBooking(d))
      .filter((b): b is Booking => b !== null);
  }

  async findAllActive(): Promise<Booking[]> {
    const docs = await this.model
      .find({ status: { $in: ['PENDING', 'CONFIRMED'] } })
      .lean();
    return docs
      .map((d) => toBooking(d))
      .filter((b): b is Booking => b !== null);
  }

  async findOverlappingHomestayIds(
    checkIn: string,
    checkOut: string
  ): Promise<string[]> {
    const ids = await this.model.distinct('homestayId', {
      status: { $in: ['PENDING', 'CONFIRMED'] },
      checkIn: { $lt: checkOut },
      checkOut: { $gt: checkIn },
    });
    return ids.map((id) => String(id));
  }

  async create(booking: Booking): Promise<Booking> {
    await this.model.create(booking);
    return booking;
  }

  async updateStatus(
    id: string,
    status: BookingStatus
  ): Promise<Booking | null> {
    const updated = await this.model
      .findOneAndUpdate(
        { id },
        { $set: { status, updatedAt: new Date().toISOString() } },
        { new: true }
      )
      .lean();
    return toBooking(updated);
  }

  async updatePayment(
    id: string,
    payload: {
      paymentStatus: PaymentStatus;
      paymentMethod?: PaymentMethod;
      paymentId?: string;
      paidAt?: string;
      status?: BookingStatus;
    }
  ): Promise<Booking | null> {
    const setFields: Record<string, unknown> = {
      paymentStatus: payload.paymentStatus,
      updatedAt: new Date().toISOString(),
    };
    if (payload.paymentMethod !== undefined) {
      setFields.paymentMethod = payload.paymentMethod;
    }
    if (payload.paymentId !== undefined) {
      setFields.paymentId = payload.paymentId;
    }
    if (payload.paidAt !== undefined) {
      setFields.paidAt = payload.paidAt;
    }
    if (payload.status !== undefined) {
      setFields.status = payload.status;
    }

    const updated = await this.model
      .findOneAndUpdate({ id }, { $set: setFields }, { new: true })
      .lean();
    return toBooking(updated);
  }

  async count(): Promise<number> {
    return this.model.countDocuments();
  }
}
