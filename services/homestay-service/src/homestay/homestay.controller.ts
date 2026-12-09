import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Inject,
  Param,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHomestaySchema,
  updateHomestaySchema,
} from '@homestay/shared-validation';
import { HomestayService } from './homestay.service';

@Controller('homestays')
export class HomestayController {
  constructor(
    @Inject(HomestayService) private readonly homestayService: HomestayService
  ) {}

  @Get()
  async list() {
    const items = await this.homestayService.listAllActive();
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('host/:hostId')
  async listByHost(@Param('hostId') hostId: string) {
    const items = await this.homestayService.listByHost(hostId);
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get(':idOrSlug')
  async detail(@Param('idOrSlug') idOrSlug: string) {
    const item = await this.homestayService.getByIdOrSlug(idOrSlug);
    return {
      success: true,
      data: { homestay: item },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post()
  async create(
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập để đăng homestay');
    }

    const parsed = createHomestaySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thông tin homestay chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const homestay = await this.homestayService.create(parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Chủ Homestay'),
      role,
    });

    return {
      success: true,
      data: { homestay },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch('internal/:id/rating')
  async syncRating(
    @Param('id') id: string,
    @Body() body: { rating?: unknown; reviewCount?: unknown }
  ) {
    if (
      typeof body?.rating !== 'number' ||
      typeof body?.reviewCount !== 'number'
    ) {
      throw new BadRequestException('Thông tin đồng bộ đánh giá không hợp lệ');
    }

    const homestay = await this.homestayService.syncRating(
      id,
      body.rating,
      body.reviewCount
    );
    return {
      success: true,
      data: { homestay },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để chỉnh sửa homestay'
      );
    }

    const parsed = updateHomestaySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thông tin cập nhật homestay chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const homestay = await this.homestayService.update(id, parsed.data, {
      userId,
      role,
    });

    return {
      success: true,
      data: { homestay },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const result = await this.homestayService.delete(id, { userId, role });
    return {
      success: true,
      data: result,
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
