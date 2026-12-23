// Тест событий 24–25.12: Тайный Санта (круг дарителей, выдача один раз, угадайка) и Кубок драконов (зачёт 10 боёв, отметки, призы), посты.
// Запуск: python3 tools/build_worker.py && node server/xmas-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 5); Date.now = () => NOW;
const worker = (await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt { constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; } async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: s => new Stmt(s), async batch(l) { db.exec("BEGIN"); try { const o = l.map(s => { if (/^\s*(select|with)/i.test(s.sql)) return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } }; const r = db.prepare(s.sql).run(...s.args); return { results: [], meta: { changes: Number(r.changes) } }; }); db.exec("COMMIT"); return o; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1", NOTIFY_TEST: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, m, x) => { console.log((c ? "✓ " : "✗ ") + m + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) { bad++; process.exitCode = 1; } };
const st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), edit = (u, f) => { const s = st(u); f(s); db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(s), u); };
const DRG = (b, lv, evo) => ({ b, name: "Дракон" + b, lv, xp: 0, sh: 0, sat: 90, satAt: NOW, evo: evo || null, inv: [], eq: {}, nid: 1 });
const A = 7001, B = 7002, C = 7003;
for (const u of [A, B, C]) { await call(u, "sync"); }
const R = createRequire(import.meta.url); const tmp = path.join(os.tmpdir(), "ar-rules.cjs"); writeFileSync(tmp, readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nObject.assign(module.exports,{DGK,XS,dgkPts,dgkWin,dgaLim,DGA,DGA_LG,DGF,dgfRound,dgfAI,dgfLegal,DGA_TBEAT,dgPower,dgaDelta,dgaLg});"); const G = R(tmp);
const put = (u, D) => { edit(u, s => { s.dg = D; delete s.dgA; }); db.prepare("UPDATE users SET dg_pow=? WHERE id=?").run(G.dgPower(D), u); };

const sent = []; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} sent.push([String(u).split("/").pop(), b]); return new Response(JSON.stringify({ ok: true, result: { message_id: sent.length, chat: { id: 1 } } })); };
const wait = ms => new Promise(x => setTimeout(x, ms)), tick = async (n = 1) => { for (let k = 0; k < n; k++) { await worker.tick(env); await wait(250); NOW += 31000; } };
const at = (d, h, m = 0) => { NOW = Date.UTC(2026, 11, d, h - 3, m); };
const cap = re => sent.filter(x => re.test(x[1].caption || x[1].text || ""));
const setLive = (u, f) => { const F = JSON.parse(db.prepare("SELECT live FROM dga_st WHERE uid=?").get(u).live); f(F); db.prepare("UPDATE dga_st SET live=? WHERE uid=?").run(JSON.stringify(F), u); };
async function play(u, i, win) { await call(u, "dga_home"); let q = await call(u, "dga_go", { i }); if (!q.ok) return q; setLive(u, F => { if (win) { F.hb = 1; F.pa *= 1; } else F.ha = 1; }); let v = q.res.v;
  for (let k = 0; k < 20; k++) { setLive(u, F => { if (win) { F.hb = 1; F.ha = 90; F.ea = F.eb = null; } else { F.ha = 1; F.hb = 90; } }); const m = await call(u, "dga_mv", { m: G.dgfLegal(v.me.last, 0)[0], n: v.n }); if (!m.ok) return m; v = m.res.v; if (m.res.end) return m; } }

