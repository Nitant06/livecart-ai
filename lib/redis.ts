import { Redis } from "@upstash/redis";

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export function getShopCacheKey(slug: string) {
  return `shop:catalog:${slug}`;
}

// Delete the cached shop catalog whenever products change
export async function invalidateShopCache(slug: string) {
  try {
    await redis.del(getShopCacheKey(slug));
  } catch (err) {
    console.error("Failed to invalidate Redis cache:", err);
  }
}
