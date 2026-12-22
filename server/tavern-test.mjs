// Тест таверны: ставки на золото, новые игры, скачки, ракетка, джекпот, кешбэк, честность шансов.
// Запуск: python3 tools/build_worker.py && node server/tavern-test.mjs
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
const gold = u => Math.floor(db.prepare("SELECT cash FROM users WHERE id=?").get(u).cash), setGold = (u, n) => db.prepare("UPDATE users SET cash=? WHERE id=?").run(n, u);
/* управляемый случай: очередь значений Math.random */
const rnd = Math.random; let Q = []; Math.random = () => Q.length ? Q.shift() : rnd();
const A = 73001, B = 73002, C = 73003;
for (const u of [A, B, C]) await call(u, "sync");


let r, c0, g0;
/* ---- ставки ---- */
setGold(A, 100000);
for (const [a, p] of [["cas_rk_bet", { bet: 1000 }], ["cas_hr_bet", { bet: 1000 }], ["cas_cbset", { d: "x", runes: 1e6 }], ["map_grant", { runes: 1e6 }]]) { r = await call(A, a, p); ok(!r.ok, "служебное " + a + " игроку недоступно", r); }
for (const a of ["cas_slot", "cas_s5", "cas_hl_go", "cas_bj_go"]) for (const b of [0, 999, -5000, 100001, "abc", null, 1e9, "1e999"]) { r = await call(A, a, { bet: b }); if (r.ok) ok(false, a + ": ставка " + b + " не должна проходить", r); }
ok(gold(A) === 100000, "неверные ставки не проходят, золото цело");
c0 = gold(A); r = await call(A, "cas_slot", { bet: 1357 }); ok(r.ok && gold(A) === c0 - 1357 + r.res.win, "любая ставка: 1 357", r);
setGold(A, 5000); r = await call(A, "cas_slot", { bet: 5001 }); ok(!r.ok && /Не хватает/.test(r.err), "больше, чем есть, поставить нельзя"); setGold(A, 50000);

/* ---- ставка без верхнего предела ---- */
setGold(A, 6e9); for (const [a, p] of [["cas_slot", {}], ["cas_s5", {}]]) { c0 = gold(A); const bet = 25e8; r = await call(A, a, { bet, ...p }); ok(r.ok && gold(A) === c0 - bet + r.res.win && db.prepare("SELECT bet,win FROM cas_log ORDER BY id DESC LIMIT 1").get().bet === bet, a + ": ставка 2 500 000 000 списана и записана в журнал точно", r); setGold(A, 6e9); }
{ const j = JSON.parse(db.prepare("SELECT v FROM kv WHERE k='jp'").get().v).v; await call(A, "cas_bj_go", { bet: 3e9 }); if (st(A).cas.bj) await call(A, "cas_bj_stand"); const j2 = JSON.parse(db.prepare("SELECT v FROM kv WHERE k='jp'").get().v).v; ok(j2 - j === 500, "с огромной ставки в джекпот идёт не больше 500", [j, j2]); }
r = await call(A, "cas_tw_go", { bet: 1e9, n: 2 }); Q = [.9, 0]; await call(A, "cas_tw", { i: 0 }); Q = []; c0 = gold(A); r = await call(A, "cas_tw_take"); ok(r.ok && r.res.win === 192e7 && gold(A) === c0 + 192e7, "выплата 1 920 000 000 без потерь", r);
setGold(A, 9e12); r = await call(A, "cas_slot", { bet: 2e11 }); ok(!r.ok && gold(A) === 9e12, "защита от сломанных чисел");

