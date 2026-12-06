import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';
import { encodeHeaderValue } from '../common/header.util';

@Controller('api/v1')
@UseGuards(JwtAuthGuard)
export class CommunicationGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get('notifications')
  async listNotifications(@Req() req: AuthenticatedRequest) {
    const userId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/notifications/user/${encodeURIComponent(userId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Patch('notifications/read-all')
  async markAllRead(@Req() req: AuthenticatedRequest) {
    const userId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/notifications/user/${encodeURIComponent(userId)}/read-all`,
      method: 'PATCH',
    });
    return res.data;
  }

  @Patch('notifications/:id/read')
  async markRead(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/notifications/${encodeURIComponent(id)}/read`,
      method: 'PATCH',
      headers: {
        'x-user-id': req.user?.sub,
      },
    });
    return res.data;
  }

  @Get('chat/conversations')
  async listConversations(@Req() req: AuthenticatedRequest) {
    const userId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/chat/conversations/user/${encodeURIComponent(userId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Post('chat/conversations')
  async startConversation(
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const rawName =
      (typeof req.headers['x-user-name'] === 'string' &&
        req.headers['x-user-name']) ||
      req.user?.username ||
      'Thành viên';

    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: '/chat/conversations',
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
        'x-user-name': encodeHeaderValue(rawName),
      },
    });
    return res.data;
  }

  @Get('chat/conversations/:id/messages')
  async getMessages(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/chat/conversations/${encodeURIComponent(id)}/messages`,
      method: 'GET',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Post('chat/conversations/:id/messages')
  async sendMessage(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const rawName =
      (typeof req.headers['x-user-name'] === 'string' &&
        req.headers['x-user-name']) ||
      req.user?.username ||
      'Thành viên';

    const res = await this.proxyService.forward({
      serviceKey: 'communication',
      path: `/chat/conversations/${encodeURIComponent(id)}/messages`,
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
        'x-user-name': encodeHeaderValue(rawName),
      },
    });
    return res.data;
  }
}
