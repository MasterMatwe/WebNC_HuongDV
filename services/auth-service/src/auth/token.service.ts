import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import {
  AuthTokens,
  JwtUserPayload,
  OAuthProviderName,
  UserRole,
} from '@homestay/shared-types';

export interface OAuthOnboardingTokenPayload {
  type: 'oauth_onboarding';
  provider: OAuthProviderName;
  providerUserId: string;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  jti: string;
}

@Injectable()
export class TokenService {
  private readonly accessSecret =
    process.env.JWT_ACCESS_SECRET ||
    'homestay-dev-access-secret-change-in-prod-32chars';
  private readonly refreshSecret =
    process.env.JWT_REFRESH_SECRET ||
    'homestay-dev-refresh-secret-change-in-prod-32chars';
  private readonly accessExpiresInSeconds = 15 * 60; // 15 minutes
  private readonly refreshExpiresInSeconds = 7 * 24 * 60 * 60; // 7 days
  private readonly onboardingExpiresInSeconds = 10 * 60; // 10 minutes

  issueTokenPair(params: {
    userId: string;
    username: string;
    role: UserRole;
  }): { tokens: AuthTokens; refreshJti: string; refreshExpiresAt: number } {
    const refreshJti = randomUUID();

    const accessPayload: JwtUserPayload = {
      sub: params.userId,
      username: params.username,
      role: params.role,
      type: 'access',
    };

    const refreshPayload: JwtUserPayload = {
      sub: params.userId,
      username: params.username,
      role: params.role,
      type: 'refresh',
      jti: refreshJti,
    };

    const accessToken = jwt.sign(accessPayload, this.accessSecret, {
      expiresIn: this.accessExpiresInSeconds,
    });

    const refreshToken = jwt.sign(refreshPayload, this.refreshSecret, {
      expiresIn: this.refreshExpiresInSeconds,
    });

    return {
      tokens: {
        accessToken,
        refreshToken,
        expiresInSeconds: this.accessExpiresInSeconds,
      },
      refreshJti,
      refreshExpiresAt: Date.now() + this.refreshExpiresInSeconds * 1000,
    };
  }

  verifyAccessToken(token: string): JwtUserPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret) as JwtUserPayload;
      if (decoded.type !== 'access') {
        throw new UnauthorizedException('Token không hợp lệ');
      }
      return decoded;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn hoặc không hợp lệ');
    }
  }

  verifyRefreshToken(token: string): JwtUserPayload {
    try {
      const decoded = jwt.verify(token, this.refreshSecret) as JwtUserPayload;
      if (decoded.type !== 'refresh' || !decoded.jti) {
        throw new UnauthorizedException('Refresh token không hợp lệ');
      }
      return decoded;
    } catch {
      throw new UnauthorizedException('Phiên làm mới đã hết hạn, vui lòng đăng nhập lại');
    }
  }

  issueOAuthOnboardingToken(params: {
    provider: OAuthProviderName;
    providerUserId: string;
    fullName: string;
    email?: string;
    avatarUrl?: string;
  }): string {
    const payload: OAuthOnboardingTokenPayload = {
      type: 'oauth_onboarding',
      provider: params.provider,
      providerUserId: params.providerUserId,
      fullName: params.fullName,
      email: params.email,
      avatarUrl: params.avatarUrl,
      jti: randomUUID(),
    };

    return jwt.sign(payload, this.accessSecret, {
      expiresIn: this.onboardingExpiresInSeconds,
    });
  }

  verifyOAuthOnboardingToken(token: string): OAuthOnboardingTokenPayload {
    try {
      const decoded = jwt.verify(
        token,
        this.accessSecret
      ) as Partial<OAuthOnboardingTokenPayload>;
      if (
        decoded.type !== 'oauth_onboarding' ||
        (decoded.provider !== 'google' && decoded.provider !== 'facebook') ||
        !decoded.providerUserId ||
        !decoded.fullName
      ) {
        throw new UnauthorizedException('Phiên chọn vai trò không hợp lệ');
      }
      return decoded as OAuthOnboardingTokenPayload;
    } catch {
      throw new UnauthorizedException(
        'Phiên chọn vai trò đã hết hạn, vui lòng đăng nhập lại bằng Google hoặc Facebook'
      );
    }
  }
}
