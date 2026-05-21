import type { ToolResultLike } from "./tool-result.ts";

interface McpAppLike {
  onteardown?: (...args: any[]) => unknown;
  onerror?: (...args: any[]) => void;
  ontoolinput?: (params: any, ...args: any[]) => void;
  ontoolresult?: (result: any, ...args: any[]) => void;
}

export function configureMcpApp(
  app: McpAppLike,
  handlers: {
    onToolInput?: (params: { arguments?: Record<string, unknown> }) => void;
    onToolResult?: (result: ToolResultLike) => void;
  },
): void {
  app.onteardown = async () => ({});
  app.onerror = console.error;
  app.ontoolinput = handlers.onToolInput;
  app.ontoolresult = handlers.onToolResult;
}
