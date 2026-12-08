// Бои на карточку между игроками (правила 08.12): подбор ±50 по сумме характеристик, одна выбранная карта, раунды,
// реванш 24 ч своей картой ±50 (до 3 попыток), блокировка выигранной карты на 24 ч.
// Запуск: python tools/build_worker.py && node server/stake-pvp-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const realNow = Date.now; let SHIFT = 0; Date.now = () => realNow() + SHIFT;
const worker = (await import("data:text/javascript;base64," +
  Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));

class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...args) { return new Stmt(this.sql, args.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; }
  async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() {
    const r = db.prepare(this.sql).run(...this.args);
    return { results: [], meta: { changes: Number(r.changes) } };
  }
}
const DB = {
  prepare: sql => new Stmt(sql),
  async batch(list) {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        if (/^\s*(select|with)/i.test(s.sql))
          return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } };
        const r = db.prepare(s.sql).run(...s.args);
        return { results: [], meta: { changes: Number(r.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  },
};
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)")
  .run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));

const call = async (uid, action, p = {}) => {
  const res = await worker.fetch(new Request("https://x/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) },
    body: JSON.stringify({ a: action, p }),
  }), env);
  return res.json();
};

const ok = (condition, message, extra) => {
  console.log((condition ? "✓ " : "✗ ") + message + (condition || extra == null ? "" : " → " + JSON.stringify(extra)));
  if (!condition) process.exitCode = 1;
};


const A = 81001, B = 81002, C = 81003;
const card = id => db.prepare("SELECT * FROM cards WHERE id=?").get(id);
const mine = uid => db.prepare("SELECT id FROM cards WHERE owner=? AND part=0 AND f<>5 ORDER BY id").all(uid).map(r => r.id);
const SNAP = {}; const keep = () => { for (const r of db.prepare("SELECT * FROM cards").all()) if (!SNAP[r.id]) SNAP[r.id] = r };
const revive = id => { if (!card(id) && SNAP[id]) { const r = SNAP[id], k = Object.keys(r); db.prepare("INSERT INTO cards(" + k.join(",") + ") VALUES(" + k.map(() => "?").join(",") + ")").run(...k.map(q => r[q])) } };
const setS = (id, x, owner) => revive(id) || db.prepare("UPDATE cards SET stats=?,xp=0,stars=0,wins=0,away=0,dest=NULL,list_price=NULL" + (owner ? ",owner=" + owner : "") + " WHERE id=?").run(JSON.stringify([x, x, x, x, x]), id);
const pick = (uid, id) => db.prepare("UPDATE cards SET stk_t=0,stk_u=0 WHERE owner=?").run(uid) && db.prepare("UPDATE cards SET stk_t=?,stk_u=? WHERE id=?").run(Date.now(), uid, id);
for (const u of [A, B, C]) { await call(u, "sync"); db.prepare("UPDATE users SET state=json_set(COALESCE(state,'{}'),'$.spins',40) WHERE id=?").run(u); for (let i = 0; i < 6; i++) await call(u, "open"); await call(u, "stake_set", { on: 1 }) }
const [a1, a2, a3] = mine(A), [x, y, z] = mine(B), [c1] = mine(C); keep();
ok(a1 && a3 && x && z && c1, "у игроков есть карты");

