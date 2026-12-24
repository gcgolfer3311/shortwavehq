// ShortwaveHQ online log backup: Netlify Function + Netlify Blobs.
// The browser encrypts the log before it is sent (see /logsync.js). This function
// only ever sees an ID (a hash) and scrambled text. It never sees the listener's
// code, so nobody with access to the store can read a log.
//
//   POST /.netlify/functions/shacklog
//     {op:"get", id}               -> {ok, found, data, etag}
//     {op:"put", id, data, etag}   -> {ok, etag}  or 409 {conflict:true}
//     {op:"del", id}               -> {ok}
import { getStore } from "./vendor/netlify-blobs-11/main.mjs";

const MAX_DATA = 700000; // characters of base64, several thousand entries
const say = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async (req) => {
  if (req.method !== "POST") return say({ ok: false }, 405);
  let b;
  try {
    const raw = await req.text();
    if (raw.length > MAX_DATA + 1000) return say({ ok: false, error: "too-big" }, 413);
    b = JSON.parse(raw);
  } catch (e) {
    return say({ ok: false, error: "bad-request" }, 400);
  }
  if (!b || typeof b.id !== "string" || !/^[a-f0-9]{64}$/.test(b.id)) return say({ ok: false, error: "bad-request" }, 400);
  try {
    const store = getStore({ name: "shack-logs", consistency: "strong" });
    if (b.op === "get") {
      const r = await store.getWithMetadata(b.id, { type: "text" });
      return say(r ? { ok: true, found: true, data: r.data, etag: r.etag } : { ok: true, found: false });
    }
    if (b.op === "put") {
      if (typeof b.data !== "string" || !b.data || b.data.length > MAX_DATA || !/^[A-Za-z0-9+/=]+$/.test(b.data)) return say({ ok: false, error: "bad-request" }, 400);
      const w = await store.set(b.id, b.data, b.etag ? { onlyIfMatch: String(b.etag) } : { onlyIfNew: true });
      return w.modified ? say({ ok: true, etag: w.etag }) : say({ ok: false, conflict: true }, 409);
    }
    if (b.op === "del") {
      await store.delete(b.id);
      return say({ ok: true });
    }
    return say({ ok: false, error: "bad-request" }, 400);
  } catch (e) {
    console.error("shacklog", e && e.message);
    return say({ ok: false, error: "storage" }, 500);
  }
};
