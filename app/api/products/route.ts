import { db } from "@/db";
import { products } from "@/db/schema";
import { getSession } from "@/lib/get-session";
import { invalidateShopCache } from "@/lib/redis";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import z from "zod";

const createProductSchema = z.object({
  code: z.string().min(1, "Product Code is required"),
  title: z.string().min(2, "Title is too short"),
  priceInr: z.coerce.number().int().positive(),
  sizes: z.string().min(1, "Sizes are required"),
  stockQty: z.coerce.number().int().min(0),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

// --- 1. READ: GET ALL PRODUCTS FOR LOGGED-IN SELLER ---
export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sellerProducts = await db
      .select()
      .from(products)
      .where(eq(products.sellerId, session.sellerId))
      .orderBy(desc(products.createdAt));

    return NextResponse.json({ products: sellerProducts }, { status: 200 });
  } catch (err) {
    console.error("GET products error:", err);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 },
    );
  }
}

// --- 2. CREATE: ADD NEW LIVE-STREAM PRODUCT ---
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 },
      );
    }

    const { code, title, priceInr, sizes, stockQty, imageUrl } = parsed.data;

    const [newProduct] = await db
      .insert(products)
      .values({
        sellerId: session.sellerId,
        code: code.toUpperCase().trim(),
        title: title.trim(),
        priceInr,
        sizes: sizes.toUpperCase().trim(),
        stockQty,
        imageUrl: imageUrl || null,
      })
      .returning();

    await invalidateShopCache(session.slug);

    return NextResponse.json({ product: newProduct }, { status: 201 });
  } catch (err) {
    console.error("POST product error:", err);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 },
    );
  }
}