/* ---- 5 барабанов ---- */
{ const W = [5, 5, 7, 10, 12, 15, 17, 18, 5], T = 94, at = k => (W.slice(0, k).reduce((a, b) => a + b, 0) + .5) / T, roll = L => L.map(at);
  setGold(A, 1e6); Q = roll([7, 2, 5, 4, 2, 6, 3, 0, 4, 6, 2, 7, 5, 3, 3]); r = await call(A, "cas_s5", { bet: 10000 }); Q = [];
  ok(r.res.l.length === 1 && r.res.l[0].join() === "0,2,4,90" && r.res.win === 90000 && gold(A) === 1e6 - 10000 + 90000, "корона, корона, дракон, корона на средней линии: 4 подряд, 90 000", r.res);
  Q = roll([7, 2, 5, 4, 3, 6, 2, 2, 2, 2, 2, 2, 2, 2, 2]); r = await call(A, "cas_s5", { bet: 1000 }); Q = []; ok(!r.res.l.some(x => x[1] === 2 && x[0] === 0) && r.res.l.every(x => x[2] >= 3), "линия считается только от левого края", r.res);
  setGold(A, 1e6); Q = [...roll([8, 7, 6, 5, 8, 4, 3, 2, 8, 7, 6, 5, 4, 3, 2]), ...roll(Array(15).fill(0))]; r = await call(A, "cas_s5", { bet: 1000 }); Q = []; ok(r.res.c === 3 && r.res.f.length === 5 && r.res.f[0].w === 1000 * 1500 * 10 * 2 / 10 && r.res.win === r.res.bw + r.res.f.reduce((a, x) => a + x.w, 0) && gold(A) === 999000 + r.res.win, "3 сундука: 5 бесплатных прокруток, выигрыш ×2, всё начислено", [r.res.c, r.res.win]); }
setGold(A, 50000);

/* ---- 21 ---- */
const card = (rank, suit) => (rank * 4 + suit + .5) / 52;
Q = [card(12, 0), card(9, 1), card(5, 0)]; r = await call(A, "cas_bj_go", { bet: 1000 }); Q = []; ok(r.ok && r.res.ps === 16 && r.res.d.length === 1 && !r.res.end && gold(A) === 49000, "21: король и 6 = 16, вторая карта трактирщика не показана", r);
ok(st(A).cas.bj.d.length === 1, "в данных игрока закрытой карты нет");
r = await call(A, "cas_bj_go", { bet: 1000 }); ok(!r.ok && gold(A) === 49000, "вторую раздачу начать нельзя");
Q = [card(2, 0)]; r = await call(A, "cas_bj_hit"); ok(r.res.ps === 19 && !r.res.end, "взял 3 → 19");
Q = [card(7, 0)]; r = await call(A, "cas_bj_stand"); Q = []; ok(r.res.end && r.res.res === "win" && r.res.ds === 18 && r.res.win === 2000 && gold(A) === 51000, "у трактирщика 18 → победа ×2", r);
Q = [card(0, 0), card(9, 0), card(12, 0), card(4, 0)]; r = await call(A, "cas_bj_go", { bet: 1000 }); Q = []; ok(r.res.res === "nat" && r.res.win === 2500 && gold(A) === 52500, "сразу 21 → ×2,5", r);
Q = [card(0, 0), card(9, 0), card(12, 0), card(0, 1)]; r = await call(A, "cas_bj_go", { bet: 1000 }); Q = []; ok(r.res.res === "push" && r.res.win === 1000 && gold(A) === 52500, "у обоих сразу 21 → ставка назад", r);
Q = [card(12, 0), card(9, 0), card(11, 0)]; await call(A, "cas_bj_go", { bet: 1000 }); Q = [card(10, 0)]; r = await call(A, "cas_bj_hit"); Q = []; ok(r.res.res === "bust" && r.res.win === 0 && gold(A) === 51500, "перебор → ставка сгорела", r);
Q = [card(12, 0), card(12, 1), card(12, 2)]; await call(A, "cas_bj_go", { bet: 1000 }); Q = [card(0, 3)]; r = await call(A, "cas_bj_stand"); Q = []; ok(r.res.res === "lose" && gold(A) === 50500, "у трактирщика сразу 21 бьёт обычные 20", r);
r = await call(A, "cas_bj_hit"); ok(!r.ok, "без раздачи карту не взять"); r = await call(A, "cas_bj_stand"); ok(!r.ok, "и закончить нечего");

