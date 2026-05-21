import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerCartAddTool } from "./cart-add.ts";
import { registerCartFinalizeTool } from "./cart-finalize.ts";
import { registerCartGetTool } from "./cart-get.ts";
import { registerCartRemoveTool } from "./cart-remove.ts";
import { registerSearchTool } from "./search.ts";

export function registerChatTools(server: McpServer): void {
  registerSearchTool(server);
  registerCartAddTool(server);
  registerCartRemoveTool(server);
  registerCartGetTool(server);
  registerCartFinalizeTool(server);
}
