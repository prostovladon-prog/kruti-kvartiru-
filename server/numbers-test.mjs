// Тест: в большом мире номера карт не сталкиваются (Имперский сундук и прокрутки выдаются), возвраты честные.
// Запуск: python3 tools/build_worker.py && node server/numbers-test.mjs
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
let RF = 1; { const f0 = globalThis.fetch; globalThis.fetch = async (u, o) => { const r = await f0(u, o); if (String(u).endsWith('/refundStarPayment') && !RF) return new Response(JSON.stringify({ ok: false, error_code: 400, description: 'Bad Request: BALANCE_LOW' })); return r; }; }
const at = (hh, mm = 0) => { NOW = Date.UTC(2026, 11, 25, hh - 3, mm); }, bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, spins = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state).spins;
for (let u = 7001; u < 7008; u++) { await call(u, "sync"); db.prepare("UPDATE users SET pm=1,gift_spins=0,created=1700000000000 WHERE id=?").run(u); }
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(250); NOW += 6000; } }, text = x => x[1].caption || x[1].text || "", SEC = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hook:" + env.BOT_TOKEN)))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 48);
let up = 1; const tg = b => worker.fetch(new Request("https://x/tg", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": SEC }, body: JSON.stringify({ update_id: up++, ...b }) }), env);
const pay = async (u, n) => { sent.length = 0; const r = await call(u, "invoice", { item: "bal", n }); const inv = sent.find(x => x[0] === "createInvoiceLink"); if (!r.ok || !inv) { ok(false, "счёт", r); return 0; } const was = bal(u); await tg({ message: { message_id: up, date: Math.floor(NOW / 1000), chat: { id: u, type: "private" }, from: { id: u, first_name: "И" }, successful_payment: { currency: "XTR", total_amount: n, invoice_payload: inv[1].payload, telegram_payment_charge_id: "c" + up, provider_payment_charge_id: "" } } }); await wait(150); return bal(u) - was; };

const R = (() => { const m = { exports: {} }; new Function("module", "exports", readFileSync(path.join(dir, "..", "rules.js"), "utf8") + ";module.exports={classify}")(m, m.exports); return m.exports; })();
{ const have = new Set(db.prepare("SELECT sn FROM cards").all().map(x => x.sn)), ins = db.prepare("INSERT INTO cards(owner,h,f,no,sn,v,part,created,hue,stats,nice) VALUES(9,1,0,?,?,2,0,1,1,'[50,50,50,50,50]',?)"); db.exec("BEGIN"); for (let k = 0; k < 200000;) { const n = String(Math.floor(Math.random() * 1e6)).padStart(6, "0"); if (have.has(n)) continue; have.add(n); ins.run(3e9 + k++, n, R.classify(n) ? 1 : 0); } db.exec("COMMIT"); }
at(14); let good = 0; for (let i = 0; i < 25; i++) { const u = 7001 + i % 5; db.prepare("UPDATE users SET star_bal=100000 WHERE id=?").run(u); await call(u, "pay_bal", { item: "imperial" }); await wait(40); NOW += 60000; if (db.prepare("SELECT status FROM payments ORDER BY id DESC LIMIT 1").get().status === "done") good++; }
ok(good === 25, "200 000 карт в мире: Имперский сундук выдан 25 из 25", good); ok(db.prepare("SELECT COUNT(*) n,COUNT(DISTINCT sn) d FROM cards").get().n === db.prepare("SELECT COUNT(DISTINCT sn) d FROM cards").get().d, "одинаковых номеров нет");
let sp = 0; for (let i = 0; i < 10; i++) { db.prepare("DELETE FROM cards WHERE owner=7006").run(); db.prepare("UPDATE users SET state=json_set(state,'$.spins',500) WHERE id=7006").run(); if ((await call(7006, "open_multi", { n: 10 })).ok) sp++; NOW += 60000; } ok(sp === 10, "10 прокруток: 10 из 10", sp);
// возвраты: счёт на «Звезду дня», все дни заняты
const buy = async () => { db.prepare("DELETE FROM payments WHERE status='new'").run(); sent.length = 0; db.prepare("INSERT INTO payments(uid,item,p,stars,status,created) VALUES(7003,'net_takogo','{}',77,'new',?)").run(NOW); const id = db.prepare("SELECT MAX(id) i FROM payments").get().i; await tg({ message: { message_id: up, date: Math.floor(NOW / 1000), chat: { id: 7003, type: "private" }, from: { id: 7003, first_name: "И" }, successful_payment: { currency: "XTR", total_amount: 77, invoice_payload: "p" + id, telegram_payment_charge_id: "stx" + id, provider_payment_charge_id: "" } } }); await wait(200); return () => db.prepare("SELECT status FROM payments WHERE id=?").get(id).status; };
const told = () => sent.filter(x => x[1].chat_id === 7003 && /вернулись на твой счёт/.test(text(x))).length;
let st = await buy(); ok(st() === "refund" && told() === 1, "Telegram принял возврат: игроку сказано один раз", [st(), told()]);
RF = 0; st = await buy(); ok(st() === "tg_refund" && told() === 0 && sent.some(x => /не принял возврат/.test(text(x))), "Telegram отказал: игроку не врём, админ узнал", [st(), told()]); sent.length = 0; await tick(2); ok(st() === "tg_refund" && !sent.some(x => /не принял возврат/.test(text(x))), "повтор без лишних сообщений админу"); RF = 1; NOW += 11 * 6e4; await tick(2); ok(st() === "refund" && told() === 1, "со второй попытки возврат прошёл, игроку сказано", [st(), told()]);
console.log(bad ? "✗ ошибок: " + bad : "✅ Номера карт и возвраты верны"); process.exit(bad ? 1 : 0);
