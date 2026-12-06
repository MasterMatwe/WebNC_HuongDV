import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { OAuthProviderName, OAuthProviderStatus } from '@homestay/shared-types';
import { IOAuthProvider } from './oauth-provider.interface';
import { GoogleOAuthProvider } from './google-oauth.provider';
import { FacebookOAuthProvider } from './facebook-oauth.provider';

@Injectable()
export class OAuthProviderRegistry {
  private readonly providers = new Map<OAuthProviderName, IOAuthProvider>();

  constructor(
    @Inject(GoogleOAuthProvider) googleProvider: GoogleOAuthProvider,
    @Inject(FacebookOAuthProvider) facebookProvider: FacebookOAuthProvider
  ) {
    this.providers.set(googleProvider.name, googleProvider);
    this.providers.set(facebookProvider.name, facebookProvider);
  }

  getProvider(name: string): IOAuthProvider {
    const provider = this.providers.get(name as OAuthProviderName);
    if (!provider) {
      throw new BadRequestException(
        `Phương thức đăng nhập "${name}" chưa được hỗ trợ`
      );
    }
    return provider;
  }

  listStatuses(): OAuthProviderStatus[] {
    return Array.from(this.providers.values()).map((provider) =>
      provider.getStatus()
    );
  }
}
