import { paintDeck } from './deck.js';
self.onmessage = ({ data }) => { try { const p = paintDeck(data); self.postMessage({ kind: data, p }, [p.d.buffer]); } catch (e) { self.postMessage({ kind: data, error: String(e?.stack || e) }); } };
