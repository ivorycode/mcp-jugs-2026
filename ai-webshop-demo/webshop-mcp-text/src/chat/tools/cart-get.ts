import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getCartOverviewPayload, resolveMcpUserName } from "../../webshop/cart-store.ts";
import { asTextResult, optionalUserNameSchema } from "./shared.ts";

export function registerCartGetTool(server: McpServer): void {
  server.registerTool(
    "web-shop-cart-get",
    {
      title: "Webshop: Warenkorb anzeigen",
      description:
        "Liefert alle Positionen, Mengen und Summen fuer den Warenkorb des Benutzers als JSON-Text. Demo-Warenkorb liegt nur im Speicher des MCP-Servers.",
      inputSchema: {
        userName: optionalUserNameSchema,
      },
    },
    async ({ userName }) => asTextResult(getCartOverviewPayload(resolveMcpUserName(userName))),
  );
}
