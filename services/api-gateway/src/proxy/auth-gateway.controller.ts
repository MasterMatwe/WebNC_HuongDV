import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';

@Controller('api/v1/auth')
export class AuthGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async register(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/register',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 25, ttl: 60000 } })
  async login(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/login',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Get('providers')
  async providers() {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/providers',
      method: 'GET',
    });
    return res.data;
  }

  @Get('oauth/:provider/start')
  async startOAuth(
    @Param('provider') provider: string,
    @Query('baseWebUrl') baseWebUrl?: string
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: `/auth/oauth/${encodeURIComponent(provider)}/start`,
      method: 'GET',
      query: { baseWebUrl },
    });
    return res.data;
  }

  @Post('oauth/:provider/callback')
  @HttpCode(HttpStatus.OK)
  async completeOAuth(
    @Param('provider') provider: string,
    @Body() body: unknown
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: `/auth/oauth/${encodeURIComponent(provider)}/callback`,
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Post('oauth/onboarding/inspect')
  @HttpCode(HttpStatus.OK)
  async inspectOAuthOnboarding(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/oauth/onboarding/inspect',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Post('oauth/onboarding/complete')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async completeOAuthOnboarding(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/oauth/onboarding/complete',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/refresh',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() body: unknown) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/logout',
      method: 'POST',
      body,
    });
    return res.data;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: AuthenticatedRequest) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/me',
      method: 'GET',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }
}