/* ---- башня ---- */
r = await call(A, "cas_tw_go", { bet: 1000, n: 5 }); ok(!r.ok && gold(A) === 50500, "башня: чужая сложность не принимается, золото цело");
r = await call(A, "cas_tw_go", { bet: 1000, n: 2 }); ok(r.ok && gold(A) === 49500, "башня началась"); r = await call(A, "cas_tw_take"); ok(!r.ok, "забрать до первого этажа нельзя"); r = await call(A, "cas_tw", { i: 2 }); ok(!r.ok, "третьей двери нет");
Q = [.9, 0]; r = await call(A, "cas_tw", { i: 0 }); Q = []; ok(r.res.m === 1.92 && r.res.t[0][1] === 1, "этаж 1 ×1,92, дракон был за другой дверью", r); r = await call(A, "cas_tw_take"); ok(r.res.win === 1920 && gold(A) === 51420, "забрал 1 920", r);
await call(A, "cas_tw_go", { bet: 1000, n: 4 }); for (let i = 0; i < 8; i++) { Q = [.9, 0]; r = await call(A, "cas_tw", { i: 1 }); } Q = []; ok(r.res.top && r.res.win === Math.floor(1000 * r.res.m) && !st(A).cas.tw, "8 этажей — вершина, выплата сама ×" + r.res.m, r);
await call(A, "cas_tw_go", { bet: 1000, n: 3 }); Q = [.1]; r = await call(A, "cas_tw", { i: 1 }); Q = []; ok(r.res.boom && r.res.lost === 1000 && !st(A).cas.tw, "дракон → ставка сгорела");

/* ---- сапёр ---- */
r = await call(A, "cas_mn_go", { bet: 5000, n: 3 }); ok(r.ok && !st(A).cas.mn.m && !r.res.mn.m, "сапёр: расположение мин никуда не отправляется", r);
Q = [.99]; r = await call(A, "cas_mn", { i: 7 }); Q = []; ok(r.res.m === 1.09, "открыл клетку ×1,09", r); r = await call(A, "cas_mn", { i: 7 }); ok(!r.ok, "ту же клетку дважды нельзя"); r = await call(A, "cas_mn_take"); ok(r.res.win === 5450 && r.res.mines.length === 3 && !r.res.mines.includes(7), "забрал, мины показаны", r);
await call(A, "cas_mn_go", { bet: 1000, n: 10 }); Q = [0]; r = await call(A, "cas_mn", { i: 3 }); Q = []; ok(r.res.boom && r.res.mines.length === 10 && r.res.mines[0] === 3 && new Set(r.res.mines).size === 10, "мина: показаны все 10");
edit(A, s => { s.cas.mn = { b: 2000, n: 1, m: [4], o: [5] }; }); c0 = gold(A); r = await call(A, "cas_mn", { i: 6 }); ok(r.ok && !JSON.stringify(r.S.cas).includes('"m":[4]'), "игра, начатая до обновления, доигрывается", r); if (r.res.m) await call(A, "cas_mn_take");

/* ---- больше-меньше ---- */
Q = [6 / 13 + .01]; await call(A, "cas_hl_go", { bet: 1000 }); Q = [.99]; r = await call(A, "cas_hl", { dir: "up" }); Q = []; ok(r.res.win && Math.abs(r.res.hl.m - .92 * 13 / 6) < .01, "больше-меньше ×" + (r.res.hl || {}).m, r); r = await call(A, "cas_hl_take"); ok(r.ok && r.res.win > 1900 && r.res.m > 1.9, "забрал");
setGold(A, 20000); r = await call(A, "cas_case"); ok(r.ok && gold(A) === 10000 + r.res.r, "сундук удачи", r);

/* ---- джекпот ---- */
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('jp',?)").run(JSON.stringify({ v: 777000 })); setGold(B, 50000);
Q = [.0001]; r = await call(B, "cas_slot", { bet: 1000 }); Q = []; ok(r.res.m === 50 && r.res.jp === 777010 && gold(B) === 49000 + 50000 + 777010, "💎💎💎 — весь банк", r.res);
await Promise.all([1, 2, 3, 4].map(() => call(B, "cas_slot", { bet: 1000 }))); r = await call(B, "cas_info"); ok(r.res.jp >= 100040, "4 ставки подряд — все проценты в банке: " + r.res.jp);

