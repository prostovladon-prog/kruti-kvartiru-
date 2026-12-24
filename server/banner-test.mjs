// Тест Знамён эпох: купить можно только собранную эпоху и один раз; каждый из девяти бустов считается; воин месяца; звёзды возвращаются при повторе.
// Запуск: python3 tools/build_worker.py && node server/banner-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 13, 5); Date.now = () => NOW;
const m = { exports: {} }; new Function("module", "exports", readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nmodule.exports={BAN,ERAS,HEROES,ban,banHero,hofRate,castleReady,dunTries,xpdSlots,xpdMs,campMax,camp,dgAddXp,ACTIONS,runAction,XPD,hofCard,HOF}")(m, m.exports); const G = m.exports;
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
const A = 7001; await call(A, "sync"); db.prepare("UPDATE users SET nick='Влад',created=1700000000000,pm=1,star_bal=50000 WHERE id=?").run(A);
let sn = 900000; const cols = db.prepare("PRAGMA table_info(cards)").all().filter(c => c.notnull && c.dflt_value == null && !c.pk).map(c => c.name);
const card = h => { const o = Object.assign(Object.fromEntries(cols.map(c => [c, 0])), { owner: A, h, f: 0, no: 5000 + sn % 1000, sn: String(++sn), v: 100000, part: 0, created: NOW, stats: "[50,50,50,50,50]", hue: 10 }), k = Object.keys(o); db.prepare(`INSERT INTO cards(${k.join(",")}) VALUES(${k.map(() => "?").join(",")})`).run(...k.map(q => o[q])); };
const bal = () => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(A).s, st = () => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(A).state), buy = k => call(A, "pay_bal", { item: "ban", k });
let r = await buy("nor"); ok(!r.ok && /собери/i.test(r.err), "без собранной эпохи нельзя", r);
const nor = G.ERAS.find(e => e.k === "nor"); nor.h.slice(1).forEach(card); r = await buy("nor"); ok(!r.ok, "не хватает одного воина — нельзя"); card(nor.h[0]);
r = await buy("nor"); ok(!r.ok && /пополненные/.test(r.err) && bal() === 50000, "подарочные звёзды не подходят, баланс цел", r);
db.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge) VALUES(?,'bal','{}',20000,'done','2026-12',?,'real')").run(A, NOW);
r = await call(A, "ban_grant", { k: "nor" }); ok(!r.ok, "сам себе знамя не выдашь", r);
r = await buy("nor"); ok(r.ok && r.res.status === "done" && r.res.res.n === 1 && bal() === 50000 - G.BAN.st && G.ban(st(), "nor"), "знамя куплено", r); r = await buy("nor"); ok(!r.ok && bal() === 50000 - G.BAN.st, "второй раз не продаём");
// Telegram: два счёта на одно знамя, оплачены оба
G.ERAS.find(e => e.k === "ant").h.forEach(card); sent.length = 0; await call(A, "invoice", { item: "ban", k: "ant" }); await call(A, "invoice", { item: "ban", k: "ant" }); const inv = sent.filter(x => x[0] === "createInvoiceLink").map(x => x[1]);
sent.length = 0; await worker.fetch(new Request("https://x/setup"), env, { waitUntil() {} }); await wait(200); const sec = (sent.filter(x => x[0] === "setWebhook").pop() || [0, {}])[1].secret_token;
const paid = async (i, id) => { await worker.fetch(new Request("https://x/tg", { method: "POST", headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": sec || "" }, body: JSON.stringify({ update_id: id, message: { message_id: id, from: { id: A }, chat: { id: A, type: "private" }, date: 1, successful_payment: { currency: "XTR", total_amount: G.BAN.st, invoice_payload: i.payload, telegram_payment_charge_id: "ch" + id, provider_payment_charge_id: "p" } } }) }), env, { waitUntil() {} }); await wait(200); };
await paid(inv[0], 21); ok(G.ban(st(), "ant"), "оплата в Telegram подняла знамя"); sent.length = 0; await paid(inv[1], 22); ok(sent.some(x => x[0] === "refundStarPayment"), "второй платёж за то же знамя вернулся", sent.map(x => x[0]));
for (const E of G.ERAS) if (!G.ban(st(), E.k)) { E.h.forEach(card); r = await buy(E.k); if (!r.ok || r.res.status !== "done") ok(false, "знамя " + E.n, r); }
db.prepare("UPDATE users SET state=json_set(state,'$.castle',6,'$.castleAt',?) WHERE id=?").run(NOW, A);
const S = st(); ok(Object.keys(S.ban).length === 9 && S.titles.includes("eraEmp") && r.res.res.all === 1, "девять знамён — титул «Император Эпох»");
r = await call(A, "ban_pick", { h: 31 }); ok(!r.ok, "мифического выбрать нельзя", r); const n0 = r.S ? r.S.cards.length : 0, h = G.HEROES.findIndex((_, i) => G.banHero(i) && G.HEROES[i][2] === 2);
r = await call(A, "ban_pick", { h }); ok(r.ok && r.res.card.h === h, "воин месяца на выбор", r); r = await call(A, "ban_pick", { h }); ok(!r.ok, "второй раз за месяц нельзя"); NOW = Date.UTC(2026, 11, 31, 21, 1); r = await call(A, "ban_pick", { h }); ok(r.ok, "в новом месяце по Минску снова можно", r);
// сами бусты: одно и то же состояние с одним знаменем и без него
const B = k => ({ ban: { [k]: 1 } }), near = (a, b) => Math.abs(a - b) < .02;
const cs = [{ id: 1, h: nor.h[0], f: 0, v: 5e5 }, { id: 2, h: 0, f: 0, v: 5e5 }], H = x => G.hofRate(Object.assign({ hof: [1, 2] }, x), cs);
ok(near(H(B("nor")) / H({}), 1.1), "+20% в Зале только картам своей эпохи", H(B("nor")) / H({})); ok(near(H(B("emp")) / H({}), 1.2), "Великие империи: +20% всему Залу");
const cst = x => G.castleReady(Object.assign({ castle: 6, castleAt: NOW - 864e5 }, x), NOW); ok(near(cst(B("mid")) / cst({}), 1.2), "Средневековье: Замок +20%");
ok(G.dunTries(B("jap"), NOW) === G.dunTries({}, NOW) + 1, "Япония: +1 попытка"); ok(G.xpdSlots(B("nor"), NOW) === G.xpdSlots({}, NOW) + 1, "Север: +1 место"); ok(near(G.xpdMs(B("disc"), 8) / G.xpdMs({}, 8), .8), "Открытия: на 20% быстрее");
const cm = x => { const s = Object.assign({}, x); return G.campMax(G.camp(s, NOW)); }; ok(near(cm(B("ash")) / cm({}), 1.25), "Пепельный легион: энергия +25%");
const dg = x => { const s = Object.assign({ dg: { b: 0, lv: 1, xp: 0, sat: 90, satAt: NOW, inv: [], eq: {}, sock: [], gems: [] } }, x); G.dgAddXp(s, { now: NOW, events: [] }, 100); return s.dg.xp; }; ok(near(dg(B("myth")) / dg({}), 1.2), "Мифы: опыт дракона +20%", [dg(B("myth")), dg({})]);
const run = (x, a, p) => { const s = Object.assign({ cash: 1e9, spins: 0 }, x), c = [{ id: 1, h: 0, f: 0, xp: 0, v: 100, stats: [1, 1, 1, 1, 1] }], ctx = { now: NOW, events: [], issuedOf: () => 0, nextNo: () => 1, newId: () => 9 }; G.runAction(a, s, c, ctx, p); return [s, c]; };
ok(near(run(B("ant"), "train", { id: 1 })[1][0].xp / run({}, "train", { id: 1 })[1][0].xp, 1.2), "Античность: опыт карт +20%");
const X = x => { const s = Object.assign({ cash: 0, spins: 0, vipUntil: 0, xpd: null }, x); return s; }; const src = readFileSync(path.join(dir, "..", "rules.js"), "utf8"); ok((src.match(/ban\(st,"troy"\)/g) || []).length === 2, "Троя: эссенция в Экспедиции и Горниле");
NOW = Date.UTC(2026, 11, 25, 9, 1); db.prepare("UPDATE users SET seen=?,state=json_set(state,'$.eras',json('{\"mid\":1}'),'$.ban',json('{}')) WHERE id=?").run(NOW, A); sent.length = 0; for (let i = 0; i < 4; i++) { await worker.tick(env); await wait(300); NOW += 31000; }
const cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || "")), po = cap(/^🚩 ЗНАМЁНА ЭПОХ/); ok(po.length === 1 && po[0][1].caption && po[0][1].caption.length <= 1024, "пост в канале один и влезает", po.map(x => (x[1].caption || "").length)); ok(cap(/Какой эпохи тебе не хватает/).length === 1, "сообщение в чат одно"); ok(cap(/уже собрано эпох/).length === 1, "личное сообщение одно", cap(/уже собрано эпох/).length);
if (process.argv[2] === "text") console.log(po[0][1].caption + "\n---\n" + cap(/Какой эпохи/)[0][1].text + "\n---\n" + JSON.stringify(cap(/уже собрано эпох/)[0][1]));
console.log(bad ? "✗ ошибок: " + bad : "✅ Знамёна эпох: покупка, возврат, девять бустов и воин месяца верны"); process.exit(bad ? 1 : 0);
