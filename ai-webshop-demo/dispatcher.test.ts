import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const { app } = await import('./app.ts');
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address() as AddressInfo;
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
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

describe('GET / returns real index with demo links', () => {
  it('returns 200 with text/html', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('links to the webshop demo', async () => {
    const res = await fetch(`${baseUrl}/`);
    const body = await res.text();
    expect(body).toContain('href="/webshop/"');
  });

  it('links to the MCP-App demo', async () => {
    const res = await fetch(`${baseUrl}/`);
    const body = await res.text();
    expect(body).toContain('href="/mcp-app/"');
  });

  it('links to the MCP-Text demo', async () => {
    const res = await fetch(`${baseUrl}/`);
    const body = await res.text();
    expect(body).toContain('href="/mcp-text/"');
  });

  it('is not the placeholder', async () => {
    const res = await fetch(`${baseUrl}/`);
    const body = await res.text();
    expect(body).not.toContain('placeholder');
  });
});

describe('GET /healthz returns 200', () => {
  it('returns 200 with ok body', async () => {
    const res = await fetch(`${baseUrl}/healthz`);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toBe('ok');
  });
});

describe('sends /webshop/ to TanStack app', () => {
  it('returns 200 with SSR-rendered HTML', async () => {
    const res = await fetch(`${baseUrl}/webshop/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('SSR HTML contains basepath-prefixed asset URLs', async () => {
    const res = await fetch(`${baseUrl}/webshop/`);
    const body = await res.text();
    expect(body).toContain('/webshop/assets/');
  });
});

describe('serves webshop static assets', () => {
  it('returns 200 with correct MIME type for a JS asset', async () => {
    const html = await (await fetch(`${baseUrl}/webshop/`)).text();
    const jsMatch = html.match(/\/webshop\/assets\/[^"]+\.js/);
    expect(jsMatch).not.toBeNull();
    const res = await fetch(`${baseUrl}${jsMatch![0]}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('javascript');
  });

  it('returns 200 with correct MIME type for a CSS asset', async () => {
    const html = await (await fetch(`${baseUrl}/webshop/`)).text();
    const cssMatch = html.match(/\/webshop\/assets\/[^"]+\.css/);
    expect(cssMatch).not.toBeNull();
    const res = await fetch(`${baseUrl}${cssMatch![0]}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('css');
  });
});

describe('GET /mcp-app/ returns landing-stub HTML', () => {
  it('returns 200 with text/html', async () => {
    const res = await fetch(`${baseUrl}/mcp-app/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('describes MCP client configuration', async () => {
    const res = await fetch(`${baseUrl}/mcp-app/`);
    const body = await res.text();
    expect(body).toContain('/mcp-app/mcp');
  });
});

describe('GET /mcp-text/ returns landing-stub HTML', () => {
  it('returns 200 with text/html', async () => {
    const res = await fetch(`${baseUrl}/mcp-text/`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('describes MCP client configuration', async () => {
    const res = await fetch(`${baseUrl}/mcp-text/`);
    const body = await res.text();
    expect(body).toContain('/mcp-text/mcp');
  });
});

describe('POST /mcp-app/mcp accepts MCP initialize', () => {
  it('returns a valid JSON-RPC response via SSE', async () => {
    const res = await fetch(`${baseUrl}/mcp-app/mcp`, {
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
    expect(body.id).toBe(1);
    expect(body.result).toBeDefined();
    expect((body.result as Record<string, unknown>).serverInfo).toBeDefined();
  });
});

describe('POST /mcp-text/mcp accepts MCP initialize', () => {
  it('returns a valid JSON-RPC response via SSE', async () => {
    const res = await fetch(`${baseUrl}/mcp-text/mcp`, {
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
    expect(body.id).toBe(1);
    expect(body.result).toBeDefined();
    expect((body.result as Record<string, unknown>).serverInfo).toBeDefined();
  });
});

describe('unknown routes return 404', () => {
  it('returns 404 for GET /unknown', async () => {
    const res = await fetch(`${baseUrl}/unknown`);
    expect(res.status).toBe(404);
  });
});
