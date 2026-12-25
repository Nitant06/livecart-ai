import { Ratelimit } from "@upstash/ratelimit";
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

export const orderRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
  prefix: "ratelimit:orders",
});
