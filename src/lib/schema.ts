import { z } from "zod";

export const creatorLanguages = ["English", "Hinglish", "Hindi"] as const;

export const creatorProfileSchema = z.object({
  display_name: z.string().trim().min(1),
  handle: z.string().trim().optional(),
  niche: z.string().trim().min(1),
  bio: z.string().max(220),
  language: z.enum(creatorLanguages),
}).strict();

export const productFormats = [
  "Ebook",
  "Template Pack",
  "1:1 Call",
  "Webinar",
  "Cohort Course",
  "Community",
] as const;

export const productItemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  format: z.enum(productFormats),
  price_inr: z.number().finite().nonnegative(),
  pricing_rationale: z.string().trim().min(1),
  description: z.string().trim().min(1),
  whats_included: z.array(z.string().trim().min(1)).min(3).max(4),
  cta_label: z.string().trim().min(1),
}).strict();

export const productComparisonItemSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  product_ids: z.array(z.string().trim().min(1)).max(6),
}).strict();

export const storefrontDataSchema = z.object({
  creator_profile: creatorProfileSchema,
  primary_products: z.array(productItemSchema).min(3).max(6),
  bonus_products: z.array(productItemSchema).max(6),
  comparison_items: z.array(productComparisonItemSchema).optional(),
}).strict();

export const storefrontGenerationSchema = storefrontDataSchema
  .omit({ comparison_items: true })
  .extend({
    primary_products: z.array(productItemSchema).length(3),
    bonus_products: z.array(productItemSchema).length(4),
  })
  .strict();

export const productItemJsonSchema = z.toJSONSchema(productItemSchema);
export const storefrontGenerationJsonSchema = z.toJSONSchema(
  storefrontGenerationSchema,
);

export type CreatorProfile = z.infer<typeof creatorProfileSchema>;
export type ProductItem = z.infer<typeof productItemSchema>;
export type ProductComparisonItem = z.infer<typeof productComparisonItemSchema>;
export type StorefrontData = z.infer<typeof storefrontDataSchema>;
