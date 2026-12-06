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
  listForUser(@Param('userId') userId: string) {
    const data = this.notificationService.listForUser(userId);
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch(':id/read')
  markRead(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string
  ) {
    if (!userId) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }
    const item = this.notificationService.markRead(id, userId);
    return {
      success: true,
      data: { notification: item },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch('user/:userId/read-all')
  markAllRead(@Param('userId') userId: string) {
    const result = this.notificationService.markAllRead(userId);
    return {
      success: true,
      data: result,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('internal')
  createInternal(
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
    const notification = this.notificationService.create({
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
