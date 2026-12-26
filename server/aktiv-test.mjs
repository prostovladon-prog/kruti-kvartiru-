// Тест кода АКТИВ26 26.12: 70 прокруток, 20 ⭐, ×2 к одному пополнению, 2 Королевских сундука один раз от 500 ⭐, два захода постов.
// Запуск: python3 tools/build_worker.py && node server/aktiv-test.mjs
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
const sent = []; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const q = String(u).split("/").pop(); sent.push([q, b]); return new Response(JSON.stringify({ ok: true, result: q === "createInvoiceLink" ? "https://t.me/$x" : { message_id: sent.length, chat: { id: 1 }, url: "" } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } }, wait = ms => new Promise(r => setTimeout(r, ms));
const at = (hh, mm = 0) => { NOW = Date.UTC(2026, 11, 26, hh - 3, mm); }, bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, spins = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state).spins;
for (let u = 7001; u < 7008; u++) { await call(u, "sync"); db.prepare("UPDATE users SET pm=1,gift_spins=0,created=1700000000000 WHERE id=?").run(u); }
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(250); NOW += 6000; } }, text = x => x[1].caption || x[1].text || "", SEC = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hook:" + env.BOT_TOKEN)))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 48);
let up = 1; const tg = b => worker.fetch(new Request("https://x/tg", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": SEC }, body: JSON.stringify({ update_id: up++, ...b }) }), env);
const pay = async (u, n) => { sent.length = 0; const r = await call(u, "invoice", { item: "bal", n }); const inv = sent.find(x => x[0] === "createInvoiceLink"); if (!r.ok || !inv) { ok(false, "счёт", r); return 0; } const was = bal(u); await tg({ message: { message_id: up, date: Math.floor(NOW / 1000), chat: { id: u, type: "private" }, from: { id: u, first_name: "И" }, successful_payment: { currency: "XTR", total_amount: n, invoice_payload: inv[1].payload, telegram_payment_charge_id: "c" + up, provider_payment_charge_id: "" } } }); await wait(150); return bal(u) - was; };
const use = (u, c = "АКТИВ26") => call(u, "promo_use", { code: c }), S = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), roy = u => (S(u).prz || []).filter(x => (x.item || x.i || x.k) === "royal").length;
for (let u = 7001; u < 7007; u++) db.prepare("UPDATE users SET state=json_set(state,'$.nOp',30) WHERE id=?").run(u);
const P = () => sent.filter(x => /АКТИВ26/.test(text(x)));
at(16, 30); await tick(3); ok(!P().length, "до 17:00 постов нет"); ok(!(await call(7001, "ak_get")).res.on, "до 17:00 плашки в игре нет");
at(17, 0); await tick(4); let p = P().filter(x => /^(@|-)/.test(String(x[1].chat_id))); ok(p.length === 2, "17:00: по одному посту в канал и чат", p.map(x => x[1].chat_id)); if (process.env.SHOW) p.forEach(x => console.log("\n" + text(x) + "\n[" + text(x).length + "] " + x[1].photo)); ok(p.every(x => text(x).length <= 1024), "подписи влезают", p.map(x => text(x).length));
const dm = P().filter(x => x[1].chat_id >= 7001 && x[1].chat_id < 7008).map(x => x[1].chat_id).sort(); ok(String(dm) === "7001,7002,7003,7004,7005,7006,7007", "личка от бота: каждому ровно один раз", dm); const gc = () => db.prepare("SELECT text FROM chat WHERE uid=0 AND text LIKE '%АКТИВ26%'").all(); ok(gc().length === 1, "сообщение в чате игры"); let r = await call(7001, "ak_get"); ok(r.ok && r.res.on && !r.res.used, "плашка в игре включилась", r);
r = await use(7007); ok(!r.ok && /10 карточек/.test(r.err), "пустому аккаунту код не даётся", r);
const a0 = [spins(7001), bal(7001)]; r = await use(7001, "актив26"); ok(r.ok && spins(7001) - a0[0] === 70 && bal(7001) - a0[1] === 20 && r.res.x2 > 0 && r.res.ak === 1, "код: 70 прокруток, 20 ⭐ и ×2", r); ok(!(await use(7001)).ok, "второй раз нельзя");
r = await call(7001, "promo_x2"); ok(r.res.ak === 1 && r.res.multipliers.length === 1 && new Date(r.res.x2until + 3 * 36e5).toISOString().slice(11, 16) === "23:59", "в окне пополнения ×2, сундуки и срок 23:59", r.res);
ok(await pay(7001, 499) === 998 && roy(7001) === 0, "499 ⭐: ×2 есть, сундуков нет"); ok(await pay(7001, 500) === 500 && roy(7001) === 2, "потом 500 ⭐: уже без ×2, но 2 сундука", S(7001).prz); ok(sent.some(x => /2 Королевских сундука твои/.test(text(x))), "бот сообщил про сундуки"); ok(await pay(7001, 1000) === 1000 && roy(7001) === 2, "сундуки только один раз"); r = await call(7001, "ak_get"); ok(r.res.chest === 1 && !r.res.x2, "плашка у него гаснет", r.res);
await use(7002); ok(await pay(7002, 500) === 1000 && roy(7002) === 2, "500 ⭐ сразу: получил 1000 и 2 сундука"); ok(await pay(7003, 600) === 600 && roy(7003) === 0, "без кода ничего лишнего"); NOW += 1000; await use(7003); await tick(12); ok(roy(7003) === 0, "пополнил до ввода кода — сундуков нет");
// выдача сорвалась — доберёт tick
await use(7004); db.exec("CREATE TRIGGER t1 BEFORE INSERT ON sg_pay WHEN NEW.k LIKE 'bg:ak26%' BEGIN SELECT RAISE(ABORT,'сбой'); END"); await pay(7004, 700); ok(roy(7004) === 0, "сбой выдачи"); db.exec("DROP TRIGGER t1"); NOW += 6e4; await tick(3); ok(roy(7004) === 2, "сундуки выданы позже сами");
at(19, 0); sent.length = 0; await tick(2); ok(!P().length, "между заходами тихо"); at(22, 0); await tick(4); p = P().filter(x => /^(@|-)/.test(String(x[1].chat_id))); ok(p.length === 2 && p.every(x => /два часа/i.test(text(x))) && gc().length === 2, "22:00: второй заход в канал, чат и чат игры", p.length); if (process.env.SHOW) p.forEach(x => console.log("\n" + text(x) + "\n[" + text(x).length + "] " + x[1].photo)); ok(p.every(x => text(x).length <= 1024), "подписи влезают"); sent.length = 0; await tick(4); ok(!P().length, "повторов нет");
at(23, 58); await use(7005); await use(7006); NOW += 5 * 6e4; ok(await pay(7005, 500) === 1000 && roy(7005) === 2, "оплата в 00:03 ещё засчитана"); NOW += 10 * 6e4; ok(await pay(7006, 500) === 500 && roy(7006) === 0, "в 00:13 уже нет"); r = await call(7006, "promo_x2"); ok(!r.res.multipliers.length && !r.res.ak, "в окне пополнения пусто"); ok(!(await use(7007)).ok, "27.12 код не вводится");
console.log(bad ? "✗ ошибок: " + bad : "✅ Код АКТИВ26 верен"); process.exit(bad ? 1 : 0);
