// Тест «Испытаний дня»: каждое из 38 заданий выполняется настоящим действием и обязано засчитаться.
// Запуск: python3 tools/build_worker.py && node server/zadaniya-test.mjs   (DAY=2026-12-30 — другой день, WORKER=путь — другая сборка)
import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 28, 15); Date.now = () => NOW;
let worker = (await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt { constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; } async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: s => new Stmt(s), async batch(l) { db.exec("BEGIN"); try { const o = l.map(s => { if (/^\s*(select|with)/i.test(s.sql) || /returning/i.test(s.sql)) return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } }; const r = db.prepare(s.sql).run(...s.args); return { results: [], meta: { changes: Number(r.changes) } }; }); db.exec("COMMIT"); return o; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const env = { DB, DEV: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1", NOTIFY_TEST: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));
const R = (() => { const m = { exports: {} }; new Function('module', 'exports', readFileSync(path.join(dir, '..', 'rules.js'), 'utf8') + '\nmodule.exports={PRK,HEROES,KN_DUEL,TASKS,PQ,DQ,craftOk,isComp}')(m, m.exports); return m.exports; })();
const T = [], ANS = []; let mid = 7000; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const m = String(u).split("/").pop(); if (m === "answerCallbackQuery") ANS.push(b); if (b.chat_id && m !== "editMessageReplyMarkup") T.push({ m, t: NOW, x: b.caption || b.text || "", ...b }); return new Response(JSON.stringify({ ok: true, result: m === "getChatAdministrators" ? [] : { message_id: T.length + 1, chat: { id: 1 } } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } }, wait = ms => new Promise(r => setTimeout(r, ms));
const img = x => { const p = String(x.photo || ""), n = p.split("/").pop().split("?")[0]; return !n || existsSync(path.join(dir, "..", "event-assets", n)); };
const row = u => db.prepare("SELECT cash,state,star_bal s FROM users WHERE id=?").get(u), spins = u => JSON.parse(row(u).state).spins, kv = k => { const r = db.prepare("SELECT v FROM kv WHERE k=?").get(k); return r ? JSON.parse(r.v) : null; }, chests = u => (JSON.stringify(JSON.parse(row(u).state)).match(/"warrior"/g) || []).length;
// настоящие действия через сервер; для каждого из 38 заданий прогресс должен дойти до конца
const src = Buffer.from(readFileSync(process.env.WORKER || path.join(dir, "worker.js"), "utf8") + "\nexport {doAction,dq8Prog,dqDayQ,DQN_CORE,DQN_POOL,tkRankAwards,roomFinish};").toString("base64"), W = await import("data:text/javascript;base64," + src); worker = W.default;
const DAY = process.env.DAY || "2027-01-04", T0 = Date.parse(DAY + "T00:00:00Z") - 108e5, set = (h, m = 0) => { NOW = Math.max(NOW, T0 + h * 36e5 + m * 6e4); }, H = R.HEROES, fails = {};
NOW = T0 - 2 * 864e5; for (const u of [9501, 9502, 9503]) await call(u, "sync"); NOW = T0 - 36e5; await worker.tick(env); await wait(100);
const upd = (u, o) => { const r = db.prepare("SELECT state FROM users WHERE id=?").get(u), s = JSON.parse(r.state); o(s); db.prepare("UPDATE users SET state=?,ver=ver+1 WHERE id=?").run(JSON.stringify(s), u); };
const U = 9501, me = { id: U, name: "Тест" }; db.prepare("UPDATE users SET cash=900000000,created=1700000000000,pm=0,gift_spins=3000,nick='Н'||id").run();
const dragon = { b: 0, name: "Дракоша", lv: 12, xp: 0, sat: 90, satAt: T0, inv: [], eq: {}, sh: 500, nid: 0, t: T0, ap: 3 };
for (const u of [U, 9502, 9503]) upd(u, s => { s.cash = 9e8; s.spins = 3000; s.dg = JSON.parse(JSON.stringify(dragon)); s.gsh = { f: 9e3, w: 9e3, e: 9e3, a: 9e3 }; s.nOp = 500; s.totalWins = 50; s.lv = 50; s.capOld = 5000; });
const addCards = async (u, n) => { for (let i = 0; i < n; i += 10) await W.doAction(env, { id: u, name: "Т" }, "open_multi", { n: 10 }); }, cards = u => db.prepare("SELECT * FROM cards WHERE owner=? AND part=0 AND list_price IS NULL AND COALESCE(away,0)=0 AND h>=0 ORDER BY id").all(u);
await addCards(U, 150); await addCards(9502, 30); await addCards(9503, 30);
const go = async (k, a, p = {}, uid = U) => { const r = await call(uid, a, p); if (!r.ok) (fails[k] = fails[k] || []).push(a + ": " + r.err); return r; }, act = async (k, a, p = {}, x) => { try { return await W.doAction(env, me, a, p, x); } catch (e) { (fails[k] = fails[k] || []).push(a + ": " + e.message); } };
const P = () => W.dq8Prog(env, U, W.dqDayQ(DAY)), ping = async (n) => { for (let i = 0; i < n; i++) { NOW += 185e3; await call(U, "tk_ping", { act: 1 }); } };
// утро
set(8); await go("login", "sync"); await go("login", "streak"); await go("morning", "dg_morning"); for (let i = 0; i < 2; i++) await act("spinAm", "open_multi", { n: 10 }); await ping(3);
await go("forge", "kn_get"); const C = cards(U), pick = i => C[i].id;
// бои подряд, без паузы в 20 секунд: раньше такие молча не засчитывались
const CR = H.findIndex((x, i) => x[2] === 0 && R.craftOk(i) && !R.isComp(i));
set(9); for (let i = 0; i < 5; i++) { await act("fight", "duel", { id: pick(i), stat: 1 }); NOW += 4000; } const quick = (await P()).fight;
{ const o = cards(9502)[0]; await go("fight", "fduel", { myId: pick(1), myStat: 0, oppStat: 1, oppId: o.id, key: "z" }); }
const fd = (await P()).fight; for (let i = 0; i < 10; i++) { NOW += 3000; await act("fight", "duel", { id: pick(i % 6), stat: 2 }); }
for (let i = 0; i < 2; i++) await act("dg", "dg_tap", { n: 20 }); await act("nest", "dg_feed", { k: "apple" }); await act("nest", "dg_tap", { n: 60 }); await act("nest", "dg_nest"); await act("dgexp", "dg_exp", { k: "forest" }); { const E = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(U).state).dg; if (!E.exp) upd(U, s => { s.dg.exp = { k: "x", at: NOW, end: NOW + 36e5 }; }); }
for (let i = 0; i < 2; i++) await act("dun", "dun_run", {}, { luck: 1 }); for (let i = 0; i < 6 && ((await P()).dun || 0) < 2; i++) { upd(U, s => { if (s.dun) s.dun.n = 0; }); await act("dun", "dun_run", { d: 1 }); }
await act("craft", "craft", { ids: C.slice(100, 103).map(c => c.id), h: CR, f: 0 }); await act("craft", "craft", { ids: C.slice(103, 106).map(c => c.id), h: CR, f: 0 }); await act("train", "train", { id: pick(20) }); for (let i = 0; i < 4; i++) await act("train", "train", { id: pick(21 + i) });
await act("gem", "gem_roll", { k: "f" }); await act("gem", "gem_roll", { k: "w" }); await act("wheel", "wheel"); await act("boss", "boss_squad", { ids: [pick(10), pick(11), pick(12)] }); for (let i = 0; i < 3; i++) await act("boss", "boss_hit"); await act("camp", "camp_tap", { n: 250 }); NOW += 6e4; await act("camp", "camp_tap", { n: 250 });
await act("xpd", "xpd_send", { i: 0, ids: [pick(30), pick(31), pick(32)] }); await act("xpd", "exp_start", { id: pick(40), dest: 0 });
// день
set(13); for (let i = 0; i < 3; i++) await act("daySpin", "open_multi", { n: 10 }); for (let i = 0; i < 5; i++) { NOW += 2000; await act("dayFight", "duel", { id: pick(i), stat: 3 }); } for (let i = 0; i < 2; i++) await act("dayDragon", "dg_play", { hits: 0 }); for (let i = 0; i < 4; i++) { NOW += 3e4; await act("dayCamp", "camp_tap", { n: 200 }); } await ping(3);
for (let i = 0; i < 8; i++) await act("dga", "dga_apply", {}, { dga: { done: 1, win: 1, tier: 1 } }); // «conq»
upd(U, s => { if (s.conq) s.conq.t = 0; }); for (let i = 0; i < 3; i++) await act("conq", "conq_fight", { n: 0, ids: [pick(50), pick(51), pick(52)] });
await act("tower", "tower_start", { ids: C.slice(60, 63).map(c => c.id) });
for (let i = 0; i < 14 && ((await P()).tower || 0) < 2; i++) { const st = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(U).state); if (!st.tower || !st.tower.run) { upd(U, s => { s.tower.free = 2; }); await act("tower", "tower_start", { ids: C.slice(60, 63).map(c => c.id) }); } upd(U, s => { s.tower.run.power = 1e9; }); await act("tower", "tower_fight", {}); }
// рейтинг: шесть боёв с одним и тем же соперником (раньше шестой и дальше не засчитывались)
for (let i = 0; i < 6; i++) { const r = { a: U, b: 9502, ghost: 0, phase: "done", created: NOW, st: JSON.stringify({ done: 1, win: "a" }) }, id = Number(db.prepare("INSERT INTO rm(a,b,ghost,phase,created,st,applied) VALUES(?,?,0,'done',?,?,1)").run(r.a, r.b, r.created, r.st).lastInsertRowid); db.prepare("INSERT OR IGNORE INTO tk_inputs(cid,match,uid) SELECT x.cid,?,? FROM (SELECT 'jr' AS cid UNION SELECT 'wb2026') x").run(id, U); await W.tkRankAwards(env, { ...r, id }); NOW += 1000; }
// рыцарь: пять поединков, бесплатные уже потрачены
await call(9502, "kn_get"); await call(9503, "kn_get"); db.prepare("UPDATE kn_users SET pow=100").run(); db.prepare("UPDATE kn_users SET dd=?,dn=? WHERE uid=?").run(DAY, process.env.FREE ? 0 : R.KN_DUEL.free, U);
for (let i = 0; i < 5; i++) { NOW += 1000; await go("kn", "kn_duel", { uid: i < 3 ? 9502 : 9503, moves: ["s", "d", "c"] }); } for (let i = 0; i < 3; i++) await go("forge", "kn_forge", { n: 1 });
for (let i = 0; i < 3; i++) db.prepare("INSERT INTO b3_log(a,d,win,t) VALUES(?,?,1,?)").run(U, 9502, NOW + i);
// рынок, чат, друг
{ const c = cards(9502)[5]; db.prepare("INSERT INTO sales(card,h,seller,buyer,buyer_name,price,got,t) VALUES(?,?,9502,?,'Т',100,90,?)").run(c.id, c.h, U, NOW); } for (const t of ["да", "го бой", "привет всем"]) { NOW += 2e4; await go("chat", "chat_send", { text: t }); }
db.prepare("INSERT INTO users(id,name,cash,state,ver,created,updated,ref,ref_t) SELECT 9777,'Друг',0,json_set(state,'$.nOp',15),0,?,?,?,? FROM users WHERE id=9503").run(NOW, NOW, U, NOW);
// живой бой с другом в комнате (раньше не считался совсем)
{ const b = (await P()).fight, hc = cards(U)[70], gc = cards(9502)[8], rs = JSON.stringify([{ h: 2, g: 1 }, { h: 2, g: 1 }, { h: 1, g: 2 }]); const id = Number(db.prepare("INSERT INTO rooms(host,guest,hc,gc,mode,phase,rounds,picks,applied,created) VALUES(?,?,?,?,0,'done',?,'[]',0,?)").run(U, 9502, JSON.stringify(hc), JSON.stringify(gc), rs, NOW).lastInsertRowid); await W.roomFinish(env, db.prepare("SELECT * FROM rooms WHERE id=?").get(id)); var room = (await P()).fight - b; }
// вечер
set(19); for (let i = 0; i < 3; i++) await act("spinEve", "open_multi", { n: 10 }); for (let i = 0; i < 5; i++) { NOW += 2000; await act("fightEve", "duel", { id: pick(i), stat: 4 }); } for (let i = 0; i < 5; i++) await act("spin", "open_multi", { n: 10 });
await ping(15); await act("dgexp", "dg_exp_fast"); if (!((await P()).dgexp)) await act("dgexp", "dg_exp_end"); await act("exp", "exp_claim", { id: pick(40) }); { const r = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(U).state), X = r.xpd; if (X && X.run[0]) { upd(U, s => { s.xpd.run[0].end = NOW - 1; }); await act("exp", "xpd_claim", { d: X.run[0].d, i: X.run[0].i }); } }
const E = await P(), rows = [...W.DQN_CORE, ...W.DQN_POOL]; for (const t of rows) ok((E[t.k] || 0) >= t.need, t.t + ": " + (E[t.k] || 0) + "/" + t.need, fails[t.k] || "действие прошло, а задание не засчитано");
ok(quick === 5, "бои подряд с паузой 4 секунды засчитаны все", quick); ok(fd === 6, "бой с картой друга засчитан", fd); ok(room === 1, "живой бой в комнате засчитан", room);
// остальные ежедневные задания: «Задания дня», сезонный пропуск, Особые прокруты. Они живут в состоянии игрока
await act("sell", "sell", { id: pick(90) }); for (let i = 0; i < 4; i++) await act("sell", "sell", { id: pick(91 + i) }); await act("clan", "pass_note", { k: "clan", n: 1 }, { grant: true }); for (let i = 0; i < 5; i++) await act("cas", "cas_slot", { bet: 1000 });
{ const s = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(U).state), c = (s.pass || {}).c || {}, q = (s.dq || {}).c || {}, D = s.day || {};
  for (const t of R.TASKS) ok((D[t.k] || 0) >= (t.k === "wins" ? 1 : t.n), "задания дня: " + t.t + " — " + (D[t.k] || 0)); for (const t of R.PQ) ok((c[t.k] || 0) >= 1, "пропуск: " + t.t + " — " + (c[t.k] || 0), fails[t.k]); for (const k of new Set(R.DQ.map(t => t.k))) ok((q[k] || 0) >= 1, "Особые прокруты: " + R.DQ.find(t => t.k === k).t + " — " + (q[k] || 0), fails[k]); ok(s.pass.d === DAY && D.d, "день заданий верный: " + s.pass.d + ", " + D.d); }
// кнопка «Забрать» и сундук за 20 заданий, затем следующий день начинается с нуля
{ let g = 0; const d0 = (await call(U, "dt7_get")).res; for (const t of d0.tasks) if (t.n >= t.need) { const r = await call(U, "dt7_claim", { k: t.k }); if (r.ok) g++; else ok(false, "не забирается «" + t.t + "»", r.err); } ok(g === 24, "все 24 задания дня забираются", g); const r = await call(U, "dt7_claim", { k: "fin" }); ok(r.ok && r.res.finGot, "Королевский сундук выдан", r.err); }
NOW = T0 + 33 * 36e5; { const d = (await call(U, "dt7_get")).res; ok(d.on && d.tasks.every(t => !t.got) && d.tasks.find(t => t.k === "spin").n === 0, "назавтра новый набор с нуля", d.tasks.filter(t => t.n).map(t => [t.k, t.n])); }
console.log(bad ? "✗ ошибок: " + bad : "✓ Испытания дня: все " + rows.length + " видов заданий засчитываются"); process.exit(bad ? 1 : 0);
