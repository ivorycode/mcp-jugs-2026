import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { cartResourceUri } from "../resources/resource-uris.ts";
import { webShopCartGetOutputSchema } from "../schemas/tool-schemas.ts";
import { getCartOverviewPayload } from "../../domain/cart/cart-service.ts";

export function registerWebShopCartGetTool(server: McpServer): void {
  registerAppTool(
    server,
    "web-shop-cart-get",
    {
      title: "Webshop: Warenkorb anzeigen",
      description:
        "Liefert alle Positionen, Mengen und Summen für den Warenkorb des Benutzers (Demo, im Speicher des MCP-Servers). Öffnet eine eigene Warenkorb-Oberfläche (nicht die Produktsuche).",
      inputSchema: {
        userName: z.string().trim().min(1).describe("Benutzername dessen Warenkorb angezeigt werden soll."),
      },
      outputSchema: webShopCartGetOutputSchema,
      _meta: { ui: { resourceUri: cartResourceUri } },
    },
    async ({ userName }) => {
      const payload = getCartOverviewPayload(userName);
      return {
        structuredContent: { ...payload },
        content: [{ type: "text", text: JSON.stringify(payload) }],
      };
    },
  );
}
