// Тест карты дня «Император Фениксов»: одна за звёзды, одна в Особом прокруте, дары «Вечного пламени» привязаны к карте, посты.
// Запуск: python3 tools/build_worker.py && node server/emperor-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 15, 50); Date.now = () => NOW;
const m = { exports: {} }; new Function("module", "exports", readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nmodule.exports={EMP_H,EMP_DAY,empPick,HEROES}")(m, m.exports); const G = m.exports;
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
const bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), at = (hh, mm = 0) => { NOW = Date.UTC(2026, 11, 24, hh - 3, mm); }, H = G.EMP_H;
const buy = u => call(u, "pay_bal", { item: "daycard", h: H }), roll = u => { db.prepare("UPDATE users SET state=json_set(state,'$.dsp',5) WHERE id=?").run(u); return call(u, "dsp_roll", {}); };
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(350); NOW += 61000; } }, cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || ""));
let r = await buy(A); ok(!r.ok, "до 19:00 не продаётся", r); at(19, 0); NOW += 20000;
r = await call(A, "sync"); const D = (r.S.dcs || []).find(x => x.h === H); ok(D && D.left.buy === 1 && D.left.spin === 1 && D.stars === 4999, "в окне: одна за звёзды, одна в прокруте", D);
r = await buy(A); ok(!r.ok && /пополненные/.test(r.err) && bal(A) === 20000, "подарочные звёзды не подходят", r);
for (const u of [A, B]) db.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge) VALUES(?,'bal','{}',20000,'done','2026-12',?,'real')").run(u, NOW - 864e5);
let hit = 0; for (let i = 0; i < 300; i++) { r = await roll(B); if (!r.ok) { ok(false, "прокрут", r); break; } if (r.res.card) hit++; } ok(hit === 0, "300 прокрутов в первые минуты: никто не выбил", hit);
r = await buy(A); const C = r.res && r.res.res && r.res.res.cards && r.res.res.cards[0]; ok(r.ok && r.res.status === "done" && C.h === H && C.f === 4 && C.no === 1 && C.v === 15000000 && String(C.sn) === "241226" && bal(A) === 20000 - 4999, "куплена за 4 999 ⭐: № 1, номер 241226, 15 000 000", r.res);
r = await buy(B); ok(!r.ok && bal(B) === 20000, "второй раз за звёзды не купить", r);
const row = db.prepare("SELECT id,created FROM cards WHERE h=? AND owner=?").get(H, A);
const s0 = st(A), c0 = db.prepare("SELECT cash FROM users WHERE id=?").get(A).cash; sent.length = 0; await tick(4); const s1 = st(A), c1 = db.prepare("SELECT cash FROM users WHERE id=?").get(A).cash; ok(s1.spins - s0.spins === 60 && c1 - c0 === 5000000, "первый дар: 60 прокруток и 5 000 000 золота, один раз", [s1.spins - s0.spins, c1 - c0]);
const po = cap(/^🔥 ИМПЕРАТОР/); ok(po.length === 1 && po[0][1].caption.length <= 1024, "пост в канале один и влезает", po.map(x => (x[1].caption || "").length)); await tick(1); ok(cap(/кому он достанется/).length === 1, "сообщение в чат одно");
const leg = G.HEROES.findIndex((_, i) => G.empPick(i)), epic = G.HEROES.findIndex((_, i) => G.HEROES[i][2] === 2);
r = await call(B, "emp_pick", { id: row.id, h: leg }); ok(!r.ok, "чужой Император даров не даёт"); r = await call(A, "emp_pick", { id: row.id, h: epic }); ok(!r.ok, "только легендарный"); r = await call(A, "emp_pick", { id: row.id, h: leg }); ok(r.ok && r.res.card.h === leg && r.res.ready === 0, "легендарный воин на выбор", r); r = await call(A, "emp_pick", { id: row.id, h: leg }); ok(!r.ok, "второй раз за месяц нельзя"); r = await call(A, "emp_grant", { h: leg }); ok(!r.ok, "в обход не выдать");
db.prepare("UPDATE cards SET owner=? WHERE id=?").run(B, row.id); const b0 = st(B).spins; await tick(2); ok(st(B).spins === b0, "при продаже дар этой недели второй раз не приходит"); r = await call(B, "emp_pick", { id: row.id, h: leg }); ok(!r.ok, "и воин месяца тоже");
ok(!cap(/Император|ИМПЕРАТОР/).some(x => /шанс|миллион|прокруте раст/i.test(x[1].caption || x[1].text)) && !/empChance|empChT/.test(["rules.js", "gems.js", "game.js", "banners.js"].map(f => readFileSync(path.join(dir, "..", f), "utf8")).join("")), "про шансы нет ни в постах, ни в файлах игры");
at(23, 45); hit = 0; let n = 0; for (; n < 60 && !hit; n++) { r = await roll(B); if (r.res && r.res.card) hit = r.res.card; } ok(hit && hit.h === H && hit.no === 2 && hit.f === 4, "в 23:45 выбивается, № 2, с " + n + "-го прокрута", r); r = await roll(A); ok(!r.ok, "третьей карты нет", r); ok(db.prepare("SELECT COUNT(*) n FROM cards WHERE h=?").get(H).n === 2, "всего две карты");
NOW = row.created + 7 * 864e5 + 1000; const b1 = st(B).spins; await tick(2); ok(st(B).spins - b1 >= 60, "через неделю дар приходит новому хозяину", st(B).spins - b1);
console.log(bad ? "✗ ошибок: " + bad : "✅ Император Фениксов: продажа, растущий шанс, дары и посты верны"); process.exit(bad ? 1 : 0);
