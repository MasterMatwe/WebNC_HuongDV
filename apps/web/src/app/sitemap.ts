import type { MetadataRoute } from 'next';
import { ApiSuccessResponse, Homestay } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/explore`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  // Attempt to append active Homestay detail routes from API Gateway
  try {
    const res = await callGateway<ApiSuccessResponse<{ items: Homestay[] }>>(
      '/api/v1/homestays',
      { method: 'GET' }
    );
    if (res.ok && Array.isArray(res.body?.data?.items)) {
      const dynamicRoutes: MetadataRoute.Sitemap = res.body.data.items
        .slice(0, 100)
        .map((h) => ({
          url: `${baseUrl}/homestays/${h.id}`,
          lastModified: new Date(h.updatedAt || now),
          changeFrequency: 'weekly',
          priority: 0.8,
        }));
      return [...staticRoutes, ...dynamicRoutes];
    }
  } catch {
    // Graceful fallback to static sitemap if services aren't running during build
  }

  return staticRoutes;
}
