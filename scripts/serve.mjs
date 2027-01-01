// Serves the built site with the Worker it is published with, and hands the address to `run`.
import { preview } from 'vite';

export async function withSite(run) {
  const server = await preview({
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0 }
  });
  try {
    await run(server.resolvedUrls.local[0]);
  } finally {
    await server.close();
  }
}
