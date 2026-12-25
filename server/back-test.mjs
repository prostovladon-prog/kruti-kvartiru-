// Тест кода «Игра снова работает» 25.12: 60 прокруток, ×2 к одному пополнению 3 часа с ввода, старые коды ×2 без срока работают как раньше.
// Запуск: python3 tools/build_worker.py && node server/back-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 25, 13, 0); Date.now = () => NOW;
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
const at = (hh, mm = 0) => { NOW = Date.UTC(2026, 11, 25, hh - 3, mm); }, bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, spins = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state).spins;
for (let u = 7001; u < 7008; u++) { await call(u, "sync"); db.prepare("UPDATE users SET pm=1,gift_spins=0,created=1700000000000 WHERE id=?").run(u); }
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(250); NOW += 6000; } }, text = x => x[1].caption || x[1].text || "", SEC = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hook:" + env.BOT_TOKEN)))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 48);
let up = 1; const tg = b => worker.fetch(new Request("https://x/tg", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": SEC }, body: JSON.stringify({ update_id: up++, ...b }) }), env);
const pay = async (u, n) => { sent.length = 0; const r = await call(u, "invoice", { item: "bal", n }); const inv = sent.find(x => x[0] === "createInvoiceLink"); if (!r.ok || !inv) { ok(false, "счёт", r); return 0; } const was = bal(u); await tg({ message: { message_id: up, date: Math.floor(NOW / 1000), chat: { id: u, type: "private" }, from: { id: u, first_name: "И" }, successful_payment: { currency: "XTR", total_amount: n, invoice_payload: inv[1].payload, telegram_payment_charge_id: "c" + up, provider_payment_charge_id: "" } } }); await wait(150); return bal(u) - was; };
at(16, 5); sent.length = 0; await tick(3); const P = sent.filter(x => /СНОВА РАБОТАЕТ/i.test(text(x)));
ok(P.length === 2, "один пост в канал и один в чат", P.map(x => x[1].chat_id)); ok(P.every(x => text(x).length <= 1024), "подпись влезает: " + text(P[0]).length);
const s0 = spins(7001); let r = await call(7001, "promo_use", { code: "сноваВигре" }); ok(r.ok && spins(7001) - s0 === 60 && r.res.x2 > 0 && r.res.x2until - NOW === 3 * 36e5, "код: 60 прокруток и ×2 на 3 часа", r); r = await call(7001, "promo_use", { code: "СНОВАВИГРЕ" }); ok(!r.ok, "второй раз код не вводится");
r = await call(7001, "promo_x2"); ok(r.res.multipliers.length === 1 && r.res.x2until > NOW, "в окне пополнения виден ×2 и срок", r.res); NOW += 2 * 36e5; ok(await pay(7001, 100) === 200, "пополнил 100 — получил 200"); ok(await pay(7001, 100) === 100, "второе пополнение без ×2");
at(18, 30); await call(7002, "promo_use", { code: "СНОВАВИГРЕ" }); ok(await pay(7002, 10000) === 20000, "×2 на самую большую сумму");
await call(7003, "promo_use", { code: "СНОВАВИГРЕ" }); NOW += 3 * 36e5 + 1000; r = await call(7003, "promo_x2"); ok(!r.res.multipliers.length && !r.res.x2until, "через 3 часа ×2 пропал из окна", r.res); ok(await pay(7003, 100) === 100, "через 3 часа пополнение без ×2");
await call(7004, "promo_use", { code: "СНОВАВИГРЕ" }); at(23, 50); await call(7005, "promo_use", { code: "СНОВАВИГРЕ" }); NOW += 2 * 36e5; ok(await pay(7005, 50) === 100, "ввёл в 23:50 — свои 3 часа есть и после полуночи"); r = await call(7006, "promo_use", { code: "СНОВАВИГРЕ" }); ok(!r.ok, "26-го код уже не вводится");
db.prepare("INSERT INTO promo_uses(code,uid,t,x2,xmul) VALUES('СТАРЫЙ',7007,?,300,2)").run(NOW - 20 * 864e5); ok(await pay(7007, 500) === 800, "старый код ×2 без срока работает как раньше");
sent.length = 0; await tick(2); ok(!sent.some(x => /СНОВА РАБОТАЕТ/i.test(text(x))), "пост не повторяется");
// вечерний код
at(19, 51); sent.length = 0; await tick(3); const V = sent.filter(x => /ВЕЧЕР25/.test(text(x))); ok(V.length === 2 && text(V[0]).length <= 1024, "ВЕЧЕР25: по одному посту в канал и чат", V.map(x => [x[1].chat_id, text(x).length]));
r = await call(7006, "promo_use", { code: "вечер25" }); ok(!r.ok && /10 карточек/.test(r.err), "пустому аккаунту код не даётся", r); db.prepare("UPDATE users SET state=json_set(state,'$.nOp',30) WHERE id=7006").run(); const e0 = [spins(7006), bal(7006)]; r = await call(7006, "promo_use", { code: "вечер25" }); ok(r.ok && spins(7006) - e0[0] === 50 && bal(7006) - e0[1] === 15, "50 прокруток и 15 ⭐", r.err); r = await call(7006, "promo_use", { code: "ВЕЧЕР25" }); ok(!r.ok, "второй раз нельзя"); NOW = Date.UTC(2026, 11, 25, 21, 0, 1); db.prepare("UPDATE users SET state=json_set(state,'$.nOp',30) WHERE id=7004").run(); r = await call(7004, "promo_use", { code: "ВЕЧЕР25" }); ok(!r.ok, "после 23:59 код закрыт");
console.log(bad ? "✗ ошибок: " + bad : "✅ Код «Игра снова работает» верен"); process.exit(bad ? 1 : 0);
