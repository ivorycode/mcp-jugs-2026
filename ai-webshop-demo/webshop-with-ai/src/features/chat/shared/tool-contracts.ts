import { z } from 'zod'

export type ModelContextInputSchema = {
  type: 'object'
  properties: Record<string, unknown>
  required?: Array<string>
}

type ShopToolContract<TInputSchema extends z.ZodTypeAny> = {
  description: string
  inputSchema: TInputSchema
  modelContextInputSchema: ModelContextInputSchema
}

const emptyObjectInputSchema = {
  type: 'object',
  properties: {},
} satisfies ModelContextInputSchema

export const shopToolContracts = {
  searchProducts: {
    description:
      'Suche nach passenden Produkten im Shop-Katalog fuer einen Suchbegriff.',
    inputSchema: z.object({
      term: z.string().trim().min(1),
    }),
    modelContextInputSchema: {
      type: 'object',
      properties: {
        term: {
          type: 'string',
          description: 'Search term for products in the webshop catalog.',
        },
      },
      required: ['term'],
    },
  },
  getCart: {
    description:
      'Lade den aktuellen Warenkorb des angemeldeten Demo-Benutzers.',
    inputSchema: z.object({}),
    modelContextInputSchema: emptyObjectInputSchema,
  },
  addArticleToCart: {
    description:
      'Fuege einen Artikel ueber seine Artikelnummer in den Warenkorb ein.',
    inputSchema: z.object({
      articleNumber: z.string().trim().min(1),
      quantity: z.number().int().min(1).max(99).default(1),
    }),
    modelContextInputSchema: {
      type: 'object',
      properties: {
        articleNumber: {
          type: 'string',
          description: 'Exact product article number to add to the cart.',
        },
        quantity: {
          type: 'number',
          description: 'Quantity to add. Defaults to 1.',
        },
      },
      required: ['articleNumber'],
    },
  },
  sendCart: {
    description:
      'Sende den aktuellen Warenkorb ueber den bestehenden Checkout-Prozess.',
    inputSchema: z.object({}),
    modelContextInputSchema: emptyObjectInputSchema,
  },
} satisfies Record<string, ShopToolContract<z.ZodTypeAny>>

export type ShopToolName = keyof typeof shopToolContracts

export const shopToolNames = Object.keys(shopToolContracts) as Array<ShopToolName>
