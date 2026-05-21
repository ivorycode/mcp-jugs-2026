import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import cors from "cors";
import type { Express, Request, Response } from "express";
import { registerWebShopUiResources } from "./chat/resources/register-ui-resources.ts";
import { registerWebShopTools } from "./chat/tools/index.ts";

export function createWebShopMcpServer(): McpServer {
  const server = new McpServer({
    name: "Transgourmet-Webshop MCP-App",
    version: "1.0.0",
  });

  registerWebShopTools(server);
  registerWebShopUiResources(server);

  return server;
}

export const createServer = createWebShopMcpServer;

export function createWebShopMcpSubApp(): Express {
  const app = createMcpExpressApp({
    allowedHosts: ["webshop-demo.fly.dev", "localhost"],
  });

  app.use(cors());

  app.all("/mcp", async (req: Request, res: Response) => {
    const server = createWebShopMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on("close", () => {
      void transport.close();
      void server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("MCP error:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        });
      }
    }
  });

  return app;
}
