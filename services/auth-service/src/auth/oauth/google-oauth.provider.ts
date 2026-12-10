import { Injectable, BadRequestException } from '@nestjs/common';
import { OAuthProviderStatus } from '@homestay/shared-types';
import {
  DemoOAuthProfileInput,
  IOAuthProvider,
  OAuthUserProfile,
} from './oauth-provider.interface';

@Injectable()
export class GoogleOAuthProvider implements IOAuthProvider {
  readonly name = 'google' as const;
  readonly label = 'Google';

  private get clientId(): string {
    return (process.env.GOOGLE_CLIENT_ID || '').trim();
  }

  private get clientSecret(): string {
    return (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  }

  private get callbackUrl(): string {
    return (
      process.env.GOOGLE_CALLBACK_URL ||
      'http://localhost:3000/api/auth/oauth/google/callback'
    ).trim();
  }

  private isLiveConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  getStatus(): OAuthProviderStatus {
    return {
      provider: this.name,
      label: this.label,
      enabled: true,
      mode: this.isLiveConfigured() ? 'live' : 'demo',
    };
  }

  buildAuthorizationUrl(state: string, baseWebUrl: string): string {
    if (!this.isLiveConfigured()) {
      const url = new URL('/oauth/demo', baseWebUrl);
      url.searchParams.set('provider', 'google');
      url.searchParams.set('state', state);
      return url.toString();
    }

    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', this.callbackUrl);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'select_account');
    url.searchParams.set('state', state);
    return url.toString();
  }

  async exchangeCodeForProfile(
    code: string,
    demoProfile?: DemoOAuthProfileInput
  ): Promise<OAuthUserProfile> {
    if (!this.isLiveConfigured()) {
      const email = demoProfile?.email?.trim() || 'minh.google@gmail.com';
      const fullName = demoProfile?.fullName?.trim() || 'Nguyễn Thảo Vy (Google)';
      const stableId = Buffer.from(`google:${email.toLowerCase()}`)
        .toString('hex')
        .slice(0, 16);

      return {
        provider: 'google',
        providerUserId: `gg_demo_${stableId}`,
        fullName,
        email,
        preferredRole: demoProfile?.role || 'GUEST',
      };
    }

    let tokenRes: Response;
    try {
      tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: this.callbackUrl,
          grant_type: 'authorization_code',
        }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new BadRequestException(
        'Không thể kết nối tới Google để xác thực, vui lòng thử lại'
      );
    }

    if (!tokenRes.ok) {
      throw new BadRequestException('Không thể xác thực mã đăng nhập Google');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new BadRequestException('Google không trả về access token hợp lệ');
    }

    let profileRes: Response;
    try {
      profileRes = await fetch(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
          signal: AbortSignal.timeout(10000),
        }
      );
    } catch {
      throw new BadRequestException(
        'Không thể kết nối tới Google để lấy hồ sơ người dùng'
      );
    }

    if (!profileRes.ok) {
      throw new BadRequestException('Không thể lấy thông tin hồ sơ từ Google');
    }

    const profile = (await profileRes.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: string;
    };

    if (!profile.id) {
      throw new BadRequestException('Google không trả về mã định danh tài khoản hợp lệ');
    }

    return {
      provider: 'google',
      providerUserId: profile.id,
      fullName: profile.name || profile.email?.split('@')[0] || 'Google User',
      email: profile.email,
      avatarUrl: profile.picture,
    };
  }
}
