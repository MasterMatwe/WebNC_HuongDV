import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'crypto';
import {
  AuthSuccessPayload,
  OAuthProviderStatus,
  OAuthStartResponse,
  UserPublicProfile,
  UserRegisteredEvent,
} from '@homestay/shared-types';
import {
  LoginInput,
  OAuthCallbackInput,
  RegisterInput,
} from '@homestay/shared-validation';
import {
  AUTH_REPOSITORY,
  getProvidersFromRecord,
  IAuthRepository,
  UserRecord,
} from './repositories/auth.repository.interface';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { OAuthProviderRegistry } from './oauth/oauth-provider.registry';
import { EVENT_PUBLISHER, IEventPublisher } from './events/event-publisher';

interface OAuthStateEntry {
  provider: string;
  expiresAt: number;
}

@Injectable()
export class AuthService {
  private readonly oauthStates = new Map<string, OAuthStateEntry>();

  constructor(
    @Inject(AUTH_REPOSITORY) private readonly authRepo: IAuthRepository,
    @Inject(EVENT_PUBLISHER) private readonly eventPublisher: IEventPublisher,
    @Inject(PasswordService) private readonly passwordService: PasswordService,
    @Inject(TokenService) private readonly tokenService: TokenService,
    @Inject(OAuthProviderRegistry)
    private readonly oauthRegistry: OAuthProviderRegistry
  ) {}

  async register(input: RegisterInput): Promise<AuthSuccessPayload> {
    const existingByUsername = await this.authRepo.findByUsername(input.username);
    if (existingByUsername) {
      throw new ConflictException(
        'Tên đăng nhập này đã tồn tại, vui lòng chọn tên khác'
      );
    }

    const cleanEmail = input.email?.trim() || undefined;
    if (cleanEmail) {
      const existingByEmail = await this.authRepo.findByEmail(cleanEmail);
      if (existingByEmail) {
        throw new ConflictException('Email này đã được sử dụng cho tài khoản khác');
      }
    }

    const passwordHash = this.passwordService.hash(input.password);
    let created: UserRecord;
    try {
      created = await this.authRepo.createUser({
        username: input.username,
        fullName: input.fullName,
        email: cleanEmail,
        passwordHash,
        role: input.role,
      });
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? (err as { code?: number }).code
          : undefined;
      if (code === 11000) {
        throw new ConflictException(
          'Tên đăng nhập hoặc email này đã được sử dụng, vui lòng chọn thông tin khác'
        );
      }
      throw err;
    }

    await this.emitUserRegistered(created, 'local');
    return this.buildAuthPayload(created);
  }

