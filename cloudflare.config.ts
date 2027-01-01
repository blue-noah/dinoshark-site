// The Worker of dinoshark.keepcalm.fun: the pages, and worker/index.js for the anonymous
// statistics and for what does not exist. The game itself, under /play/, is another Worker,
// published by blue-noah/dinoshark-game: its route is longer, so it comes first.
import { bindings, defineConfig, triggers } from 'cf/config';
import * as entrypoint from './worker/index.js' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'dinoshark-site',
    compatibilityDate: '2026-12-16',
    entrypoint,
    triggers: [triggers.fetch({ pattern: 'dinoshark.keepcalm.fun/*', zone: 'keepcalm.fun' })],
    workersDev: false,
    previewUrls: false,
    // No logs: they would hold visitors' addresses.
    observability: { enabled: false },
    env: {
      ASSETS: bindings.assets(),
      // The first note creates the dataset.
      STATS: bindings.analyticsEngineDataset({ name: 'dinoshark_site' })
    }
  }
});