let r;
const U = []; for (let i = 0; i < 9; i++) { U.push(7100 + i); await call(7100 + i, "sync"); db.prepare("UPDATE users SET nick=?,created=1700000000000,pm=1 WHERE id=?").run("Санта" + i, 7100 + i); }
/* ===== Снежная битва ===== */
let sbFoe;
async function snow() { at(24, 14, 50); r = await call(U[0], "sb_join"); ok(!r.ok && /15:00/.test(r.err), "снежки: до 15:00 нельзя"); at(24, 15, 3); await tick(2); ok(cap(/СНЕЖНАЯ БИТВА НАЧАЛАСЬ/).length === 1, "пост о Снежной битве");
  r = await call(U[0], "sb_join"); ok(r.ok && r.res.me.b === 10 && r.res.me.tg.name === "Наёмник" && r.res.me.tg.h >= 0, "первый игрок кидает в наёмника", r); for (let i = 1; i < 6; i++) await call(U[i], "sb_join"); await call(U[1], "sb_join");
  const TT = db.prepare("SELECT tm,COUNT(*) n FROM sb GROUP BY tm").all(); ok(TT.length === 2 && TT.every(x => x.n === 3), "команды равные: 3 и 3", TT);
  r = await call(U[0], "sb_get"); ok(r.res.me.tg.no >= 0 && !/"sp"/.test(JSON.stringify(r.res)), "укрытие цели до броска не видно", r.res.me);
  const row = u => db.prepare("SELECT * FROM sb WHERE uid=?").get(u), aim = u => JSON.parse(row(u).tg), th = async (u, hit) => { const g = aim(u); return call(u, "sb_throw", { p: hit ? g.sp : 3 - g.sp - g.no, n: row(u).th }); };
  r = await call(U[0], "sb_throw", { p: aim(U[0]).no, n: 0 }); ok(!r.ok && row(U[0]).b === 10, "в пустое укрытие не кинуть, снежок цел");
  r = await th(U[0], 1); ok(r.ok && r.res.r.hit === 1 && r.res.r.pt === 2 && r.res.me.b === 9, "попал: 2 очка", r); const g2 = aim(U[0]); ok(g2.uid && row(g2.uid).tm !== row(U[0]).tm, "следующая цель — живой соперник"); r = await th(U[0], 1); const r3 = await th(U[0], 1), r4 = await th(U[0], 1); ok(r.res.r.pt === 3 && r3.res.r.pt === 4 && r4.res.r.pt === 4, "серия: 3, 4, 4");
  const g5 = aim(U[0]), d0 = row(g5.uid); r = await th(U[0], 0); ok(r.res.r.hit === 0 && r.res.r.pt === 0 && row(U[0]).st === 0 && row(g5.uid).s === d0.s + 1, "промах: очко получает увернувшийся");
  const n0 = row(U[0]).th, gg = aim(U[0]), dbl = await Promise.all([call(U[0], "sb_throw", { p: gg.sp, n: n0 }), call(U[0], "sb_throw", { p: gg.sp, n: n0 })]); ok(dbl.filter(x => x.ok).length === 1 && row(U[0]).th === n0 + 1, "два запроса разом: один бросок");
  for (let i = 0; i < 4; i++) await th(U[0], 1); r = await th(U[0], 1); ok(!r.ok && /закончились/.test(r.err), "10 снежков и стоп"); NOW += 11 * 6e4; r = await call(U[0], "sb_get"); ok(r.res.me.b === 2, "через 11 минут два новых", r.res.me); r = await call(U[0], "sb_hide", { p: 2 }); ok(r.res.me.spot === 2, "укрытие меняется"); r = await call(U[0], "sb_throw", { p: 9, n: 10 }); ok(!r.ok, "неверное укрытие отклонено");
  const foe = U.slice(1, 6).find(u => row(u).tm !== row(U[0]).tm), mate = U.slice(1, 6).find(u => row(u).tm === row(U[0]).tm); for (let i = 0; i < 10; i++) await th(foe, 0); sbFoe = { me: U[0], foe, mate }; }
