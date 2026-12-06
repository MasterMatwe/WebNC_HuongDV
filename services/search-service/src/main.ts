import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

async function bootstrap() {
  const logger = new Logger('SearchServiceBootstrap');
  const app = await NestFactory.create(AppModule);

  const port = Number(process.env.SEARCH_SERVICE_PORT || 4003);
  await app.listen(port);

  logger.log(`Search Service is running on http://localhost:${port}`);
}

bootstrap();
