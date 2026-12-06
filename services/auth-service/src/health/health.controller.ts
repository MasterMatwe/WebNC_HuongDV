import { Controller, Get, Inject } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

@Controller('health')
export class HealthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Get()
  async check() {
    const diagnostics = await this.authService.getServiceDiagnostics();
    return {
      service: 'auth-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      totalUsers: diagnostics.totalUsers,
      timestamp: new Date().toISOString(),
    };
  }
}
