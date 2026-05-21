import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { mainResourceUri } from "../resources/resource-uris.ts";
import { webShopSearchOutputSchema } from "../schemas/tool-schemas.ts";
import { searchProducts } from "../../domain/webshop/transgourmet-api.ts";

export function registerWebShopSearchTool(server: McpServer): void {
  registerAppTool(
    server,
    "web-shop-search",
    {
      title: "Transgourmet-Webshopsuche",
      description:
        "Durchsucht den Transgourmet-Webshop (Schweiz) nach Artikeln per Stichwort (optional; ohne Angabe wird «Tomate» gesucht). Öffnet ein interaktives Produktraster; die Ergebnisse werden zusätzlich als strukturiertes JSON für die Unterhaltung zurückgegeben.",
      inputSchema: {
        searchTerm: z
          .string()
          .optional()
          .describe(
            "Optionaler Suchbegriff für Produkt oder Kategorie (z. B. Milch, Kaffee). Wenn nicht angegeben oder leer, wird «Tomate» verwendet.",
          ),
        userName: z.string().optional().describe("Benutzername für den Warenkorb-Kontext in der Oberfläche."),
      },
      outputSchema: webShopSearchOutputSchema,
      _meta: { ui: { resourceUri: mainResourceUri } },
    },
    async ({ searchTerm }) => {
      const payload = await searchProducts(searchTerm?.trim() ? searchTerm.trim() : "Tomate");
      return {
        structuredContent: payload,
        content: [{ type: "text", text: JSON.stringify(payload) }],
      };
    },
  );
}
