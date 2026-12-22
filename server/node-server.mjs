/* node-server.mjs — сервер «Воинов Эпох» на своём хосте (VPS), без Cloudflare.
   Тот же код игры (worker.js), только база не D1, а файл SQLite на диске.
   Запуск: node server/node-server.mjs   (настройки в /etc/voiny.env, см. tools/vps-setup.sh)
     BOT_TOKEN — токен бота, ADMINS — id админов через запятую, DB_PATH — файл базы, PORT — порт (по умолчанию 8787) */
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, statSync } from "node:fs";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
// ошибки воркера печатают его код целиком (он загружен как data:-URL) — заменяем эту простыню на «worker.js» и режем длину
{const clean=x=>{const v=x instanceof Error?(x.stack||String(x)):x;return typeof v==="string"?v.replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,"worker.js").slice(0,2000):v};
 for(const k of ["error","warn","log"]){const f=console[k].bind(console);console[k]=(...a)=>f(...a.map(clean))}}
export function openDB(file) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=OFF; PRAGMA cache_size=-65536; PRAGMA mmap_size=1073741824; PRAGMA temp_store=MEMORY;");
  db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
  /* обёртка с теми же методами, что у Cloudflare D1 */
  const fix = a => a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x);
  /* 23.12: разобранные запросы храним и используем снова: раньше SQLite разбирал текст каждого запроса заново. Держим до 1500 последних, после смены структуры базы сбрасываем */
  const PS = new Map(), prep = sql => {
    let s = PS.get(sql); if (s) { PS.delete(sql); PS.set(sql, s); return s }
    s = db.prepare(sql); if (/^\s*(create|alter|drop|pragma|vacuum|reindex|analyze)/i.test(sql)) { PS.clear(); return s }
    PS.set(sql, s); if (PS.size > 1500) PS.delete(PS.keys().next().value); return s
  };
  /* запрос дольше 0,2 с задерживает всех игроков: пишем его в журнал. Смотреть: journalctl -u voiny | grep "медленный запрос" */
  let slowN = 0, slowT = 0; const timed = (sql, f) => { const t = performance.now(), r = f(), d = performance.now() - t; if (d > 200) { const now = Date.now(); if (now - slowT > 6e4) { slowT = now; slowN = 0 } if (++slowN <= 10) console.warn("медленный запрос " + Math.round(d) + " мс: " + sql.replace(/\s+/g, " ").slice(0, 300)) } return r };
  class Stmt {
    constructor(sql, args = []) { this.sql = sql; this.args = args }
    bind(...a) { return new Stmt(this.sql, fix(a)) }
    async first() { return timed(this.sql, () => prep(this.sql).get(...this.args)) ?? null }
    async all() { return { results: timed(this.sql, () => prep(this.sql).all(...this.args)) } }
    async run() { return this._exec() }
    _exec() { return timed(this.sql, () => this._do()) }
    _do() {
      if (/^\s*(select|with|pragma)/i.test(this.sql)) return { results: prep(this.sql).all(...this.args), meta: { changes: 0 } };
      const r = prep(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } };
    }
  }
  return {
    raw: db,
    prepare: sql => new Stmt(sql),
    async batch(list) { db.exec("BEGIN IMMEDIATE"); try { const out = list.map(s => s._exec()); db.exec("COMMIT"); return out } catch (e) { db.exec("ROLLBACK"); throw e } }
  };
}
export async function loadWorker() {
  const code = readFileSync(path.join(dir, "worker.js"));
  return (await import("data:text/javascript;base64," + code.toString("base64"))).default;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const env = { DB: openDB(process.env.DB_PATH || "/var/lib/voiny/game.db"), BOT_TOKEN: process.env.BOT_TOKEN || "", ADMINS: process.env.ADMINS || "", TEST: process.env.TEST || "", DEV: process.env.DEV || "" };
  try { const { makeBridge } = await import("./tt-bridge.mjs"); env.TT = makeBridge(env.DB) } catch (e) { console.error("tt-bridge", e) }   // 🎥 чтение чата эфира TikTok
  if (!env.BOT_TOKEN) console.warn("⚠️  BOT_TOKEN не задан: вход из Telegram работать не будет");
  const worker = await loadWorker();
  try { if (worker.warm) await worker.warm(env) } catch (e) { console.error("warm", e) }
  const port = +process.env.PORT || 8787;
  /* 14.12: клиент игры отдаётся и с VPS (/play/…): у части игроков GitHub Pages открывается через раз.
     Файлы берутся прямо из git-клона (/opt/voiny), сжимаются gzip и кешируются в памяти. */
  const ROOT = path.resolve(dir, ".."), MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", gif: "image/gif", mp3: "audio/mpeg", mp4: "video/mp4", woff2: "font/woff2", ico: "image/x-icon", webmanifest: "application/manifest+json" };
  const SC = new Map();
  const serveStatic = (req, res) => {
    const u = new URL(req.url, "http://x"); let rel = decodeURIComponent(u.pathname.slice(6)); if (!rel || rel.endsWith("/")) rel += "index.html";
    if (rel.includes("..") || rel.startsWith("server/") || rel.startsWith(".") || rel.startsWith("tools/")) { res.writeHead(404); return res.end() }
    const ext = (rel.split(".").pop() || "").toLowerCase(), type = MIME[ext]; if (!type) { res.writeHead(404); return res.end() }
    const file = path.join(ROOT, rel); let st; try { st = statSync(file) } catch (e) { res.writeHead(404); return res.end() }
    const key = file + ":" + st.mtimeMs; let c = SC.get(file);
    if (!c || c.key !== key) { const raw = readFileSync(file); const zip = /^(html|js|css|json|svg|webmanifest)$/.test(ext); c = { key, raw, gz: zip ? zlib.gzipSync(raw, { level: 8 }) : null }; SC.set(file, c) }
    const cache = ext === "html" || rel === "version.json" ? "no-cache" : u.searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=3600";
    const gz = c.gz && /gzip/.test(req.headers["accept-encoding"] || "");
    res.writeHead(200, { "Content-Type": type, "Cache-Control": cache, ...(gz ? { "Content-Encoding": "gzip", "Vary": "Accept-Encoding" } : {}) });
    res.end(gz ? c.gz : c.raw);
  };
  http.createServer(async (req, res) => {
    if ((req.method === "GET" || req.method === "HEAD") && (req.url === "/play" || req.url.startsWith("/play/"))) {
      if (req.url === "/play") { res.writeHead(301, { Location: "/play/" }); return res.end() }
      try { return serveStatic(req, res) } catch (e) { console.error("static", e); res.writeHead(500); return res.end() }
    }
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(", ") : v); if (!headers.get("x-forwarded-for") && !headers.get("x-real-ip") && req.socket && req.socket.remoteAddress) headers.set("x-real-ip", String(req.socket.remoteAddress).replace(/^::ffff:/, ""));
      const proto = req.headers["x-forwarded-proto"] || "https";
      const request = new Request(proto + "://" + (req.headers.host || "localhost") + req.url, { method: req.method, headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body });
      const r = await worker.fetch(request, env);
      const out = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.status, Object.fromEntries(r.headers.entries())); res.end(out);
    } catch (e) { console.error(e); res.writeHead(500, { "Content-Type": "application/json" }); res.end('{"ok":false,"err":"Ошибка сервера"}') }
  }).listen(port, "127.0.0.1", () => console.log("Воины Эпох: сервер запущен на порту " + port));
  /* напоминания о прокрутках: раньше это делал Cron в Cloudflare */
  const tick = () => worker.scheduled({}, env, { waitUntil: p => p && p.catch && p.catch(e => console.error("reminders", e)) });
  setInterval(tick, 10 * 60e3); setTimeout(tick, 30e3);
  /* турнир: раз в 5 секунд сервер двигает раунды */
  setInterval(() => worker.tick && worker.tick(env).catch(e => console.error("tick", e)), 5000);
}

// защита: одна необработанная ошибка в фоне не должна ронять весь сервер
process.on("unhandledRejection",e=>console.error("unhandledRejection",e&&e.stack||e));
process.on("uncaughtException",e=>console.error("uncaughtException",e&&e.stack||e));
