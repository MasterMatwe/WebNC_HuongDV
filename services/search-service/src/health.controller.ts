import { Controller, Get, Inject } from '@nestjs/common';
import { SearchService } from './search.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(SearchService) private readonly searchService: SearchService
  ) {}

  @Get()
  check() {
    const diagnostics = this.searchService.getDiagnostics();
    return {
      service: 'search-service',
      status: 'up',
      storageDriver: diagnostics.storageDriver,
      timestamp: new Date().toISOString(),
    };
  }
}
