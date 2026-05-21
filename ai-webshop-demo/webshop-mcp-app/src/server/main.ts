import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createWebShopMcpServer, createWebShopMcpSubApp } from "./app.ts";

async function startStreamableHttpServer(): Promise<void> {
  const port = Number.parseInt(process.env.PORT ?? "3034", 10);
  const app = createWebShopMcpSubApp();

  const httpServer = app.listen(port, () => {
    console.log(`MCP server listening on http://localhost:${port}/mcp`);
  });

  const shutdown = () => {
    console.log("\nShutting down...");
    httpServer.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

async function startStdioServer(): Promise<void> {
  await createWebShopMcpServer().connect(new StdioServerTransport());
}

export async function runWebShopMcpServer(argv: string[] = process.argv): Promise<void> {
  if (argv.includes("--stdio")) {
    await startStdioServer();
    return;
  }

  await startStreamableHttpServer();
}