/* ===== Санта ===== */
db.exec("UPDATE users SET created=1700000000000 WHERE id<7100");
r = await call(U[0], "xs_join", { g: "sp", w: 0 }); ok(!r.ok && /9:00/.test(r.err), "до 9:00 вступить нельзя", r);
at(24, 13); r = await call(U[0], "xs_get"); ok(r.ok && !r.res.me && r.res.n === 0, "экран Санты открывается", r);
r = await call(U[0], "xs_join", { g: "__proto__", w: 0 }); ok(!r.ok, "чужой подарок подставить нельзя"); r = await call(U[0], "xs_join", { g: "sp", w: 99 }); ok(!r.ok, "чужое пожелание подставить нельзя");
db.prepare("UPDATE users SET created=? WHERE id=?").run(NOW - 864e5, U[8]); r = await call(U[8], "xs_join", { g: "sp", w: 0 }); ok(!r.ok && /3 дня/.test(r.err), "аккаунту меньше 3 дней нельзя", r);
const gs = ["sp", "cash", "chest"]; for (let i = 0; i < 7; i++) { r = await call(U[i], "xs_join", { g: gs[i % 3], w: i % 6 }); if (!r.ok) ok(false, "вступил " + i, r); }
r = await call(U[0], "xs_join", { g: "chest", w: 2 }); ok(r.ok && r.res.n === 7 && r.res.me.g === "chest", "подарок можно поменять, участник один", r); await call(U[0], "xs_join", { g: "sp", w: 0 });
r = await call(U[0], "xs_guess", { i: 0 }); ok(!r.ok, "угадывать раньше времени нельзя");
await tick(2); ok(cap(/ТАЙНЫЙ САНТА/).length === 1 && cap(/набор в Тайные/).length === 1, "пост о Санте: канал и чат, по одному разу", cap(/САНТ/i).map(x => x[1].chat_id));
at(24, 14, 5); await tick(2); ok(cap(/КТО ЭТО/).length === 1, "загадка 24.12 вышла"); await snow(); at(24, 18, 5); await tick(2); ok(cap(/ЗАВТРА — КУБОК/).length === 1, "анонс Кубка"); at(24, 20, 5); await tick(2); ok(cap(/ПОЛТОРА ЧАСА/).length === 1, "середина Снежной битвы"); at(24, 20, 35); await tick(2); ok(cap(/КОД ДЛЯ ЧАТА/).length === 1, "код для чата 24.12");
{ const code = cap(/КОД ДЛЯ ЧАТА/)[0][1].text.match(/🎟 (\S+)/)[1], s0 = st(U[1]).spins; r = await call(U[1], "promo_use", { code }); ok(r.ok, "код для чата работает", r); }

/* итоги Снежной битвы */
{ db.exec("UPDATE users SET gift_spins=0"); at(24, 21, 29); const w = sbFoe.me, l = sbFoe.foe, S0 = [st(w).spins, st(l).spins, db.prepare("SELECT star_bal s FROM users WHERE id=?").get(w).s]; at(24, 21, 33); r = await call(w, "sb_throw", { p: 0, n: 10 }); ok(!r.ok && /закончилась/.test(r.err), "после 21:30 не кинуть"); await tick(4);
  ok(st(w).spins === S0[0] + 20 && st(l).spins === S0[1] + 10, "победителям 20 прокруток, проигравшим 10, один раз", [S0, st(w).spins, st(l).spins]); ok(db.prepare("SELECT star_bal s FROM users WHERE id=?").get(w).s === S0[2] + 50, "лучший в команде: +50 ⭐ один раз"); ok(cap(/БИТВА — ИТОГИ/).length === 1, "пост с итогами битвы"); ok(!db.prepare("SELECT 1 FROM sg_pay WHERE k LIKE ?").get("bg:sbw:" + sbFoe.mate + "%"), "меньше 10 бросков: командной награды нет"); }
