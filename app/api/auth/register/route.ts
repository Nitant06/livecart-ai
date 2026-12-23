import { db } from "@/db";
import { sellers } from "@/db/schema";
import { setSessionCookie, signToken } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import z from "zod";

const registerSchema = z.object({
  shopName: z.string().min(2),
  email: z.email(),
  password: z.string().min(6),
  whatsappNumber: z.string().min(10),
  upiId: z.string().min(3),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const errorMessage = parsed.error.issues[0]?.message;
      return NextResponse.json(
        { error: errorMessage || "Invalid input" },
        { status: 400 },
      );
    }

    const { shopName, email, password, whatsappNumber, upiId } = parsed.data;
    const cleanEmail = email.toLowerCase();

    // Check if email already exists
    const existing = await db
      .select()
      .from(sellers)
      .where(eq(sellers.email, cleanEmail));

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 },
      );
    }

    // Turn "Priya Kurtis" -> "priya-kurtis-482" (unique URL for buyer page)
    const baseSlug = shopName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;

    // Hash password (10 salt rounds)
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert into Neon PostgreSQL and return the created row
    const [newSeller] = await db
      .insert(sellers)
      .values({
        shopName,
        slug,
        email: cleanEmail,
        passwordHash,
        whatsappNumber,
        upiId,
      })
      .returning({
        id: sellers.id,
        shopName: sellers.shopName,
        slug: sellers.slug,
      });

    // Log the seller in immediately via JWT cookie
    const token = await signToken({
      sellerId: newSeller.id,
      slug: newSeller.slug,
    });
    await setSessionCookie(token);

    return NextResponse.json({ seller: newSeller }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
