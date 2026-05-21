import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { fetchArticleDetail, snapshotFromArticle } from "../../webshop/api.ts";
import { addCartLine, getCartOverviewPayload, resolveMcpUserName } from "../../webshop/cart-store.ts";
import { asTextResult, optionalUserNameSchema } from "./shared.ts";

export function registerCartAddTool(server: McpServer): void {
  server.registerTool(
    "web-shop-cart-add",
    {
      title: "Webshop: Artikel in den Warenkorb",
      description:
        "Legt eine oder mehrere Positionen in den Warenkorb des angegebenen Benutzers und gibt den aktualisierten Warenkorb als JSON-Text zurueck.",
      inputSchema: {
        userName: optionalUserNameSchema.describe(
          "Benutzername; pro Name existiert ein eigener Warenkorb. Wenn nicht angegeben oder leer: `guest`.",
        ),
        items: z
          .array(
            z.object({
              articleNumber: z.string().min(1).describe("Artikelnummer aus der Suche."),
              quantity: z.number().int().positive().describe("Anzahl Verkaufseinheiten fuer diese Position."),
            }),
          )
          .min(1)
          .describe("Liste von Positionen; jede Position wird als eigene Warenkorbzeile hinzugefuegt."),
      },
    },
    async ({ userName, items }) => {
      const key = resolveMcpUserName(userName);
      const added: { lineId: string; articleNumber: string; quantity: number }[] = [];

      for (const item of items) {
        const article = await fetchArticleDetail(item.articleNumber);
        const line = addCartLine({
          userName: key,
          articleNumber: article.articleNumber,
          quantity: item.quantity,
          snapshot: snapshotFromArticle(article),
        });

        added.push({
          lineId: line.lineId,
          articleNumber: line.articleNumber,
          quantity: line.quantity,
        });
      }

      const overview = getCartOverviewPayload(key);
      return asTextResult({ ...overview, added });
    },
  );
}
