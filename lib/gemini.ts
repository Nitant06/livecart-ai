import { GoogleGenAI, Type } from "@google/genai";
import z from "zod";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-helium",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
];

const aiExtractionSchema = z.object({
  isPaymentScreenshot: z.boolean(),
  utrNumber: z.string().nullable().optional(),
  amountPaidInr: z.number().nullable().optional(),
  paymentApp: z.string().nullable().optional(),
  selectedSize: z.string().nullable().optional(),
  quantity: z.number().int().positive().nullable().optional(),
  confidenceNote: z.string(),
});

export type AiExtractionResult = z.infer<typeof aiExtractionSchema>;

type ExtractInput = {
  imageBase64: string;
  mimeType: string;
  rawMessage: string;
  availableSizes: string;
};

function normalizeUtr(raw: string | null | undefined): string | null {
  if (!raw) return null;

  // 1. Prefer an exact standalone 12-digit number if extra text was included
  const standaloneMatch = raw.match(/\b(\d{12})\b/);
  if (standaloneMatch) {
    return standaloneMatch[1];
  }

  // 2. Otherwise strip formatting (spaces/hyphens) and accept ONLY exact 12 digits
  const digitsOnly = raw.replace(/\D/g, "");
  if (digitsOnly.length === 12) {
    return digitsOnly;
  }

  // Reject malformed/concatenated lengths so duplicate checks aren't bypassed
  return null;
}

export async function extractOrderAndPayment({
  imageBase64,
  mimeType,
  rawMessage,
  availableSizes,
}: ExtractInput): Promise<AiExtractionResult> {
  const prompt = `
You are an Indian live-commerce order & UPI payment verification assistant.
Analyze the attached UPI payment screenshot AND the buyer's WhatsApp message.

Buyer's WhatsApp message: "${rawMessage}"
Product's available sizes: "${availableSizes}"

Extract these exact fields:
1. isPaymentScreenshot: true ONLY if the image is a real UPI/bank payment receipt (GPay, PhonePe, Paytm, BHIM, etc.). False if it's a random photo, meme, or blank image.
2. utrNumber: Extract ONLY the exact 12-digit numeric UPI UTR / UPI Ref No. / RRN (e.g., "526102610112").
   - Digits only, exact length 12, no spaces or prefixes.
   - Ignore longer app-specific Transaction IDs / Order IDs (e.g., alphanumeric GPay/PhonePe IDs) and phone/account numbers.
   - NEVER guess, pad, or concatenate adjacent numbers. Return null if a clear 12-digit UPI UTR is not visible.
3. amountPaidInr: The exact Rupee amount paid as a whole integer (e.g., 1250 for ₹1,250.00). Return null if not visible.
4. paymentApp: Name of app (e.g., "GPay", "PhonePe", "Paytm", "BHIM") or null.
5. selectedSize: Match the size mentioned in the buyer's Hinglish/English message to one of the available sizes (e.g., "M", "XL"). Return null if not mentioned.
6. quantity: Number of pieces requested in the message (default to 1 if unclear).
7. confidenceNote: A short 1-sentence note explaining what you found or any suspicious/missing details.
`;

  let responseText: string | undefined;

  for (const model of MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ],
        config: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isPaymentScreenshot: { type: Type.BOOLEAN },
              utrNumber: {
                type: Type.STRING,
                nullable: true,
                description:
                  "Exact 12-digit numeric UPI UTR / RRN, or null if not clearly visible.",
              },
              amountPaidInr: { type: Type.INTEGER, nullable: true },
              paymentApp: { type: Type.STRING, nullable: true },
              selectedSize: { type: Type.STRING, nullable: true },
              quantity: { type: Type.INTEGER, nullable: true },
              confidenceNote: { type: Type.STRING },
            },
            required: ["isPaymentScreenshot", "confidenceNote"],
          },
        },
      });

      if (response.text) {
        responseText = response.text;
        break;
      }
    } catch {
      console.warn(`Model ${model} failed, trying fallback...`);
    }
  }

  if (!responseText) {
    throw new Error("Gemini returned an empty response");
  }

  const rawJson = JSON.parse(responseText);
  const parsed = aiExtractionSchema.parse(rawJson);

  const cleanUtr = normalizeUtr(parsed.utrNumber);
  const confidenceNote =
    parsed.utrNumber && !cleanUtr
      ? `${parsed.confidenceNote} (Extracted UTR format was invalid and cleared for manual review.)`
      : parsed.confidenceNote;

  return {
    ...parsed,
    utrNumber: cleanUtr,
    quantity: parsed.quantity ?? 1,
    confidenceNote,
  };
}
