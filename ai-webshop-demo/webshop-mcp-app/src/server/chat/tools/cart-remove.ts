import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { cartResourceUri } from "../resources/resource-uris.ts";
import { webShopCartRemoveOutputSchema } from "../schemas/tool-schemas.ts";
import { removeCartLines } from "../../domain/cart/cart-service.ts";

export function registerWebShopCartRemoveTool(server: McpServer): void {
  registerAppTool(
    server,
    "web-shop-cart-remove",
    {
      title: "Webshop: Position aus Warenkorb entfernen",
      description:
        "Entfernt Warenkorbzeilen: entweder eine konkrete Zeile per lineId (von web-shop-cart-get) oder alle Zeilen zu einer Artikelnummer.",
      inputSchema: {
        userName: z.string().trim().min(1).describe("Benutzername; pro Name existiert ein eigener Warenkorb."),
        lineId: z.string().min(1).optional().describe("Eine bestimmte Zeile entfernen."),
        articleNumber: z.string().min(1).optional().describe("Alle Zeilen mit dieser Artikelnummer entfernen."),
      },
      outputSchema: webShopCartRemoveOutputSchema,
      _meta: { ui: { resourceUri: cartResourceUri } },
    },
    async ({ userName, lineId, articleNumber }) => {
      const hasLineId = Boolean(lineId);
      const hasArticleNumber = Boolean(articleNumber);

      if (hasLineId === hasArticleNumber) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Genau eines angeben: lineId (eine Zeile) oder articleNumber (alle Zeilen zu diesem Artikel).",
            },
          ],
        };
      }

      const payload = removeCartLines(userName, { lineId, articleNumber });
      return {
        structuredContent: { ...payload },
        content: [{ type: "text", text: JSON.stringify(payload) }],
      };
    },
  );
}
