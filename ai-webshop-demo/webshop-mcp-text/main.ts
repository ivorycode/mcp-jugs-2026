import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createWebShopMcpServer, createWebShopMcpSubApp } from "./src/chat/server.ts";

async function startStreamableHTTPServer(): Promise<void> {
  const port = Number.parseInt(process.env.PORT ?? "3033", 10);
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

async function main() {
  if (process.argv.includes("--stdio")) {
    await startStdioServer();
  } else {
    await startStreamableHTTPServer();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
