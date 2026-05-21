import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerWebShopCartAddTool } from "./cart-add.ts";
import { registerWebShopCartFinalizeTool } from "./cart-finalize.ts";
import { registerWebShopCartGetTool } from "./cart-get.ts";
import { registerWebShopCartRemoveTool } from "./cart-remove.ts";
import { registerWebShopSearchTool } from "./search.ts";

export function registerWebShopTools(server: McpServer): void {
  registerWebShopSearchTool(server);
  registerWebShopCartAddTool(server);
  registerWebShopCartRemoveTool(server);
  registerWebShopCartGetTool(server);
  registerWebShopCartFinalizeTool(server);
}
