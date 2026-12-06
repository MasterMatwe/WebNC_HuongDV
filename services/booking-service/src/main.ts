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
  const logger = new Logger('BookingServiceBootstrap');
  const app = await NestFactory.create(AppModule);
  app.useGlobalFilters(new ApiExceptionFilter());

  const port = Number(process.env.BOOKING_SERVICE_PORT || 4004);
  await app.listen(port);

  logger.log(`Booking Service is running on http://localhost:${port}`);
}

bootstrap();
