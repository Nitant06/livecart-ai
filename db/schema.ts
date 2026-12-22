import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Sellers Table
export const sellers = pgTable("sellers", {
  id: serial("id").primaryKey(),
  shopName: text("shopName").notNull(),
  slug: text("slug").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  whatsappNumber: text("whatsapp_number").notNull(),
  upiId: text("upi_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Products Table
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  sellerId: integer("seller_id")
    .notNull()
    .references(() => sellers.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  title: text("title").notNull(),
  priceInr: integer("price_inr").notNull(),
  sizes: text("sizes").notNull(),
  stockQty: integer("stock_qty").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Orders Table
export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    sellerId: integer("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    buyerName: text("buyer_name").notNull(),
    buyerPhone: text("buyer_phone").notNull(),
    rawMessage: text("raw_message").notNull(),
    selectedSize: text("selected_size"),
    quantity: integer("quantity").notNull().default(1),
    expectedAmount: integer("expected_amount").notNull(),
    extractedAmount: integer("extracted_amount"),
    utrNumber: text("utr_number"),
    screenshotUrl: text("screenshot_url").notNull(),
    status: text("status").notNull().default("PENDING"), // PENDING | VERIFIED | FLAGGED_DUPLICATE | AMOUNT_MISMATCH
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("orders_utr_idx").on(table.utrNumber)],
);
