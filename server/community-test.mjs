// Тест: канал и чат обязательны после 15 открытых карт (как было 09.12), проверка идёт в Telegram.
// Запуск: python3 tools/build_worker.py && node server/community-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 26, 13, 0); Date.now = () => NOW;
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
import { createHmac } from "node:crypto";
delete env.DEV; delete env.TEST; const IN = {}; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const q = String(u).split("/").pop().split("?")[0], P = new URL(String(u)).searchParams, chat = b.chat_id || P.get("chat_id"), uid = +(b.user_id || P.get("user_id")); return new Response(JSON.stringify({ ok: true, result: q === "getChatMember" ? { status: (IN[uid] || []).includes(chat) ? "member" : "left" } : { message_id: 1, chat: { id: 1 } } })); };
// настоящий вход с подписью Telegram: тестовый вход подписки не проверяет
const sign = uid => { const p = { auth_date: String(Math.floor(NOW / 1000)), query_id: "q" + uid, user: JSON.stringify({ id: uid, first_name: "И" + uid }) }; const s = Object.keys(p).sort().map(k => k + "=" + p[k]).join("\n"), key = createHmac("sha256", "WebAppData").update(env.BOT_TOKEN).digest(); return new URLSearchParams({ ...p, hash: createHmac("sha256", key).update(s).digest("hex") }).toString(); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Init-Data": sign(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) bad++; };
const st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), set = (u, n) => db.prepare("UPDATE users SET state=json_set(state,'$.nOp',?,'$.spins',50) WHERE id=?").run(n, u), CH = "@voinyepoh", CT = "@voinyepohchat";
let r = await call(9001, "sync"); ok(r.ok && !r.S.community.required, "новичку на входе ничего не просим", r.err || r.S.community);
NOW += 40 * 6e4; r = await call(9001, "sync"); ok(!r.S.community.required, "сколько бы минут ни играл, до 15 карт окна нет");
set(9001, 13); r = await call(9001, "open"); ok(r.ok && st(9001).nOp === 14 && !r.S.community.required, "14-я карта открылась, окна нет", r.err || r.S.community); NOW += 5000; r = await call(9001, "open"); ok(r.ok && st(9001).nOp === 15 && r.S.community.required, "15-я карта открылась, после неё окно", r.err || r.S.community);
NOW += 5000; r = await call(9001, "open"); ok(!r.ok && /подписки/.test(r.err), "16-я без подписок не открывается", r); r = await call(9001, "open_multi", { n: 10 }); ok(!r.ok && /подписки/.test(r.err), "пачкой тоже не открыть", r);
IN[9001] = [CH]; NOW += 20000; r = await call(9001, "community_check"); ok(r.S && r.S.community.required && r.S.community.channel && !r.S.community.chat, "только канал: чат ещё нужен", r.res || r.err); NOW += 20000; r = await call(9001, "open"); ok(!r.ok, "с одним каналом карта не открывается");
IN[9001] = [CH, CT]; const s0 = st(9001).spins; NOW += 20000; r = await call(9001, "community_check"); ok(r.ok && !r.S.community.required && st(9001).subGot2 && st(9001).chatGot, "канал и чат: окно закрылось", r.res || r.err); ok(st(9001).spins > s0, "прокрутки за вступление начислены", [s0, st(9001).spins]); NOW += 5000; r = await call(9001, "open"); ok(r.ok, "карты снова открываются", r.err);
await call(9002, "sync"); IN[9002] = [CH, CT]; set(9002, 15); NOW += 20000; r = await call(9002, "open"); ok(r.ok && !r.S.community.required, "кто уже подписан, проходит без окна", r.err);
console.log(bad ? "✗ ошибок: " + bad : "✅ Подписка на канал и чат — после 15 карт"); process.exit(bad ? 1 : 0);