/* ---- скачки ---- */
r = await call(B, "hr_state"); ok(r.ok && r.res.ph === "bet" && r.res.win === null && r.res.horses.length === 4 && !/"win":[0-3]/.test(JSON.stringify(r.res)), "скачки: ставки открыты, победитель нигде не подсказан", r.res);
const win = db.prepare("SELECT win FROM hr_round ORDER BY id DESC").get().win, id = r.res.id, m = r.res.horses[win].m; setGold(B, 100000); setGold(C, 5000);
r = await call(B, "hr_bet", { h: 9, bet: 1000 }); ok(!r.ok, "пятой лошади нет"); r = await call(B, "hr_bet", { h: win, bet: 1000, id: id - 1 }); ok(!r.ok, "ставка на прошлый заезд не проходит"); r = await call(B, "hr_bet", { h: win, bet: 100001 }); ok(!r.ok && gold(B) === 100000, "слишком большая ставка не проходит");
r = await call(B, "hr_bet", { h: win, bet: 3333, id }); ok(r.ok && gold(B) === 96667 && r.res.my.h === win, "ставка 3 333 принята", r); r = await call(B, "hr_bet", { h: win, bet: 3333, id }); ok(!r.ok && gold(B) === 96667, "вторая ставка в заезде не проходит");
await call(C, "hr_bet", { h: (win + 1) % 4, bet: 2000, id });
NOW += 26e3; r = await call(B, "hr_bet", { h: 0, bet: 1000 }); ok(!r.ok, "после старта ставить нельзя"); r = await call(B, "hr_state"); ok(r.res.ph === "run" && r.res.win === win && r.res.my.win === null, "заезд идёт");
NOW += 12e3; await Promise.all([call(B, "hr_state"), call(C, "hr_state"), worker.tick(env), call(B, "hr_state")]); r = await call(B, "hr_state"); ok(r.res.ph === "res" && r.res.my.win === Math.floor(3333 * m) && gold(B) === 96667 + Math.floor(3333 * m), "победа ×" + m + " выплачена ровно один раз", r.res); ok(gold(C) === 3000, "проигравший ничего не получил");
NOW += 6e3; r = await call(B, "hr_state"); ok(r.res.id === id + 1 && r.res.ph === "bet" && r.res.hist[0].h === win, "новый заезд, прошлый в истории");
{ const w2 = db.prepare("SELECT win FROM hr_round ORDER BY id DESC").get().win; await call(B, "hr_bet", { h: w2, bet: 1000, id: id + 1 }); c0 = gold(B); NOW += 60e3; await worker.tick(env); await new Promise(z => setTimeout(z, 60)); ok(gold(B) >= c0 + 2400, "игрок закрыл игру — выигрыш всё равно пришёл"); }

/* ---- ракетка ---- */
await call(B, "roc_state"); c0 = gold(B); r = await call(B, "roc_bet", { bet: 7777, auto: 1.1 }); ok(r.ok && gold(B) === c0 - 7777, "ракетка: ставка 7 777", r); db.prepare("UPDATE roc_round SET cr=3,ct=fs+20000").run(); NOW += 13e3; await worker.tick(env); await new Promise(z => setTimeout(z, 60)); ok(gold(B) === c0 - 7777 + Math.floor(7777 * 1.1), "автовывод ×1,1 дошёл, хотя игру закрыли", [gold(B), c0]);

/* ---- кешбэк и лента ---- */
db.prepare("DELETE FROM cas_log WHERE uid=?").run(C); db.prepare("INSERT INTO cas_log(uid,g,bet,win,at) VALUES(?,'slot',100000,20000,?)").run(C, NOW - 864e5);
r = await call(C, "cas_info"); ok(r.res.cb.amt === 8000, "кешбэк 10% вчерашнего минуса", r.res); g0 = gold(C); r = await call(C, "cas_cb"); ok(r.ok && gold(C) === g0 + 8000, "кешбэк получен"); r = await call(C, "cas_cb"); ok(!r.ok, "второй раз нельзя");
r = await call(B, "cas_feed"); ok(r.ok && r.res.some(x => x.win >= 50000), "лента крупных выигрышей");

