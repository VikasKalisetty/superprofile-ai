import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import { generateValidatedJson } from "@/lib/gemini";
import {
  creatorProfileSchema,
  productFormats,
  productItemJsonSchema,
  productItemSchema,
} from "@/lib/schema";

const regenerateRequestSchema = z.object({
  creatorProfile: creatorProfileSchema,
  existingProduct: productItemSchema,
  existingTitles: z.array(z.string().trim().min(1)).max(50),
});

const productResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    format: { type: Type.STRING, enum: [...productFormats] },
    price_inr: { type: Type.NUMBER, minimum: 0 },
    pricing_rationale: { type: Type.STRING },
    description: { type: Type.STRING },
    whats_included: {
      type: Type.ARRAY,
      minItems: "3",
      maxItems: "4",
      items: { type: Type.STRING },
    },
    cta_label: { type: Type.STRING },
  },
  required: [
    "id",
    "title",
    "format",
    "price_inr",
    "pricing_rationale",
    "description",
    "whats_included",
    "cta_label",
  ],
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please send valid JSON." }, { status: 400 });
  }

  const input = regenerateRequestSchema.safeParse(body);
  if (!input.success) {
    return Response.json(
      { error: "Please provide a valid creator profile and product." },
      { status: 400 },
    );
  }

  const { creatorProfile, existingProduct, existingTitles } = input.data;
  const prompt = `Act as a monetization strategist for Indian micro-creators. Generate one fresh product as JSON.

Creator profile: ${JSON.stringify(creatorProfile)}
Product being replaced: ${JSON.stringify(existingProduct)}
Titles already in this storefront: ${JSON.stringify(existingTitles)}

Return only a JSON object with exactly these fields: id, title, format, price_inr, pricing_rationale, description, whats_included, cta_label. format must be one of Ebook, Template Pack, 1:1 Call, Webinar, Cohort Course, or Community. price_inr must be a non-negative number. whats_included must contain 3–4 crisp deliverables.

Create a meaningfully different product with a new title not present in the existing titles. Write all customer-facing copy in ${creatorProfile.language}. Use realistic Indian rupee pricing sensitive to this audience.`;

  try {
    const product = await generateValidatedJson(
      prompt,
      (value) => {
        const parsed = productItemSchema.parse(value);
        const title = parsed.title.toLocaleLowerCase().trim();
        if (
          [...existingTitles, existingProduct.title].some(
            (existingTitle) =>
              existingTitle.toLocaleLowerCase().trim() === title,
          )
        ) {
          throw new Error("Generated product title is not fresh.");
        }
        return parsed;
      },
      1,
      productResponseSchema,
      productItemJsonSchema,
    );
    return Response.json(product);
  } catch {
    console.error("Product regeneration failed after retry.");
    return Response.json(
      {
        error:
          "We couldn't create a fresh product right now. Please try again.",
      },
      { status: 503 },
    );
  }
}