/* 1. одна выбранная карта, подбор по сумме ±50 */
setS(x, 100); setS(y, 104); setS(z, 60); setS(c1, 300); pick(B, x);
setS(a1, 109);
let hitX = 0, hitOther = 0, distinct = true, real = 0;
for (let i = 0; i < 10; i++) {
  setS(x, 100, B); setS(a1, 109, A); pick(B, x); db.prepare("UPDATE cards SET stk_t=0,stk_u=0 WHERE owner=?").run(A);
  const d = await call(A, "duel", { id: a1, stat: i % 5, mode: 1 });
  if (!d.ok) { ok(false, "бой запускается", d.err); break }
  if (new Set(d.res.picks).size !== 3 || d.res.picks[0] !== i % 5) distinct = false;
  if (d.res.real) { real++; if (d.res.opp.id === x) hitX++; else hitOther++ }
}
ok(real === 10 && hitX === 10 && hitOther === 0, "соперник — только выбранная карта B (сумма ±50), другие карты B не трогают", { real, hitX, hitOther });
ok(distinct, "раунды: первая характеристика моя, три разные, без повторов");
setS(x, 100, B); pick(B, x); setS(a1, 112, A);   // 560 против 500 — разница 60 > 50
let far = 0; for (let i = 0; i < 6; i++) { setS(a1, 112, A); const d = await call(A, "duel", { id: a1, stat: 0, mode: 1 }); if (d.ok && d.res.real) far++; if (!card(a1) || card(a1).owner !== A) { setS(a1, 112, A) } }
ok(far === 0, "сумма отличается больше чем на 50 — живой соперник не подбирается", far);

/* 2. бой выбирает карту: B дерётся z — теперь z его единственная карта в боях, x выходит из пула */
setS(z, 100, B); setS(x, 100, B); pick(B, x);
await call(B, "duel", { id: z, stat: 0, mode: 1 });
ok(card(x).stk_u === 0, "после боя другой картой прежняя карта выходит из боёв на карточку");
const zc = card(z); ok(!zc || zc.owner !== B || zc.stk_u === B, "карта, которой дрался, стала выбранной");
const sB = await call(B, "sync"); ok(!zc || zc.owner !== B || (sB.S.stakeCards || []).some(q => q.id === z), "игра показывает выбранную карту");

/* 3. победа: карта переходит и блокируется на 24 ч */
setS(x, 100, B); pick(B, x); setS(a1, 109, A); db.prepare("DELETE FROM fights").run();
let win = null; for (let i = 0; i < 5 && !win; i++) { setS(x, 100, B); pick(B, x); setS(a1, 109, A); const d = await call(A, "duel", { id: a1, stat: 0, mode: 1 }); if (d.ok && d.res.real && d.res.gotCard) win = d; }
ok(!!win, "сильнее по всем характеристикам — забрал карту B", win && win.res);
const X = card(x); ok(X.owner === A && X.dest === "won" && X.away > Date.now() + 23 * 36e5 && X.stk_u === 0, "выигранная карта у A, заблокирована на 24 ч, не в боях", X);
let r = await call(A, "sellmany", { ids: [x] }); ok(!r.ok && /реванш/.test(r.err), "нельзя продать системе", r.err);
r = await call(A, "list", { id: x, price: 100 }); ok(!r.ok || card(x).list_price == null, "нельзя выставить на рынок", r.err);
r = await call(A, "exp_start", { id: x, dest: 0 }); ok(!r.ok, "нельзя отправить в поход", r.err);
db.prepare("UPDATE users SET created=? WHERE id IN (?,?,?)").run(Date.now() - 30 * 864e5, A, B, C);
r = await call(A, "tr_gift", { id: x, uid: C }); ok(!r.ok && card(x).owner === A, "нельзя подарить карту игроку", r.err);
r = await call(A, "tr_offer", { ac: x, bc: c1, uid: C, id: x }); ok(!r.ok && card(x).owner === A, "нельзя предложить в обмен", r.err);
r = await call(A, "duel", { id: x, stat: 0, mode: 0 }); ok(!r.ok, "нельзя использовать в других боях", r.err);
ok(!(await call(C, "duel", { id: c1, stat: 0, mode: 1 })).res?.opp || card(x).owner === A, "заблокированную карту не вызывают");

