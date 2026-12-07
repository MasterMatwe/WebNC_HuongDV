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
  const logger = new Logger('ApiGatewayBootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '15mb' });
  app.useGlobalFilters(new ApiExceptionFilter());

  const webOrigin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  app.enableCors({
    origin: [webOrigin, 'http://127.0.0.1:3000'],
    credentials: true,
  });

  const port = Number(process.env.API_GATEWAY_PORT || 4000);
  await app.listen(port);

  logger.log(`API Gateway is running on http://localhost:${port}`);
}

bootstrap();
