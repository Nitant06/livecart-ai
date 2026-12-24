import { db } from "@/db";
import { products, sellers } from "@/db/schema";
import { getShopCacheKey, redis } from "@/lib/redis";
import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const cacheKey = getShopCacheKey(slug);

    // 1. Check Redis Cache
    const cachedData = await redis.get<Record<string, unknown>>(cacheKey);

    if (cachedData) {
      return NextResponse.json(
        { ...cachedData, cacheStatus: "HIT" },
        { status: 200, headers: { "X-Cache": "HIT" } },
      );
    }

    // 2. Cache MISS -> Query database for public seller details (excluding sensitive fields)

    const [seller] = await db
      .select({
        id: sellers.id,
        shopName: sellers.shopName,
        slug: sellers.slug,
        whatsappNumber: sellers.whatsappNumber,
        upiId: sellers.upiId,
      })
      .from(sellers)
      .where(eq(sellers.slug, slug));

    if (!seller) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // 3. Fetch only ACTIVE products for this shop
    const activeProducts = await db
      .select()
      .from(products)
      .where(and(eq(products.sellerId, seller.id), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt));

    const payload = { seller, products: activeProducts };

    // 4. Save inside Redis with a 60-second expiry (TTL)
    await redis.set(cacheKey, payload, { ex: 60 });

    return NextResponse.json(
      { ...payload, cacheStatus: "MISS" },
      { status: 200, headers: { "X-Cache": "MISS" } },
    );
  } catch (err) {
    console.error("GET public shop error:", err);
    return NextResponse.json({ error: "Failed to load shop" }, { status: 500 });
  }
}
