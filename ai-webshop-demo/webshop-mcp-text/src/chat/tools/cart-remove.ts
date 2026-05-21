import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getCartOverviewPayload,
  removeCartLine,
  removeCartLinesByArticleNumber,
  resolveMcpUserName,
} from "../../webshop/cart-store.ts";
import { asErrorTextResult, asTextResult, optionalUserNameSchema } from "./shared.ts";

export function registerCartRemoveTool(server: McpServer): void {
  server.registerTool(
    "web-shop-cart-remove",
    {
      title: "Webshop: Position aus Warenkorb entfernen",
      description:
        "Entfernt Warenkorbzeilen: entweder eine konkrete Zeile per lineId oder alle Zeilen zu einer Artikelnummer. Gibt den aktualisierten Warenkorb als JSON-Text zurueck.",
      inputSchema: {
        userName: optionalUserNameSchema.describe(
          "Benutzername; pro Name existiert ein eigener Warenkorb. Wenn nicht angegeben oder leer: `guest`.",
        ),
        lineId: z.string().min(1).optional().describe("Eine bestimmte Zeile entfernen."),
        articleNumber: z.string().min(1).optional().describe("Alle Zeilen mit dieser Artikelnummer entfernen."),
      },
    },
    async ({ userName, lineId, articleNumber }) => {
      const hasLineId = Boolean(lineId);
      const hasArticleNumber = Boolean(articleNumber);
      if (hasLineId === hasArticleNumber) {
        return asErrorTextResult(
          "Genau eines angeben: lineId (eine Zeile) oder articleNumber (alle Zeilen zu diesem Artikel).",
        );
      }

      const key = resolveMcpUserName(userName);
      const removedLineIds = lineId
        ? removeCartLine(key, lineId)
        : removeCartLinesByArticleNumber(key, articleNumber ?? "");

      const overview = getCartOverviewPayload(key);
      return asTextResult({ ...overview, removedLineIds });
    },
  );
}
