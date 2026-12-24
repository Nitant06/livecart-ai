import { db } from "@/db";
import { products } from "@/db/schema";
import { getSession } from "@/lib/get-session";
import { invalidateShopCache } from "@/lib/redis";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import z from "zod";

const updateProductSchema = z
  .object({
    code: z.string().min(1),
    title: z.string().min(2),
    priceInr: z.coerce.number().int().positive(),
    sizes: z.string().min(1),
    stockQty: z.coerce.number().int().min(0),
    imageUrl: z.url().optional().or(z.literal("")),
    isActive: z.boolean(),
  })
  .partial();

type RouteContext = {
  params: Promise<{ id: string }>;
};

// 1. UPDATE: Edit a product's price, stock, or active status

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const productId = Number(id);

    if (Number.isNaN(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 },
      );
    }

    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update data" },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(products)
      .set(parsed.data)
      .where(
        and(
          eq(products.id, productId),
          eq(products.sellerId, session.sellerId),
        ),
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await invalidateShopCache(session.slug);

    return NextResponse.json({ product: updated }, { status: 200 });
  } catch (err) {
    console.error("PATCH product error:", err);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 },
    );
  }
}

// 2. DELETE: Remove a product owned by the logged-in seller
export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (Number.isNaN(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 },
      );
    }

    const [deleted] = await db
      .delete(products)
      .where(
        and(
          eq(products.id, productId),
          eq(products.sellerId, session.sellerId),
        ),
      )
      .returning({ id: products.id });

    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await invalidateShopCache(session.slug);

    return NextResponse.json({ deletedId: deleted.id }, { status: 200 });
  } catch (err) {
    console.error("DELETE product error:", err);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 },
    );
  }
}
