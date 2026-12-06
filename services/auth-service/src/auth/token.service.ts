import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { AuthTokens, JwtUserPayload, UserRole } from '@homestay/shared-types';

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
}
