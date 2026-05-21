import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { clearCart, getCartOverviewPayload, resolveMcpUserName } from "../../webshop/cart-store.ts";
import { asErrorTextResult, asTextResult, createMockOrderId, optionalUserNameSchema } from "./shared.ts";

export function registerCartFinalizeTool(server: McpServer): void {
  server.registerTool(
    "web-shop-cart-finalize",
    {
      title: "Webshop: Bestellung abschliessen (Mock)",
      description:
        "Schliesst den Warenkorb mock-maessig ab: generiert eine Bestellreferenz, gibt die Positionen als JSON-Text zurueck und leert den Warenkorb. Kein echter Auftrag bei Transgourmet.",
      inputSchema: {
        userName: optionalUserNameSchema.describe(
          "Benutzername; pro Name existiert ein eigener Warenkorb. Wenn nicht angegeben oder leer: `guest`.",
        ),
      },
    },
    async ({ userName }) => {
      const key = resolveMcpUserName(userName);
      const overview = getCartOverviewPayload(key);

      if (overview.lineCount === 0) {
        return asErrorTextResult("Warenkorb ist leer; nichts abzuschliessen.");
      }

      const payload = {
        userName: key,
        orderId: createMockOrderId(),
        finalizedAt: new Date().toISOString(),
        lines: overview.lines,
        subtotalChf: overview.subtotalChf,
      };

      clearCart(key);
      return asTextResult(payload);
    },
  );
}