  async login(input: LoginInput): Promise<AuthSuccessPayload> {
    const user = await this.authRepo.findByUsername(input.username);
    if (!user) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    if (!user.passwordHash) {
      const providers = getProvidersFromRecord(user).join(', ');
      throw new UnauthorizedException(
        `Tài khoản này được tạo bằng ${providers}. Vui lòng đăng nhập qua phương thức mạng xã hội tương ứng.`
      );
    }

    const valid = this.passwordService.verify(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    return this.buildAuthPayload(user);
  }

  getOAuthProviders(): OAuthProviderStatus[] {
    return this.oauthRegistry.listStatuses();
  }

  startOAuth(providerName: string, baseWebUrl?: string): OAuthStartResponse {
    const provider = this.oauthRegistry.getProvider(providerName);
    const state = randomBytes(16).toString('hex');
    const resolvedBaseWebUrl =
      baseWebUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    this.cleanupExpiredStates();
    this.oauthStates.set(state, {
      provider: provider.name,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    return {
      provider: provider.name,
      mode: provider.getStatus().mode,
      authorizationUrl: provider.buildAuthorizationUrl(state, resolvedBaseWebUrl),
      state,
    };
  }

  async completeOAuth(
    providerName: string,
    input: OAuthCallbackInput
  ): Promise<AuthSuccessPayload> {
    const provider = this.oauthRegistry.getProvider(providerName);
    const status = provider.getStatus();

    if (input.state) {
      const savedState = this.oauthStates.get(input.state);
      if (savedState) {
        if (savedState.provider !== provider.name || savedState.expiresAt < Date.now()) {
          this.oauthStates.delete(input.state);
          throw new BadRequestException('Phiên xác thực OAuth đã hết hạn, vui lòng thử lại');
        }
        this.oauthStates.delete(input.state);
      } else if (status.mode === 'live') {
        throw new BadRequestException('Mã trạng thái OAuth (state) không hợp lệ');
      }
    }

    const socialProfile = await provider.exchangeCodeForProfile(
      input.code,
      input.demoProfile
    );

    let user = await this.authRepo.findByOAuthAccount(
      socialProfile.provider,
      socialProfile.providerUserId
    );

    // Security: never auto-link OAuth accounts to ADMIN users or in demo mode
    if (!user && socialProfile.email && status.mode === 'live') {
      const existingByEmail = await this.authRepo.findByEmail(socialProfile.email);
      if (existingByEmail && existingByEmail.role !== 'ADMIN') {
        user = await this.authRepo.linkOAuthAccount(existingByEmail.id, {
          provider: socialProfile.provider,
          providerUserId: socialProfile.providerUserId,
          providerEmail: socialProfile.email,
          linkedAt: new Date().toISOString(),
        });
      }
    }

    if (!user) {
      const generatedUsername = await this.generateUniqueUsername(
        socialProfile.email?.split('@')[0] || socialProfile.fullName,
        socialProfile.provider
      );

      user = await this.authRepo.createUser({
        username: generatedUsername,
        fullName: socialProfile.fullName,
        email: socialProfile.email,
        avatarUrl: socialProfile.avatarUrl,
        role: socialProfile.preferredRole || 'GUEST',
        oauthAccount: {
          provider: socialProfile.provider,
          providerUserId: socialProfile.providerUserId,
          providerEmail: socialProfile.email,
          linkedAt: new Date().toISOString(),
        },
      });

      await this.emitUserRegistered(user, socialProfile.provider);
    }

    return this.buildAuthPayload(user);
  }

  async refresh(refreshToken: string): Promise<AuthSuccessPayload> {
    const payload = this.tokenService.verifyRefreshToken(refreshToken);
    if (!payload.jti) {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    // Atomic single-use token rotation prevents concurrent refresh replay
    const consumed = await this.authRepo.consumeRefreshToken(payload.jti);
    if (!consumed) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn hoặc bị thu hồi');
    }

    const user = await this.authRepo.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản');
    }

    return this.buildAuthPayload(user);
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) {
      return;
    }
    try {
      const payload = this.tokenService.verifyRefreshToken(refreshToken);
      if (payload.jti) {
        await this.authRepo.revokeRefreshToken(payload.jti);
      }
    } catch {
      // Ignore expired/invalid refresh tokens during logout
    }
  }

  async getProfileById(userId: string): Promise<UserPublicProfile> {
    const user = await this.authRepo.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy thông tin người dùng');
    }
    return this.toPublicProfile(user);
  }

  async listAllUsers(): Promise<UserPublicProfile[]> {
    const records = await this.authRepo.listAllUsers();
    return records.map((u) => this.toPublicProfile(u));
  }

  verifyAccessToken(token: string) {
    return this.tokenService.verifyAccessToken(token);
  }

  async getServiceDiagnostics(): Promise<{
    storageDriver: string;
    totalUsers: number;
  }> {
    return {
      storageDriver: this.authRepo.getDriverName(),
      totalUsers: await this.authRepo.countUsers(),
    };
  }

  private async buildAuthPayload(user: UserRecord): Promise<AuthSuccessPayload> {
    const { tokens, refreshJti, refreshExpiresAt } =
      this.tokenService.issueTokenPair({
        userId: user.id,
        username: user.username,
        role: user.role,
      });

    await this.authRepo.saveRefreshToken({
      jti: refreshJti,
      userId: user.id,
      expiresAt: refreshExpiresAt,
      revoked: false,
      createdAt: Date.now(),
    });

    return {
      user: this.toPublicProfile(user),
      tokens,
    };
  }

  private toPublicProfile(user: UserRecord): UserPublicProfile {
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
      providers: getProvidersFromRecord(user),
      createdAt: user.createdAt,
    };
  }

  private async generateUniqueUsername(
    seed: string,
    provider: string
  ): Promise<string> {
    const sanitized = seed
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 18);

    const base = sanitized.length >= 3 ? sanitized : `${provider}_user`;

    if (!(await this.authRepo.findByUsername(base))) {
      return base;
    }

    for (let attempt = 1; attempt <= 20; attempt++) {
      const candidate = `${base}_${Math.floor(100 + Math.random() * 900)}`;
      if (!(await this.authRepo.findByUsername(candidate))) {
        return candidate;
      }
    }

    return `${base}_${randomBytes(3).toString('hex')}`;
  }

  private async emitUserRegistered(
    user: UserRecord,
    provider: 'local' | 'google' | 'facebook'
  ): Promise<void> {
    const event: UserRegisteredEvent = {
      eventId: randomUUID(),
      type: 'auth.user.registered',
      occurredAt: new Date().toISOString(),
      sourceService: 'auth-service',
      payload: {
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        provider,
      },
    };
    await this.eventPublisher.publish(event);
  }

  private cleanupExpiredStates(): void {
    const now = Date.now();
    for (const [key, entry] of this.oauthStates.entries()) {
      if (entry.expiresAt < now) {
        this.oauthStates.delete(key);
      }
    }
  }
}
