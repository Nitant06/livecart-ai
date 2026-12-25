import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { getSession } from "@/lib/get-session";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Join `orders` with `products` so each order includes its product code & title
    const sellerOrders = await db
      .select({
        id: orders.id,
        buyerName: orders.buyerName,
        buyerPhone: orders.buyerPhone,
        rawMessage: orders.rawMessage,
        selectedSize: orders.selectedSize,
        quantity: orders.quantity,
        expectedAmount: orders.expectedAmount,
        extractedAmount: orders.extractedAmount,
        utrNumber: orders.utrNumber,
        screenshotUrl: orders.screenshotUrl,
        status: orders.status,
        createdAt: orders.createdAt,
        productCode: products.code,
        productTitle: products.title,
      })
      .from(orders)
      .innerJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.sellerId, session.sellerId))
      .orderBy(desc(orders.createdAt));

    // Calculate top-level numbers for the 3 summary cards on the Seller Dashboard
    const verifiedRevenue = sellerOrders
      .filter((order) => order.status === "VERIFIED")
      .reduce((total, order) => total + order.expectedAmount, 0);

    const flaggedCount = sellerOrders.filter(
      (order) =>
        order.status === "FLAGGED_DUPLICATE" ||
        order.status === "AMOUNT_MISMATCH",
    ).length;

    return NextResponse.json(
      {
        orders: sellerOrders,
        stats: {
          totalOrders: sellerOrders.length,
          verifiedRevenue,
          flaggedCount,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("GET orders error:", err);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
