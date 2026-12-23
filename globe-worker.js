/* Runs globe-core.js off the main thread. */
import { createCore } from './globe-core.js';

let core = null, early = [];
self.onmessage = async ({ data: m }) => {
  if (m.canvas) {
    try {
      core = await createCore(m.canvas, { ...m.opts, onTags: (tags) => self.postMessage({ tags }), onReady: () => self.postMessage({ ready: 1 }), onGiveUp: () => self.postMessage({ giveUp: 1 }) });
      early.forEach((e) => core.set(e)); early = [];
    } catch (e) { self.postMessage({ error: String(e) }); }
  } else if (core) core.set(m); else early.push(m);
};
