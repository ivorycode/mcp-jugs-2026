import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchProducts } from "../../webshop/api.ts";
import { asTextResult, optionalUserNameSchema } from "./shared.ts";

export function registerSearchTool(server: McpServer): void {
  server.registerTool(
    "web-shop-search",
    {
      title: "Transgourmet-Webshopsuche",
      description:
        "Durchsucht den Transgourmet-Webshop (Schweiz) nach Artikeln per Stichwort und gibt die Ergebnisse als JSON-Text zurueck. Ohne Suchbegriff wird Tomate verwendet.",
      inputSchema: {
        searchTerm: z
          .string()
          .optional()
          .describe("Optionaler Suchbegriff fuer Produkt oder Kategorie (z. B. Milch, Kaffee). Wenn leer, wird Tomate verwendet."),
        userName: optionalUserNameSchema,
      },
    },
    async ({ searchTerm }) => {
      const term = searchTerm?.trim() ? searchTerm.trim() : "Tomate";
      const payload = await searchProducts(term);
      return asTextResult(payload);
    },
  );
}
