import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ProxyService } from './proxy.service';

@Controller('api/v1/search')
export class SearchGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get('homestays')
  async searchHomestays(@Query() query: Record<string, string | undefined>) {
    const res = await this.proxyService.forward({
      serviceKey: 'search',
      path: '/search/homestays',
      method: 'GET',
      query,
    });
    return res.data;
  }

  @Get('destinations')
  async destinations() {
    const res = await this.proxyService.forward({
      serviceKey: 'search',
      path: '/search/destinations',
      method: 'GET',
    });
    return res.data;
  }
}
