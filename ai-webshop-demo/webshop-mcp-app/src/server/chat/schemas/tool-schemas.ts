import { z } from "zod";

export const webShopSearchOutputSchema = z.object({
  searchTerm: z.string(),
  totalCount: z.number(),
  products: z.array(z.unknown()),
});

export const cartLinePublicSchema = z.object({
  lineId: z.string(),
  articleNumber: z.string(),
  quantity: z.number(),
  description: z.string(),
  brand: z.string().nullable(),
  unitText: z.string(),
  unitPrice: z.number(),
  lineTotal: z.number(),
  imageUrl: z.string(),
});

export const webShopCartAddOutputSchema = z.object({
  userName: z.string(),
  lines: z.array(cartLinePublicSchema),
  added: z.array(
    z.object({
      lineId: z.string(),
      articleNumber: z.string(),
      quantity: z.number(),
    }),
  ),
  lineCount: z.number(),
  subtotalChf: z.number(),
});

export const webShopCartRemoveOutputSchema = z.object({
  userName: z.string(),
  lines: z.array(cartLinePublicSchema),
  removedLineIds: z.array(z.string()),
  lineCount: z.number(),
  subtotalChf: z.number(),
});

export const webShopCartGetOutputSchema = z.object({
  userName: z.string(),
  lines: z.array(cartLinePublicSchema),
  lineCount: z.number(),
  subtotalChf: z.number(),
});

export const webShopCartFinalizeOutputSchema = z.object({
  userName: z.string(),
  orderId: z.string(),
  finalizedAt: z.string(),
  lines: z.array(cartLinePublicSchema),
  subtotalChf: z.number(),
});
