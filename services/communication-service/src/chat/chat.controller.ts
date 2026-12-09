import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createConversationSchema,
  sendMessageSchema,
} from '@homestay/shared-validation';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(@Inject(ChatService) private readonly chatService: ChatService) {}

  @Get('conversations/user/:userId')
  async listForUser(@Param('userId') userId: string) {
    const items = await this.chatService.listConversationsForUser(userId);
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('conversations')
  async startConversation(
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập để nhắn tin');
    }

    const parsed = createConversationSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thông tin cuộc trò chuyện không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const data = await this.chatService.startOrGetConversation(parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Thành viên'),
      role: (role as 'GUEST' | 'HOST' | 'ADMIN') || 'GUEST',
    });

    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('conversations/:id/messages')
  async getMessages(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const data = await this.chatService.getConversationMessages(id, {
      userId,
      role,
    });
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('conversations/:id/messages')
  async sendMessage(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Nội dung tin nhắn không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const message = await this.chatService.sendMessage(id, parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Thành viên'),
      role,
    });

    return {
      success: true,
      data: { message },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
