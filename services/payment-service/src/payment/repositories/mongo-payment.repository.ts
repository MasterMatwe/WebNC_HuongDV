import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import {
  PaymentTransaction,
  VietQrInstruction,
  WalletInstruction,
} from '@homestay/shared-types';
import { IPaymentRepository } from './payment.repository.interface';

const vietQrSchema = new Schema<VietQrInstruction>(
  {
    bankCode: { type: String, required: true },
    bankName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    accountName: { type: String, required: true },
    amount: { type: Number, required: true },
    transferContent: { type: String, required: true },
    qrImageUrl: { type: String, required: true },
  },
  { _id: false }
);

const walletSchema = new Schema<WalletInstruction>(
  {
    provider: { type: String, enum: ['MOMO', 'VNPAY'], required: true },
    walletName: { type: String, required: true },
    partnerOrderId: { type: String, required: true },
    amount: { type: Number, required: true },
    description: { type: String, required: true },
    sandboxNote: { type: String, required: true },
  },
  { _id: false }
);

const paymentSchema = new Schema<PaymentTransaction>(
  {
    id: { type: String, required: true, unique: true, index: true },
    transactionCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    bookingId: { type: String, required: true, unique: true, index: true },
    bookingCode: { type: String, required: true, index: true },
    homestayId: { type: String, required: true },
    homestayTitle: { type: String, required: true },
    guestId: { type: String, required: true, index: true },
    guestName: { type: String, required: true },
    hostId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, enum: ['VND'], default: 'VND' },
    method: {
      type: String,
      enum: ['VIETQR', 'MOMO', 'VNPAY', 'CASH_ON_ARRIVAL'],
      required: true,
    },
    status: {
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
      required: true,
      index: true,
    },
    expiresAt: { type: String },
    paidAt: { type: String },
    refundedAt: { type: String },
    refundCode: { type: String },
    refundReason: { type: String },
    failureReason: { type: String },
    vietQr: { type: vietQrSchema, required: false },
    wallet: { type: walletSchema, required: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'payments', versionKey: false }
);

paymentSchema.index({ bookingId: 1, updatedAt: -1 });
paymentSchema.index({ guestId: 1, createdAt: -1 });
paymentSchema.index({ hostId: 1, createdAt: -1 });

function toPayment(doc: unknown): PaymentTransaction | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as PaymentTransaction;
}

@Injectable()
export class MongoPaymentRepository
  implements IPaymentRepository, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoPaymentRepository.name);
  private connection!: Connection;
  private model!: Model<PaymentTransaction>;

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.PAYMENT_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.model = this.connection.model<PaymentTransaction>(
      'Payment',
      paymentSchema
    );
    await this.model.createIndexes();
    this.logger.log('MongoDB Payment Repository connected (collection: payments)');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose)';
  }

  async findById(id: string): Promise<PaymentTransaction | null> {
    const doc = await this.model.findOne({ id }).lean();
    return toPayment(doc);
  }

  async findByBookingId(bookingId: string): Promise<PaymentTransaction | null> {
    const doc = await this.model
      .findOne({ bookingId })
      .sort({ updatedAt: -1 })
      .lean();
    return toPayment(doc);
  }

  async findByGuestId(guestId: string): Promise<PaymentTransaction[]> {
    const docs = await this.model
      .find({ guestId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toPayment(d))
      .filter((p): p is PaymentTransaction => p !== null);
  }

  async findByHostId(hostId: string): Promise<PaymentTransaction[]> {
    const docs = await this.model
      .find({ hostId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toPayment(d))
      .filter((p): p is PaymentTransaction => p !== null);
  }

  async save(payment: PaymentTransaction): Promise<PaymentTransaction> {
    const setFields: Record<string, unknown> = {
      id: payment.id,
      transactionCode: payment.transactionCode,
      bookingId: payment.bookingId,
      bookingCode: payment.bookingCode,
      homestayId: payment.homestayId,
      homestayTitle: payment.homestayTitle,
      guestId: payment.guestId,
      guestName: payment.guestName,
      hostId: payment.hostId,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      status: payment.status,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
    const unsetFields: Record<string, 1> = {};

    const optionalKeys: Array<keyof PaymentTransaction> = [
      'expiresAt',
      'paidAt',
      'refundedAt',
      'refundCode',
      'refundReason',
      'failureReason',
      'vietQr',
      'wallet',
    ];

    for (const key of optionalKeys) {
      const val = payment[key];
      if (val === undefined) {
        unsetFields[key] = 1;
      } else {
        setFields[key] = val;
      }
    }

    const updateDoc: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateDoc.$unset = unsetFields;
    }

    const saved = await this.model
      .findOneAndUpdate({ bookingId: payment.bookingId }, updateDoc, {
        upsert: true,
        new: true,
      })
      .lean();

    return toPayment(saved) || payment;
  }

  async count(): Promise<number> {
    return this.model.countDocuments();
  }
}