/* ---- честность: возврат каждой игры по настоящим правилам ---- */
Math.random = rnd; const tmp = path.join(os.tmpdir(), "tv-rules.cjs"); writeFileSync(tmp, readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nmodule.exports.runAction=runAction;Object.assign(module.exports,{S5,s5Line});"); const R = createRequire(import.meta.url)(tmp);
const N = 60000, ctx = { now: NOW, noRare: 1, grant: true }, S = { cash: 1e12, day: {}, spins: 0 }, act = (a, p) => { S.cash = 1e12; return R.runAction(a, S, [], ctx, p).res; };
const rtp = (n, f, lo, hi) => { let i = 0, o = 0; for (let k = 0; k < N; k++) { const [x, y] = f(); i += x; o += y; } const q = o / i * 100; ok(q > lo && q < hi, "возврат " + n + ": " + q.toFixed(1) + "%"); };
rtp("слотов (без джекпота)", () => [1000, act("cas_slot", { bet: 1000 }).win], 85, 95);
{ let hit = 0, bon = 0; rtp("«Сокровищ дракона»", () => { const x = act("cas_s5", { bet: 1000 }); if (x.win) hit++; if (x.f.length) bon++; return [1000, x.win]; }, 84, 102); ok(hit / N > .28 && hit / N < .5 && N / bon > 20 && N / bon < 28, "выигрышных прокруток " + (hit / N * 100).toFixed(1) + "%, бонус раз в " + (N / bon).toFixed(1));
  /* точный возврат: перебор всех 9^5 линий */
  const p = R.S5.w.map(x => x / 94), P3 = p[8]; let e = 0; for (let c = 0; c < 59049; c++) { let x = c, q = 1; const L = []; for (let i = 0; i < 5; i++) { L.push(x % 9); q *= p[x % 9]; x = Math.floor(x / 9); } const b = R.s5Line(L); if (b) e += q * b[2]; }
  let C = 1, f = 0; for (let k = 0; k <= 15; k++) { if (k) C = C * (16 - k) / k; f += C * P3 ** k * (1 - P3) ** (15 - k) * R.S5.free(k); } const ex = e * (1 + 2 * f) * 100; ok(ex > 92.5 && ex < 93.8, "точный возврат «Сокровищ дракона» " + ex.toFixed(2) + "%"); }
for (const n of [1, 3, 10]) rtp("Сапёра, мин " + n + ", 3 клетки", () => { act("cas_mn_go", { bet: 1000, n }); for (let i = 0; i < 3; i++) if (act("cas_mn", { i }).boom) return [1000, 0]; return [1000, act("cas_mn_take").win]; }, 92, 99.5);
for (const n of [4, 3, 2]) rtp("Башни, дверей " + n + ", 2 этажа", () => { act("cas_tw_go", { bet: 1000, n }); for (let i = 0; i < 2; i++) if (act("cas_tw", { i: 0 }).boom) return [1000, 0]; return [1000, act("cas_tw_take").win]; }, 92, 99.5);
rtp("Больше-меньше, 1 шаг", () => { const h = act("cas_hl_go", { bet: 1000 }).hl; return act("cas_hl", { dir: h.c <= 7 ? "up" : "down" }).win ? [1000, act("cas_hl_take").win] : [1000, 0]; }, 89, 95);
rtp("21 (хорошая игра)", () => { let x = act("cas_bj_go", { bet: 1000 }); while (!x.end) { const up = R.bjVal(x.d), t = x.ps, hard = x.p.reduce((a, c) => a + Math.min(10, Math.floor(c / 4) + 1), 0), soft = hard !== t; x = act((soft ? t < 18 : t < 12 || t < 17 && up >= 7 || t === 12 && up < 4) ? "cas_bj_hit" : "cas_bj_stand"); } return [1000, x.win]; }, 96, 99.6);
rtp("скачек", () => { const id = 1 + Math.floor(Math.random() * 1e5), H = R.hrCard(id), h = Math.floor(Math.random() * 4); let x = Math.random(), w = 3; for (let i = 0; i < 4; i++) { x -= H[i].p; if (x < 0) { w = i; break; } } return [1000, h === w ? 1000 * H[h].m : 0]; }, 92, 100);
rtp("ракетки с выводом ×2", () => [1000, R.rkCr() > 2 ? 2000 : 0], 88, 96);
{ const seen = [0, 0, 0, 0]; let dup = 0; for (let i = 1; i < 4000; i++) { const H = R.hrCard(i); seen[H.findIndex(h => h.p === .4)]++; if (new Set(H.map(h => h.n)).size !== 4) dup++; } ok(Math.min(...seen) > 850 && !dup, "фаворит бежит на разных дорожках, клички не повторяются", seen); }
console.log(bad ? "❌ ТАВЕРНА: ошибок " + bad : "✅ ТАВЕРНА РАБОТАЕТ: ставки, 5 барабанов, 21, скачки, башня, сапёр, ракетка, джекпот, кешбэк");
process.exit(bad ? 1 : 0);
