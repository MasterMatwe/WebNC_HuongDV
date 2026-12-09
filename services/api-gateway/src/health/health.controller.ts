import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  GatewayHealthResponse,
  ServiceHealthItem,
} from '@homestay/shared-types';
import { getServiceRegistry } from '../config/service-registry';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { AdminGuard } from '../common/admin.guard';

@Controller()
export class HealthController {
  // Basic liveness probe (does not expose internal topology)
  @Get('health')
  liveness() {
    return {
      status: 'ok',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
    };
  }

  // Admin-only full Microservices observability & metrics endpoint
  @Get('api/v1/admin/health')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async adminHealth(): Promise<{ success: true; data: GatewayHealthResponse }> {
    const registry = getServiceRegistry();

    const services: ServiceHealthItem[] = await Promise.all(
      registry.map(async (svc): Promise<ServiceHealthItem> => {
        if (!svc.active || !svc.baseUrl) {
          return {
            name: svc.name,
            status: 'planned',
            description: svc.description,
          };
        }

        const started = Date.now();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        try {
          const res = await fetch(`${svc.baseUrl}${svc.healthPath || '/health'}`, {
            signal: controller.signal,
          });

          const latencyMs = Date.now() - started;
          if (!res.ok) {
            return {
              name: svc.name,
              status: 'degraded',
              latencyMs,
              url: svc.baseUrl,
              description: svc.description,
            };
          }

          const body = (await res.json()) as Record<string, unknown>;
          const metrics: Record<string, number> = {};
          for (const [k, v] of Object.entries(body)) {
            if (typeof v === 'number') {
              metrics[k] = v;
            }
          }

          return {
            name: svc.name,
            status: 'up',
            storageDriver:
              typeof body.storageDriver === 'string'
                ? body.storageDriver
                : undefined,
            latencyMs,
            url: svc.baseUrl,
            description: svc.description,
            metrics: Object.keys(metrics).length > 0 ? metrics : undefined,
          };
        } catch {
          return {
            name: svc.name,
            status: 'down',
            latencyMs: Date.now() - started,
            url: svc.baseUrl,
            description: svc.description,
          };
        } finally {
          clearTimeout(timeout);
        }
      })
    );

    return {
      success: true,
      data: {
        gateway: {
          name: 'api-gateway',
          status: 'up',
          description: 'Cổng API tập trung (Routing, JWT/Admin Guard, Rate Limiting)',
        },
        services,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
