// The film lab: packs a frame off the page's thread. Raw pixels through a browser's network stack cost 300 ms a frame; pixel art deflates 60 to 1.
onmessage = async ({ data: { url, buf } }) => {
  try { const z = await new Response(new Blob([buf]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); const r = await fetch(url, { method: 'POST', body: z, headers: { 'content-type': 'application/octet-stream' } }); postMessage({ url, ok: r.ok, buf }, [buf]); } catch (e) { postMessage({ url, ok: false, err: String(e), buf }, [buf]); }
};
