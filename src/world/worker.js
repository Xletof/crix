import { buildRoom, buffers } from './build.js';
self.onmessage = ({ data }) => { try { const r = buildRoom(data.variant, data.id); self.postMessage({ id: data.id, room: r }, [...buffers(r)]); } catch (e) { self.postMessage({ id: data.id, error: String(e?.stack || e) }); } };
