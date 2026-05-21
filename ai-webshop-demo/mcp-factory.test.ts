import { describe, it, expect, afterAll } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

const servers: Server[] = [];

afterAll(async () => {
  await Promise.all(
    servers.map(
      (s) => new Promise<void>((resolve, reject) => s.close((err) => (err ? reject(err) : resolve()))),
    ),
  );
});

async function parseSseJsonRpc(res: Response): Promise<unknown> {
  const text = await res.text();
  for (const line of text.split('\n')) {
    if (line.startsWith('data: ')) {
      return JSON.parse(line.slice(6));
    }
  }
  throw new Error(`No SSE data line found in response: ${text}`);
}

function mcpInitPayload() {
  return {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    },
  };
}

async function postMcpJsonRpc(baseUrl: string, payload: Record<string, unknown>) {
  const res = await fetch(`${baseUrl}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
    },
    body: JSON.stringify(payload),
  });

  expect(res.status).toBe(200);
  return (await parseSseJsonRpc(res)) as Record<string, unknown>;
}

function toolsListPayload(id: number) {
  return {
    jsonrpc: '2.0',
    id,
    method: 'tools/list',
    params: {},
  };
}

function toolCallPayload(id: number, name: string, args: Record<string, unknown>) {
  return {
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: {
      name,
      arguments: args,
    },
  };
}

function toolResultText(body: Record<string, unknown>) {
  const result = body.result as { content?: Array<{ type: string; text?: string }> } | undefined;
  const firstText = result?.content?.find((item) => item.type === 'text')?.text;
  return firstText ?? '';
}

describe('webshop-mcp-app factory returns a functional Express app', () => {
  it('serves /mcp and handles MCP initialize', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    const res = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify(mcpInitPayload()),
    });

    expect(res.status).toBe(200);
    const body = (await parseSseJsonRpc(res)) as Record<string, unknown>;
    expect(body.jsonrpc).toBe('2.0');
    expect((body.result as Record<string, unknown>).serverInfo).toBeDefined();
  });

  it('requires userName in MCP app cart tool input schemas', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    await postMcpJsonRpc(baseUrl, mcpInitPayload());
    const body = await postMcpJsonRpc(baseUrl, toolsListPayload(2));
    const tools = ((body.result as { tools: Array<{ name: string; inputSchema: { required?: string[] } }> }).tools);
    const byName = new Map(tools.map((tool) => [tool.name, tool]));

    for (const name of [
      'web-shop-cart-add',
      'web-shop-cart-remove',
      'web-shop-cart-get',
      'web-shop-cart-finalize',
    ]) {
      expect(byName.get(name)?.inputSchema.required).toContain('userName');
    }

    expect(byName.get('web-shop-search')?.inputSchema.required ?? []).not.toContain('userName');
  });

  it('uses the cart widget for MCP app add and remove cart interactions', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    await postMcpJsonRpc(baseUrl, mcpInitPayload());
    const body = await postMcpJsonRpc(baseUrl, toolsListPayload(2));
    const tools = ((body.result as { tools: Array<{ name: string; _meta?: { ui?: { resourceUri?: string } } }> }).tools);
    const byName = new Map(tools.map((tool) => [tool.name, tool]));

    expect(byName.get('web-shop-cart-add')?._meta?.ui?.resourceUri).toBe(
      'ui://web-shop/web-shop-cart-mcp-app.html',
    );
    expect(byName.get('web-shop-cart-remove')?._meta?.ui?.resourceUri).toBe(
      'ui://web-shop/web-shop-cart-mcp-app.html',
    );
    expect(byName.get('web-shop-search')?._meta?.ui?.resourceUri).toBe('ui://web-shop/web-shop-mcp-app.html');
  });

  it('rejects web-shop-cart-get without userName instead of resolving guest', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    await postMcpJsonRpc(baseUrl, mcpInitPayload());
    const body = await postMcpJsonRpc(baseUrl, toolCallPayload(2, 'web-shop-cart-get', {}));

    expect(JSON.stringify(body)).not.toContain('"userName":"guest"');
    expect(toolResultText(body)).not.toContain('"userName":"guest"');
    expect(body.error ?? (body.result as { isError?: boolean } | undefined)?.isError).toBeTruthy();
  });

  it('rejects web-shop-cart-get with blank userName instead of resolving guest', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    await postMcpJsonRpc(baseUrl, mcpInitPayload());
    const body = await postMcpJsonRpc(baseUrl, toolCallPayload(2, 'web-shop-cart-get', { userName: '   ' }));

    expect(JSON.stringify(body)).not.toContain('"userName":"guest"');
    expect(toolResultText(body)).not.toContain('"userName":"guest"');
    expect(body.error ?? (body.result as { isError?: boolean } | undefined)?.isError).toBeTruthy();
  });

  it('returns an empty cart for a valid web-shop-cart-get userName', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-app/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    await postMcpJsonRpc(baseUrl, mcpInitPayload());
    const body = await postMcpJsonRpc(
      baseUrl,
      toolCallPayload(2, 'web-shop-cart-get', { userName: 'Hotel Alpenblick' }),
    );
    const result = body.result as { structuredContent?: unknown };

    expect(result.structuredContent).toEqual({
      userName: 'Hotel Alpenblick',
      lines: [],
      lineCount: 0,
      subtotalChf: 0,
    });
  });
});

describe('webshop-mcp-text factory returns a functional Express app', () => {
  it('serves /mcp and handles MCP initialize', async () => {
    const { createWebShopMcpSubApp } = await import('./webshop-mcp-text/server.ts' as string);
    const app = createWebShopMcpSubApp();
    const server = app.listen(0) as Server;
    servers.push(server);
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://localhost:${port}`;

    const res = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify(mcpInitPayload()),
    });

    expect(res.status).toBe(200);
    const body = (await parseSseJsonRpc(res)) as Record<string, unknown>;
    expect(body.jsonrpc).toBe('2.0');
    expect((body.result as Record<string, unknown>).serverInfo).toBeDefined();
  });
});
