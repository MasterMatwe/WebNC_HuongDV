import { Injectable, BadRequestException } from '@nestjs/common';
import { OAuthProviderStatus } from '@homestay/shared-types';
import {
  DemoOAuthProfileInput,
  IOAuthProvider,
  OAuthUserProfile,
} from './oauth-provider.interface';

@Injectable()
export class FacebookOAuthProvider implements IOAuthProvider {
  readonly name = 'facebook' as const;
  readonly label = 'Facebook';

  private get appId(): string {
    return (process.env.FACEBOOK_APP_ID || '').trim();
  }

  private get appSecret(): string {
    return (process.env.FACEBOOK_APP_SECRET || '').trim();
  }

  private get callbackUrl(): string {
    return (
      process.env.FACEBOOK_CALLBACK_URL ||
      'http://localhost:3000/api/auth/oauth/facebook/callback'
    );
  }

  private isLiveConfigured(): boolean {
    return Boolean(this.appId && this.appSecret);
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
      url.searchParams.set('provider', 'facebook');
      url.searchParams.set('state', state);
      return url.toString();
    }

    const url = new URL('https://www.facebook.com/v21.0/dialog/oauth');
    url.searchParams.set('client_id', this.appId);
    url.searchParams.set('redirect_uri', this.callbackUrl);
    url.searchParams.set('scope', 'public_profile,email');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    return url.toString();
  }

  async exchangeCodeForProfile(
    code: string,
    demoProfile?: DemoOAuthProfileInput
  ): Promise<OAuthUserProfile> {
    if (!this.isLiveConfigured()) {
      const email = demoProfile?.email?.trim() || 'tuan.facebook@fb.example.vn';
      const fullName = demoProfile?.fullName?.trim() || 'Lê Hoàng Tuấn (Facebook)';
      const stableId = Buffer.from(`facebook:${email.toLowerCase()}`)
        .toString('hex')
        .slice(0, 16);

      return {
        provider: 'facebook',
        providerUserId: `fb_demo_${stableId}`,
        fullName,
        email,
        preferredRole: demoProfile?.role || 'GUEST',
      };
    }

    const tokenUrl = new URL(
      'https://graph.facebook.com/v21.0/oauth/access_token'
    );
    tokenUrl.searchParams.set('client_id', this.appId);
    tokenUrl.searchParams.set('client_secret', this.appSecret);
    tokenUrl.searchParams.set('redirect_uri', this.callbackUrl);
    tokenUrl.searchParams.set('code', code);

    const tokenRes = await fetch(tokenUrl.toString());
    if (!tokenRes.ok) {
      throw new BadRequestException('Không thể xác thực mã đăng nhập Facebook');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new BadRequestException('Facebook không trả về access token hợp lệ');
    }

    const profileUrl = new URL('https://graph.facebook.com/v21.0/me');
    profileUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
    profileUrl.searchParams.set('access_token', tokenData.access_token);

    const profileRes = await fetch(profileUrl.toString());
    if (!profileRes.ok) {
      throw new BadRequestException('Không thể lấy thông tin hồ sơ từ Facebook');
    }

    const profile = (await profileRes.json()) as {
      id: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    return {
      provider: 'facebook',
      providerUserId: profile.id,
      fullName: profile.name || 'Facebook User',
      email: profile.email,
      avatarUrl: profile.picture?.data?.url,
    };
  }
}
