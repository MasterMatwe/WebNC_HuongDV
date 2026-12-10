import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import { Homestay } from '@homestay/shared-types';
import {
  CreateHomestayRecordInput,
  IHomestayRepository,
} from './homestay.repository.interface';

const GRADIENTS = [
  'from-emerald-800 via-teal-700 to-emerald-600',
  'from-amber-700 via-orange-600 to-rose-500',
  'from-slate-700 via-sky-700 to-cyan-600',
  'from-cyan-800 via-teal-600 to-amber-500',
  'from-lime-800 via-emerald-700 to-teal-600',
  'from-indigo-800 via-slate-700 to-sky-600',
];

const locationSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const homestaySchema = new Schema<Homestay>(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    hostId: { type: String, required: true, index: true },
    hostName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    city: { type: String, required: true, index: true },
    address: { type: String, required: true },
    location: { type: locationSchema, required: false },
    category: {
      type: String,
      enum: ['villa', 'cabin', 'bungalow', 'apartment', 'farmstay', 'house'],
      required: true,
      index: true,
    },
    pricePerNight: { type: Number, required: true, index: true },
    cleaningFee: { type: Number, required: true, default: 100000 },
    maxGuests: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, required: true },
    amenities: { type: [String], default: [] },
    rating: { type: Number, default: 5.0 },
    reviewCount: { type: Number, default: 0 },
    highlightTag: { type: String, default: 'Mới đăng' },
    coverGradient: { type: String, required: true },
    coverImageUrl: { type: String },
    images: { type: [String], default: [] },
    houseRules: { type: [String], default: [] },
    active: { type: Boolean, default: true, index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'homestays', versionKey: false }
);

homestaySchema.index({ active: 1, createdAt: -1 });
homestaySchema.index({ hostId: 1, createdAt: -1 });
homestaySchema.index({ city: 1, category: 1, pricePerNight: 1 });

function toHomestay(doc: unknown): Homestay | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as Homestay;
}

@Injectable()
export class MongoHomestayRepository
  implements IHomestayRepository, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoHomestayRepository.name);
  private connection!: Connection;
  private model!: Model<Homestay>;

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.HOMESTAY_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.model = this.connection.model<Homestay>('Homestay', homestaySchema);
    await this.model.createIndexes();
    this.logger.log('MongoDB Homestay Repository connected (collection: homestays)');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose)';
  }

  async findAllActive(): Promise<Homestay[]> {
    const docs = await this.model
      .find({ active: true })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toHomestay(d))
      .filter((h): h is Homestay => h !== null);
  }

  async findByHostId(hostId: string): Promise<Homestay[]> {
    const docs = await this.model
      .find({ hostId })
      .sort({ createdAt: -1 })
      .lean();
    return docs
      .map((d) => toHomestay(d))
      .filter((h): h is Homestay => h !== null);
  }

  async findByIdOrSlug(idOrSlug: string): Promise<Homestay | null> {
    const doc = await this.model
      .findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }] })
      .lean();
    return toHomestay(doc);
  }

  async create(input: CreateHomestayRecordInput): Promise<Homestay> {
    const now = new Date().toISOString();
    const id = `hst_${randomUUID().slice(0, 10)}`;
    const slugBase = input.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    const cleanImages = Array.isArray(input.images)
      ? input.images.filter(
          (url) => typeof url === 'string' && url.trim().length > 0
        )
      : [];
    const resolvedCover =
      input.coverImageUrl && cleanImages.includes(input.coverImageUrl)
        ? input.coverImageUrl
        : input.coverImageUrl || cleanImages[0] || undefined;

    const total = await this.model.countDocuments();
    const record: Homestay = {
      id,
      slug: `${slugBase || 'homestay'}-${id.slice(-4)}`,
      hostId: input.hostId,
      hostName: input.hostName,
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      city: input.city,
      address: input.address,
      location: input.location,
      category: input.category,
      pricePerNight: input.pricePerNight,
      cleaningFee: input.cleaningFee,
      maxGuests: input.maxGuests,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      amenities: input.amenities,
      rating: 5.0,
      reviewCount: 0,
      highlightTag: input.highlightTag || 'Mới đăng',
      coverGradient: GRADIENTS[total % GRADIENTS.length],
      coverImageUrl: resolvedCover,
      images: cleanImages,
      houseRules: input.houseRules,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    await this.model.create(record);
    return record;
  }

  async update(id: string, patch: Partial<Homestay>): Promise<Homestay | null> {
    const {
      id: _ignoreId,
      hostId: _ignoreHostId,
      ...safePatch
    } = patch;
    void _ignoreId;
    void _ignoreHostId;

    const setFields: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    const unsetFields: Record<string, 1> = {};

    for (const [key, value] of Object.entries(safePatch)) {
      if (value === undefined || (key === 'coverImageUrl' && value === '')) {
        unsetFields[key] = 1;
      } else {
        setFields[key] = value;
      }
    }

    const updateDoc: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateDoc.$unset = unsetFields;
    }

    const updated = await this.model
      .findOneAndUpdate({ id }, updateDoc, { new: true })
      .lean();

    return toHomestay(updated);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.model.deleteOne({ id });
    return result.deletedCount > 0;
  }

  async count(): Promise<number> {
    return this.model.countDocuments();
  }
}
