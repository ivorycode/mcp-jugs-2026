import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";
import { cartResourceUri, mainResourceUri, uiResourceMeta } from "./resource-uris.ts";

function webshopUiDistDir(): string {
  const dir = import.meta.dirname;
  if (path.basename(dir) === "dist") {
    return dir;
  }
  return path.resolve(dir, "../../../../dist");
}

const webshopUiDist = webshopUiDistDir();

export function registerWebShopUiResources(server: McpServer): void {
  registerAppResource(
    server,
    mainResourceUri,
    mainResourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(path.join(webshopUiDist, "search-ui.html"), "utf-8");
      return {
        contents: [
          {
            uri: mainResourceUri,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
            _meta: {
              ui: uiResourceMeta,
            },
          },
        ],
      };
    },
  );

  registerAppResource(
    server,
    cartResourceUri,
    cartResourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(path.join(webshopUiDist, "cart-ui.html"), "utf-8");
      return {
        contents: [
          {
            uri: cartResourceUri,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
            _meta: {
              ui: uiResourceMeta,
            },
          },
        ],
      };
    },
  );
}
