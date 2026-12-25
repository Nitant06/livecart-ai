import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { getSession } from "@/lib/get-session";
import { invalidateShopCache } from "@/lib/redis";
import { and, eq, gte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import z from "zod";

const updateStatusSchema = z.object({
  status: z.enum(["VERIFIED", "REJECTED"]),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const orderId = Number(id);
    if (Number.isNaN(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Status must be VERIFIED or REJECTED" },
        { status: 400 },
      );
    }

    const newStatus = parsed.data.status;

    const result = await db.transaction(async (tx) => {
      // 1. Find the order AND verify it belongs to this logged-in seller
      const [existingOrder] = await tx
        .select()
        .from(orders)
        .where(
          and(eq(orders.id, orderId), eq(orders.sellerId, session.sellerId)),
        );

      if (!existingOrder) {
        return { error: "Order not found", status: 404 as const };
      }

      // 2. If seller is approving an unverified order, atomically deduct stock now
      if (newStatus === "VERIFIED" && existingOrder.status !== "VERIFIED") {
        const [deducted] = await tx
          .update(products)
          .set({
            stockQty: sql`${products.stockQty} - ${existingOrder.quantity}`,
          })
          .where(
            and(
              eq(products.id, existingOrder.productId),
              gte(products.stockQty, existingOrder.quantity),
            ),
          )
          .returning({ id: products.id });

        if (!deducted) {
          return {
            error: "Not enough stock left to approve this order",
            status: 409 as const,
          };
        }
      }
      // 3. Save the new order status
      const [updatedOrder] = await tx
        .update(orders)
        .set({ status: newStatus })
        .where(eq(orders.id, orderId))
        .returning();

      return { order: updatedOrder, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    // 4. Clear Redis catalog cache if stock changed
    if (newStatus === "VERIFIED") {
      await invalidateShopCache(session.slug);
    }

    return NextResponse.json({ order: result.order }, { status: 200 });
  } catch (err) {
    console.error("PATCH order error:", err);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 },
    );
  }
}
