import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { HealthController } from './health.controller';
import { CACHE_STORE, InMemoryCacheStore } from './cache/cache.store';

@Module({
  controllers: [HealthController, SearchController],
  providers: [
    SearchService,
    {
      provide: CACHE_STORE,
      useClass: InMemoryCacheStore,
    },
  ],
})
export class AppModule {}
