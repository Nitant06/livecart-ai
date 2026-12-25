import { db } from "@/db";
import { orders, products, sellers } from "@/db/schema";
import { uploadImage } from "@/lib/cloudinary";
import { extractOrderAndPayment } from "@/lib/gemini";
import { invalidateShopCache, orderRateLimiter } from "@/lib/redis";
import { and, eq, gte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    // 1. Rate Limiting
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    const { success: withinLimit } = await orderRateLimiter.limit(ip);

    if (!withinLimit) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait 1 minute and try again" },
        { status: 429 },
      );
    }

    // 2. Parse & Validate Form Data
    const formData = await req.formData();
    const sellerSlug = String(formData.get("sellerSlug") || "").trim();
    const productId = Number(formData.get("productId"));
    const buyerName = String(formData.get("buyerName") || "").trim();
    const buyerPhone = String(formData.get("buyerPhone") || "").trim();
    const rawMessage = String(formData.get("rawMessage") || "").trim();
    const formSize = String(formData.get("selectedSize") || "").trim();
    const formQty = Number(formData.get("quantity") || 0);
    const file = formData.get("screenshot");

    if (!sellerSlug || Number.isNaN(productId) || !buyerName || !buyerPhone) {
      return NextResponse.json(
        { error: "Missing required order fields" },
        { status: 400 },
      );
    }
    if (!file || !(file instanceof File) || !file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Valid UPI screenshot image is required" },
        { status: 400 },
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Screenshot must be under 5MB" },
        { status: 400 },
      );
    }

    // 3. Verify Seller & Product in Database
    const [seller] = await db
      .select()
      .from(sellers)
      .where(eq(sellers.slug, sellerSlug));

    if (!seller) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, productId), eq(products.sellerId, seller.id)));

    if (!product) {
      return NextResponse.json(
        { error: "Product not found in this shop" },
        { status: 404 },
      );
    }

    // 4. Convert Screenshot to Base64
    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString(
      "base64",
    );

    // 5. Run Cloudinary upload & Gemini AI extraction IN PARALLEL
    const [screenshotUrl, aiResult] = await Promise.all([
      uploadImage(file, "upi-screenshots"),
      extractOrderAndPayment({
        imageBase64,
        mimeType: file.type,
        rawMessage: rawMessage || `Size: ${formSize}`,
        availableSizes: product.sizes,
      }),
    ]);

    const finalQty = formQty > 0 ? formQty : aiResult.quantity || 1;
    const finalSize = formSize || aiResult.selectedSize || null;
    const expectedAmount = product.priceInr * finalQty;

    // 6. Atomic Transaction: Fraud check + Stock deduction + Save order
    const createdOrder = await db.transaction(async (tx) => {
      let status = "PENDING";

      if (
        !aiResult.isPaymentScreenshot ||
        !aiResult.utrNumber ||
        !aiResult.amountPaidInr
      ) {
        // Blurry image, non-payment photo, or missing UTR -> manual review
        status = "PENDING";
      } else {
        // Check our indexed utr_number column for duplicate/reused screenshots
        const existingUtr = await tx
          .select({ id: orders.id })
          .from(orders)
          .where(eq(orders.utrNumber, aiResult.utrNumber))
          .limit(1);

        if (existingUtr.length > 0) {
          status = "FLAGGED_DUPLICATE";
        } else if (aiResult.amountPaidInr !== expectedAmount) {
          status = "AMOUNT_MISMATCH";
        } else {
          // Atomically deduct stock ONLY IF enough stock still exists
          const [deducted] = await tx
            .update(products)
            .set({ stockQty: sql`${products.stockQty} - ${finalQty}` })
            .where(
              and(
                eq(products.id, product.id),
                gte(products.stockQty, finalQty),
              ),
            )
            .returning({ id: products.id });

          status = deducted ? "VERIFIED" : "PENDING";
        }
      }

      const [savedOrder] = await tx
        .insert(orders)
        .values({
          sellerId: seller.id,
          productId: product.id,
          buyerName,
          buyerPhone,
          rawMessage: rawMessage || "Submitted via LiveCart form",
          selectedSize: finalSize,
          quantity: finalQty,
          expectedAmount,
          extractedAmount: aiResult.amountPaidInr ?? null,
          utrNumber: aiResult.utrNumber ?? null,
          screenshotUrl,
          status,
        })
        .returning();

      return savedOrder;
    });

    // 7. If stock was deducted, clear Redis cache so buyers see fresh stock count
    if (createdOrder.status === "VERIFIED") {
      await invalidateShopCache(seller.slug);
    }

    return NextResponse.json(
      { order: createdOrder, aiAnalysis: aiResult },
      { status: 201 },
    );
  } catch (err) {
    console.error("Verify order error:", err);
    return NextResponse.json(
      { error: "Order verification failed" },
      { status: 500 },
    );
  }
}
