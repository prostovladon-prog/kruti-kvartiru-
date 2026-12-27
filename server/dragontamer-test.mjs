// Тест карты дня «Укротитель Драконов» (27–28.12): два дня продажи, вторая карта в Особом прокруте, «Кровь дракона», посты с фото.
// Запуск: python3 tools/build_worker.py && node server/dragontamer-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 27, 15, 50); Date.now = () => NOW;
const m = { exports: {} }; new Function("module", "exports", readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nmodule.exports={EMP_H:DGT_H,EMP_DAY:DGT_DAY,HEROES,dgAddXp}")(m, m.exports); const G = m.exports;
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
const A = 7001, B = 7002; for (const u of [A, B]) { await call(u, "sync"); db.prepare("UPDATE users SET nick=?,created=1700000000000,pm=1,star_bal=20000 WHERE id=?").run(u === A ? "Влад" : "Мира", u); }
const bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), at = (hh, mm = 0, d = 27) => { NOW = Date.UTC(2026, 11, d, hh - 3, mm); }, H = G.EMP_H;
const buy = u => call(u, "pay_bal", { item: "daycard", h: H }), roll = u => { db.prepare("UPDATE users SET state=json_set(state,'$.dsp',5) WHERE id=?").run(u); return call(u, "dsp_roll", {}); };
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(350); NOW += 61000; } }, cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || ""));
let r = await buy(A); ok(!r.ok, "до 19:00 не продаётся", r); at(19, 0); NOW += 20000;
r = await call(A, "sync"); const D = (r.S.dcs || []).find(x => x.h === H); ok(D && D.left.buy === 1 && D.left.spin === 1 && D.stars === 4999 && D.until === Date.UTC(2026, 11, 28, 20, 59) && D.ch === undefined, "в окне: одна за звёзды, одна в прокруте, до 28.12 23:59", D);
await tick(5); let po = cap(/УКРОТИТЕЛЬ ДРАКОНОВ — КАРТА ДНЯ/); ok(po.length === 1 && po[0][1].photo && po[0][1].caption.length <= 1024, "19:00 пост с фото, знаков " + (po[0] ? po[0][1].caption.length : 0)); ok(cap(/какого уровня твой дракон/).length === 1 && cap(/какого уровня/)[0][1].photo, "19:03 чат с фото");
r = await buy(A); ok(!r.ok && /пополненные/.test(r.err) && bal(A) === 20000, "подарочные звёзды не подходят", r);
for (const u of [A, B]) db.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge) VALUES(?,'bal','{}',20000,'done','2026-12',?,'real')").run(u, NOW - 864e5);
let hit = 0; const many = async n => { for (let i = 0; i < n; i++) { r = await roll(B); if (!r.ok) { ok(false, "прокрут", r); break; } if (r.res.card) { hit++; if (r.res.card.h === H) return i + 1; } } return 0; };
await many(150); at(23, 58); await many(150); ok(hit === 0, "весь первый день вторая карта на месте", hit);
at(13, 1, 28); await tick(1); po = cap(/ПОСЛЕДНИЙ ДЕНЬ/); ok(po.length === 1 && po[0][1].photo && /Обе карты ещё в игре/.test(po[0][1].caption) && po[0][1].caption.length <= 1024, "28.12 13:00: обе карты на месте", po.map(x => x[1].caption));
r = await buy(A); const C = r.res && r.res.res && r.res.res.cards && r.res.res.cards[0]; ok(r.ok && r.res.status === "done" && C.h === H && C.f === 4 && C.no === 1 && C.v === 15000000 && String(C.sn) === "271226" && bal(A) === 20000 - 4999, "куплена за 4 999 ⭐: № 1, номер 271226, 15 000 000", r);
r = await buy(B); ok(!r.ok && bal(B) === 20000, "второй раз за звёзды не купить", r);
const row = db.prepare("SELECT id,created FROM cards WHERE h=? AND owner=?").get(H, A), gold = u => db.prepare("SELECT cash FROM users WHERE id=?").get(u).cash, royal = u => (JSON.stringify(st(u).prz || []).match(/royal/g) || []).length;
const s0 = st(A), c0 = gold(A), y0 = royal(A); await tick(4); ok(st(A).spins - s0.spins === 50 && gold(A) - c0 === 4000000 && royal(A) - y0 === 1, "первый дар: 50 прокруток, 4 000 000 золота и Королевский сундук, один раз", [st(A).spins - s0.spins, gold(A) - c0, royal(A) - y0, st(A).prz]);
r = await call(A, "dgt_get", { id: row.id }); ok(r.ok && r.res.wAt === row.created + 7 * 864e5, "блок хозяина показывает срок", r); r = await call(B, "dgt_get", { id: row.id }); ok(!r.ok, "чужая карта сроков не показывает");
// опыт дракона
await call(A, "settings", {}); await call(B, "settings", {}); ok(st(A).dgt === 1 && !st(B).dgt, "отметка только у хозяина"); const xp = s => { const z = { ...s, dg: { lv: 1, xp: 0, sat: 100, gems: {} , fed: NOW, t: NOW } }; delete z.ban; return G.dgAddXp(z, { now: Date.UTC(2026, 11, 28, 1, 0), events: [] }, 100); }; const x1 = xp({ dgt: 1 }), x0 = xp({}); ok(x0 > 0 && Math.abs(x1 / x0 - 1.5) < .02, "опыт дракона ×1,5", [x1, x0]); r = await call(A, "sync"); ok(xp({ cards: r.S.cards }) === x1, "клиент считает так же");
at(21, 1, 28); await tick(1); po = cap(/ОСТАЛОСЬ 3 ЧАСА/); ok(po.length === 1 && po[0][1].photo && /за звёзды уже купили/.test(po[0][1].caption), "21:00: пост знает, что первую купили", po.map(x => x[1].caption));
db.prepare("UPDATE cards SET owner=? WHERE id=?").run(B, row.id); const b0 = [st(B).spins, gold(B)]; await tick(2); ok(st(B).spins === b0[0] && gold(B) === b0[1], "при продаже дар этой недели второй раз не приходит"); await call(A, "wheel"); await call(B, "wheel"); ok(!st(A).dgt && st(B).dgt === 1, "буст ушёл вместе с картой");
at(23, 45, 28); hit = 0; const n = await many(60); ok(n > 0 && r && r.res.card.no === 2 && r.res.card.f === 4, "28.12 в 23:45 выбивается, № 2, с " + n + "-го прокрута", r); r = await roll(A); ok(!r.ok, "третьей карты нет", r); ok(db.prepare("SELECT COUNT(*) n FROM cards WHERE h=?").get(H).n === 2, "всего две карты");
NOW = row.created + 7 * 864e5 + 1000; const b1 = [gold(B), royal(B)]; await tick(3); ok(gold(B) - b1[0] === 8000000 && royal(B) - b1[1] === 2, "через неделю: новый дар по № 1 и первый дар по № 2, оба новому хозяину", [gold(B) - b1[0], royal(B) - b1[1]]);
ok(!cap(/Укротитель|УКРОТИТЕЛЬ/).some(x => /шанс|миллион |прокруте раст/i.test(x[1].caption || x[1].text)) && !/empChance|DGT_DAY\.start\+864e5/.test(["rules.js", "gems.js", "game.js", "banners.js"].map(f => readFileSync(path.join(dir, "..", f), "utf8")).join("")), "про шансы нет ни в постах, ни в файлах игры");
console.log(bad ? "✗ ошибок: " + bad : "✅ Укротитель Драконов: два дня продажи, дары, буст и посты верны"); process.exit(bad ? 1 : 0);
