import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/http-exception.filter';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

async function bootstrap() {
  const logger = new Logger('ReviewServiceBootstrap');
  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new ApiExceptionFilter());

  const port = Number(process.env.REVIEW_SERVICE_PORT || 4005);
  await app.listen(port);

  logger.log(`Review & Rating Service is running on http://localhost:${port}`);
}

bootstrap();
