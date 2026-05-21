import { runWebShopMcpServer } from "./src/server/main.ts";

runWebShopMcpServer().catch((error) => {
  console.error(error);
  process.exit(1);
});