/* ===== Кубок ===== */
put(A, DRG(0, 30)); put(B, DRG(0, 30)); put(C, DRG(1, 30)); for (const u of [A, B, C]) db.prepare("UPDATE users SET pm=1 WHERE id=?").run(u);
r = await play(A, 1, 1); ok(r.ok && !r.res.end.cup, "24.12 бой в Кубок не идёт", r); at(24, 23, 30); r = await call(A, "dga_home"); ok(r.res.lim === 7 && !r.res.cup, "24.12 обычные 7 боёв");
at(25, 0, 30); r = await call(A, "dga_home"); ok(r.res.lim === 10 && r.res.cup && r.res.cup.s === 0, "25.12 у всех 10 боёв, Кубок виден", r.res && r.res.cup);
r = await play(A, 2, 1); ok(r.ok && r.res.end.cup && r.res.end.cup.pt > 30 && r.res.end.cup.n === 1, "победа над сильным: очки " + (r.res && r.res.end.cup.pt), r); const p2 = r.res.end.cup.pt;
r = await play(A, 0, 1); ok(r.res.end.cup.pt < p2, "за слабого меньше: " + r.res.end.cup.pt); r = await play(A, 1, 0); ok(r.res.end.cup.pt === G.DGK.lose, "поражение: " + r.res.end.cup.pt + " очков");
for (let i = 0; i < 5; i++) await play(A, 2, 1); db.prepare("UPDATE users SET vip_until=? WHERE id=?").run(NOW + 9e8, A); for (let i = 0; i < 2; i++) r = await play(A, 2, 1); ok(r.res.end.cup.n === 10, "10 зачётных боёв"); const s10 = db.prepare("SELECT s FROM dgk WHERE uid=?").get(A).s;
r = await play(A, 2, 1); ok(r.ok && !r.res.end.cup && db.prepare("SELECT s,n FROM dgk WHERE uid=?").get(A).s === s10, "11-й бой VIP в зачёт не идёт", r);
for (let i = 0; i < 3; i++) await play(B, 1, 0); await play(C, 1, 1);
at(25, 10, 10); sent.length = 0; const sp0 = st(B).spins; await tick(4); ok(cap(/КУБОК ДРАКОНОВ ИДЁТ/).length === 1, "пост о старте Кубка"); ok(st(B).spins === sp0 + 5, "отметка «3 боя» выдана один раз", [sp0, st(B).spins]);
ok(st(A).prz && st(A).prz.some(x => /dgks220/.test(JSON.stringify(x))), "Сундук воина за 220 очков во вкладке «Призы»", st(A).prz);
at(25, 13, 5); await tick(2); ok(cap(/КТО ЭТО/).length === 1, "загадка 25.12"); at(25, 15, 5); await tick(2); ok(cap(/КТО ВПЕРЕДИ/).length === 1, "середина Кубка"); at(25, 16, 50); await tick(2); ok(cap(/последний час/).length === 1, "напоминание о Санте в чат");

