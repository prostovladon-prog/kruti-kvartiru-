// Тест рассылки 24.12: три группы, свой код каждой, чужой не работает, повторно не уходит.
// Запуск: python3 tools/build_worker.py && node server/gift24-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 13, 5); Date.now = () => NOW;
const worker = (await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt { constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; } async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: s => new Stmt(s), async batch(l) { db.exec("BEGIN"); try { const o = l.map(s => { if (/^\s*(select|with)/i.test(s.sql) || /returning/i.test(s.sql)) return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } }; const r = db.prepare(s.sql).run(...s.args); return { results: [], meta: { changes: Number(r.changes) } }; }); db.exec("COMMIT"); return o; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1", NOTIFY_TEST: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));
const sent = []; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const q = String(u).split("/").pop(); sent.push([q, b]); return new Response(JSON.stringify({ ok: true, result: q === "createInvoiceLink" ? "https://t.me/$x" : { message_id: sent.length, chat: { id: 1 }, url: "" } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } }, wait = ms => new Promise(r => setTimeout(r, ms));
const U = [7001, 7002, 7003, 7004]; NOW = Date.UTC(2026, 11, 24, 14, 10); for (const u of U) await call(u, "sync"); const td = db.prepare("SELECT MAX(d) d FROM user_days").get().d;
db.prepare("UPDATE users SET pm=1,gift_spins=0,created=1700000000000,nick='И'||id").run(); db.prepare("UPDATE users SET pm=0 WHERE id=7004").run(); db.prepare("UPDATE user_days SET d=? WHERE uid=7002").run(td - 1); db.prepare("UPDATE user_days SET d=? WHERE uid=7003").run(td - 9);
sent.length = 0; for (let i = 0; i < 3; i++) { await worker.tick(env); await wait(350); NOW += 6000; }
const msg = u => sent.filter(x => x[1].chat_id === u && /САНТА50|ЗАГЛЯНИ50|СКУЧАЕМ50/.test(x[1].text || "")).map(x => x[1].text), codes = { 7001: "САНТА50", 7002: "ЗАГЛЯНИ50", 7003: "СКУЧАЕМ50" };
for (const u of [7001, 7002, 7003]) ok(msg(u).length === 1 && msg(u)[0].includes(codes[u]), "игроку " + u + " один раз ушёл " + codes[u], msg(u)); ok(msg(7004).length === 0, "кто выключил бота, тому не пишем");
if (process.argv[2]) console.log([7001, 7002, 7003].map(u => msg(u)[0]).join("\n---\n"));
let r = await call(7001, "promo_use", { code: "СКУЧАЕМ50" }); ok(!r.ok && /другой группы/.test(r.err), "чужой код не сработал", r); r = await call(7004, "promo_use", { code: "САНТА50" }); ok(!r.ok, "без сообщения от бота код не работает");
const S = u => [db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state).spins];
for (const [u, st, sp] of [[7001, 20, 50], [7002, 50, 0], [7003, 50, 0]]) { const a = S(u); r = await call(u, "promo_use", { code: codes[u].toLowerCase() }); const b = S(u); ok(r.ok && b[0] - a[0] === st && b[1] - a[1] === sp, codes[u] + ": +" + sp + " прокруток, +" + st + " ⭐", [r.err, a, b]); r = await call(u, "promo_use", { code: codes[u] }); ok(!r.ok, "второй раз нельзя"); }
console.log(bad ? "✗ ошибок: " + bad : "✅ Рассылка 24.12 верна"); process.exit(bad ? 1 : 0);
