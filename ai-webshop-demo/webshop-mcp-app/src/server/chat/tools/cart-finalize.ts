import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { mainResourceUri } from "../resources/resource-uris.ts";
import { webShopCartFinalizeOutputSchema } from "../schemas/tool-schemas.ts";
import { finalizeCart } from "../../domain/cart/cart-service.ts";

export function registerWebShopCartFinalizeTool(server: McpServer): void {
  registerAppTool(
    server,
    "web-shop-cart-finalize",
    {
      title: "Webshop: Bestellung abschliessen (Mock)",
      description:
        "Schliesst den Warenkorb mock-mässig ab: generiert eine Bestellreferenz, gibt die Positionen zurück und leert den Warenkorb. Kein echter Auftrag bei Transgourmet.",
      inputSchema: {
        userName: z.string().trim().min(1).describe("Benutzername; pro Name existiert ein eigener Warenkorb."),
      },
      outputSchema: webShopCartFinalizeOutputSchema,
      _meta: { ui: { resourceUri: mainResourceUri } },
    },
    async ({ userName }) => {
      const payload = finalizeCart(userName);
      if (!payload) {
        return {
          isError: true,
          content: [{ type: "text", text: "Warenkorb ist leer; nichts abzuschliessen." }],
        };
      }

      return {
        structuredContent: payload,
        content: [{ type: "text", text: JSON.stringify(payload) }],
      };
    },
  );
}
