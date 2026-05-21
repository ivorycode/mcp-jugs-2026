import { tool } from 'ai'
import { shopToolContracts } from '../shared/tool-contracts'
import {
  addArticleToUserCart,
  getCartSnapshot,
  searchProducts,
  sendUserCart,
} from './tool-handlers.server'

export const shopAiTools = {
  searchProducts: tool({
    description: shopToolContracts.searchProducts.description,
    inputSchema: shopToolContracts.searchProducts.inputSchema,
    execute: async ({ term }) => searchProducts(term),
  }),
  getCart: tool({
    description: shopToolContracts.getCart.description,
    inputSchema: shopToolContracts.getCart.inputSchema,
    execute: async () => getCartSnapshot(),
  }),
  addArticleToCart: tool({
    description: shopToolContracts.addArticleToCart.description,
    inputSchema: shopToolContracts.addArticleToCart.inputSchema,
    execute: async ({ articleNumber, quantity }) =>
      addArticleToUserCart(articleNumber, quantity),
  }),
  sendCart: tool({
    description: shopToolContracts.sendCart.description,
    inputSchema: shopToolContracts.sendCart.inputSchema,
    execute: async () => sendUserCart(),
  }),
}