/* раздача Санты */
at(25, 18, 1); r = await call(U[7], "xs_join", { g: "sp", w: 0 }); ok(!r.ok, "после 18:00 вступить нельзя"); db.exec("UPDATE users SET gift_spins=0"); const bef = {}; for (const u of U) bef[u] = [st(u).spins, db.prepare("SELECT cash FROM users WHERE id=?").get(u).cash];
await tick(6); const X = db.prepare("SELECT * FROM xs").all(); ok(X.length === 7 && X.every(x => x.paid === 1 && x.s && x.s !== x.uid) && new Set(X.map(x => x.s)).size === 7, "круг: каждый получил ровно один подарок и не от себя", X);
let good = 0; for (const x of X) { const g = X.find(y => y.uid === x.s).g, d = [st(x.uid).spins - bef[x.uid][0], db.prepare("SELECT cash FROM users WHERE id=?").get(x.uid).cash - bef[x.uid][1]], pr = JSON.stringify(st(x.uid).prz || []); if (g === "sp" ? d[0] === 20 : g === "cash" ? d[1] === 200000 : /bg:xs"/.test(pr)) good++; else console.log(g, d, pr); } ok(good === 7, "подарок тот, который выбрал Санта: " + good + " из 7");
ok(cap(/Санта прислал/).length === 7, "каждому одно сообщение"); ok(cap(/ПОДАРКИ ПОД ЁЛКОЙ/).length === 1, "пост о раздаче"); ok(U.filter(u => /bg:xsr/.test(JSON.stringify(st(u).prz || []))).length === 3, "три Королевских сундука");
const x0 = X[0]; r = await call(x0.uid, "xs_get"); ok(r.res.gift && r.res.gift.opts.length === 3 && r.res.gift.santa === null && !JSON.stringify(r.res).includes(String(x0.s)), "имя Санты до ответа не видно", r);
const ix = JSON.parse(x0.o).indexOf(x0.s), s1 = st(x0.uid).spins; const two = await Promise.all([call(x0.uid, "xs_guess", { i: ix }), call(x0.uid, "xs_guess", { i: ix })]); ok(two.filter(q => q.ok).length === 1 && st(x0.uid).spins === s1 + 10 && two.find(q => q.ok).res.gift.ok === 1, "угадал: +10 прокруток, один раз", two);
const x1 = X[1]; r = await call(x1.uid, "xs_guess", { i: (JSON.parse(x1.o).indexOf(x1.s) + 1) % 3 }); ok(r.ok && r.res.gift.ok === 0 && r.res.gift.santa, "не угадал: Санта назван, прокруток нет");

/* финал Кубка */
at(25, 21, 15); await tick(2); ok(cap(/МЕНЬШЕ ЧАСА/).length === 1, "последний час Кубка"); at(25, 21, 59); await call(C, "dga_home"); r = await call(C, "dga_go", { i: 1 }); at(25, 22, 0); setLive(C, F => { F.hb = 1; F.ha = 90; }); { const n = db.prepare("SELECT n FROM dga_st WHERE uid=?").get(C).n; r = await call(C, "dga_mv", { m: "rush", n }); if (r.ok && !r.res.end) r = await call(C, "dga_mv", { m: "trick", n: n + 1 }); } ok(r.ok && !r.res.end.cup, "бой, законченный после 22:00, не засчитан", r);
const b0 = db.prepare("SELECT star_bal s FROM users WHERE id=?").get(A).s; at(25, 22, 16); await tick(4); ok(db.prepare("SELECT star_bal s FROM users WHERE id=?").get(A).s === b0 + 250, "1 место: +250 ⭐ один раз"); ok(cap(/КУБОК ДРАКОНОВ — ИТОГИ/).length === 1, "пост с итогами");
at(26, 9); await tick(2); r = await call(B, "dga_home"); ok(r.res.lim === 7 && !r.res.cup, "26.12 всё как обычно");
const long = sent.filter(x => (x[1].caption || "").length > 1024); ok(!long.length, "подписи не длиннее 1024");

/* честность: какой соперник выгоднее */
const N = 5000, smart = F => { const L = G.dgfLegal(F.la, F.sa); if (L.includes("fire") && F.lb === "guard") return "fire"; const b = G.DGA_TBEAT[F.lb]; return b && b !== F.la ? b : L[Math.floor(Math.random() * L.length)]; };
const ev = (q, iq) => { let s = 0; for (let i = 0; i < N; i++) { const F = { pa: 1000, pb: 1000 * q, ea: null, eb: null, ha: 100, hb: 100, sa: 0, sb: 0, la: null, lb: null, n: 0, ch: ["rush", "trick", "guard"][i % 3], iq }; let x; do { x = G.dgfRound(F, smart(F), G.dgfAI(F)); } while (!x.end); s += G.dgkPts(q, x.end > 0, F.ha); } return s / N; };
const E = [ev(.8, .05), ev(1, .15), ev(1.25, .3)]; console.log("  очков за бой в среднем: слабый " + E.map(x => x.toFixed(1)).join(", равный ").replace(/, равный ([\d.]+)$/, ", сильный $1")); ok(Math.max(...E) - Math.min(...E) < 9, "ни один выбор соперника не выгоднее в разы", E);
console.log(bad ? "❌ СОБЫТИЯ 24–25.12: ошибок " + bad : "✅ СОБЫТИЯ 24–25.12 РАБОТАЮТ: Тайный Санта, Снежная битва, Кубок драконов, посты, коды");
process.exit(bad ? 1 : 0);
