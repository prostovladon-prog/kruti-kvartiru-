// Тест карты дня «Властелин Времени»: одна за звёзды, одна в Особом прокруте, дары «Время — моё» привязаны к карте, экспедиции и Подземелье, посты.
// Запуск: python3 tools/build_worker.py && node server/chronos-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 26, 15, 50); Date.now = () => NOW;
const m = { exports: {} }; new Function("module", "exports", readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nmodule.exports={EMP_H:CHR_H,EMP_DAY:CHR_DAY,HEROES,CHR_H,EMP_OLD:EMP_H,XPD,xpdDay,dunTries}")(m, m.exports); const G = m.exports;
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
const bal = u => db.prepare("SELECT star_bal s FROM users WHERE id=?").get(u).s, st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), at = (hh, mm = 0) => { NOW = Date.UTC(2026, 11, 26, hh - 3, mm); }, H = G.EMP_H;
const buy = u => call(u, "pay_bal", { item: "daycard", h: H }), roll = u => { db.prepare("UPDATE users SET state=json_set(state,'$.dsp',5) WHERE id=?").run(u); return call(u, "dsp_roll", {}); };
const tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(350); NOW += 61000; } }, cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || ""));
let r = await buy(A); ok(!r.ok, "до 19:00 не продаётся", r); at(19, 0); NOW += 20000;
r = await call(A, "sync"); const D = (r.S.dcs || []).find(x => x.h === H); ok(D && D.left.buy === 1 && D.left.spin === 1 && D.stars === 4999, "в окне: одна за звёзды, одна в прокруте", D);
r = await buy(A); ok(!r.ok && /пополненные/.test(r.err) && bal(A) === 20000, "подарочные звёзды не подходят", r);
for (const u of [A, B]) db.prepare("INSERT INTO payments(uid,item,p,stars,status,month,created,charge) VALUES(?,'bal','{}',20000,'done','2026-12',?,'real')").run(u, NOW - 864e5);
let hit = 0; for (let i = 0; i < 300; i++) { r = await roll(B); if (!r.ok) { ok(false, "прокрут", r); break; } if (r.res.card) hit++; } ok(hit === 0, "300 прокрутов в первые минуты: никто не выбил", hit);
r = await buy(A); const C = r.res && r.res.res && r.res.res.cards && r.res.res.cards[0]; ok(r.ok && r.res.status === "done" && C.h === H && C.f === 4 && C.no === 1 && C.v === 15000000 && String(C.sn) === "261226" && bal(A) === 20000 - 4999, "куплена за 4 999 ⭐: № 1, номер 261226, 15 000 000", r.res);
r = await buy(B); ok(!r.ok && bal(B) === 20000, "второй раз за звёзды не купить", r);
const row = db.prepare("SELECT id,created FROM cards WHERE h=? AND owner=?").get(H, A);
const gold = u => db.prepare("SELECT cash FROM users WHERE id=?").get(u).cash, s0 = st(A), c0 = gold(A); sent.length = 0; await tick(4); ok(st(A).spins - s0.spins === 10 && gold(A) - c0 === 3000000, "первый дар: 10 прокруток и 3 000 000 золота, один раз", [st(A).spins - s0.spins, gold(A) - c0]);
const po = cap(/^⏳ ВЛАСТЕЛИН/); ok(po.length === 1 && po[0][1].caption.length <= 1024, "пост в канале один и влезает", po.length); ok(!cap(/уже в игре. Одна/).length, "в 19:05 в чат не пишем: там «Угадай цену»");
r = await call(A, "chr_get", { id: row.id }); ok(r.ok && r.res.dAt === row.created + 864e5 && r.res.wAt === row.created + 7 * 864e5, "блок хозяина показывает сроки", r); r = await call(B, "chr_get", { id: row.id }); ok(!r.ok, "чужая карта сроков не показывает");
// Подземелье и экспедиции
const E = G.xpdDay(NOW).find(x => x.h === 12), xs = async u => { const id = G.HEROES.map((_, i) => i).filter(i => G.HEROES[i][2] === 1 && G.HEROES[i][4].base !== 0).slice(0, 3).map((h, i) => Number(db.prepare("INSERT INTO cards(owner,h,f,no,sn,v,part,created,hue,stats) VALUES(?,?,0,?,?,2,0,?,1,'[90,90,90,90,90]')").run(u, h, 90000 + u * 10 + i, String(9e6 + u * 10 + i), NOW).lastInsertRowid)); return call(u, "xpd_send", { i: E.i, ids: id }); };
r = await xs(A); const r2 = await xs(B); ok(r.ok && r2.ok && Math.abs((r.res.end - NOW) * 2 - (r2.res.end - NOW)) < 1000 && r2.res.end - NOW === 12 * 36e5, "экспедиция 12 часов у хозяина идёт 6", [r.err || (r.res.end - NOW) / 36e5, r2.err || (r2.res.end - NOW) / 36e5]);
r = await call(A, "sync"); const q = await call(B, "sync"); ok(G.dunTries(r.S, NOW) - G.dunTries(q.S, NOW) === 3 && G.dunTries(st(A), NOW) - G.dunTries(st(B), NOW) === 3, "Подземелье: +3 забега, клиент и сервер согласны", [G.dunTries(r.S, NOW), G.dunTries(q.S, NOW)]);
at(19, 29); await tick(1); ok(cap(/уже в игре. Одна/).length === 1, "19:28: сообщение в чат одно");
db.prepare("UPDATE cards SET owner=? WHERE id=?").run(B, row.id); const b0 = st(B).spins; await tick(2); ok(st(B).spins === b0, "при продаже сегодняшний дар второй раз не приходит"); await call(A, "wheel"); await call(B, "wheel"); await call(A, "settings", {}); r = await call(A, "sync"); const q2 = await call(B, "sync"); ok(G.dunTries(q2.S, NOW) - G.dunTries(r.S, NOW) === 3, "буст ушёл вместе с картой");
ok(!cap(/Властелин|ВЛАСТЕЛИН/).some(x => /шанс|миллион |прокруте раст/i.test((x[1].caption || x[1].text).replace("3 000 000", ""))) && !/empChance/.test(["rules.js", "gems.js", "game.js", "banners.js"].map(f => readFileSync(path.join(dir, "..", f), "utf8")).join("")), "про шансы нет ни в постах, ни в файлах игры");
at(23, 45); hit = 0; let n = 0; for (; n < 60 && !hit; n++) { r = await roll(B); if (r.res && r.res.card) hit = r.res.card; } ok(hit && hit.h === H && hit.no === 2 && hit.f === 4, "в 23:45 выбивается, № 2, с " + n + "-го прокрута", r); r = await roll(A); ok(!r.ok, "третьей карты нет", r); ok(db.prepare("SELECT COUNT(*) n FROM cards WHERE h=?").get(H).n === 2, "всего две карты");
const dB = st(B).spins; NOW = row.created + 864e5 + 1000; await tick(2); ok(st(B).spins - dB >= 10, "на второй день 10 прокруток новому хозяину", st(B).spins - dB); NOW = row.created + 7 * 864e5 + 1000; const b1 = gold(B); await tick(2); ok(gold(B) - b1 >= 3000000, "через неделю 3 000 000 золота", gold(B) - b1);
console.log(bad ? "✗ ошибок: " + bad : "✅ Властелин Времени: продажа, дары, бусты и посты верны"); process.exit(bad ? 1 : 0);
