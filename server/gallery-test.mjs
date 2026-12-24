// Тест Галереи Эпох: один портрет на воина, 7 мест в Тронном зале, возврат опоздавшему, только своя целая карта, подпись, посты.
// Запуск: python3 tools/build_worker.py && node server/gallery-test.mjs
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
const sent = []; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const m = String(u).split("/").pop(); sent.push([m, b]); return new Response(JSON.stringify({ ok: true, result: m === "createInvoiceLink" ? "https://t.me/$x" : { message_id: sent.length, chat: { id: 1 }, url: "" } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, m, x) => { console.log((c ? "✓ " : "✗ ") + m + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const A = 7001, B = 7002; for (const u of [A, B]) { await call(u, "sync"); db.prepare("UPDATE users SET nick=?,created=1700000000000,pm=1,star_bal=50000 WHERE id=?").run(u === A ? "Влад" : "Мира", u); }
let sn = 900000; const cols = db.prepare("PRAGMA table_info(cards)").all().filter(c => c.notnull && c.dflt_value == null && !c.pk).map(c => c.name);
const card = (u, h, x = {}) => { const o = Object.assign(Object.fromEntries(cols.map(c => [c, 0])), { owner: u, h, f: 0, no: 500 + (sn % 400), sn: String(++sn), v: 1000, part: 0, created: NOW }, x); const k = Object.keys(o); return Number(db.prepare(`INSERT INTO cards(${k.join(",")}) VALUES(${k.map(() => "?").join(",")})`).run(...k.map(q => o[q])).lastInsertRowid); };
const top = u => db.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge) VALUES(?,'bal','{}',40000,'done','2026-12',?,'real')").run(u, NOW), bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s;
const buy = (u, card, hall, x = {}) => call(u, "pay_bal", Object.assign({ item: "gal", card, hall, sc: 1, txt: "" }, x));
const a5 = card(A, 5), b5 = card(B, 5), half = card(A, 32, { part: 1 });
let r = await buy(A, b5, 1); ok(!r.ok && /нет/.test(r.err), "чужую карту заказать нельзя", r);
r = await buy(A, half, 1); ok(!r.ok && /половинк/.test(r.err), "с половинки портрет не пишут", r);
r = await buy(A, a5, 9); ok(!r.ok, "нет такого зала"); r = await buy(A, a5, 1, { sc: 99 }); ok(!r.ok, "нет такого фона"); r = await buy(A, a5, 1, { txt: "заходи t.me/abc" }); ok(!r.ok, "ссылка в подписи не проходит"); r = await buy(A, a5, 1, { txt: "а".repeat(61) }); ok(!r.ok && bal(A) === 50000, "длинная подпись не проходит, звёзды целы");
r = await buy(A, a5, 1, { txt: "Мой  первый" }); ok(r.ok && r.res.status === "done" && r.res.res.seat === 1 && bal(A) === 50000 - 699, "заказ с баланса прошёл", r);
let g = (await call(B, "gal_get")).res; ok(g.list.length === 1 && g.list[0].name === "Влад" && g.list[0].txt === "Мой первый", "картину видят все", g);
r = await buy(B, b5, 2); ok(!r.ok && /уже в галерее/.test(r.err) && bal(B) === 50000, "второго портрета того же воина нет", r);
r = await call(B, "gal_set", { id: g.list[0].id, sc: 2, txt: "x" }); ok(!r.ok, "чужую подпись не поменять"); r = await call(A, "gal_set", { id: g.list[0].id, sc: 2, txt: "Навсегда" }); ok(r.ok && r.res.list[0].sc === 2 && r.res.list[0].txt === "Навсегда", "свою можно");
r = await call(A, "gal_adm", { id: g.list[0].id }); ok(!r.ok, "стереть чужую может только админ");
r = await buy(A, card(A, 6), 3); ok(!r.ok && /пополненными/.test(r.err), "Тронный зал не за подарочные звёзды", r); top(A); top(B);
// два счёта на одного воина: оплатили оба
const st = async (u, c, hall) => { sent.length = 0; const q = await call(u, "invoice", { item: "gal", card: c, hall, sc: 0, txt: "" }); return [q, (sent.find(x => x[0] === "createInvoiceLink") || [0, {}])[1]]; };
const [qa, ia] = await st(A, card(A, 7), 1), [qb, ib] = await st(B, card(B, 7), 1); ok(qa.ok && qb.ok && ia.prices[0].amount === 699, "счета в Telegram созданы", [qa, qb]);
sent.length = 0; await worker.fetch(new Request("https://x/setup"), env, { waitUntil() {} }); await wait(200); const sec = ((sent.filter(x => x[0] === "setWebhook").pop() || [0, {}])[1]).secret_token;
const hook = async b => { await worker.fetch(new Request("https://x/tg", { method: "POST", headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": sec || "" }, body: JSON.stringify(b) }), env, { waitUntil() {} }); await wait(150); };
const paid = (u, inv, id) => hook({ update_id: id, message: { message_id: id, from: { id: u }, chat: { id: u, type: "private" }, date: 1, successful_payment: { currency: "XTR", total_amount: 699, invoice_payload: inv.payload, telegram_payment_charge_id: "ch" + id, provider_payment_charge_id: "p" } } });
await paid(B, ib, 11); await paid(B, ib, 11); sent.length = 0; await hook({ update_id: 12, pre_checkout_query: { id: "q", from: { id: A }, currency: "XTR", total_amount: 699, invoice_payload: ia.payload } }); const pc = sent.find(x => x[0] === "answerPreCheckoutQuery"); ok(pc && pc[1].ok === false, "опоздавшему Telegram не даст оплатить", pc);
sent.length = 0; await paid(A, ia, 13); ok(sent.some(x => x[0] === "refundStarPayment" && x[1].user_id === A), "если всё же оплатил — звёзды вернулись", sent.map(x => x[0]));
ok(db.prepare("SELECT COUNT(*) n FROM gal WHERE h=7").get().n === 1 && db.prepare("SELECT uid FROM gal WHERE h=7").get().uid === B, "портрет у первого, повтор уведомления ничего не удвоил");
for (let i = 0; i < 7; i++) { r = await buy(i % 2 ? A : B, card(i % 2 ? A : B, 10 + i), 3); if (!r.ok || r.res.status !== "done") ok(false, "место " + (i + 1), r); }
const b0 = bal(A); r = await buy(A, card(A, 20), 3); ok(!r.ok && /мест/.test(r.err) && bal(A) === b0, "восьмого места в Тронном зале нет", r);
ok(db.prepare("SELECT GROUP_CONCAT(seat) s FROM (SELECT seat FROM gal WHERE hall=3 ORDER BY seat)").get().s === "1,2,3,4,5,6,7", "места 1–7 без повторов");
sent.length = 0; for (let k = 0; k < 3; k++) { await worker.tick(env); await wait(300); NOW += 31000; }
const cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || "")); const op = cap(/ОТКРЫЛАСЬ ГАЛЕРЕЯ/); ok(op.length === 1 && (op[0][1].caption || "").length <= 1024, "пост об открытии один", op.length);
ok(cap(/НОВАЯ КАРТИНА В ТРОННОМ/).length === 7, "о каждой тронной картине один пост", cap(/НОВАЯ КАРТИНА В ТРОННОМ/).length);
ok(cap(/открылась Галерея Эпох/).length <= 2, "личное сообщение не больше раза", cap(/открылась Галерея Эпох/).length);
console.log(bad ? "✗ ошибок: " + bad : "✅ Галерея: один портрет на воина, 7 тронных мест, возвраты и посты верны"); process.exit(bad ? 1 : 0);
