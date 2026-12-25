import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sellers } from "@/db/schema";
import { getSession } from "@/lib/get-session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch safe profile fields
    const [seller] = await db
      .select({
        id: sellers.id,
        shopName: sellers.shopName,
        slug: sellers.slug,
        email: sellers.email,
        whatsappNumber: sellers.whatsappNumber,
        upiId: sellers.upiId,
      })
      .from(sellers)
      .where(eq(sellers.id, session.sellerId));

    if (!seller) {
      return NextResponse.json({ error: "Seller not found" }, { status: 404 });
    }

    return NextResponse.json({ seller }, { status: 200 });
  } catch (err) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
