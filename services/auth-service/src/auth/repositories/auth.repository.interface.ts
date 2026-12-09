import { AuthProvider, OAuthProviderName, UserRole } from '@homestay/shared-types';

export interface OAuthAccountRecord {
  provider: OAuthProviderName;
  providerUserId: string;
  providerEmail?: string;
  linkedAt: string;
}

export interface UserRecord {
  id: string;
  username: string;
  normalizedUsername: string;
  fullName: string;
  email?: string;
  normalizedEmail?: string;
  avatarUrl?: string;
  passwordHash?: string;
  role: UserRole;
  oauthAccounts: OAuthAccountRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRecordInput {
  username: string;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  passwordHash?: string;
  role: UserRole;
  oauthAccount?: OAuthAccountRecord;
}

export interface RefreshTokenRecord {
  jti: string;
  userId: string;
  expiresAt: number;
  revoked: boolean;
  createdAt: number;
}

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

/**
 * Port (Interface) for Auth persistence.
 * Phase 1 uses InMemoryAuthRepository.
 * Future database integration only needs a new adapter (e.g., PrismaPostgresAuthRepository)
 * bound to AUTH_REPOSITORY without modifying AuthService business logic.
 */
export interface IAuthRepository {
  getDriverName(): string;
  findById(id: string): Promise<UserRecord | null>;
  findByUsername(username: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByOAuthAccount(
    provider: OAuthProviderName,
    providerUserId: string
  ): Promise<UserRecord | null>;
  createUser(input: CreateUserRecordInput): Promise<UserRecord>;
  linkOAuthAccount(
    userId: string,
    account: OAuthAccountRecord
  ): Promise<UserRecord>;
  saveRefreshToken(record: RefreshTokenRecord): Promise<void>;
  findRefreshToken(jti: string): Promise<RefreshTokenRecord | null>;
  consumeRefreshToken(jti: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshToken(jti: string): Promise<void>;
  listAllUsers(): Promise<UserRecord[]>;
  countUsers(): Promise<number>;
}

export function getProvidersFromRecord(user: UserRecord): AuthProvider[] {
  const providers: AuthProvider[] = [];
  if (user.passwordHash) {
    providers.push('local');
  }
  for (const account of user.oauthAccounts) {
    if (!providers.includes(account.provider)) {
      providers.push(account.provider);
    }
  }
  return providers;
}
