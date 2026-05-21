import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { cartResourceUri } from "../resources/resource-uris.ts";
import { webShopCartAddOutputSchema } from "../schemas/tool-schemas.ts";
import { addItemsToCart } from "../../domain/cart/cart-service.ts";

export function registerWebShopCartAddTool(server: McpServer): void {
  registerAppTool(
    server,
    "web-shop-cart-add",
    {
      title: "Webshop: Artikel in den Warenkorb",
      description:
        "Legt eine oder mehrere Positionen in den Warenkorb des angegebenen Benutzers. Pro Eintrag entsteht eine eigene Zeile (gleiche Artikelnummer kann mehrfach vorkommen). Artikelstammdaten werden per Detail-API geladen.",
      inputSchema: {
        userName: z.string().trim().min(1).describe("Benutzername; pro Name existiert ein eigener Warenkorb."),
        items: z
          .array(
            z.object({
              articleNumber: z.string().min(1).describe("Artikelnummer aus der Suche."),
              quantity: z
                .number()
                .int()
                .positive()
                .describe("Anzahl Verkaufseinheiten (z. B. Tray/Pack) für diese Position."),
            }),
          )
          .min(1)
          .describe("Liste von Positionen; jede Position wird als eigene Warenkorbzeile hinzugefügt."),
      },
      outputSchema: webShopCartAddOutputSchema,
      _meta: { ui: { resourceUri: cartResourceUri } },
    },
    async ({ userName, items }) => {
      const payload = await addItemsToCart(userName, items);
      return {
        structuredContent: { ...payload },
        content: [{ type: "text", text: JSON.stringify(payload) }],
      };
    },
  );
}
