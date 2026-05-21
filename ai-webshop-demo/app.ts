import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

for (const envFile of ['webshop-with-ai/.env.local', 'webshop-with-ai/.env']) {
  try {
    process.loadEnvFile(path.join(__dirname, envFile));
  } catch {
    // file missing — ignore
  }
}

process.env.TSS_ROUTER_BASEPATH = '/webshop';

export const app = express();

const MCP_APP_LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>MCP App Endpoint</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.5; color: #1a1a1a; }
  h1 { margin-bottom: 0.25rem; }
  p { color: #444; }
  code { background: #f0f0f0; padding: 0.15em 0.4em; border-radius: 3px; font-size: 0.9em; }
  pre { background: #f0f0f0; padding: 1rem; border-radius: 6px; overflow-x: auto; }
</style>
</head>
<body>
  <h1>MCP App Endpoint</h1>
  <p>This is the <strong>Transgourmet Webshop MCP-App</strong> endpoint — an MCP server with embedded React UI for product search and cart management.</p>
  <p>To use this endpoint, configure your MCP client (e.g. Claude Desktop, ChatGPT) with:</p>
  <pre><code>{
  "url": "https://webshop-demo.fly.dev/mcp-app/mcp"
}</code></pre>
  <p><a href="/">Back to index</a></p>
</body>
</html>
`;

const MCP_TEXT_LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>MCP Text Endpoint</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.5; color: #1a1a1a; }
  h1 { margin-bottom: 0.25rem; }
  p { color: #444; }
  code { background: #f0f0f0; padding: 0.15em 0.4em; border-radius: 3px; font-size: 0.9em; }
  pre { background: #f0f0f0; padding: 1rem; border-radius: 6px; overflow-x: auto; }
</style>
</head>
<body>
  <h1>MCP Text Endpoint</h1>
  <p>This is the <strong>Transgourmet Webshop MCP Server</strong> (text-only) endpoint — an MCP server returning plain JSON text for product search and cart management.</p>
  <p>To use this endpoint, configure your MCP client (e.g. Claude Desktop, ChatGPT) with:</p>
  <pre><code>{
  "url": "https://webshop-demo.fly.dev/mcp-text/mcp"
}</code></pre>
  <p><a href="/">Back to index</a></p>
</body>
</html>
`;

const INDEX_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Webshop Demo</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.5; color: #1a1a1a; }
  h1 { margin-bottom: 0.25rem; }
  p { color: #444; }
  ul { list-style: none; padding: 0; }
  li { margin: 1rem 0; }
  a { color: #0066cc; text-decoration: none; font-weight: 600; font-size: 1.1em; }
  a:hover { text-decoration: underline; }
  .desc { display: block; color: #666; font-weight: 400; font-size: 0.9em; margin-top: 0.2em; }
</style>
</head>
<body>
  <h1>Webshop Demo</h1>
  <p>Three demo applications showcasing a Transgourmet product search webshop with AI capabilities, served from a single deployment.</p>
  <ul>
    <li>
      <a href="/webshop/">Webshop</a>
      <span class="desc">Full interactive TanStack Start web app with product search, cart, and AI chatbot.</span>
    </li>
    <li>
      <a href="/mcp-app/">MCP App Endpoint</a>
      <span class="desc">Streamable-HTTP MCP server with embedded React UI for MCP-capable hosts.</span>
    </li>
    <li>
      <a href="/mcp-text/">MCP Text Endpoint</a>
      <span class="desc">Text-only MCP server returning plain JSON for product search and cart management.</span>
    </li>
  </ul>
</body>
</html>
`;

app.get('/', (_req: Request, res: Response) => {
  res.status(200).type('html').send(INDEX_HTML);
});

app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).type('text').send('ok');
});

const webshopClientDir = path.join(__dirname, 'webshop-with-ai/dist/client');

app.use('/webshop', express.static(webshopClientDir, {
  maxAge: '1y',
  immutable: true,
  index: false,
}));

const webshopApp = (await import('./webshop-with-ai/dist/server/server.js' as string)).default as {
  fetch: (req: globalThis.Request) => Promise<globalThis.Response>;
};

app.use('/webshop', async (req: Request, res: Response) => {
  const url = new URL(
    req.originalUrl,
    `http://${req.headers.host ?? 'localhost:8080'}`,
  );

  const headers: [string, string][] = [];
  for (const [key, value] of Object.entries(req.headers)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.push([key, v]);
    } else {
      headers.push([key, value]);
    }
  }

  const fetchRequest = new globalThis.Request(url, {
    method: req.method,
    headers: new Headers(headers),
    body:
      req.method === 'GET' || req.method === 'HEAD'
        ? undefined
        : Readable.toWeb(req) as ReadableStream,
    duplex: 'half',
  } as RequestInit);

  const response = await webshopApp.fetch(fetchRequest);

  res.status(response.status);

  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];

  if (setCookies.length) {
    res.setHeader('set-cookie', setCookies);
  }

  response.headers.forEach((value: string, key: string) => {
    if (key.toLowerCase() === 'set-cookie') return;
    res.setHeader(key, value);
  });

  if (!response.body) {
    res.end();
    return;
  }

  Readable.fromWeb(response.body as import('node:stream/web').ReadableStream).pipe(res);
});

// --- MCP-App sub-app ---
const { createWebShopMcpSubApp: createMcpAppSubApp } = await import(
  './webshop-mcp-app/server.ts' as string
);
app.get('/mcp-app/', (_req: Request, res: Response) => {
  res.status(200).type('html').send(MCP_APP_LANDING_HTML);
});
app.use('/mcp-app', createMcpAppSubApp());

// --- MCP-Text sub-app ---
const { createWebShopMcpSubApp: createMcpTextSubApp } = await import(
  './webshop-mcp-text/server.ts' as string
);
app.get('/mcp-text/', (_req: Request, res: Response) => {
  res.status(200).type('html').send(MCP_TEXT_LANDING_HTML);
});
app.use('/mcp-text', createMcpTextSubApp());
