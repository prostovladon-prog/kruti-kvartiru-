// Тест Арены драконов 2.0: бой по ходам, запреты, лиги, сундук недели, серия, реванш, повторные запросы, баланс.
// Запуск: python3 tools/build_worker.py && node server/arena-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 9); Date.now = () => NOW;
const worker = (await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt { constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; } async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: s => new Stmt(s), async batch(l) { db.exec("BEGIN"); try { const o = l.map(s => { if (/^\s*(select|with)/i.test(s.sql)) return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } }; const r = db.prepare(s.sql).run(...s.args); return { results: [], meta: { changes: Number(r.changes) } }; }); db.exec("COMMIT"); return o; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, m, x) => { console.log((c ? "✓ " : "✗ ") + m + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) { bad++; process.exitCode = 1; } };
const st = u => JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(u).state), edit = (u, f) => { const s = st(u); f(s); db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(s), u); };
const DRG = (b, lv, evo) => ({ b, name: "Дракон" + b, lv, xp: 0, sh: 0, sat: 90, satAt: NOW, evo: evo || null, inv: [], eq: {}, nid: 1 });
const A = 7001, B = 7002, C = 7003;
for (const u of [A, B, C]) { await call(u, "sync"); }
const R = createRequire(import.meta.url); const tmp = path.join(os.tmpdir(), "ar-rules.cjs"); writeFileSync(tmp, readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nObject.assign(module.exports,{DGA,DGA_LG,DGF,dgfRound,dgfAI,dgfLegal,DGA_TBEAT,dgPower,dgaDelta,dgaLg});"); const G = R(tmp);
const put = (u, D) => { edit(u, s => { s.dg = D; delete s.dgA; }); db.prepare("UPDATE users SET dg_pow=? WHERE id=?").run(G.dgPower(D), u); };
let r = await call(A, "dga_home"); ok(!r.ok && /дракон/.test(r.err), "без дракона на арену не пускает", r);
put(A, DRG(0, 30)); put(B, DRG(0, 30)); put(C, DRG(1, 30));
const setLive = (u, f) => { const F = JSON.parse(db.prepare("SELECT live FROM dga_st WHERE uid=?").get(u).live); f(F); db.prepare("UPDATE dga_st SET live=? WHERE uid=?").run(JSON.stringify(F), u); };
const move = v => { const L = G.dgfLegal(v.me.last, v.me.sp); if (L.includes("fire") && v.op.last === "guard") return "fire"; const b = G.DGA_TBEAT[v.op.last]; return b && b !== v.me.last ? b : L[0]; };
/* довести бой до конца с нужным исходом */
async function play(u, p, win) { let q = await call(u, "dga_go", p); if (!q.ok) return q; let v = q.res.v; for (let i = 0; i < 20; i++) { if (win != null) setLive(u, F => { if (win) F.hb = 1; else F.ha = 1; F.pa = win ? 9e6 : 1; F.pb = win ? 1 : 9e6; }); const m = await call(u, "dga_mv", { m: move(v), n: v.n }); if (!m.ok) return m; v = m.res.v; if (m.res.end) return m; } return { ok: false, err: "бой не кончился" }; }

r = await call(A, "dga_home"); ok(r.ok && r.res.r === 1000 && r.res.left === 7 && r.res.opp.length === 3, "арена: рейтинг 1000, 7 боёв, три соперника", r);
ok(r.res.opp.some(o => o.uid === B || o.uid === C) && r.res.opp.some(o => o.wild), "есть живой соперник, нехватку закрывают дикие");
ok(r.res.opp.every((o, i) => o.w > 0 && o.l < 0 && o.look && o.look.b >= 0) && r.res.opp[2].w > r.res.opp[0].w, "за сильного дают больше рейтинга");
let q = await call(A, "dga_go", { i: 1, uid: 999 }); ok(!q.ok, "произвольного соперника подставить нельзя");
q = await call(A, "dga_fight", { uid: B }); ok(!q.ok && /обновилась/.test(q.err), "старый бой закрыт с понятным сообщением");
q = await call(A, "dga_mv", { m: "rush", n: 0 }); ok(!q.ok, "ходить без боя нельзя");
q = await call(A, "dga_apply", {}); ok(!q.ok, "награду напрямую взять нельзя"); q = await call(A, "dga_gift", {}); ok(!q.ok, "сундук напрямую взять нельзя");

const live = r.res.opp.findIndex(o => !o.wild), foe = r.res.opp[live].uid;
q = await call(A, "dga_go", { i: live }); ok(q.ok && q.res.v.me.hp === 100 && q.res.v.op.hp === 100 && q.res.v.iq === undefined && !JSON.stringify(q.res).includes('"iq"'), "бой начат, лишнего клиенту не отдаём", q);
let v = q.res.v; q = await call(A, "dga_go", { i: 0 }); ok(q.ok && q.res.v.op.uid === foe && q.res.v.n === v.n, "повторный старт возвращает тот же бой");
q = await call(A, "dga_mv", { m: "fire", n: v.n }); ok(!q.ok && /искры/.test(q.err), "Дыхание без искр нельзя");
q = await call(A, "dga_mv", { m: "rush", n: v.n }); ok(q.ok && q.res.ev.da > 0 && q.res.ev.db > 0 && q.res.v.op.hp === 100 - q.res.ev.da, "ход сыгран, урон сходится", q);
const v2 = q.res.v; q = await call(A, "dga_mv", { m: "trick", n: v.n }); ok(!q.ok, "тот же номер хода второй раз не играется");
q = await call(A, "dga_mv", { m: "rush", n: v2.n }); ok(!q.ok && /подряд/.test(q.err), "один приём два раза подряд нельзя");
{ const two = await Promise.all([call(A, "dga_mv", { m: "trick", n: v2.n }), call(A, "dga_mv", { m: "guard", n: v2.n })]); ok(two.filter(x => x.ok).length === 1, "два запроса разом: засчитан один"); v = two.find(x => x.ok).res.v; }
q = await call(A, "dga_home"); ok(q.ok && q.res.live && q.res.live.n === v.n && q.res.left === 7, "вышел из игры: бой ждёт, попытка не сгорела");
setLive(A, F => { F.hb = 1; F.pa = 9e6; }); q = await call(A, "dga_mv", { m: move(v), n: v.n }); ok(q.ok && q.res.end && q.res.end.win === 1 && q.res.end.r > 1000 && q.res.end.left === 6 && q.res.end.sh > 0 && q.S, "победа: рейтинг, чешуя, осталось 6 боёв", q);
ok(db.prepare("SELECT dgr FROM users WHERE id=?").get(foe).dgr < 1000 && db.prepare("SELECT COUNT(*) n FROM dg_fights").get().n === 1, "у соперника рейтинг ниже, бой записан");
q = await call(A, "dga_mv", { m: "rush", n: v.n + 1 }); ok(!q.ok, "после конца боя ходить нельзя");

/* награды дня и серия: 3 боя, 3 и 5 побед */
let sp0 = st(A).spins, got = []; for (let i = 0; i < 4; i++) { await call(A, "dga_home"); q = await play(A, { i: 1 }, 1); ok(q.ok && q.res.end.win, "победа " + (i + 2) + ", серия " + (q.res && q.res.end.st), q); if (q.ok) got.push(...q.res.end.day); }
ok(got.length === 3 && st(A).spins === sp0 + 3, "награды дня выданы по одному разу: прокрутки, чешуя, гем", got); ok(q.res.end.st === 5 && q.res.end.ser === 12, "серия даёт добавку");
await call(A, "dga_home"); q = await play(A, { i: 0 }, 0); ok(q.ok && !q.res.end.win && q.res.end.dA < 0 && q.res.end.st === 0, "поражение: рейтинг ниже, серия сброшена", q);
await call(A, "dga_home"); q = await call(A, "dga_go", { i: 0 }); v = q.res.v; edit(A, s => { s.dg.exp = { k: "forest", end: NOW + 36e5 }; }); q = await call(A, "dga_quit", { n: v.n }); ok(q.ok && !q.res.end.win && q.res.end.left === 0, "сдался (дракон уже в походе): поражение засчитано", q); edit(A, s => { delete s.dg.exp; });
await call(A, "dga_home"); q = await call(A, "dga_go", { i: 0 }); ok(!q.ok && /завтра/i.test(q.err), "после 7 боёв стоп");

/* реванш */
const other = foe; q = await call(other, "dga_home"); const h = q.res.hist.find(x => x.rv); ok(h && !h.att && !h.win, "побеждённый видит нападение и реванш", q.res.hist);
q = await call(C === other ? B : C, "dga_go", { rv: h.id }); ok(!q.ok, "чужой реванш взять нельзя");
q = await play(other, { rv: h.id }, 1); ok(q.ok && q.res.end.win && q.res.v.rv && q.res.end.sh >= 36, "реванш: чешуя вдвойне", q);
q = await call(other, "dga_go", { rv: h.id }); ok(!q.ok, "второй раз тот же реванш нельзя");

/* сундук лиги */
q = await call(A, "dga_chest"); ok(!q.ok, "сундук этой недели раньше времени не взять"); const mx = db.prepare("SELECT mx,n FROM dga_wk WHERE uid=?").get(A); ok(mx.n === 7 && mx.mx > 1000, "неделя считает бои и лучший рейтинг", mx);
db.prepare("UPDATE dga_wk SET mx=1210 WHERE uid=?").run(A); NOW += 7 * 864e5; q = await call(A, "dga_home"); ok(q.res.chest && q.res.chest.lg === 3 && q.res.r === 1000 && q.res.left === 7, "новая неделя: рейтинг 1000, ждёт сундук Платины", q);
sp0 = st(A).spins; const two = await Promise.all([call(A, "dga_chest"), call(A, "dga_chest")]); ok(two.filter(x => x.ok).length === 1 && st(A).spins === sp0 + G.DGA_LG[3].sp, "сундук выдан ровно один раз", two);
q = await call(other, "dga_home"); ok(!q.res.chest, "меньше " + G.DGA.need + " боёв: сундука нет");

/* баланс на настоящих правилах */
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)], sim = (q, f, iq) => { let w = 0; const N = 6000; for (let i = 0; i < N; i++) { const F = { pa: 1000, pb: 1000 * q, ea: null, eb: null, ha: 100, hb: 100, sa: 0, sb: 0, la: null, lb: null, n: 0, ch: pick(["rush", "trick", "guard"]), iq }; let x; do { const m = f(F); x = G.dgfRound(F, m, G.dgfAI(F)); } while (!x.end); if (x.end > 0) w++; if (F.n > 14) throw 1; } return w / N * 100; };
const any = F => pick(G.dgfLegal(F.la, F.sa)), smart = F => move({ me: { last: F.la, sp: F.sa }, op: { last: F.lb } });
const e0 = sim(1, any, .15), e1 = sim(1, smart, .15), h0 = sim(1.3, any, .3), h1 = sim(1.3, smart, .3), l0 = sim(.8, any, .05);
ok(e0 > 36 && e0 < 52, "равный, ходы наугад: " + e0.toFixed(0) + "% побед"); ok(e1 > 58 && e1 < 82, "равный, думает: " + e1.toFixed(0) + "%"); ok(h1 > 28 && h1 < 55 && h0 < h1 - 12, "сильнее на 30%: " + h0.toFixed(0) + "% наугад, " + h1.toFixed(0) + "% думает"); ok(l0 > 55, "слабее: " + l0.toFixed(0) + "% наугад");
console.log(bad ? "❌ АРЕНА ДРАКОНОВ: ошибок " + bad : "✅ АРЕНА ДРАКОНОВ РАБОТАЕТ: бой по ходам, лиги, сундук недели, серия, реванш, баланс");
process.exit(bad ? 1 : 0);
