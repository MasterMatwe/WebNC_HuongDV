import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/http-exception.filter';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

async function bootstrap() {
  const logger = new Logger('HomestayServiceBootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '15mb' });
  app.useGlobalFilters(new ApiExceptionFilter());

  const port = Number(process.env.HOMESTAY_SERVICE_PORT || 4002);
  await app.listen(port);

  logger.log(`Homestay Service is running on http://localhost:${port}`);
}

bootstrap();
