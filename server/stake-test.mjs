// Регрессионный тест боёв на карточку: при отсутствии живого соперника доступен бот-карточка.
// Запуск: python tools/build_worker.py && node server/stake-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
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

const uid = 71001;
await call(uid, "sync");
db.prepare("UPDATE users SET state=json_set(COALESCE(state,'{}'),'$.spins',5) WHERE id=?").run(uid);
const opened = await call(uid, "open");
const card = opened.res?.card;
ok(!!card, "создана своя карта для проверки");

/* 08.12: бот подбирается по сумме характеристик ±50 — победа не гарантирована, крутим бои, пока не выиграем */
const sum = c => (c?.stats || []).reduce((a, x) => a + x, 0);
async function winVsBot(label) {
  let sawBot = false, near = true, won = null;
  for (let i = 0; i < 60 && !won; i++) {
    db.prepare("UPDATE users SET state=json_set(COALESCE(state,'{}'),'$.spins',50) WHERE id=?").run(uid);
    const o = await call(uid, "open"); const c = o.res?.card; if (!c) continue;
    const before = db.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=?").get(uid).n;
    const d = await call(uid, "duel", { id: c.id, stat: 0, mode: 1 });
    if (!d.ok) { ok(false, label + ": бой запускается", d.err); return }
    if (!d.res.real && d.res.opp?.h != null) sawBot = true;
    if (Math.abs(sum(d.res.opp) - sum(d.res.me)) > 55) near = false;
    if (d.res.w > d.res.l) won = { d, before };
  }
  ok(sawBot, label + ": без живого соперника бой идёт с ботом");
  ok(near, label + ": бот подобран по сумме характеристик ±50");
  ok(!!won && !!won.d.res.gotCard && db.prepare("SELECT owner FROM cards WHERE id=?").get(won.d.res.gotCard.id)?.owner === uid &&
    db.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=?").get(uid).n === won.before + 1, label + ": победа над ботом выдаёт его карточку", won && won.d.res);
}
if (card) {
  await winVsBot("ставки выключены");
  ok((db.prepare("SELECT stake FROM users WHERE id=?").get(uid)?.stake || 0) === 0,
    "фарм с ботом доступен без включения ставок для реальных игроков");
  await call(uid, "stake_set", { on: 1 });
  /* 15.12: со ставками — только живые игроки: без соперника бой не начинается, бота нет, а карта встаёт в ожидание */
  {const o = await call(uid, "open"); const c = o.res?.card || db.prepare("SELECT id FROM cards WHERE owner=? LIMIT 1").get(uid);
   const d = await call(uid, "duel", { id: c.id, stat: 0, mode: 1 });
   ok(!d.ok && /Ждут боя/.test(d.err), "ставки включены, живых соперников нет: бота нет, пишет, сколько ждут", d.err);
   ok(db.prepare("SELECT stk_u FROM cards WHERE id=?").get(c.id)?.stk_u === uid, "карта встала в ожидание боя на карту")}
}

if (process.exitCode) console.log("\n❌ ПРОВЕРКА БОЯ НА КАРТОЧКУ НЕ ПРОЙДЕНА");
else console.log("\n✅ БОЙ НА КАРТОЧКУ С БОТОМ РАБОТАЕТ");
