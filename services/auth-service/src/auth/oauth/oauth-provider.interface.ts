import {
  OAuthProviderName,
  OAuthProviderStatus,
  UserRole,
} from '@homestay/shared-types';

export interface OAuthUserProfile {
  provider: OAuthProviderName;
  providerUserId: string;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  preferredRole?: UserRole;
}

export interface DemoOAuthProfileInput {
  email?: string;
  fullName?: string;
  role?: 'GUEST' | 'HOST';
}

export interface IOAuthProvider {
  readonly name: OAuthProviderName;
  readonly label: string;
  getStatus(): OAuthProviderStatus;
  buildAuthorizationUrl(state: string, baseWebUrl: string): string;
  exchangeCodeForProfile(
    code: string,
    demoProfile?: DemoOAuthProfileInput
  ): Promise<OAuthUserProfile>;
}
