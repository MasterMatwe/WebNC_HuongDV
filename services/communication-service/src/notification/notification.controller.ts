import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { NotificationType } from '@homestay/shared-types';
import { NotificationService } from './notification.service';

@Controller('notifications')
export class NotificationController {
  constructor(
    @Inject(NotificationService)
    private readonly notificationService: NotificationService
  ) {}

  @Get('user/:userId')
  async listForUser(@Param('userId') userId: string) {
    const data = await this.notificationService.listForUser(userId);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch(':id/read')
  async markRead(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string
  ) {
    if (!userId) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }
    const item = await this.notificationService.markRead(id, userId);
    return {
      success: true,
      data: { notification: item },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch('user/:userId/read-all')
  async markAllRead(@Param('userId') userId: string) {
    const result = await this.notificationService.markAllRead(userId);
    return {
      success: true,
      data: result,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('internal')
  async createInternal(
    @Body()
    body: {
      userId?: string;
      type?: NotificationType;
      title?: string;
      message?: string;
      link?: string;
    }
  ) {
    if (!body?.userId || !body?.title || !body?.message) {
      throw new BadRequestException('Thiếu thông tin tạo thông báo nội bộ');
    }
    const notification = await this.notificationService.create({
      userId: body.userId,
      type: body.type || 'SYSTEM',
      title: body.title,
      message: body.message,
      link: body.link,
    });
    return {
      success: true,
      data: { notification },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
