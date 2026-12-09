import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import { OAuthProviderName } from '@homestay/shared-types';
import {
  CreateUserRecordInput,
  IAuthRepository,
  OAuthAccountRecord,
  RefreshTokenRecord,
  UserRecord,
} from './auth.repository.interface';
import { PasswordService } from '../password.service';

interface RefreshTokenDoc extends RefreshTokenRecord {
  expiresAtDate: Date;
}

const oauthAccountSchema = new Schema<OAuthAccountRecord>(
  {
    provider: { type: String, enum: ['google', 'facebook'], required: true },
    providerUserId: { type: String, required: true },
    providerEmail: { type: String },
    linkedAt: { type: String, required: true },
  },
  { _id: false }
);

const userSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, trim: true },
    normalizedUsername: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    normalizedEmail: { type: String, sparse: true, unique: true },
    avatarUrl: { type: String },
    passwordHash: { type: String },
    role: {
      type: String,
      enum: ['GUEST', 'HOST', 'ADMIN'],
      required: true,
      index: true,
    },
    oauthAccounts: { type: [oauthAccountSchema], default: [] },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { collection: 'users', versionKey: false }
);

userSchema.index({
  'oauthAccounts.provider': 1,
  'oauthAccounts.providerUserId': 1,
});

const refreshTokenSchema = new Schema<RefreshTokenDoc>(
  {
    jti: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Number, required: true },
    expiresAtDate: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    createdAt: { type: Number, required: true },
  },
  { collection: 'refresh_tokens', versionKey: false }
);

// Automatically expire old refresh tokens in MongoDB
refreshTokenSchema.index({ expiresAtDate: 1 }, { expireAfterSeconds: 0 });

function toUserRecord(doc: unknown): UserRecord | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as UserRecord;
}

@Injectable()
export class MongoAuthRepository
  implements IAuthRepository, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoAuthRepository.name);
  private connection!: Connection;
  private userModel!: Model<UserRecord>;
  private refreshTokenModel!: Model<RefreshTokenDoc>;

  constructor(
    @Inject(PasswordService) private readonly passwordService: PasswordService
  ) {}

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.AUTH_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.userModel = this.connection.model<UserRecord>('User', userSchema);
    this.refreshTokenModel = this.connection.model<RefreshTokenDoc>(
      'RefreshToken',
      refreshTokenSchema
    );

    await Promise.all([
      this.userModel.createIndexes(),
      this.refreshTokenModel.createIndexes(),
    ]);

    await this.ensurePrivateAdminAccount();
    this.logger.log('MongoDB Auth Repository connected (collections: users, refresh_tokens)');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose)';
  }

  async findById(id: string): Promise<UserRecord | null> {
    const doc = await this.userModel.findOne({ id }).lean();
    return toUserRecord(doc);
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const normalizedUsername = username.trim().toLowerCase();
    const doc = await this.userModel.findOne({ normalizedUsername }).lean();
    return toUserRecord(doc);
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const doc = await this.userModel.findOne({ normalizedEmail }).lean();
    return toUserRecord(doc);
  }

  async findByOAuthAccount(
    provider: OAuthProviderName,
    providerUserId: string
  ): Promise<UserRecord | null> {
    const doc = await this.userModel
      .findOne({
        oauthAccounts: {
          $elemMatch: { provider, providerUserId },
        },
      })
      .lean();
    return toUserRecord(doc);
  }

  async createUser(input: CreateUserRecordInput): Promise<UserRecord> {
    const now = new Date().toISOString();
    const record: UserRecord = {
      id: `usr_${randomUUID().slice(0, 12)}`,
      username: input.username.trim(),
      normalizedUsername: input.username.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      email: input.email?.trim() || undefined,
      normalizedEmail: input.email?.trim().toLowerCase() || undefined,
      avatarUrl: input.avatarUrl,
      passwordHash: input.passwordHash,
      role: input.role,
      oauthAccounts: input.oauthAccount ? [input.oauthAccount] : [],
      createdAt: now,
      updatedAt: now,
    };

    await this.userModel.create(record);
    return record;
  }

  async linkOAuthAccount(
    userId: string,
    account: OAuthAccountRecord
  ): Promise<UserRecord> {
    const existing = await this.findById(userId);
    if (!existing) {
      throw new Error(`User ${userId} not found`);
    }

    const alreadyLinked = existing.oauthAccounts.some(
      (acc) =>
        acc.provider === account.provider &&
        acc.providerUserId === account.providerUserId
    );

    if (!alreadyLinked) {
      const updatedAt = new Date().toISOString();
      const updated = await this.userModel
        .findOneAndUpdate(
          { id: userId },
          {
            $push: { oauthAccounts: account },
            $set: { updatedAt },
          },
          { new: true }
        )
        .lean();
      return toUserRecord(updated) || existing;
    }

    return existing;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.refreshTokenModel.create({
      ...record,
      expiresAtDate: new Date(record.expiresAt),
    });
  }

  async findRefreshToken(jti: string): Promise<RefreshTokenRecord | null> {
    const doc = await this.refreshTokenModel.findOne({ jti }).lean();
    if (!doc) return null;
    return {
      jti: doc.jti,
      userId: doc.userId,
      expiresAt: doc.expiresAt,
      revoked: doc.revoked,
      createdAt: doc.createdAt,
    };
  }

  async consumeRefreshToken(jti: string): Promise<RefreshTokenRecord | null> {
    const doc = await this.refreshTokenModel
      .findOneAndUpdate(
        { jti, revoked: false, expiresAt: { $gt: Date.now() } },
        { $set: { revoked: true } },
        { new: false }
      )
      .lean();
    if (!doc) return null;
    return {
      jti: doc.jti,
      userId: doc.userId,
      expiresAt: doc.expiresAt,
      revoked: doc.revoked,
      createdAt: doc.createdAt,
    };
  }

  async revokeRefreshToken(jti: string): Promise<void> {
    await this.refreshTokenModel.updateOne({ jti }, { $set: { revoked: true } });
  }

  async listAllUsers(): Promise<UserRecord[]> {
    const docs = await this.userModel.find().sort({ createdAt: -1 }).lean();
    return docs
      .map((d) => toUserRecord(d))
      .filter((u): u is UserRecord => u !== null);
  }

  async countUsers(): Promise<number> {
    return this.userModel.countDocuments();
  }

  /**
   * Silently provisions the private ADMIN account from local .env credentials
   * if configured and not yet present in MongoDB. Never logs credentials.
   */
  private async ensurePrivateAdminAccount(): Promise<void> {
    const adminUsername = process.env.ADMIN_USERNAME?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminUsername || !adminPassword) {
      return;
    }

    const normalizedUsername = adminUsername.toLowerCase();
    const existing = await this.userModel
      .findOne({ normalizedUsername })
      .lean();
    if (existing) {
      return;
    }

    const now = new Date().toISOString();
    const adminEmail = process.env.ADMIN_EMAIL?.trim() || undefined;
    const adminFullName =
      process.env.ADMIN_FULL_NAME?.trim() || 'Quản trị viên Hệ thống';

    await this.userModel.create({
      id: `usr_admin_${randomUUID().slice(0, 8)}`,
      username: adminUsername,
      normalizedUsername,
      fullName: adminFullName,
      email: adminEmail,
      normalizedEmail: adminEmail ? adminEmail.toLowerCase() : undefined,
      passwordHash: this.passwordService.hash(adminPassword),
      role: 'ADMIN',
      oauthAccounts: [],
      createdAt: now,
      updatedAt: now,
    });
  }
}
