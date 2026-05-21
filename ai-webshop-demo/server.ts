import { app } from './app.ts';

const port = Number(process.env.PORT ?? 8080);
const server = app.listen(port, () => {
  console.log(`dispatcher listening on :${port}`);
});

function shutdown(signal: NodeJS.Signals) {
  console.log(`received ${signal}, draining...`);
  server.close((err) => {
    if (err) {
      console.error('error during shutdown:', err);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
