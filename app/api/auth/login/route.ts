import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sellers } from "@/db/schema";
import { signToken, setSessionCookie } from "@/lib/auth";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 400 },
      );
    }

    const [seller] = await db
      .select()
      .from(sellers)
      .where(eq(sellers.email, parsed.data.email.toLowerCase()));

    // Verify seller exists AND password matches stored hash
    const isValid =
      seller &&
      (await bcrypt.compare(parsed.data.password, seller.passwordHash));

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const token = await signToken({ sellerId: seller.id, slug: seller.slug });
    await setSessionCookie(token);

    return NextResponse.json({
      seller: { id: seller.id, shopName: seller.shopName, slug: seller.slug },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
