import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { OAuthProviderName } from '@homestay/shared-types';
import { SqliteMap } from '@homestay/shared-database';
import {
  CreateUserRecordInput,
  IAuthRepository,
  OAuthAccountRecord,
  RefreshTokenRecord,
  UserRecord,
} from './auth.repository.interface';
import { PasswordService } from '../password.service';

@Injectable()
export class SqliteAuthRepository implements IAuthRepository, OnModuleInit {
  private readonly logger = new Logger(SqliteAuthRepository.name);
  private readonly users = new SqliteMap<UserRecord>(
    'auth_users',
    ['username', 'normalizedUsername', 'normalizedEmail', 'role', 'createdAt'],
    ['normalizedUsername', 'normalizedEmail']
  );
  private readonly refreshTokens = new SqliteMap<RefreshTokenRecord>(
    'auth_refresh_tokens',
    ['userId', 'expiresAt', 'revoked'],
    [],
    ['expiresAt', 'revoked']
  );

  constructor(
    @Inject(PasswordService) private readonly passwordService: PasswordService
  ) {}

  onModuleInit(): void {
    this.seedDemoAccounts();
  }

  getDriverName(): string {
    return 'SQLite';
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async findByUsername(username: string): Promise<UserRecord | null> {
    const normalized = username.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.normalizedUsername === normalized) {
        return user;
      }
    }
    return null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.normalizedEmail && user.normalizedEmail === normalized) {
        return user;
      }
    }
    return null;
  }

  async findByOAuthAccount(
    provider: OAuthProviderName,
    providerUserId: string
  ): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      const matched = user.oauthAccounts.some(
        (acc) =>
          acc.provider === provider && acc.providerUserId === providerUserId
      );
      if (matched) {
        return user;
      }
    }
    return null;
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

    this.users.set(record.id, record);
    return record;
  }

  async linkOAuthAccount(
    userId: string,
    account: OAuthAccountRecord
  ): Promise<UserRecord> {
    const existing = this.users.get(userId);
    if (!existing) {
      throw new Error(`User ${userId} not found`);
    }

    const alreadyLinked = existing.oauthAccounts.some(
      (acc) =>
        acc.provider === account.provider &&
        acc.providerUserId === account.providerUserId
    );

    if (!alreadyLinked) {
      existing.oauthAccounts.push(account);
      existing.updatedAt = new Date().toISOString();
      this.users.set(userId, existing);
    }

    return existing;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    this.refreshTokens.set(record.jti, record);
  }

  async findRefreshToken(jti: string): Promise<RefreshTokenRecord | null> {
    return this.refreshTokens.get(jti) ?? null;
  }

  async revokeRefreshToken(jti: string): Promise<void> {
    const record = this.refreshTokens.get(jti);
    if (record) {
      record.revoked = true;
      this.refreshTokens.set(jti, record);
    }
  }

  async listAllUsers(): Promise<UserRecord[]> {
    return Array.from(this.users.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async countUsers(): Promise<number> {
    return this.users.size;
  }

  private seedDemoAccounts(): void {
    if (this.users.size > 0) return;

    const demoPasswordHash = this.passwordService.hash('123456');
    const adminPasswordHash = this.passwordService.hash('admin123');
    const now = new Date().toISOString();

    const guest: UserRecord = {
      id: 'usr_demo_guest_01',
      username: 'khachhang',
      normalizedUsername: 'khachhang',
      fullName: 'Nguyễn Minh Anh',
      email: 'minhanh.guest@homestay.vn',
      role: 'GUEST',
      passwordHash: demoPasswordHash,
      oauthAccounts: [],
      createdAt: now,
      updatedAt: now,
    };

    const host: UserRecord = {
      id: 'usr_demo_host_01',
      username: 'chuhomestay',
      normalizedUsername: 'chuhomestay',
      fullName: 'Trần Quốc Bảo',
      email: 'quocbao.host@homestay.vn',
      role: 'HOST',
      passwordHash: demoPasswordHash,
      oauthAccounts: [],
      createdAt: now,
      updatedAt: now,
    };

    const admin: UserRecord = {
      id: 'usr_demo_admin_01',
      username: 'admin',
      normalizedUsername: 'admin',
      fullName: 'Quản trị viên Hệ thống',
      email: 'admin@anstay.vn',
      role: 'ADMIN',
      passwordHash: adminPasswordHash,
      oauthAccounts: [],
      createdAt: now,
      updatedAt: now,
    };

    this.users.set(guest.id, guest);
    this.users.set(host.id, host);
    this.users.set(admin.id, admin);

    this.logger.log(
      'SQLite Auth Repository initialized with 3 demo accounts (khachhang/123456, chuhomestay/123456, admin/admin123)'
    );
  }
}
