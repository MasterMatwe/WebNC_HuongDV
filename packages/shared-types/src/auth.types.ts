export type UserRole = 'GUEST' | 'HOST' | 'ADMIN';

export type AuthProvider = 'local' | 'google' | 'facebook';

export type OAuthProviderName = 'google' | 'facebook';

export interface UserPublicProfile {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  avatarUrl?: string;
  role: UserRole;
  providers: AuthProvider[];
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthSuccessPayload {
  user: UserPublicProfile;
  tokens: AuthTokens;
}

export interface OAuthProviderStatus {
  provider: OAuthProviderName;
  label: string;
  enabled: boolean;
  mode: 'live' | 'demo';
}

export interface OAuthStartResponse {
  provider: OAuthProviderName;
  mode: 'live' | 'demo';
  authorizationUrl: string;
  state: string;
}

export interface OAuthPendingProfile {
  provider: OAuthProviderName;
  fullName: string;
  email?: string;
  avatarUrl?: string;
}

export type OAuthCallbackResult =
  | (AuthSuccessPayload & {
      requiresRoleSelection: false;
    })
  | {
      requiresRoleSelection: true;
      onboardingToken: string;
      profile: OAuthPendingProfile;
    };

export interface JwtUserPayload {
  sub: string;
  username: string;
  role: UserRole;
  type: 'access' | 'refresh';
  jti?: string;
}
