# Webshop demo

This repository is an npm workspace: the UI lives in `webshop-with-ai` (TanStack Start + Vite), and two MCP servers live in `webshop-mcp-app` and `webshop-mcp-text`. A root `server.ts` dispatcher serves the webshop under `/webshop` and mounts both MCP transports under `/mcp-app` and `/mcp-text`.

**Requirements:** Node.js **≥ 22.18** (see `package.json` `engines`). Use npm at the repo root so workspaces install correctly.

---

## 1. Local development and testing

### Install and configure

From the repository root:

```bash
npm install
```

The Gemini chatbot needs a server-side API key. Copy the example env file and add your key:

```bash
cp webshop-with-ai/.env.local.example webshop-with-ai/.env.local
```

Edit `webshop-with-ai/.env.local` and set `GOOGLE_GENERATIVE_AI_API_KEY`. Without it, the app still loads, but `/api/chat` will report a missing key.

### Run in dev mode

The Vite dev server runs on port **3031** with base path `/webshop/`:

```bash
npm run dev -w webshop-with-ai
```

Open **http://localhost:3031/webshop/** in the browser.

The Vite dev server does **not** include the MCP servers. To exercise MCP locally, run the dispatcher after a webshop build (same layout as Docker), then use the URLs in [MCP endpoints](#mcp-endpoints-streamable-http) with host `http://localhost:8080`:

```bash
npm run build -w webshop-with-ai
npm start
```

### Test

- **Workspace unit tests** (Vitest, in `webshop-with-ai`):

  ```bash
  npm run test -w webshop-with-ai
  ```

- **Root checks** (TypeScript `tsc` for the dispatcher and shared config):

  ```bash
  npm test
  ```

---

## 2. Docker: build, run locally, test

All commands assume the **repository root** as the build context.

### Build the image

```bash
docker build -t webshop-demo .
```

### Run the container

The image listens on **8080** (`PORT` defaults to `8080` in the Dockerfile). Map it to your machine:

```bash
docker run --rm -p 8080:8080 webshop-demo
```

To enable the chatbot inside the container, pass the Gemini key:

```bash
docker run --rm -p 8080:8080 \
  -e GOOGLE_GENERATIVE_AI_API_KEY="your_key_here" \
  webshop-demo
```


### Test the running container

- Health check (matches Fly.io’s `GET /healthz`):

  ```bash
  curl -fsS http://localhost:8080/healthz
  ```

  Expected response: `ok`.

- Web app (static assets + SSR under the dispatcher):

  Open **http://localhost:8080/webshop/** in the browser.

- MCP (Streamable HTTP — use these URLs in MCP client config):

  | Workspace | Transport URL |
  | --- | --- |
  | `webshop-mcp-app` | **http://localhost:8080/mcp-app/mcp** |
  | `webshop-mcp-text` | **http://localhost:8080/mcp-text/mcp** |

  Optional browser info pages: [MCP App](http://localhost:8080/mcp-app/) · [MCP Text](http://localhost:8080/mcp-text/)

---

## 3. Deploy to Fly.io

1. **Install the CLI** and log in: see [Install flyctl](https://fly.io/docs/hands-on/install-flyctl/) and run `fly auth login`.

2. **App name and region** are defined in `fly.toml` (currently `app = "webshop-demo"`, region `fra`). Adjust if you use a different app name; the first deploy may require creating the app in your Fly account if it does not exist yet.

3. **Set secrets** for production (at minimum the Gemini key used by the server):

   ```bash
   fly secrets set GOOGLE_GENERATIVE_AI_API_KEY="your_key_here" -a webshop-demo
   ```

   Use the same `-a <app>` name as in `fly.toml` if you changed it.

4. **Deploy** from the repository root (uses the `Dockerfile` and `fly.toml`):

   ```bash
   npm run deploy
   ```

   Or directly:

   ```bash
   fly deploy
   ```

5. **Verify** after deploy: Fly is configured with an HTTP health check on `GET /healthz`. You can also open your app URL (shown at the end of `fly deploy`) and visit `/webshop/`.

### Deployed app (manual testing)

With the default app name in `fly.toml` (`webshop-demo`), the public URL is:

**https://webshop-demo.fly.dev**

Quick checks:

- [Webshop UI](https://webshop-demo.fly.dev/webshop/)
- Health: `curl -fsS https://webshop-demo.fly.dev/healthz` (expect `ok`)

### MCP endpoints (Streamable HTTP)

Configure MCP clients (e.g. Claude Desktop, ChatGPT) with the **transport** URL for each workspace:

| Workspace | Transport URL (production) |
| --- | --- |
| `webshop-mcp-app` | **https://webshop-demo.fly.dev/mcp-app/mcp** |
| `webshop-mcp-text` | **https://webshop-demo.fly.dev/mcp-text/mcp** |

Browser-friendly landing pages (JSON snippet + description): [MCP App](https://webshop-demo.fly.dev/mcp-app/) · [MCP Text](https://webshop-demo.fly.dev/mcp-text/)

If you rename the Fly app or attach a custom domain, replace the host accordingly.

For more detail on the `webshop-with-ai` package (routing, lint, formatting), see [webshop-with-ai/README.md](webshop-with-ai/README.md).
