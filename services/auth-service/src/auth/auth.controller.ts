import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import {
  loginSchema,
  oauthCallbackSchema,
  oauthOnboardingCompleteSchema,
  oauthOnboardingInspectSchema,
  refreshTokenSchema,
  registerSchema,
} from '@homestay/shared-validation';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: unknown) {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu đăng ký không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await this.authService.register(parsed.data);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown) {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu đăng nhập không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await this.authService.login(parsed.data);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('providers')
  getProviders() {
    return {
      success: true,
      data: this.authService.getOAuthProviders(),
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('oauth/:provider/start')
  startOAuth(
    @Param('provider') provider: string,
    @Query('baseWebUrl') baseWebUrl?: string
  ) {
    const data = this.authService.startOAuth(provider, baseWebUrl);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('oauth/:provider/callback')
  @HttpCode(HttpStatus.OK)
  async completeOAuth(
    @Param('provider') provider: string,
    @Body() body: unknown
  ) {
    const parsed = oauthCallbackSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu phản hồi OAuth không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await this.authService.completeOAuth(provider, parsed.data);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('oauth/onboarding/inspect')
  @HttpCode(HttpStatus.OK)
  inspectOAuthOnboarding(@Body() body: unknown) {
    const parsed = oauthOnboardingInspectSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Phiên chọn vai trò không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const profile = this.authService.inspectOAuthOnboarding(
      parsed.data.onboardingToken
    );
    return {
      success: true,
      data: { profile },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('oauth/onboarding/complete')
  @HttpCode(HttpStatus.OK)
  async completeOAuthOnboarding(@Body() body: unknown) {
    const parsed = oauthOnboardingCompleteSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Vui lòng chọn vai trò hợp lệ (Khách thuê hoặc Chủ Homestay)',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await this.authService.completeOAuthOnboarding(parsed.data);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() body: unknown) {
    const parsed = refreshTokenSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thiếu refresh token hợp lệ',
      });
    }

    const data = await this.authService.refresh(parsed.data.refreshToken);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() body: { refreshToken?: string }) {
    await this.authService.logout(body?.refreshToken);
    return {
      success: true,
      data: { loggedOut: true },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('me')
  async me(
    @Headers('x-user-id') headerUserId?: string,
    @Headers('authorization') authorization?: string
  ) {
    let userId = headerUserId;

    if (!userId && authorization?.startsWith('Bearer ')) {
      const token = authorization.slice(7);
      const payload = this.authService.verifyAccessToken(token);
      userId = payload.sub;
    }

    if (!userId) {
      throw new UnauthorizedException('Chưa xác thực người dùng');
    }

    const user = await this.authService.getProfileById(userId);
    return {
      success: true,
      data: { user },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('admin/users')
  async adminListUsers(@Headers('x-user-role') role?: string) {
    if (role !== 'ADMIN') {
      throw new ForbiddenException(
        'Chỉ Quản trị viên (ADMIN) mới có quyền xem danh sách người dùng'
      );
    }

    const users = await this.authService.listAllUsers();
    return {
      success: true,
      data: { users, total: users.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
