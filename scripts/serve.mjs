// Serves dist/ with the Worker it is published with, and hands the address to `run`.
import { unstable_startWorker as startWorker } from 'wrangler';

export async function withSite(run) {
  const worker = await startWorker({
    config: 'wrangler.toml',
    dev: { server: { hostname: '127.0.0.1', port: 0 }, inspector: false, logLevel: 'error' }
  });
  try {
    await run((await worker.url).href);
  } finally {
    await worker.dispose();
  }
}
