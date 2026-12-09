import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Homestay } from '@homestay/shared-types';
import {
  CreateHomestayInput,
  UpdateHomestayInput,
} from '@homestay/shared-validation';
import {
  HOMESTAY_REPOSITORY,
  IHomestayRepository,
} from './repositories/homestay.repository.interface';

@Injectable()
export class HomestayService {
  private readonly logger = new Logger(HomestayService.name);
  private readonly searchServiceUrl =
    process.env.SEARCH_SERVICE_URL || 'http://localhost:4003';

  constructor(
    @Inject(HOMESTAY_REPOSITORY) private readonly repo: IHomestayRepository
  ) {}

  async listAllActive(): Promise<Homestay[]> {
    const items = await this.repo.findAllActive();
    return items.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async listByHost(hostId: string): Promise<Homestay[]> {
    const items = await this.repo.findByHostId(hostId);
    return items.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getByIdOrSlug(idOrSlug: string): Promise<Homestay> {
    const found = await this.repo.findByIdOrSlug(idOrSlug);
    if (!found) {
      throw new NotFoundException('Không tìm thấy homestay này');
    }
    return found;
  }

  async create(
    input: CreateHomestayInput,
    actor: { userId: string; userName: string; role: string }
  ): Promise<Homestay> {
    if (actor.role !== 'HOST' && actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Chỉ tài khoản Chủ Homestay (HOST) mới có quyền đăng phòng'
      );
    }

    const created = await this.repo.create({
      ...input,
      hostId: actor.userId,
      hostName: actor.userName,
    });

    await this.notifySearchCacheInvalidation();
    return created;
  }

  async update(
    id: string,
    input: UpdateHomestayInput,
    actor: { userId: string; role: string }
  ): Promise<Homestay> {
    const existing = await this.repo.findByIdOrSlug(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy homestay để chỉnh sửa');
    }

    if (actor.role !== 'ADMIN' && existing.hostId !== actor.userId) {
      throw new ForbiddenException(
        'Bạn không có quyền chỉnh sửa homestay này'
      );
    }

    const patch: Partial<Homestay> = { ...input };

    if (input.images !== undefined) {
      const cleanImages = input.images.filter(
        (url) => typeof url === 'string' && url.trim().length > 0
      );
      patch.images = cleanImages;
      const requestedCover =
        input.coverImageUrl !== undefined
          ? input.coverImageUrl.trim()
          : existing.coverImageUrl || '';
      patch.coverImageUrl =
        requestedCover && cleanImages.includes(requestedCover)
          ? requestedCover
          : cleanImages[0] || undefined;
    } else if (input.coverImageUrl !== undefined) {
      patch.coverImageUrl = input.coverImageUrl.trim() || undefined;
    }

    const updated = await this.repo.update(existing.id, patch);
    if (!updated) {
      throw new NotFoundException('Không thể cập nhật thông tin homestay');
    }

    await this.notifySearchCacheInvalidation();
    this.logger.log(`[HOMESTAY UPDATED] id=${updated.id} title="${updated.title}"`);
    return updated;
  }

  async syncRating(
    id: string,
    rating: number,
    reviewCount: number
  ): Promise<Homestay | null> {
    const updated = await this.repo.update(id, {
      rating: Math.max(0, Math.min(5, Math.round(rating * 10) / 10)),
      reviewCount: Math.max(0, Math.floor(reviewCount)),
    });
    if (updated) {
      await this.notifySearchCacheInvalidation();
    }
    return updated;
  }

  async delete(
    id: string,
    actor: { userId: string; role: string }
  ): Promise<{ deleted: boolean }> {
    const existing = await this.repo.findByIdOrSlug(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy homestay để xóa');
    }

    if (actor.role !== 'ADMIN' && existing.hostId !== actor.userId) {
      throw new ForbiddenException('Bạn không có quyền xóa homestay này');
    }

    const deleted = await this.repo.delete(existing.id);
    await this.notifySearchCacheInvalidation();
    return { deleted };
  }

  async getDiagnostics() {
    return {
      storageDriver: this.repo.getDriverName(),
      totalHomestays: await this.repo.count(),
    };
  }

  private async notifySearchCacheInvalidation(): Promise<void> {
    try {
      await fetch(`${this.searchServiceUrl}/search/invalidate-cache`, {
        method: 'POST',
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      this.logger.debug(
        'Search service not reachable for cache invalidation (will auto-expire via TTL)'
      );
    }
  }
}