/* 4. реванш B: только своей картой ±50, до 3 попыток, проигрыш ничего не стоит */
const f = db.prepare("SELECT id FROM fights WHERE def=? AND took=1 ORDER BY id DESC").get(B);
let st = await call(B, "sync"); const ff = st.S.fights.find(q => q.id === f.id);
ok(ff && ff.lost && ff.rvLeft === 3 && ff.rvSum === 500 && ff.rvUntil > Date.now(), "в списке «Нападения и реванш»: сумма цели 500, 3 попытки", ff);
setS(y, 112, B); r = await call(B, "duel", { id: y, stat: 0, mode: 0, recovery: f.id });
ok(!r.ok && /от 450 до 550/.test(r.err), "карта с суммой не в ±50 для реванша не подходит", r.err);
setS(y, 91, B); r = await call(B, "duel", { id: y, stat: 0, mode: 0, recovery: f.id });
ok(r.ok && r.res.w < r.res.l && card(y).owner === B && card(x).owner === A, "проиграл реванш — свою карту не потерял, цель у соперника", r.err || r.res);
st = await call(B, "sync"); ok(st.S.fights.find(q => q.id === f.id).rvLeft === 2, "попыток осталось 2");
setS(y, 109, B); r = await call(B, "duel", { id: y, stat: 0, mode: 0, recovery: f.id });
ok(r.ok && r.res.gotCard && card(x).owner === B && !card(x).away && card(x).dest == null, "выиграл реванш — карта вернулась без блокировки", card(x));
r = await call(B, "duel", { id: y, stat: 0, mode: 0, recovery: f.id }); ok(!r.ok, "второй раз по тому же бою реванша нет", r.err);

/* 5. нападающий проиграл: его карта уходит защитнику (заблокирована), у нападающего есть реванш */
db.prepare("DELETE FROM fights").run(); setS(x, 109, B); pick(B, x);
let lose = null; for (let i = 0; i < 5 && !lose; i++) { setS(a2, 100, A); setS(x, 109, B); pick(B, x); const d = await call(A, "duel", { id: a2, stat: 0, mode: 1 }); if (d.ok && d.res.real && d.res.lostCard) lose = d }
ok(!!lose && card(a2).owner === B && card(a2).dest === "won", "нападающий проиграл — его карта у защитника и заблокирована", card(a2));
st = await call(A, "sync"); const fa = st.S.fights.find(q => q.att === A && q.lost);
ok(fa && fa.rvLeft === 3 && fa.rvSum === 500, "у нападающего тоже есть реванш", fa);
for (let i = 0; i < 3; i++) { setS(a3, 91, A); await call(A, "duel", { id: a3, stat: 0, mode: 0, recovery: fa.id }) }
setS(a3, 109, A); r = await call(A, "duel", { id: a3, stat: 0, mode: 0, recovery: fa.id });
ok(!r.ok && /Попытки/.test(r.err), "после 3 неудачных попыток реванш закрыт", r.err);

/* 6. через 24 ч: реванша нет, блокировка снимается */
db.prepare("DELETE FROM kv WHERE k LIKE 'fight:rv%'").run();
SHIFT = 24 * 36e5 + 60e3; r = await call(A, "duel", { id: a3, stat: 0, mode: 0, recovery: fa.id });
ok(!r.ok && /24 час/.test(r.err), "через 24 часа реванш недоступен", r.err);
await worker.tick(env); ok(card(a2).away === 0 && card(a2).dest == null, "через 24 часа блокировка выигранной карты снята", card(a2));

/* 7. выключил ставки — выбранная карта выходит из боёв */
SHIFT = 0; setS(x, 100, B); pick(B, x); await call(B, "stake_set", { on: 0 });
ok(card(x).stk_u === 0, "выключил ставки — карта вышла из боёв на карточку");
setS(a1, 109, A); r = await call(A, "duel", { id: a1, stat: 0, mode: 1 }); ok(r.ok && !r.res.real, "соперника без ставок не вызывают");

if (process.exitCode) console.log("\n❌ ПРОВЕРКА БОЁВ НА КАРТОЧКУ МЕЖДУ ИГРОКАМИ НЕ ПРОЙДЕНА");
else console.log("\n✅ БОИ НА КАРТОЧКУ МЕЖДУ ИГРОКАМИ РАБОТАЮТ");
