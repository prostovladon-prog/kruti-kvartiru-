// Серверные тесты ивента «Поколение Эпох» на встроенном SQLite.
// Запуск: python tools/build_worker.py && node server/event-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const {default:worker, epochRiftPostTick, preCheckout, GOLD_COMP, HEROES, BASE, rollHalf, RIFT, doAction, tkAct, ret11Tick, vaultTick, tk11Restore, TK11, dq11Post, tk11Posts, upd29Tick, hadesRaffleTick, fire30React, return30Tick, createUser, ref20Award, REF30, SMITH_DAY, SMITH_H, smithGift, smithTick, dayCardMake, SEAL, sealMarks, sealState, sealAnswer, sealPay, GATE_DAY, GATE_H, gateGiveChest, gateChoose, gateState, gateWinSql, FP_PRODUCTS, FP_START, FP_END, fpQuote, fpReserve, fpApply, fpLeft, ICE_HUNT, huntTick, huntMark, THIEF_H, THIEF_DAY, dcChance, FLASH_TOPUPS, flashTopupTick, payApply, WORLD_THIEF_H, WORLD_THIEF_DAY, worldThiefTick, dec13ArenaCardPosts, cardUpgradeCap, DIA, DIA_F, DIA_DEC5, DIA_P, isBase, makeDia, rollDia} = await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"), "utf8") + "\nexport {epochRiftPostTick, preCheckout, GOLD_COMP, HEROES, BASE, rollHalf, RIFT, doAction, tkAct, ret11Tick, vaultTick, tk11Restore, TK11, dq11Post, tk11Posts, upd29Tick, hadesRaffleTick, fire30React, return30Tick, createUser, ref20Award, REF30, SMITH_DAY, SMITH_H, smithGift, smithTick, dayCardMake, SEAL, sealMarks, sealState, sealAnswer, sealPay, GATE_DAY, GATE_H, gateGiveChest, gateChoose, gateState, gateWinSql, FP_PRODUCTS, FP_START, FP_END, fpQuote, fpReserve, fpApply, fpLeft, ICE_HUNT, huntTick, huntMark, THIEF_H, THIEF_DAY, dcChance, FLASH_TOPUPS, flashTopupTick, payApply, WORLD_THIEF_H, WORLD_THIEF_DAY, worldThiefTick, dec13ArenaCardPosts, cardUpgradeCap, DIA, DIA_F, DIA_DEC5, DIA_P, isBase, makeDia, rollDia};").toString("base64"));

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; }
  async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { return this._exec(); }
  _exec() {
    if (/^\s*(select|with)/i.test(this.sql)) return { results: db.prepare(this.sql).all(...this.args), meta: { changes: 0 } };
    const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } };
  }
}
const DB = {
  prepare: sql => new Stmt(sql),
  async batch(list) { db.exec("BEGIN"); try { const out = list.map(s => s._exec()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } }
};
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));

const call = async (uid, a, p = {}) => {
  const r = await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env);
  return r.json();
};

const ADMIN = 6724818967, PL = 1001;
const realNow = Date.now;
Date.now = () => Date.UTC(2026, 10, 24, 4, 59);
let fails = 0;
const ok = (cond, msg, extra) => { console.log((cond ? "✓ " : "✗ ") + msg + (cond || !extra ? "" : " → " + JSON.stringify(extra))); if (!cond) fails++; };
const sec = t => console.log("\n" + t);

await call(ADMIN, "sync");
await call(PL, "sync");

/* 1. Гейт по времени */
sec("1. Открытие в 08:00");
{
  const s = await call(PL, "ev_state");
  ok(s.ok && s.res && s.res.open === false, "до старта ивент закрыт", s.res && s.res.open);
  const c = await call(PL, "ev_contrib", { coins: 1000 });
  ok(!c.ok && /не открыт/i.test(c.err || ""), "вклад до старта запрещён", c.err);
  const clock = Date.now;
  Date.now = () => Date.UTC(2026, 10, 25, 5) + 1000;
  const marchLocked = await call(PL, "ev_hit", { n: 1, cards: [1] });
  Date.now = clock;
  ok(!marchLocked.ok && /стройк/i.test(marchLocked.err || ""),
    "Поход закрыт, пока игрок не завершил все сегменты Стройки", marchLocked.err);
  for (const [seg, points] of [1500, 2000, 2500, 2750].entries())
    db.prepare("INSERT OR REPLACE INTO ev_seg(season,key,seg,points,given,day) VALUES(?,?,?,?,0,0)")
      .run("epoch-2026-11-25", "u" + PL, seg, points);
  Date.now = () => Date.UTC(2026, 10, 25, 5) + 1000;
  const wrongOrder = await call(PL, "ev_hit", { n: 2, cards: [1] });
  Date.now = clock;
  ok(!wrongOrder.ok && /узел 1/i.test(wrongOrder.err || ""),
    "нельзя пропустить узел и сразу бить следующий", wrongOrder.err);
  const a = await call(ADMIN, "ev_state");
  ok(a.ok && a.res.admin === true && a.res.open === true, "админ видит тест-режим до старта", a.res && { open: a.res.open, admin: a.res.admin });
}

/* 2. Стройка: вклад и потолки */
sec("2. Стройка и лимиты");
db.prepare("UPDATE users SET cash=5000000, state=json_set(COALESCE(state,'{}'),'$.gsh.f',40,'$.gsh.w',40) WHERE id=?").run(ADMIN);
{
  const r1 = await call(ADMIN, "ev_contrib", { coins: 300000 });
  ok(r1.ok && r1.res.added === 300, "300 000 монет = 300 очков", r1.res);
  const r2 = await call(ADMIN, "ev_contrib", { shards: 30 });
  ok(r2.ok && r2.res.added === 750, "30 осколков = 750 очков", r2.res);
  const r3 = await call(ADMIN, "ev_contrib", { coins: 5000000 });
  ok(r3.ok && r3.res.added === 300, "монеты добирают остаток источника (300)", r3.res);
  const r4 = await call(ADMIN, "ev_contrib", { shards: 10 });
  ok(r4.ok && r4.res.added === 150, "осколки добивают до 1500", r4.res);
  const r5 = await call(ADMIN, "ev_contrib", { coins: 1000000 });
  ok(!r5.ok && /лимит/i.test(r5.err || ""), "сверх 1500 не принимает", r5.err);
}

/* 3. Поход */
sec("3. Поход: урон и защита");
await call(ADMIN, "ev_admin", { op: "reset" });
db.prepare("UPDATE users SET state=json_set(COALESCE(state,'{}'),'$.spins',20) WHERE id=?").run(ADMIN);
let cards = [];
for (let i = 0; i < 4; i++) { const o = await call(ADMIN, "open"); if (o.res && o.res.card) cards.push(o.res.card.id); }
{
  ok(cards.length >= 3, "админ открыл карточки для отряда", cards.length);
  const h1 = await call(ADMIN, "ev_hit", { n: 1, cards: cards.slice(0, 3) });
  ok(h1.ok && h1.res.dmg > 0, "удар по узлу наносит урон", h1.res);
  const h2 = await call(ADMIN, "ev_hit", { n: 1, cards: cards.slice(0, 3) });
  ok(h1.ok && (h2.ok ? h2.res.dmg <= h1.res.dmg : h2.err === "Лимит урона на сегодня исчерпан"), "повторный удар не больше первого или лимит уже исчерпан", h2.ok?h2.res:h2.err);
  const bad = await call(ADMIN, "ev_hit", { n: 1, cards: ["nope"] });
  ok(!bad.ok, "чужие/несуществующие карты отклонены", bad.err);
  const badNode = await call(ADMIN, "ev_hit", { n: 99, cards: cards.slice(0, 3) });
  ok(!badNode.ok, "несуществующий узел отклонён", badNode.err);
}

/* 4. Награды */
sec("4. Награды и идемпотентность");
{
  await call(ADMIN, "ev_admin", { op: "close", n: 3 });
  const c1 = await call(ADMIN, "ev_claim", { n: 3 });
  ok(c1.ok && c1.res.reward === "chest" && c1.res.cash > 0, "узел 3 выдаёт сундук", c1.res);
  const c2 = await call(ADMIN, "ev_claim", { n: 3 });
  ok(!c2.ok && /уже получена/i.test(c2.err || ""), "повторно награду не выдать", c2.err);
  const c3 = await call(ADMIN, "ev_claim", { n: 1 });
  ok(!c3.ok && /не закрыт|награды нет/i.test(c3.err || ""), "узел без награды отклонён", c3.err);
  await call(ADMIN, "ev_admin", { op: "close", n: 4 });
  const random = Math.random;
  let firstRandom = true;
  Math.random = () => { if (firstRandom) { firstRandom = false; return 0; } return random(); };
  const c4 = await call(ADMIN, "ev_claim", { n: 4 });
  Math.random = random;
  const c4st = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(ADMIN).state || "{}");
  ok(c4.ok && c4.res.chest === "general" && (c4st.prz || []).some(x => x.k === "general" && /^ev:/.test(x.pid)),
    "сундук узла 4 приходит закрытым в «Призы» — игрок открывает сам", c4.err || c4.res);
}

/* 5. Магазин */
sec("5. Магазин за ⭐");
db.prepare("UPDATE users SET star_bal=0 WHERE id=?").run(ADMIN);
{
  const poor = await call(ADMIN, "ev_shop", { item: "pass" });
  ok(!poor.ok && /звёзд/i.test(poor.err || ""), "без звёзд пасс не купить", poor.err);

  db.prepare("UPDATE users SET star_bal=12000 WHERE id=?").run(ADMIN);
  const p1 = await call(ADMIN, "ev_shop", { item: "pass" });
  ok(p1.ok && p1.res.stars === 599, "пасс куплен за 599", p1.res);
  const p2 = await call(ADMIN, "ev_shop", { item: "pass" });
  ok(!p2.ok && /уже куплен/i.test(p2.err || ""), "пасс дважды нельзя", p2.err);

  const st = await call(ADMIN, "ev_state");
  ok(st.res.me.cap === 1700, "пасс поднял лимит до 1700", st.res.me.cap);
  ok(p1.res.bonus === 200 && p1.res.points === undefined, "пасс даёт только +200 к дневному лимиту, без обхода лимитов очков", p1.res);

  const ch1 = await call(ADMIN, "ev_shop", { item: "chest" });
  ok(ch1.ok && ch1.res.points > 0, "сундук вклада даёт очки", ch1.res);
  const ch2 = await call(ADMIN, "ev_shop", { item: "chest" });
  ok(ch2.ok, "второй сундук в день можно", ch2.res);
  const ch3 = await call(ADMIN, "ev_shop", { item: "chest" });
  ok(!ch3.ok && /двух|лимит/i.test(ch3.err || ""), "третий сундук в день нельзя", ch3.err);
  const testDay = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  db.prepare("UPDATE ev_shop SET qty=0,day=? WHERE season=? AND uid=? AND item='chest'")
    .run(testDay, "epoch-2026-11-25", ADMIN);
  db.prepare("UPDATE ev_contrib SET used=1700,stars_used=0 WHERE season=? AND uid=? AND day=?")
    .run("epoch-2026-11-25", ADMIN, testDay);
  const personalCap = await call(ADMIN, "ev_shop", { item: "chest" });
  ok(!personalCap.ok && /личного вклада/i.test(personalCap.err || ""),
    "покупка сундука не обходит личный дневной лимит", personalCap.err);
  db.prepare("UPDATE ev_contrib SET used=0,stars_used=500 WHERE season=? AND uid=? AND day=?")
    .run("epoch-2026-11-25", ADMIN, testDay);
  const starCap = await call(ADMIN, "ev_shop", { item: "chest" });
  ok(!starCap.ok && /звёздн/i.test(starCap.err || ""),
    "покупка сундука не обходит дневной лимит очков за ⭐", starCap.err);

  const card1 = await call(ADMIN, "ev_shop", { item: "card" });
  ok(card1.ok, "карта серии куплена за 2500", card1.res);
  const card2 = await call(ADMIN, "ev_shop", { item: "card" });
  ok(!card2.ok && /уже куплено/i.test(card2.err || ""), "карта серии одна на аккаунт", card2.err);

  const nm1 = await call(ADMIN, "ev_shop", { item: "named" });
  ok(nm1.ok, "Именной Врат куплен за 5000", nm1.res);
  const namedState = await call(ADMIN, "ev_state");
  ok(namedState.res.namedGates.some(x => x.uid === ADMIN),
    "купленное имя Врат отображается в состоянии ивента", namedState.res.namedGates);
  const nm2 = await call(ADMIN, "ev_shop", { item: "named" });
  ok(!nm2.ok, "Именной Врат один раз", nm2.err);

  const cl = await call(ADMIN, "ev_shop", { item: "clanpass" });
  ok(!cl.ok && /клан/i.test(cl.err || ""), "без клана клановый пасс нельзя", cl.err);
}

/* 6. Кривой ввод */
sec("6. Защита от кривого ввода");
{
  const neg = await call(ADMIN, "ev_contrib", { coins: -100 });
  ok(!neg.ok, "отрицательный вклад отклонён", neg.err);
  const zero = await call(ADMIN, "ev_contrib", { coins: 0, shards: 0 });
  ok(!zero.ok, "пустой вклад отклонён", zero.err);
  const badItem = await call(ADMIN, "ev_shop", { item: "hack" });
  ok(!badItem.ok, "несуществующий товар отклонён", badItem.err);
}

/* 7. Клановый лимит, приглашение и награды за сегменты */
sec("7. Клан: динамический лимит, приглашение и награды сегментов");
{
  const clan = 777, donor = 8100, invitee = 8200, season = "epoch-2026-11-25";
  const day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  db.prepare("INSERT INTO clans(id,name,name_key,owner,h,created) VALUES(?,?,?,?,?,?)")
    .run(clan, "Тестовый клан", "event_test_clan", ADMIN, 1, Date.now());
  for (let uid = 8100; uid < 8128; uid++) await call(uid, "sync");
  await call(invitee, "sync");
  db.prepare("UPDATE users SET clan=?,seen=? WHERE id=?").run(clan, Date.now(), ADMIN);
  for (let uid = 8100; uid < 8128; uid++)
    db.prepare("UPDATE users SET clan=?,seen=? WHERE id=?").run(clan, Date.now(), uid);
  db.prepare("UPDATE users SET created=?,seen=? WHERE id=?")
    .run(Date.UTC(2026, 10, 25, 5) + 1000, Date.now(), invitee);

  const joined = await call(invitee, "clan_join", { id: clan, inviter: ADMIN });
  const friend = db.prepare("SELECT clan,ref FROM users WHERE id=?").get(invitee);
  ok(joined.ok && friend.clan === clan && friend.ref === ADMIN,
    "приглашённый вступает по id клана вне топа и сохраняется пригласивший", friend);
  db.prepare("UPDATE users SET star_bal=6000 WHERE id=?").run(ADMIN);
  const clanPass = await call(ADMIN, "ev_shop", { item: "clanpass" });
  const friendPass = await call(invitee, "ev_state");
  ok(clanPass.ok && friendPass.res.me.hasPass && friendPass.res.me.cap === 1700,
    "клановый пасс включает +200 лимита всем, не начисляя отдельные очки", friendPass.res && friendPass.res.me);

  db.prepare("DELETE FROM ev_contrib WHERE season=?").run(season);
  db.prepare("DELETE FROM ev_seg WHERE season=?").run(season);
  db.prepare("DELETE FROM ev_seg_contrib WHERE season=?").run(season);
  db.prepare("UPDATE users SET cash=5000000 WHERE id=?").run(ADMIN);
  db.prepare("INSERT INTO ev_seg(season,key,seg,points,given,day) VALUES(?,?,?,?,?,?)")
    .run(season, "c" + clan, 0, 17900, 17900, day);
  db.prepare("INSERT INTO ev_seg_contrib(season,key,seg,uid,points) VALUES(?,?,?,?,?)")
    .run(season, "c" + clan, 0, donor, 500);

  const finish = await call(ADMIN, "ev_contrib", { coins: 100000 });
  const clanState = await call(ADMIN, "ev_state");
  const roster = clanState.res.segmentMembers;
  ok(roster.length === clanState.res.clanMembers &&
    roster.some(member => member.points[0] === 500 && member.points[1] === 0) &&
    roster.some(member => member.points.every(points => points === 0)),
    "видны все текущие участники клана, их вклад по сегментам и нулевой вклад");
  ok(finish.ok && finish.res.added === 100 && clanState.res.clanCap === 45000 &&
    clanState.res.segs[0].points === 18000, "клан из 30 активных не упирается в старый лимит 6000", clanState.res && {
      added: finish.res && finish.res.added, cap: clanState.res.clanCap, points: clanState.res.segs[0].points,
    });

  const seasonKey = "evfirst:" + season + ":seg0";
  const donorState = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(donor).state || "{}");
  const adminState = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(ADMIN).state || "{}");
  const GOT=(st,pid)=>(st.pays||[]).includes(pid)||(st.prz||[]).some(x=>x.pid===pid);
  ok(GOT(donorState,"evseg:" + season + ":c" + clan + ":0:" + donor) &&
    GOT(adminState,"evseg:" + season + ":c" + clan + ":0:" + ADMIN),
    "обычный сундук получают и прежние участники сегмента, и тот, кто его закрыл");
  ok(GOT(donorState,seasonKey + ":" + donor) &&
    GOT(adminState,seasonKey + ":" + ADMIN),
    "легендарный приз первого клана получает каждый вкладчик закрытого сегмента");

  for (const [seg, need] of [[1, 24000], [2, 30000], [3, 32900]]) {
    db.prepare("INSERT INTO ev_seg(season,key,seg,points,given,day) VALUES(?,?,?,?,?,?)")
      .run(season, "c" + clan, seg, need, 0, day);
    db.prepare("INSERT INTO ev_seg_contrib(season,key,seg,uid,points) VALUES(?,?,?,?,?)")
      .run(season, "c" + clan, seg, donor, 100);
  }
  const last = await call(ADMIN, "ev_contrib", { coins: 100000 });
  const finalDonor = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(donor).state || "{}");
  ok(last.ok && GOT(finalDonor,"evfirst:" + season + ":done:" + donor),
    "первый клан, закрывший четыре сегмента, получает обещанный мифический сундук");

  await call(ADMIN, "ev_admin", { op: "close", n: 1 });
  await call(ADMIN, "ev_admin", { op: "close", n: 4 });
  const skipped = await call(ADMIN, "ev_hit", { n: 3, cards: cards.slice(0, 3) });
  ok(!skipped.ok && skipped.err === "Сначала закройте узел 2", "нельзя перепрыгнуть через узел, у которого ещё нет строки", skipped.err);
  const next = await call(ADMIN, "ev_hit", { n: 2, cards: cards.slice(0, 3) });
  ok(next.ok && next.res.dmg > 0, "первый удар по узлу 2 проходит после закрытия узла 1", next);
  for (let n = 2; n <= 12; n++) await call(ADMIN, "ev_admin", { op: "close", n });
  const complete = await call(ADMIN, "ev_hit", { n: 1, cards: cards.slice(0, 3) });
  ok(!complete.ok && complete.err === "Все узлы закрыты", "закрытый Поход не возвращает игрока к первому узлу", complete.err);
}

sec("Раскол эпох: рыцарь, этапы, ограничения и сундуки");
{
  const uid = 912567;
  const late = 912568;
  const start = Date.UTC(2026, 10, 29, 7);
  const dayMs = 864e5;
  let now = start;
  Date.now = () => now;
  await call(uid, "sync");
  await call(late, "sync");
  ok((await call(uid, "er_state")).res.phase === "noclan", "до вступления в клан поход закрыт");
  db.prepare("UPDATE users SET clan=0 WHERE clan=777").run();
  db.prepare("UPDATE users SET clan=777 WHERE id=?").run(uid);
  ok((await call(uid, "er_vote", {choice:1})).ok, "первый голос открывает поход");
  db.prepare("UPDATE users SET clan=777 WHERE id=?").run(late);
  ok(!(await call(late, "er_vote", {choice:0})).ok, "опоздавший участник не меняет маршрут");
  let run = (await call(uid, "er_state")).res;
  ok(run.phase === "work", "весь клан проголосовал — поход стартует сразу");
  ok(run.phase === "work" && run.route.winner === 1, "поход открывается через сутки на выбранном маршруте");
  const work = (r, job) => call(uid, "er_work", {job,stage:r.stage,period:r.period,used:r.used});
  ok(!(await work(run, 0)).ok, "без рыцаря задания закрыты");
  await call(uid, "kn_get");
  const first = await work(run, 0);
  const repeated = await work(run, 0);
  run = (await call(uid, "er_state")).res;
  ok(first.ok && run.total === 2 && !repeated.ok, "стартовая экипировка даёт бонус, повтор не списывает попытку");

  for (let stage = 0; stage < 7; stage++) {
    while (run.stage === stage && run.phase === "work") {
      if (run.used >= 6) {
        ok(!(await work(run, 0)).ok, "сервер отклоняет седьмую попытку");
        now += dayMs;
        run = (await call(uid, "er_state")).res;
        continue;
      }
      const job = run.tasks.findIndex((points,i) => points < run.goals[i]);
      if (job < 0 && run.gate) {
        ok(run.gate.have === 0 && !(await call(uid, "er_gate")).ok, "без подкрепления «Переправа» не закрывается");
        db.prepare("UPDATE users SET refs=refs+3 WHERE id=?").run(uid);
        ok((await call(uid, "er_gate")).ok, "три новых игрока открывают следующий этап");
        run = (await call(uid, "er_state")).res;
        continue;
      }
      const result = await work(run, job);
      if (!result.ok) { ok(false, "задание на этапе " + stage, result); break; }
      run = (await call(uid, "er_state")).res;
    }
    if (stage < 5) {
      ok(run.stage === stage + 1 && run.phase === "wait", "следующий этап закрыт до новых суток");
      now = run.until;
    } else if (stage === 5) {
      ok(run.phase === "final" && run.pioneer && run.claim.clan, "шестой этап открывает финал, отметку и Королевский сундук");
      ok((await call(uid, "er_final", {choice:1})).ok, "голос открывает маршрут в хранилище");
      now = run.until;
    }
    run = (await call(uid, "er_state")).res;
  }
  ok(run.phase === "done" && run.claim.elite && run.claim.personal, "закрытие хранилища открывает все положенные призы");
  for (const kind of ["personal","stage2","stage4","clan","elite"]) {
    ok((await call(uid, "er_claim", {kind})).ok, "приз помещён в инвентарь: " + kind);
    await call(uid, "er_claim", {kind});
  }
  const prizes = JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(uid).state).prz || [];
  const riftPrizes = prizes.filter(prize => prize.pid.startsWith("epoch-rift:"));
  ok(riftPrizes.map(prize => prize.k).join(",") === "small,warrior,general,royal,legend", "дубликаты сундуков исключены");
  const raceKey = "epoch-rift:post:1:0:1:0";
  const later = 912569;
  await call(later, "sync");
  db.prepare("UPDATE users SET clan=778 WHERE id=?").run(later);
  await call(later, "kn_get");
  await call(later, "er_vote", {choice:1});
  now += dayMs;
  const laterRun = (await call(later, "er_state")).res;
  ok((await call(later, "er_work", {job:0,stage:0,period:laterRun.period,used:0})).ok, "другой клан закрыл то же задание");
  const race = JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(raceKey).v);
  ok(race.clan === 777, "первенство закрепляется за одним кланом");
  const postKeys = db.prepare("SELECT k FROM kv WHERE k LIKE 'epoch-rift:post:1:%'").all();
  ok(postKeys.length === 21, "каждое первое закрытие создаёт одну запись на публикацию");

  const originalFetch = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, options) => {
    sent.push({url, ...JSON.parse(options.body)});
    return Response.json(sent.length === 1 ? {ok:false,parameters:{retry_after:60}} : {ok:true,result:{message_id:45}});
  };
  try {
    // Изолируем одну запись очереди и проверяем реальное тело запроса Telegram.
    db.prepare("DELETE FROM kv WHERE k LIKE 'epoch-rift:post:1:%' AND k<>?").run(raceKey);
    const channel = {DB,BOT_TOKEN:"123:TEST",CHANNEL:"@test_rift_channel"};
    await epochRiftPostTick(channel);
    now += 120000;
    await epochRiftPostTick(channel);
    now += 60000;
    await epochRiftPostTick(channel);
    const announcement = sent.at(-1);
    ok(sent.length === 2 && announcement.url.endsWith("/sendPhoto") &&
       announcement.chat_id === "@test_rift_channel" &&
       announcement.photo.includes("epoch-rift-first.png") &&
       announcement.caption.includes("Отыскать ключи"),
       "пост с фото повторяется после ошибки и снимается с очереди после успеха", sent);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

sec("Раскол эпох: помощь во 2 сезоне смотрит текущий поход, тайник — только с 3-го этапа");
{
  const donor = 913590, mate = 913591, clan = 781, dayMs = 864e5;
  let now = Date.now();
  Date.now = () => now;
  await call(donor,"sync");await call(mate,"sync");
  db.prepare("UPDATE users SET clan=? WHERE id IN (?,?)").run(clan,donor,mate);
  await call(donor,"kn_get");await call(mate,"kn_get");
  env.PAY_SIM = "1";
  await call(donor,"er_vote",{choice:0});
  const k1 = "epoch-rift:run:1:" + clan, k2 = "epoch-rift:run:2:" + clan;
  const r1 = JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(k1).v);
  db.prepare("UPDATE kv SET v=? WHERE k=?").run(JSON.stringify({...r1,stage:6,finished:now,cache:null}),k1);
  await call(donor,"er_vote",{choice:1,s:2});await call(mate,"er_vote",{choice:1,s:2});
  now += dayMs;
  ok(!!db.prepare("SELECT 1 FROM kv WHERE k=?").get(k2),"2 сезон начат");
  let view = (await call(donor,"er_sponsor_view")).res;
  ok(view.offers.includes("scout") && view.offers.includes("supply") && !view.offers.includes("key") && !view.offers.includes("seal"),"во 2 сезоне на ранних этапах доступны приказы и обозы, тайника нет",view.offers);
  const inv = await call(donor,"invoice",{item:"er_sponsor",offer:"supply"});
  ok(inv.ok,"счёт на обоз во 2 сезоне выставляется",inv.err);
  ok((await call(donor,"pay_sim",{pid:inv.res.pid})).res.status === "done","оплата применяется");
  const r2 = JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(k2).v), r1b = JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(k1).v);
  ok(r2.aids && r2.aids[r2.stage] && !(r1b.aids && r1b.aids[r1.stage] && r1b.aids[r1.stage].uid===donor && r1b.aids[r1.stage].id==="supply"),"помощь легла во 2-й поход, а не в 1-й");
  db.prepare("UPDATE kv SET v=? WHERE k=?").run(JSON.stringify({...r2,stage:3,tasks:[0,0,0]}),k2);
  view = (await call(donor,"er_sponsor_view")).res;
  ok(view.offers.includes("key"),"с 3-го этапа 2 сезона открывается тайник",view.offers);
}

sec("Раскол эпох: 10 голосов — старт сразу");
{
  const ids = Array.from({length:11}, (_, i) => 915000 + i), clan = 790;
  for (const id of ids) { await call(id, "sync"); }
  db.prepare("UPDATE users SET clan=? WHERE id IN (" + ids.map(() => "?").join(",") + ")").run(clan, ...ids);
  for (const id of ids.slice(0, 9)) await call(id, "er_vote", {choice:2});
  ok((await call(ids[0], "er_state")).res.phase === "route", "9 голосов — ещё голосование");
  await call(ids[9], "er_vote", {choice:2});
  const r = (await call(ids[0], "er_state")).res;
  ok(r.phase === "work" && r.route.winner === 2 && r.stage === 0, "10-й голос сразу запускает поход");
  ok(!(await call(ids[10], "er_vote", {choice:0})).ok, "после старта голос уже не меняется");
}

sec("Раскол эпох: платные приказы, обозы и тайник");
{
  const donor = 913570, member = 913571, late = 913572, clan = 779;
  const dayMs = 864e5;
  let now = Date.now();
  Date.now = () => now;
  const key = "epoch-rift:run:1:" + clan;
  const state = async uid => (await call(uid, "er_state")).res;
  const work = (uid, r, job, mode="work") => call(uid,"er_work",{job,stage:r.stage,period:r.period,used:r.used,mode});
  await call(donor,"sync");
  await call(member,"sync");
  await call(late,"sync");
  db.prepare("UPDATE users SET clan=? WHERE id IN (?,?)").run(clan,donor,member);
  await call(donor,"kn_get");
  await call(member,"kn_get");
  env.PAY_SIM = "1";
  try {
    const buy = (offer,uid=donor) => call(uid,"invoice",{item:"er_sponsor",offer});
    ok(!(await buy("convoy")).ok,"счёт без похода отклоняется");
    await call(donor,"er_vote",{choice:0});
    db.prepare("UPDATE users SET clan=? WHERE id=?").run(clan,late);
    now += dayMs;
    ok(!(await buy("convoy",late)).ok,"наблюдатель вне состава похода не может купить помощь");
    for (const [id,price] of Object.entries({scout:499,supply:699,assault:899,convoy:1099})) {
      const invoice = await buy(id);
      ok(invoice.ok && invoice.res.stars === price,"цена " + id);
    }
    const convoy = (await buy("convoy")).res;
    const duplicate = (await buy("supply")).res;
    ok((await state(member)).limit === 6,"неоплаченный счёт не меняет попытки");
    ok((await call(donor,"pay_sim",{pid:convoy.pid})).res.status === "done","оплата открывает обоз");
    ok((await state(member)).limit === 8,"обоз даёт две попытки соклановцу");
    const originalFetch = globalThis.fetch;
    let checkoutAnswer;
    globalThis.fetch = async (url, options) => {
      checkoutAnswer=JSON.parse(options.body);
      return Response.json({ok:true});
    };
    try {
      await preCheckout(env,{id:"stale",from:{id:donor},invoice_payload:"p"+duplicate.pid,currency:"XTR",total_amount:699});
      ok(checkoutAnswer?.ok === false,"устаревший счёт отклоняется ещё до списания");
    } finally { globalThis.fetch=originalFetch; }
    ok((await call(donor,"pay_sim",{pid:duplicate.pid})).res.status === "refund","второй платёж за этап возвращается");
    ok((await call(donor,"er_sponsor_view")).res.leaders[0]?.stars === 1099,"в топ идёт только применённая помощь");
    ok(!(await buy("assault")).ok,"вторая помощь на этапе недоступна");
    now += dayMs;
    ok((await state(member)).limit === 6,"обоз истекает в конце суток");

    const get = () => JSON.parse(db.prepare("SELECT v FROM kv WHERE k=?").get(key).v);
    const set = v => db.prepare("UPDATE kv SET v=? WHERE k=?").run(JSON.stringify(v),key);
    set({...get(),stage:3,tasks:[0,0,0]});
    let r = await state(member);
    ok(r.locks[1] && r.locks[2] && !(await work(member,r,1)).ok,"поздний этап блокирует задание до половины предыдущего");
    for (const [id,price] of Object.entries({key:1599,seal:1999})) {
      const invoice = await buy(id);
      ok(invoice.ok && invoice.res.stars === price,"цена " + id);
    }
    const assault = (await buy("assault")).res;
    await call(donor,"pay_sim",{pid:assault.pid});
    r = await state(member);
    ok(r.aid?.available && (await work(member,r,0,"assault")).ok,"приказ открывает вылазку для соклановца");
    r = await state(member);
    ok(r.used === 0 && !r.aid?.available && !(await work(member,r,0,"assault")).ok,"вылазка не тратит обычную попытку и не повторяется");
    while (r.tasks[0] < r.goals[0]) { await work(member,r,0); r=await state(member); }
    ok(!r.locks[1] && r.locks[2],"разведка открывает подготовку, бой ждёт своей очереди");
    ok(!db.prepare("SELECT 1 FROM kv WHERE k=?").get("epoch-rift:post:1:3:0"),
       "за этап с платной помощью пост о первенстве не ставится в очередь");

    const cacheInvoice = (await buy("seal")).res;
    await call(donor,"pay_sim",{pid:cacheInvoice.pid});
    ok(!(await buy("key")).ok,"второй тайник в одном походе недоступен");
    r=await state(member);
    ok(r.cache?.active && r.cache.goal === 4 && r.cache.used === 0,"печать открывает отдельный тайник");
    const main = JSON.stringify(r.tasks);
    while (!r.cache.done) {
      if (r.cache.used === 3) now += dayMs;
      r=await state(member);
      const job=r.cache.tasks.findIndex(n=>n<r.cache.goal);
      const action=await call(member,"er_cache",{job,period:r.period,used:r.cache.used});
      if (!action.ok) { ok(false,"прохождение тайника",action); break; }
      r=await state(member);
    }
    ok(JSON.stringify(r.tasks) === main && r.cache.claim,"тайник не меняет основной прогресс");
    ok(!(await call(donor,"er_claim",{kind:"cache"})).ok,"покупателю нужен собственный вклад в тайник");
    ok((await call(member,"er_claim",{kind:"cache"})).ok,"участник тайника получает приз");
    await call(member,"er_claim",{kind:"cache"});
    const memberState=JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(member).state);
    ok(memberState.prz.filter(x=>x.k==="er_cache_royal").length===1,"приз тайника выдаётся один раз");
  } finally {
    delete env.PAY_SIM;
  }
}

sec("Золотая серия: сундуки, 30 пар и тираж");
{
  const uid = 913573, me = {id:uid,name:"Тест"};
  await call(uid,"sync");
  ok(GOLD_COMP.length === 30 && new Set(GOLD_COMP.map(h=>HEROES[h][0])).size === 30,"в серверном каталоге ровно 30 новых героев");
  ok(GOLD_COMP.every(h=>!BASE.includes(h)),"серия не смешивается с обычным альбомом и карточными сундуками");
  const originalRandom = Math.random;
  const fakeContext = {
    compLeft:()=>300,compSlot:()=>1,compErr:()=>false,compErrTake:()=>{},
    newId:()=>1,snFree:()=>true,takeSn:()=>{}
  };
  const withRoll = async (values, callback) => {
    let cursor=0;
    Math.random=()=>cursor<values.length ? values[cursor++] : originalRandom();
    try { return await callback(); } finally { Math.random=originalRandom; }
  };
  for (let i=0;i<GOLD_COMP.length;i++) {
    const goldIndex=(i+.5)/GOLD_COMP.length;
    const left=await withRoll([.9,0,goldIndex],()=>rollHalf(fakeContext,.15,undefined,true));
    const right=await withRoll([0,0,goldIndex],()=>rollHalf(fakeContext,.15,undefined,true));
    ok(left.h === GOLD_COMP[i] && right.h === left.h && left.part === 1 && right.part === 2 && left.f === 3 && right.f === 3,
      "обе золотые части доступны: " + HEROES[GOLD_COMP[i]][0]);
  }
  const ordinary=await withRoll([0,0,0,.9],()=>rollHalf(fakeContext,.15));
  const rift=await withRoll([0,0,.9],()=>rollHalf(fakeContext,.15,RIFT,true));
  ok(!GOLD_COMP.includes(ordinary.h) && RIFT.includes(rift.h),"прокрутки и Сундук Разлома используют свои наборы");
  const exhausted={...fakeContext,compLeft:h=>GOLD_COMP.includes(h)?0:300};
  const fallback=await withRoll([0,0,.9],()=>rollHalf(exhausted,1,undefined,true));
  ok(fallback.part === 2 && !GOLD_COMP.includes(fallback.h),"после исчерпания золотого тиража гарант выбирает старую правую часть");

  const open = (item,pid,roll) => withRoll(roll,()=>doAction(env,me,"grant",{item,pid,now:1},{grant:true}));
  const left=(await open("small","gold-test-left",[.9,0,0])).res.cards[0];
  const first=(await open("royal","gold-test-right1",[0,0,0])).res.cards[0];
  const combined=await call(uid,"assemble",{h:GOLD_COMP[0]});
  const full=combined.res?.card;
  const second=(await open("royal","gold-test-right2",[0,0,0])).res.cards[0];
  ok(left.f===3 && left.part===1 && first.f===3 && first.part===2 && first.no===1,"Малый и Королевский сундуки выдают золотые части");
  ok(combined.ok && full?.f===3 && full?.no===1 && full?.sn===first.sn,"сборка сохраняет номер и отделку правой части",combined.err);
  ok(second.h===first.h && second.f===3 && second.no>first.no,"собранная золотая карта продолжает занимать номер тиража");
}

sec("Зимний старт параллельно с купонами");
{
  const uid = 913574;
  let now = Date.UTC(2026,10,29,15,20);
  Date.now = () => now;
  await call(uid,"sync");
  await tkAct(env,uid,"duel",2,"winter-test",now);
  const both = (await call(uid,"tk_ping")).res;
  ok(both.id === "tk20261128" && both.n === 2 && both.winter?.id === "wb2026" && both.winter.n === 2,
    "одно действие начисляет купоны и снежинки на разные счета");
  now = Date.UTC(2026,10,29,19,1);
  const after = (await call(uid,"tk_ping")).res;
  ok(after.id === "wb2026" && after.n === 2,"после финиша купонов клиент получает зимний счёт");
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url,opts) => {
    requests.push([url,JSON.parse(opts.body)]);
    return Response.json({ok:true,result:{message_id:42}});
  };
  try {
    await upd29Tick({...env,NOTIFY_TEST:true});
    await upd29Tick({...env,NOTIFY_TEST:true});
    ok(requests.length === 1 && requests[0][0].endsWith("/sendPhoto") &&
      requests[0][1].photo.includes("winter-launch-now.jpg"),
      "стартовый пост отправляется один раз и содержит второе фото");
  } finally { globalThis.fetch = originalFetch; }
}

sec("Промокод ×3 к пополнению");
{
  const uid = 913575;
  await call(uid,"sync");
  ok(!(await call(uid,"pcode_set",{code:"ТЕСТХ3",x2:450,xmul:3})).ok,"создавать ×3 может только админ");
  ok((await call(ADMIN,"pcode_set",{code:"ТЕСТХ3",x2:450,xmul:3})).ok,"админ создаёт ×3 с лимитом бонуса");
  ok((await call(ADMIN,"pcode_set",{code:"ТЕСТХ2",x2:600})).ok,"старый формат создаёт ×2");
  const used=await call(uid,"promo_use",{code:"ТЕСТХ3"});
  await call(uid,"promo_use",{code:"ТЕСТХ2"});
  ok(used.res?.xmul===3 && !(await call(uid,"promo_use",{code:"ТЕСТХ3"})).ok,"×3 активируется один раз");
  env.PAY_SIM="1";
  try {
    const buy=async n=>{
      const invoice=(await call(uid,"invoice",{item:"bal",n})).res;
      const paid=(await call(uid,"pay_sim",{pid:invoice.pid})).res;
      return [invoice.pid,paid];
    };
    const balance=()=>db.prepare("SELECT star_bal FROM users WHERE id=?").get(uid).star_bal;
    const before=balance();
    const [pid,first]=await buy(300);
    ok(first?.status==="done" && first.res.b===450 && balance()-before===750,"выбирается лучший код и применяется лимит ×3",first);
    await call(uid,"pay_sim",{pid});
    ok(balance()-before===750,"повтор подтверждения платежа не начисляет звёзды");
    const [,second]=await buy(300);
    const [,third]=await buy(300);
    ok(second?.res.b===300 && third?.res.b===0 && balance()-before===1650,"следом применяется старый ×2, затем обычное пополнение");
  } finally { delete env.PAY_SIM; }
}

sec("Величие клана — публикация после обновления");
{
 const original=globalThis.fetch,sent=[];
 globalThis.fetch=async(url,opt)=>{sent.push([url,JSON.parse(opt.body)]);return Response.json({ok:true,result:{message_id:77}})};
 try{
  const run=async n=>{
   const source=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {hallLaunch}; // "+n;
   const mod=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
   await mod.hallLaunch({...env,NOTIFY_TEST:true,BOT_TOKEN:"fake",CHANNEL:"@demo"});
  };
  db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)").run("post:hall-launch-v1",JSON.stringify({mid:42}));
  await Promise.all([run(1),run(2)]);await run(3);
  const [url,b]=sent[0]||[];
  ok(sent.length===1&&url.endsWith("/sendPhoto")&&b.chat_id==="@demo"&&b.photo.endsWith("/hall-launch.jpg")&&b.caption.length<1024&&b.caption.includes("невозвратные")&&b.reply_markup.inline_keyboard.length===1,"одно фото с подписью и кнопкой после трёх запусков");
 }finally{globalThis.fetch=original}
}

sec("Обновление базы версии 88");
{
  db.exec("ALTER TABLE promo DROP COLUMN xmul; ALTER TABLE promo_uses DROP COLUMN xmul; UPDATE kv SET v='88' WHERE k='schema_v'");
  const source=readFileSync(path.join(dir,"worker.js"),"utf8") + "\n// new process after deployment";
  const reopened=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
  const request=new Request("https://x/api",{method:"POST",headers:{"Content-Type":"application/json","X-Dev-User":String(ADMIN)},
    body:JSON.stringify({a:"pcode_set",p:{code:"МИГРАЦИЯХ3",x2:500,xmul:3}})});
  const applied=await (await reopened.fetch(request,env)).json();
  ok(applied.ok && db.prepare("SELECT xmul FROM promo WHERE code=?").get("МИГРАЦИЯХ3")?.xmul===3 &&
    db.prepare("SELECT xmul FROM promo_uses WHERE code=?").get("ТЕСТХ2")?.xmul===2 &&
    Number(db.prepare("SELECT v FROM kv WHERE k='schema_v'").get()?.v)===103,
    "миграция действующей базы добавляет обе колонки и сохраняет ×2",applied);
}

sec("Первый Оттиск: выбор карты, мировой тираж и прокрутки");
{
  const h=HEROES.findIndex(H=>H[4].firstPrint),item="firstprint_"+h;
  const stock=await call(PL,"first_print_stock");
  ok(stock.ok&&stock.res.stock.length===30&&stock.res.stock.every(x=>x===1),"в витрине 30 отдельных доступных карт");
  const quote=await fpQuote(env,PL,item,0);
  ok(quote.stars===3999&&quote.desc.includes(HEROES[h][0]),"счёт на выбранную карту за 3999 звёзд");
  const reserved=await fpReserve(env,PL,quote,Date.now());
  ok(await fpLeft(env,item)===0,"резерв скрывает выбранную карту из продажи");
  const duplicate=await Promise.allSettled([fpReserve(env,ADMIN,quote,Date.now())]);
  ok(duplicate[0].status==="rejected","второй резерв отклоняется");
  const spins=db.prepare("SELECT gift_spins FROM users WHERE id=?").get(PL).gift_spins;
  db.prepare("UPDATE payments SET status='paid',paid=? WHERE id=?").run(Date.now(),reserved.id);
  const payment=db.prepare("SELECT * FROM payments WHERE id=?").get(reserved.id);
  await fpApply(env,payment);
  await fpApply(env,payment);
  const issued=db.prepare("SELECT owner,no,f,stats FROM cards WHERE h=?").all(h);
  ok(issued.length===1&&issued[0].owner===PL&&issued[0].no===1&&issued[0].f===4&&
    JSON.stringify(JSON.parse(issued[0].stats))===JSON.stringify(HEROES[h][4].printStats)&&
    db.prepare("SELECT gift_spins FROM users WHERE id=?").get(PL).gift_spins===spins+50,
    "повтор оплаты оставляет одну карту 1/1 и ровно 50 прокруток",issued);
  const firstPrintBuyer=916601;
  await call(firstPrintBuyer,"sync");
  db.prepare("UPDATE users SET star_bal=5000 WHERE id=?").run(firstPrintBuyer);
  const balanceItem="firstprint_"+(h+1);
  const balanceBuy=await call(firstPrintBuyer,"pay_bal",{item:balanceItem});
  const balanceRetry=await call(firstPrintBuyer,"pay_bal",{item:balanceItem});
  ok(balanceBuy.ok&&!balanceRetry.ok&&
    db.prepare("SELECT star_bal FROM users WHERE id=?").get(firstPrintBuyer).star_bal===1001&&
    db.prepare("SELECT COUNT(*) AS n FROM cards WHERE h=? AND owner=?").get(h+1,firstPrintBuyer).n===1&&
    db.prepare("SELECT gift_spins FROM users WHERE id=?").get(firstPrintBuyer).gift_spins>=50,
    "игровой баланс вне старой акции: 3999 звёзд, одна карта и 50 прокруток",balanceBuy);
}

sec("Разовый розыгрыш Аида");
{
  let now=Date.UTC(2026,10,29,21,1);
  Date.now=()=>now;
  const uid=913576;
  await call(uid,"sync");
  db.prepare("UPDATE users SET nick=?,nick_key=? WHERE id=?").run("Рыцарь","рыцарь",uid);
  const opened=await call(uid,"hades_state");
  ok(opened.res?.end-now===600000,"приём открыт ровно на десять минут",opened);
  ok(!(await call(uid,"hades_join",{nick:"Чужой"})).ok,"чужой ник отклоняется");
  await call(uid,"hades_join",{nick:"Рыцарь"});
  await call(uid,"hades_join",{nick:"Рыцарь"});
  ok(db.prepare("SELECT COUNT(*) AS n FROM kv WHERE k LIKE 'hades-20261129:entry:%'").get().n===1,"одна заявка на аккаунт");
  now+=600000;
  ok(!(await call(uid,"hades_join",{nick:"Рыцарь"})).ok,"после таймера заявки закрыты");
  await hadesRaffleTick(env);
  await hadesRaffleTick(env);
  const result=await call(uid,"hades_state");
  ok(result.res?.winner==="Рыцарь" && db.prepare("SELECT COUNT(*) AS n FROM cards WHERE owner=? AND how='dspin'").get(uid).n===1,
    "победитель получает ровно одну карту",result);
}

sec("Рассылка 48 часов и реакции 30 ноября");
{
  let now=Date.UTC(2026,10,30,9,30);
  Date.now=()=>now;
  const old=913577,recent=913578,blocked=913579;
  for(const uid of [old,recent,blocked])await call(uid,"sync");
  db.prepare("UPDATE users SET pm=1,seen=? WHERE id=?").run(now-2*864e5-1,old);
  db.prepare("UPDATE users SET pm=1,seen=? WHERE id=?").run(now-2*864e5,recent);
  db.prepare("UPDATE users SET pm=0,seen=? WHERE id=?").run(now-3*864e5,blocked);
  const requests=[];
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async (url,opts)=>{
    requests.push([url,JSON.parse(opts.body)]);
    return Response.json({ok:true,result:{message_id:42}});
  };
  try{
    await return30Tick({...env,DEV:"0"});
    ok(requests.filter(([,b])=>b.chat_id===old && b.text?.includes("СНОВАВСТРОЮ100")).length===1 &&
      !requests.some(([,b])=>[recent,blocked].includes(b.chat_id)),"рассылка только тем, кто отсутствовал больше 48 часов и доступен боту");
    ok(!(await call(recent,"promo_use",{code:"СНОВАВСТРОЮ100"})).ok,"активный игрок не забирает бонус");
    now+=1000;
    await call(old,"sync");
    const first=await call(old,"promo_use",{code:"СНОВАВСТРОЮ100"});
    ok(first.res?.st===100 && !(await call(old,"promo_use",{code:"СНОВАВСТРОЮ100"})).ok &&
      db.prepare("SELECT star_bal FROM users WHERE id=?").get(old).star_bal===100,"вернувшемуся выдаются ровно 100 звёзд один раз");
    const report=(await call(ADMIN,"pcode_list")).res.return30;
    ok(report.delivered===1 && report.returned===1 && report.activated===1,"статистика отличает доставку, возврат и ввод кода",report);
    for(const [h,m,id,code,goal,stars] of [[13,30,"react-1130-snow","СНЕГ30",15,0],[18,15,"react-1130-rift","ПОХОД30",25,50]]){
      now=Date.UTC(2026,10,30,h,m);
      db.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run("blast:"+id,JSON.stringify({mid:77}));
      const react=(message_id,total_count)=>fire30React(env,{chat:{username:"voinyepoh"},message_id,reactions:[{total_count}]});
      await react(78,goal);
      await react(77,goal-1);
      ok(!(await call(old,"promo_use",{code})).ok,"пост до 15 реакций не открывает код: "+code);
      await react(77,goal);
      const row=db.prepare("SELECT sp,mx,st FROM promo WHERE code=?").get(code);
      ok(row?.sp===30 && row?.mx===20 && row?.st===stars, "на "+goal+" реакциях бот публикует код для 20 человек: "+code);
    }
  }finally{globalThis.fetch=originalFetch}
}

sec("Личные приглашения за 20 звёзд");
{
  const inviter = 82001, friend = 82002, ordinary = 82003, late = 82004;
  const start = Date.UTC(2026,10,30,18,50);
  Date.now = () => start - 1;
  await call(inviter,"sync");
  Date.now = () => start;
  await createUser(env,{id:friend,name:"Друг",start:"r20_"+inviter,bot:true});
  await createUser(env,{id:ordinary,name:"Обычный друг",start:"r_"+inviter,bot:true});
  await createUser(env,{id:late,name:"Опоздавший друг",start:"r20_"+inviter,bot:true});
  const opens = (uid,n) => db.prepare("UPDATE users SET state=json_set(state,'$.nOp',?) WHERE id=?").run(n,uid);
  const balance = () => db.prepare("SELECT star_bal FROM users WHERE id=?").get(inviter).star_bal;
  const joined = {known:true,channel:true,chat:true};
  const before = balance();
  opens(friend,14);
  await ref20Award(env,friend,joined);
  opens(friend,15);
  await ref20Award(env,friend,{...joined,chat:false});
  opens(ordinary,15);
  await ref20Award(env,ordinary,joined);
  ok(balance()===before,"до 15 открытий, без чата и по обычной ссылке бонуса нет");
  await Promise.all([ref20Award(env,friend,joined),ref20Award(env,friend,joined)]);
  ok(balance()===before+20,"за подходящего друга начисляются ровно 20 звёзд, даже при двух проверках");
  Date.now = () => Date.UTC(2026,10,30,21);
  opens(late,15);
  await ref20Award(env,late,joined);
  ok(balance()===before+20,"после полуночи бонус закрыт");
}

sec("Декабрьская акция: 30 звёзд за друга");
{
  const inviter=82100, friend=82101, late=82102;
  Date.now=()=>REF30.start-1;
  await call(inviter,"sync");
  Date.now=()=>REF30.start;
  const joined={known:true,channel:true,chat:true};
  const link="r_"+inviter;
  for(const uid of [friend,late]){
    await createUser(env,{id:uid,name:"Новый игрок",start:link,bot:true});
    db.prepare("UPDATE users SET state=json_set(state,'$.nOp',15) WHERE id=?").run(uid);
  }
  const balance=()=>db.prepare("SELECT star_bal FROM users WHERE id=?").get(inviter).star_bal;
  const before=balance();
  await ref20Award(env,friend,{...joined,channel:false},REF30);
  ok(balance()===before,"без подписки бонус не начисляется");
  Date.now=()=>REF30.sendEnd+1;
  await Promise.all([ref20Award(env,friend,joined,REF30),ref20Award(env,friend,joined,REF30)]);
  ok(balance()===before+30,"обычная ссылка работает после окончания рассылки, начисление однократное");
  Date.now=()=>REF30.end;
  await ref20Award(env,late,joined,REF30);
  ok(balance()===before+30,"после 23:59 начисления прекращаются");
}

sec("Кузнец Полуночи");
{
  const buyer=89001, recipient=89002, D=SMITH_DAY;
  Date.now=()=>D.start;
  await call(buyer,"sync");await call(recipient,"sync");
  db.prepare("UPDATE users SET nick_key='smith-test' WHERE id=?").run(recipient);
  const ctx={issuedOf:()=>0,nextNo:()=>1,newId:()=>1,snFree:()=>true,takeSn:()=>{}};
  const bought=dayCardMake(ctx,SMITH_H,"dbuy"),spun=dayCardMake(ctx,SMITH_H,"dspin");
  ok(D.stars===3999&&bought.no===1&&spun.no===2&&bought.v===1888888&&bought.sn!==spun.sn,"два отдельных экземпляра, цена и оценка");
  db.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run("dc:claimed:"+SMITH_H+":dbuy",JSON.stringify({uid:buyer,t:D.start,how:"dbuy"}));
  db.prepare("INSERT INTO cards(owner,h,f,no,sn,v,stats,created,how) VALUES(?,?,4,1,?,?,?,?, 'dbuy')").run(buyer,SMITH_H,bought.sn,bought.v,JSON.stringify(bought.stats),D.start);
  const balance=uid=>db.prepare("SELECT star_bal,gift_spins FROM users WHERE id=?").get(uid);
  const before=balance(buyer);
  await smithTick(env);
  Date.now=()=>D.start+60000;
  await smithTick(env);
  const after=balance(buyer);
  ok(after.star_bal===before.star_bal+40&&after.gift_spins===before.gift_spins+5,"ежедневная награда начисляется один раз");
  const early=await smithGift(env,buyer,"smith-test").then(()=>false,()=>true);
  Date.now=()=>D.end;
  const outcomes=await Promise.allSettled([smithGift(env,buyer,"smith-test"),smithGift(env,buyer,"smith-test")]);
  const gift=db.prepare("SELECT no FROM cards WHERE h=? AND owner=?").get(SMITH_H,recipient);
  ok(early&&outcomes.filter(x=>x.status==="fulfilled").length===1&&gift?.no===2,"выдача только после закрытия и только один раз");
}

sec("Печать Трёх");
{
  const U=[89140,89139,89138,89137];
  Date.now=()=>SEAL.start;
  for(const uid of U)await call(uid,"sync");
  const add=async(uid,k,data,at=Date.now(),ver=null)=>dbx(sealMarks(env,uid,at,k,data,ver));
  const dbx=async rows=>{if(rows.length)await env.DB.batch(rows)};
  const early=await sealAnswer(env,U[0],{i:3,answer:"амулет"}).then(()=>false,()=>true);
  await add(U[0],"tap",{n:700});
  await add(U[0],"open",{n:30},Date.now(),-123);
  for(const at of [SEAL.start-1,SEAL.start-2,SEAL.start-9*3600e3]){
    await env.DB.prepare("INSERT INTO dg_fights(a,b,win,t) VALUES(?,?,1,?)")
      .bind(U[0],at===SEAL.start-9*3600e3?90001:90000,at).run();
  }
  const earlyState=await sealState(env,U[0]);
  ok(earlyState.p.dg===1&&(await sealState(env,U[0])).p.dg===1,"history counts unique wins since midnight and is idempotent");
  ok(early&&!earlyState.final&&!earlyState.fields[3].open&&earlyState.p.tap===0&&earlyState.p.open===0,"финал скрыт, старые тапы и проигравшая запись не считаются");
  Date.now=()=>SEAL.final;
  for(const uid of U){
    await add(uid,"open",{n:30});
    for(let i=0;i<5;i++)await add(uid,"duel",{opp:90000+i},SEAL.start);
    for(let i=0;i<4;i++)await add(uid,"kn",{opp:90000+i});
    await add(uid,"dg",{opp:90000});
    await add(uid,"dg",{region:0});
    await add(uid,"dg",{region:0});
    ok((await sealState(env,uid)).p.dg===2,"Арена и Покорение суммируются, повтор точки не считается");
    await add(uid,"dg",{region:1});
    await add(uid,"tap",{n:700});
    await add(uid,"duel",{opp:90010,card:1,stat:0});
    await add(uid,"duel",{opp:90011,card:1,stat:1});
    await add(uid,"duel",{opp:90012,card:2,stat:0});
    ok((await sealState(env,uid)).p.final===1,"повтор карты или характеристики не даёт победу финала");
    await add(uid,"duel",{opp:90013,card:2,stat:1});
    await add(uid,"duel",{opp:90014,card:3,stat:2});
    for(const [i,answer] of ["Тор","рыцарь","половинки"].entries())await sealAnswer(env,uid,{i,answer});
  }
  const bad=await sealAnswer(env,U[0],{i:3,answer:"щит"}).then(()=>false,()=>true);
  const throttled=await sealAnswer(env,U[0],{i:3,answer:"амулет"}).then(()=>false,()=>true);
  Date.now=()=>SEAL.final+30000;
  for(const uid of U.slice(0,3))await sealAnswer(env,uid,{i:3,answer:"АМУЛЕТ!"});
  const fourth=await sealAnswer(env,U[3],{i:3,answer:"амулет"}).then(()=>false,()=>true);
  const rows=()=>db.prepare("SELECT uid,place,stars,chest FROM tk_awards WHERE cid=? ORDER BY place").all(SEAL.id);
  ok(bad&&throttled&&fourth&&rows().map(r=>r.uid).join()===U.slice(0,3).join(),"ранжирование по завершению, лимит попыток и только три места");
  await sealPay(env);
  await sealPay(env);
  ok(rows().every((x,i)=>{
    const u=db.prepare("SELECT star_bal,state FROM users WHERE id=?").get(x.uid);
    return u.star_bal===SEAL.prizes[i].stars&&JSON.parse(u.state).prz.length===1;
  }),"повтор обработки не дублирует звёзды и сундуки");
}

sec("Хранитель Северных Врат");
{
  const buyer=89211, spinner=89212, player=89213, recipient=89214, opps=[89215,89216];
  const D=GATE_DAY;
  Date.now=()=>D.start;
  for(const uid of [buyer,spinner,player,recipient,...opps])await call(uid,"sync");
  const make=how=>dayCardMake({issuedOf:()=>0,nextNo:()=>1,newId:()=>1,snFree:()=>true,takeSn:()=>{}},GATE_H,how);
  const insert=(owner,c)=>Number(db.prepare("INSERT INTO cards(owner,h,f,no,sn,v,stats,created,how) VALUES(?,?,?,?,?,?,?,?,?)")
   .run(owner,GATE_H,c.f,c.no,c.sn,c.v,JSON.stringify(c.stats),D.start,c.how).lastInsertRowid);
  const first=make("dbuy"),second=make("dspin"),card=insert(buyer,first);
  insert(spinner,second);
  ok(D.stars===3999&&first.no===1&&second.no===2&&first.sn!==second.sn,"цена 3999 и две отдельные ошибки печати");
  const c={id:card,owner:buyer,created:D.start};
  await Promise.all([gateGiveChest(env,c,D.start),gateGiveChest(env,c,D.start)]);
  const state=uid=>JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(uid).state);
  ok(state(buyer).prz.length===1&&state(buyer).prz[0].k==="small","один Малый сундук лежит в призах до открытия");
  db.prepare("UPDATE cards SET owner=? WHERE id=?").run(recipient,card);
  Date.now=()=>D.start+864e5;
  ok(!await gateGiveChest(env,c,Date.now()),"прошлый владелец больше не получает тайник");
  await gateGiveChest(env,{...c,owner:recipient},Date.now());
  const wrong=await gateChoose(env,spinner,"duel").then(()=>false,()=>true);
  await gateChoose(env,recipient,"duel");
  const before=db.prepare("SELECT gift_spins FROM users WHERE id=?").get(player).gift_spins;
  await env.DB.batch(gateWinSql(env,player,Date.now(),"duel",opps[0]));
  await env.DB.batch(gateWinSql(env,player,Date.now(),"duel",opps[0]));
  await env.DB.batch(gateWinSql(env,player,Date.now(),"kn",opps[1]));
  ok(wrong&&!(await gateState(env,player)).course.done,"выбирает текущий владелец, повтор и чужой режим не засчитываются");
  await env.DB.batch(gateWinSql(env,player,Date.now(),"duel",opps[1]));
  await env.DB.batch(gateWinSql(env,player,Date.now(),"duel",opps[1]));
  ok((await gateState(env,player)).course.done&&db.prepare("SELECT gift_spins FROM users WHERE id=?").get(player).gift_spins===before+5,"ровно пять прокрутов за две победы");
  Date.now=()=>D.start+2*864e5;
  await gateChoose(env,spinner,"dg");
  await gateGiveChest(env,{...c,owner:recipient},Date.now());
  Date.now=()=>D.start+3*864e5;
  await gateGiveChest(env,{...c,owner:recipient},Date.now());
  ok(state(recipient).prz.length===2&&state(buyer).prz.length===1,"тайник ограничен тремя днями на экземпляр, независимо от передачи карты");
}

sec("Запретный тираж");
{
  const A=89301,B=89302;
  Date.now=()=>FP_START-1;
  await call(A,"sync");await call(B,"sync");
  for(const id of [A,B])db.prepare("UPDATE users SET star_bal=20000,nick=? WHERE id=?").run("Печать"+id,id);
  ok(!(await call(A,"pay_bal",{item:"fp_key"})).ok,"покупка до старта закрыта");
  Date.now=()=>FP_START;
  const bought=await Promise.all([call(A,"pay_bal",{item:"fp_key"}),call(B,"pay_bal",{item:"fp_key"})]);
  const win=bought.find(x=>x.res?.status==="done");
  const minted=db.prepare("SELECT owner,nick,f,stats FROM cards WHERE h=?").all(FP_PRODUCTS.fp_key.heroes[0]);
  ok(bought.filter(x=>x.res?.status==="done").length===1&&minted.length===1&&minted[0].nick==="Печать"+minted[0].owner&&minted[0].f===4&&JSON.parse(minted[0].stats)[4]===675,"две одновременные покупки выдают одну именную карту с заявленным статом");
  ok(!!win?.res?.res?.cards?.length,"квитанция содержит созданную карту");
  const owner=minted[0].owner===A?B:A;
  const quote=await fpQuote(env,owner,"fp_burnt"),pending=await fpReserve(env,owner,quote,Date.now());
  ok(await fpLeft(env,"fp_burnt")===0&&!(await call(A,"pay_bal",{item:"fp_burnt"})).ok,"счёт резервирует последний сундук и защищает от покупки с баланса");
  db.prepare("UPDATE payments SET status='paid',charge='sim',paid=? WHERE id=?").run(Date.now(),pending.id);
  const payment=db.prepare("SELECT * FROM payments WHERE id=?").get(pending.id);
  await Promise.all([fpApply(env,payment),fpApply(env,payment)]);
  await fpApply(env,payment);
  const cards=db.prepare("SELECT f,h FROM cards WHERE how=?").all("fp:"+pending.id);
  const u=JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(owner).state);
  ok(cards.length===2&&cards.every(c=>c.f===4&&FP_PRODUCTS.fp_burnt.heroes.includes(c.h))&&u.frames.filter(x=>x==="fp_burnt").length===1,"повтор платежа не дублирует две гарантированные карты и рамку");
  Date.now=()=>FP_END;
  ok(!(await call(owner,"pay_bal",{item:"fp_double"})).ok,"покупка после полуночи запрещена");
}

sec("Охота на Ледяного Вора");
{
  const uid=89350, readyAt=ICE_HUNT.final;
  Date.now=()=>ICE_HUNT.from;
  await call(uid,"sync");
  db.prepare("INSERT INTO tk_k(cid,uid,k,n) VALUES('wb2026',?,?,?)").run(uid,"spin@"+ICE_HUNT.day,35);
  db.prepare("INSERT INTO tk_k(cid,uid,k,n) VALUES('wb2026',?,?,?)").run(uid,"camp@"+ICE_HUNT.day,800);
  const ver=db.prepare("SELECT ver FROM users WHERE id=?").get(uid).ver;
  for(const point of [0,0,1,2])await DB.batch(huntMark(env,uid,Date.now(),"dragon:map:"+point,ver));
  const towerState=db.prepare("SELECT state FROM users WHERE id=?").get(uid);
  const state=JSON.parse(towerState.state);
  state.tower={hist:[{t:ICE_HUNT.from-1,best:5}]};
  const updateTower=()=>db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(state),uid);
  updateTower();
  ok((await call(uid,"hunt_get")).res.progress.tower===0,"вчерашняя Башня не засчитывается");
  state.tower.hist.push({t:ICE_HUNT.from,best:5});
  updateTower();
  const before=await call(uid,"hunt_get");
  ok(before.ok&&before.res.ready&&before.res.progress.dg===3&&before.res.done.includes("tower"),"утренний забег в Башне и три разные точки засчитываются");
  ok(!(await call(uid,"hunt_enter",{choice:1})).ok,"финал закрыт до 20:30");
  ok((await call(uid,"hunt_claim")).ok&&(await call(uid,"hunt_claim")).ok,"награда за улики переживает повтор");
  Date.now=()=>readyAt;
  ok((await call(uid,"hunt_enter",{choice:1})).ok&&!(await call(uid,"hunt_enter",{choice:0})).ok,"финал принимает один ответ");
  Date.now=()=>ICE_HUNT.end;
  await huntTick(env);
  await huntTick(env);
  const award=db.prepare("SELECT * FROM tk_awards WHERE cid=?").get(ICE_HUNT.id);
  ok(award?.uid===uid&&award?.stars_paid===1&&award?.chest_paid===1,"после 22:00 выплачен один приз");
}

sec("Ледяной Вор");
{
  const uid=89360,other=89361,start=THIEF_DAY.start+8*3600e3;
  Date.now=()=>start;
  await call(uid,"sync");
  await call(other,"sync");
  db.prepare("UPDATE users SET star_bal=5000 WHERE id=?").run(uid);
  const buy=await call(uid,"pay_bal",{item:"daycard",h:THIEF_H});
  ok(buy.ok,"покупка за 4100 звёзд",buy.err);
  const card=db.prepare("SELECT id,no,owner,created,how FROM cards WHERE h=? AND owner=?").get(THIEF_H,uid);
  ok(card?.no===1&&card?.how==="dbuy","куплен первый экземпляр");
  const cfg=db.prepare("SELECT state FROM users WHERE id=?").get(uid);
  const st=JSON.parse(cfg.state);
  st.dq={d:new Date(start).toISOString().slice(0,10),c:{tap:1500},got:[]};
  db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(st),uid);
  const farm=await call(uid,"thief_farm");
  ok(farm.ok&&farm.res.dsp===3&&!(await call(uid,"thief_farm")).ok,"500 тапов за попытку, повторная выдача отклонена",farm.err);
  const random=Math.random;
  try{Math.random=()=>.5;const generic=await call(uid,"dsp_roll");ok(generic.ok&&generic.res.h===THIEF_H,"верхняя кнопка крутит на единственного доступного Вора",generic.err);}
  finally{Math.random=random;}
  const stored=JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(uid).state);
  ok(stored.dq.thiefSpins===2&&dcChance({h:THIEF_H})===.000001,"ставка тратит специальную попытку, шанс один на миллион");
  let spin,calls=0;
  try{Math.random=()=>++calls<=10?0.0000002:random();spin=await call(uid,"dsp_roll",{h:THIEF_H});}
  finally{Math.random=random;}
  ok(spin.ok&&spin.res.card?.no===2&&!(await call(uid,"dsp_roll",{h:THIEF_H})).ok,
    "второй экземпляр выпадает отдельно, повтор закрыт",spin.err);
  if(card){
   const tries=await Promise.all([call(uid,"thief_heist",{id:card.id}),call(uid,"thief_heist",{id:card.id})]);
   ok(tries.filter(x=>x.ok).length===1&&[10,20,50,100].includes(tries.find(x=>x.ok)?.res.amount),"одновременные запросы платят один раз");
   db.prepare("UPDATE cards SET owner=? WHERE id=?").run(other,card.id);
   ok(!(await call(other,"thief_heist",{id:card.id})).ok,"передача карты сохраняет отсчёт");
   Date.now=()=>start+3*864e5;
   ok((await call(other,"thief_heist",{id:card.id})).ok,"текущий владелец получает награду через 72 часа");
   Date.now=()=>start+30*864e5;
   ok(!(await call(other,"thief_heist",{id:card.id})).ok,"через месяц ограбления недоступны");
  }
}

sec("Промокод за пополнение на 20 минут");
{
  const {code,at}=FLASH_TOPUPS[0], end=at+20*6e4, good=89400,late=89401;
  Date.now=()=>at;
  await call(good,"sync");await call(late,"sync");
  await flashTopupTick(env);
  ok((await call(good,"promo_use",{code})).ok&&(await call(late,"promo_use",{code})).ok,"оба игрока активировали код в отведённое окно");
  const pay=(uid,paid)=>Number(db.prepare("INSERT INTO payments(uid,item,p,stars,status,charge,created,paid) VALUES(?,'bal',?,50,'paid','sim',?,?)").run(uid,JSON.stringify({n:50}),at,paid).lastInsertRowid);
  const goodPay=pay(good,end-1), latePay=pay(late,end), second=pay(good,end-1);
  Date.now=()=>end+1000;
  await payApply(env,goodPay);await payApply(env,goodPay);await payApply(env,latePay);await payApply(env,second);
  const bonus=id=>JSON.parse(db.prepare("SELECT res FROM payments WHERE id=?").get(id).res).b;
  ok(bonus(goodPay)===100&&bonus(latePay)===0&&bonus(second)===0,"дедлайн по оплате, один бонус, позднее начисление разрешено");
  {const tiny=Number(db.prepare("INSERT INTO payments(uid,item,p,stars,status,charge,created,paid) VALUES(?,'bal',?,1,'paid','sim',?,?)").run(good,JSON.stringify({n:1}),at,end-1).lastInsertRowid);await payApply(env,tiny);ok(bonus(tiny)===0,"старый счёт на 1 ⭐ зачисляется без бонусов")}
  ok(!(await call(89402,"promo_use",{code})).ok&&(await call(late,"promo_x2")).res.bon===0,"просроченный код и активированный бонус исчезли");
}

sec("Тренировка и новые достижения");
{
  const uid=89420,opp=89421;
  await call(uid,"sync");
  const opened=await call(uid,"open");
  const card=db.prepare("SELECT id,xp FROM cards WHERE owner=? ORDER BY id DESC LIMIT 1").get(uid);
  const gain=await call(uid,"train",{id:card?.id});
  ok(opened.ok&&gain.ok&&db.prepare("SELECT xp FROM cards WHERE id=?").get(card?.id)?.xp===card?.xp+50,"тренер из карточки использует действующий серверный расчёт");
  ok(!(await call(uid,"ach",{id:"collector_1000"})).ok,"награда до порога закрыта");
  const u=db.prepare("SELECT state FROM users WHERE id=?").get(uid),st=JSON.parse(u.state);
  st.nOp=5000;
  db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(st),uid);
  db.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run("dc:claimed:test:ach:dspin",JSON.stringify({uid,how:"dspin"}));
  const legend=await call(uid,"ach",{id:"print_1"});
  const receipt=await call(uid,"ach",{id:"collector_5000"});
  const after=JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(uid).state);
  ok(legend.ok&&after.titles.includes("ach_print")&&receipt.ok&&after.prz.some(x=>x.pid==="ach:collector_5000"),"доказанный Особый прокрут выдаёт титул, старые открытия дают сундук");
  ok(!(await call(uid,"ach",{id:"collector_5000"})).ok,"сундук за достижение выдаётся один раз");
  const fight=db.prepare("INSERT INTO fights(att,def,t) VALUES(?,?,?)");
  for(let i=0;i<100;i++)fight.run(uid,opp,Date.now());
  ok((await call(uid,"ach_progress")).res.pvp===100&&(await call(uid,"ach",{id:"pvp_100"})).ok,"история PvP засчитывается в ветеранское достижение");
}

sec("30 новых Алмазных ошибок");
{
  const heroes=Object.keys(DIA_DEC5).map(Number);
  ok(heroes.length===30&&heroes.every(h=>isBase(h)&&DIA[h]===DIA_DEC5[h]),"тридцать новых позиций в общем алмазном пуле");
  const issued=new Map(Object.entries(DIA).map(([h,x])=>[Number(h),x.run]));
  const serials=new Set();
  const ctx={issuedOf:h=>issued.get(h)||0,nextNo:h=>{const n=(issued.get(h)||0)+1;issued.set(h,n);return n},
   snFree:n=>!serials.has(n),takeSn:n=>serials.add(n),newId:()=>"dia-proof-"+serials.size};
  for(const h of heroes)issued.set(h,DIA[h].run-1);
  const cards=heroes.map(()=>rollDia(ctx));
  ok(cards.every(c=>c?.f===DIA_F&&c.no===DIA[c.h].run)&&new Set(cards.map(c=>c.h)).size===30&&rollDia(ctx)===null,"все новые карты выпадают через обычный пул, исчерпанные тиражи пропускаются");
  let limited=false;
  try{makeDia(ctx,heroes[0])}catch(e){limited=true}
  ok(limited&&DIA_P.spin===.0005&&DIA_P.legend===.02&&DIA_P.empire===.03&&DIA_P.mythic===.05,"лимит защищён и шансы источников сохранены");
}

sec("Бонус за первое пополнение");
{
  const uid=89501,now=Date.UTC(2026,11,5,11,30);
  Date.now=()=>now;
  await call(uid,"sync");
  const seed=db.prepare("SELECT state FROM users WHERE id=?").get(uid),st=JSON.parse(seed.state);
  st.nOp=20;
  const save=()=>db.prepare("UPDATE users SET state=? WHERE id=?").run(JSON.stringify(st),uid);
  save();
  ok((await call(uid,"first_topup_offer")).res.until===0,"баннер закрыт до боя");
  st.firstTopupBattle=1;save();
  const offer=await call(uid,"first_topup_offer");
  ok(offer.res.until===0,"«Первая звезда» отключена: предложение не выдаётся и после боя");
  const pay=()=>Number(db.prepare("INSERT INTO payments(uid,item,p,stars,status,charge,created,paid) VALUES(?,'bal',?,1,'paid','sim',?,?)").run(uid,JSON.stringify({n:1}),now,now).lastInsertRowid);
  const p1=pay(),p2=pay();
  await Promise.all([payApply(env,p1),payApply(env,p2)]);
  const total=db.prepare("SELECT SUM(json_extract(res,'$.b')) AS n FROM payments WHERE uid=?").get(uid).n;
  ok(!total&&(await call(uid,"first_topup_offer")).res.until===0,"пополнение на 1 ⭐ не даёт бонуса +50, предложения нет");
}

sec("11 декабря — билеты, снежинки, 25 заданий и канал");
{
 const uid=914111, start=Date.UTC(2026,11,11,8);
 let now=start;
 Date.now=()=>now;
 await call(uid,"sync");
 await tkAct(env,uid,"duel",2,"dec11",now);
 const r=(await call(uid,"tk_ping")).res, q=(await call(uid,"dt7_get")).res;
 ok(r.id==="tk20261211"&&r.n===2&&r.winter?.n===4,"билеты и двойные снежинки отдельно",r.id);
 ok(r.prizes.every((v,i)=>v.endsWith([300,200,100][i]+" ⭐")),"призы 300/200/100");
 ok(q.id==="dq1211"&&q.on&&q.tasks.length===25,"доступны 25 заданий");
 const saved=globalThis.fetch,sent=[];
 globalThis.fetch=async(url,o)=>{sent.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:1}})};
 try{
  for(const minute of [29,30,31]){
   now=Date.UTC(2026,11,11,6,minute);
   await dq11Post({...env,NOTIFY_TEST:true});
   ok(sent.length===(minute===29?0:1),"расписание 09:"+minute);
  }
  ok(sent[0]?.animation?.includes("dq-2026-12-10.mp4")&&sent[0].caption.length<1024,"видео к заданиям");
  sent.length=0;
  for(const t of [start,Date.UTC(2026,11,11,11,30),Date.UTC(2026,11,11,17,30),r.end]){
   now=t;
   for(let k=0;k<2;k++)await tk11Posts({...env,NOTIFY_TEST:true});
  }
  ok(sent.length===3&&new Set(sent.map(x=>x.caption)).size===3&&new Set(sent.map(x=>x.photo)).size===3&&sent.every(x=>x.photo&&x.caption.length<1024&&r.prizes.every(v=>x.caption.includes(v))),"три разных поста без дублей",sent.length);
 }finally{globalThis.fetch=saved}
 await tkAct(env,uid,"duel",2,"late11",now);
 ok((await call(uid,"tk_ping")).res.n===2,"в 22:00 приём билетов закрыт");
}

sec("12 декабря — 30 заданий, Маршрут дня и фото по расписанию");
{
 const uid=914120;let now=Date.UTC(2026,11,13,21,0);
 Date.now=()=>now;
 await call(uid,"sync");
 const beforeReg=(await call(uid,"tower_arena_get")).res;
 now=Date.UTC(2026,11,13,21,1);
 const afterReg=(await call(uid,"tower_arena_get")).res;
 ok(beforeReg&&afterReg&&afterReg.regOpen===now,"Арена 14.12, запись с 00:01",JSON.stringify(afterReg).slice(0,200));
 now=Date.UTC(2026,11,12,5);
 const get=async()=>(await call(uid,"dt7_get")).res;
 const Q=await get();
 ok(Q.id==="dq1212"&&Q.tasks.length===30&&Q.milestones.length===2,"30 заданий и две остановки");
 const source=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {dec14Posts,invTick};";
 const mod=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
 const org=globalThis.fetch,sent=[];
 globalThis.fetch=async(url,o)=>{sent.push([url,JSON.parse(o.body)]);return Response.json({ok:true,result:{message_id:9000+sent.length}})};
 try{
  const E={...env,NOTIFY_TEST:true,BOT_TOKEN:"fake"};
  now=Date.UTC(2026,11,13,21,1);await mod.invTick(E);
  for(const [d,h,m] of [[13,21,1],[13,21,5],[14,6,0],[14,9,0],[14,12,0],[14,17,0],[14,17,30]]){
   now=Date.UTC(2026,11,d,h,m);
   await Promise.all([mod.dec14Posts(E),mod.dec14Posts(E)]);
  }
  ok(sent.length===7&&sent.every(([url,x])=>url.endsWith("/sendPhoto")&&x.caption.length<=1024),"14.12: семь постов дня с фото, без дублей",sent.length);
 }finally{globalThis.fetch=org}
 now=Date.UTC(2026,11,12,17,30);
 const put=db.prepare("INSERT INTO tk_events(cid,uid,ev,g,t,n,token) VALUES(?,?,?,?,?,?,?)");
 // The aggregate uses existing action receipts; cover exact day boundaries.
 for(const [i,h,m,n] of [[1,8,59,90],[2,9,0,17],[3,15,0,90]])put.run("wb2026",uid,"dec12-check"+i,"spin@2026-12-12",Date.UTC(2026,11,12,h,m),n,"dec12-check"+i);
 const P=await get();
 ok(P.tasks.find(x=>x.k==="daySpin").n===17,"дневной слот берёт только 12:00–17:59 по Минску");
 ok(!(await call(uid,"dt7_claim",{k:"route10"})).ok,"этап без заданий недоступен");
 for(const task of P.tasks.slice(0,10))db.prepare("INSERT INTO kv(k,v) VALUES(?,'1')").run("dq1212:"+uid+":"+task.k);
 const bal=()=>db.prepare("SELECT gift_spins n FROM users WHERE id=?").get(uid).n;
 const prev=bal(),wins=await Promise.all([call(uid,"dt7_claim",{k:"route10"}),call(uid,"dt7_claim",{k:"route10"})]);
 ok(wins.filter(w=>w.ok).length===1&&bal()===prev+10,"этап выдаёт +10 ровно один раз");
 ok(!(await call(uid,"dt7_claim",{k:"fin"})).ok,"этап не считается отдельным заданием для финала");
 Date.now=realNow;
}

sec("Зачёт ограниченных попыток с полуночи");
{
 const uid=914112,other=914113,midnight=Date.UTC(2026,11,10,21);
 let now=TK11.start+60000;
 Date.now=()=>now;
 await call(uid,"sync");await call(other,"sync");
 await tkAct(env,uid,"exp_claim",3,"yesterday",midnight-1);
 for(let j=0;j<3;j++)await tkAct(env,uid,"exp_claim",3,"exp"+j,midnight+j);
 await tkAct(env,uid,"duel",2,"earlyfight",midnight+10);
 await tkAct(env,uid,"tower_fight",2,"earlytower",midnight+11);
 await tkAct(env,uid,"kn_duel",3,"earlykn",midnight+12);
 await tkAct(env,uid,"dga_fight",2,"earlydga",midnight+13);
 await tkAct(env,other,"streak",5,"login11",midnight);
 for(const [a,n] of [["dg_morning",3],["dg_nest",5],["dg_exp_end",5]])await tkAct(env,other,a,n,a,midnight+100);
 const friend=914114;
 await call(friend,"sync");
 db.prepare("UPDATE users SET ref=?,created=? WHERE id=?").run(other,midnight+10,friend);
 await tkAct(env,other,"ref",10,"ref:"+friend,midnight+200,friend);
 await tkAct(env,uid,"tower_fight",2,"aftertower",TK11.start);
 await tkAct(env,uid,"dg_tap",19,"pet1",midnight+20);
 await tkAct(env,uid,"dg_tap",1,"pet2",now);
 await tkAct(env,uid,"dg_play",5,"play1",midnight+21);
 await tkAct(env,uid,"camp_tap",3200,"camp1",midnight+22);
 await tkAct(env,uid,"rk",3,"rk1",midnight+23,other);
 await tkAct(env,uid,"min",1,"time1",midnight+24);
 db.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)").run("restored:tk20261211:limited","1");
 db.prepare("INSERT INTO tk_k(cid,uid,k,n) VALUES(?,?,?,?)").run("tk20261211",uid,"kn@2026-12-11",3);
 db.prepare("UPDATE tk SET n=n+3 WHERE uid=? AND cid=?").run(uid,"tk20261211");
 const prev=(await call(uid,"tk_ping")).res;
 await tk11Restore(env);await tk11Restore(env);
 const after=(await call(uid,"tk_ping")).res,q=(await call(uid,"dt7_get")).res;
 ok(prev.n===5&&after.n===61&&after.winter.n===prev.winter.n,"утро с боями без вчерашних и дублей, зимний счёт прежний",after.n);
 const alt=(await call(other,"tk_ping")).res;
 ok(alt.n===28,"зачёт второму игроку без входа после старта зачёта",alt.n);
 for(const [k,v] of Object.entries({morning:3,nest:5,dgexp:5,ref:10,login:5}))ok(alt.caps.find(c=>c.k===k).have===v,"зачёт "+k);
 ok(q.tasks.find(x=>x.k==="dg").n===10,"поглаживания считаются поштучно");
 for(const [k,v] of Object.entries({fight:2,rk:3,pet:1,play:5,camp:31,time:1,tower:4,kn:3,dga:2,exp:9}))ok(after.caps.find(c=>c.k===k).have===v,"зачёт "+k);
 ok(["tower","kn","dga","exp"].every((k,i)=>q.tasks.find(x=>x.k===k).n===[2,1,1,2][i]),"счётчики заданий за весь день");
 await tkAct(env,uid,"exp_claim",3,"extra",now);
 ok((await call(uid,"tk_ping")).res.n===61,"дневной лимит походов сохранён");
}

sec("Похищение сокровищ");
{
 const a=912451,b=912452,at=Date.UTC(2026,11,11,15),end=Date.UTC(2026,11,11,20,59);
 let t=at-1;Date.now=()=>t;
 for(const id of [a,b])await call(id,"sync");
 ok(!(await call(a,"vault_get")).ok,"закрыто до 18");
 t=at;
 const p={rev:0,c:[],m:["s","d","c"],t:"rush"};
 const saved=globalThis.fetch,msg=[];
 globalThis.fetch=async(url,o)=>{msg.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:12}})};
 try{
  await vaultTick({...env,NOTIFY_TEST:true});await vaultTick({...env,NOTIFY_TEST:true});
  ok(msg.length===1&&msg[0].photo.includes("vault1211.png")&&msg[0].caption.length<1024,"один пост с фотографией");
 }finally{globalThis.fetch=saved}
 const ids=[0,1,2].map(h=>Number(db.prepare("INSERT INTO cards(owner,h,f,no,sn,v,stats,created,how) VALUES(?,?,0,1,?,500,?,?,?)").run(a,h,"vf1211"+h,"[70,80,90,75,80]",at,"test").lastInsertRowid));
 const list=await call(a,"vault_get");
 ok(ids.every(id=>list.res.cards.some(c=>c.id===id)),"свои карты в выборе");
 const both=await Promise.all([a,b].map(id=>call(id,"vault_take",{...p,c:id===a?ids:[]})));
 ok(both.filter(x=>x.res?.grant===120).length===1,"ровно один первый захват",both.map(x=>x.err));
 const first=both[0].ok?a:b,other=first===a?b:a;
 p.rev=1;
 ok(!(await call(other,"vault_take",p)).ok,"защита 3 минуты");
 t+=180000;
 ok(!(await call(other,"vault_take",{...p,c:[-1]})).ok,"чужие карты не проходят");
 const grants={};let count=0;
 for(let i=0;i<14;i++){
  const s=(await call(a,"vault_status")).res;
  const who=s.mine?b:a;
  t=Math.max(t+3100,s.until);
  const hit=await call(who,"vault_take",{...p,rev:s.rev});
  if(!hit.ok){console.log(hit.err);break}
  grants[who]=(grants[who]||0)+hit.res.grant;count++;
 }
 ok(count===14&&grants[other]===20&&!grants[first],"14 боёв без лимита и без повторных прокруток",grants);
 t=end;
 const bal=()=>db.prepare("SELECT SUM(star_bal) n FROM users WHERE id IN (?,?)").get(a,b).n;
 const before=bal();
 await vaultTick(env);await vaultTick(env);
 const final=(await call(a,"vault_status")).res;
 ok(final.gold===1000&&final.winners.length===3&&bal()-before===1500,"три награды один раз",final.winners);
 ok(!(await call(other,"vault_take",p)).ok,"после 23:59 закрыто");
}
sec("ВЕРНИСЬ50");
{
 const day=Date.UTC(2026,11,10,21),code="ВЕРНИСЬ50";
 let t=day+10*3600000;Date.now=()=>t;
 const [old,late,active,off]=[812311,812312,812313,812314];
 db.exec("UPDATE users SET pm=0");
 t=day-10000;
 for(const uid of [old,late,active,off])await call(uid,"sync");
 t=day+10*3600000;
 db.prepare("UPDATE users SET pm=1 WHERE id IN (?,?,?)").run(old,late,active);
 await call(active,"sync");
 const saved=globalThis.fetch, sent=[];
 globalThis.fetch=async(url,o)=>{sent.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:7}})};
 try{
  await ret11Tick({...env,NOTIFY_TEST:true});t+=2000;await ret11Tick({...env,NOTIFY_TEST:true});
 }finally{globalThis.fetch=saved}
 ok(sent.length===2&&sent[0].chat_id===old&&sent[1].chat_id===late,"только отсутствующие и доступные боту, без дублей",sent.length);
 ok(!(await call(active,"promo_use",{code})).ok,"чужой код отклонён");
 const s=(await call(old,"sync")).S;
 const a=await call(old,"promo_use",{code});
 ok(a.ok&&a.S.spins===s.spins+40&&a.S.starBal===s.starBal+50&&!(await call(old,"promo_use",{code})).ok,"ровно 50 звёзд и 40 прокруток один раз",a.err);
 const report=(await call(ADMIN,"pcode_list")).res;
 ok(report.ret11.delivered===2&&report.ret11.returned===1&&report.ret11.activated===1&&report.list.find(x=>x.code===code)?.n===1,"список и статистика",report.ret11);
 t+=3598000;
 await call(late,"sync");
 ok(!(await call(late,"promo_use",{code})).ok,"через 60 минут код недоступен");
}
sec("Резиденции кланов");
{
 const a=811211,b=811212,d=811213,clan=91211;
 await Promise.all([a,b,d].map(uid=>call(uid,"sync")));
 db.prepare("INSERT INTO clans(id,name,name_key,owner,h,created) VALUES(?,?,?,?,?,?)").run(clan,"Север","north1211",a,1,Date.now());
 db.prepare("UPDATE users SET clan=?,star_bal=8000 WHERE id IN (?,?)").run(clan,a,b);
 const bal=id=>db.prepare("SELECT star_bal n FROM users WHERE id=?").get(id).n;
 const give=(uid,n,req=crypto.randomUUID(),item="lava")=>call(uid,"hall_give",{clan,item,n,req,final:true});
 const undo=(uid,n)=>call(uid,"hall_refund",{clan,item:"lava",n});
 const req=crypto.randomUUID();
 ok(!(await give(d,100)).ok&&!(await give(a,-1)).ok&&!(await give(a,50000)).ok&&!(await give(a,9000,crypto.randomUUID(),"gold")).ok&&bal(a)===8000,"неверная сумма, чужой клан и недостаток звёзд");
 ok(!(await call(a,"hall_give",{clan,item:"lava",n:100,req})).ok&&bal(a)===8000,"старый клиент без согласия не списывает звёзды");
 const r=await give(a,100,req);
 ok(r.ok&&!(await give(a,100,req)).ok&&bal(a)===7900,"взнос один раз",r.err);
 ok(!(await undo(a,100)).ok&&bal(a)===7900,"новый взнос нельзя вернуть через API");
 db.prepare("UPDATE hall_fund SET status=0 WHERE req=?").run(req);
 ok((await undo(a,100)).ok&&!(await undo(a,100)).ok&&bal(a)===8000,"возврат один раз");
 await give(b,500);await give(b,200,crypto.randomUUID(),"ice");
 db.prepare("UPDATE users SET clan=0 WHERE id=?").run(b);
 ok(bal(b)===7300,"оба взноса остаются в сборах после выхода");
 db.prepare("UPDATE users SET clan=? WHERE id=?").run(clan,b);
 await give(a,1499);
 const close=await Promise.all([give(a,1000),give(b,1000)]);
 ok(close.filter(x=>x.ok).length===1&&bal(a)+bal(b)===12801,"конкурирующие последние взносы",close.map(x=>x.err));
 const h=await call(a,"hall_get",{clan});
 ok(h.res?.owned.length===1&&h.res.owned[0].active&&!(await undo(a,1999)).ok&&!(await give(b,1)).ok,"открытие навсегда, повторная покупка запрещена",h.err);
 ok(db.prepare("SELECT SUM(stars) n FROM payments WHERE item='hall_lava' AND status='done' AND charge='bal'").get().n===2999,"покупки с баланса записаны ровно на цену оформления");
 const info=await call(a,"clan_info");
 ok(info.res?.clan?.hall==="lava"&&(await call(a,"sync")).S.hall==="lava","оформление в клане и профиле",info.err);
 ok(!(await call(b,"hall_equip",{clan,item:"lava",on:false})).ok&&(await call(a,"hall_equip",{clan,item:"lava",on:false})).ok,"только глава меняет оформление");
 ok((await give(b,3799,crypto.randomUUID(),"ice")).ok,"завершение сбора после возвращения игрока");
 db.prepare("UPDATE users SET clan=0 WHERE id=?").run(b);
 ok(!(await call(b,"sync")).S.hall&&(await call(a,"sync")).S.hall==="ice"&&bal(a)+bal(b)===9002,"при выходе оплаченный стиль остаётся в клане");
}
sec("Кланы — описание, заявка и переписка о вступлении");
{
 const owner=918101,contact=918102,applicant=918103,id=98101;
 for(const uid of [owner,contact,applicant])await call(uid,"sync");
 db.prepare("INSERT INTO clans(id,name,name_key,owner,h,created) VALUES(?,?,?,?,?,?)")
   .run(id,"Маяк","recruit_test_lighthouse",owner,1,Date.now());
 db.prepare("UPDATE users SET clan=? WHERE id IN (?,?)").run(id,owner,contact);
 db.prepare("UPDATE users SET nick='Кандидат' WHERE id=?").run(applicant);
 const preview=()=>call(applicant,"clan_join_info",{id});
 const save=(actor,uid,description)=>call(actor,"clan_recruit_set",{description,uid});
 const empty=await preview();
 ok(empty.res?.description===""&&empty.res?.contact.uid===owner,"пустое описание и глава как контакт");
 ok(!db.prepare("SELECT 1 FROM clan_req WHERE uid=?").get(applicant),"просмотр не отправляет заявку");
 ok(!(await save(contact,contact,"Описание")).ok&&!(await save(owner,applicant,"Чужой контакт")).ok&&!(await save(owner,contact,"https://t.me/other")).ok,"права, состав клана и фильтр ссылок");
 const source=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {clanRecruitReminderTick,dmApi};";
 const feature=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
 const originalFetch=globalThis.fetch,sent=[];
 const live={...env,NOTIFY_TEST:true,BOT_TOKEN:"fake"};
 globalThis.fetch=async(url,o)=>{sent.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:81}})};
 try{
   db.prepare("UPDATE users SET pm=1 WHERE id=?").run(owner);
   await Promise.all([feature.clanRecruitReminderTick(live),feature.clanRecruitReminderTick(live)]);
   ok(sent.filter(m=>m.chat_id===owner&&m.text.includes("Заполните описание")).length===1,"уведомление главе отправляется один раз");
 }finally{globalThis.fetch=originalFetch}
 const description="Ищем активных игроков.\nНовичкам поможем.";
 ok((await save(owner,contact,description)).ok,"глава сохраняет описание и контакт");
 const view=await preview();
 ok(view.res?.description===description&&view.res?.contact.uid===contact,"кандидат получает сохранённые данные");
 sent.length=0;
 globalThis.fetch=async(url,o)=>{sent.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:82}})};
 try{
   const dm=await feature.dmApi(live,{id:applicant},"dm_send",{uid:contact,text:"Хочу к вам в клан",recruitmentClan:id});
   const inbox=await call(contact,"dm_get",{uid:applicant});
   db.prepare("UPDATE users SET nick='Ответственный' WHERE id=?").run(contact);
   const reply=await feature.dmApi(live,{id:contact},"dm_send",{uid:applicant,text:"Расскажи о себе"});
   ok(dm.id&&reply.id&&inbox.res?.items.some(r=>r.text==="Хочу к вам в клан")&&sent.length===0,"сообщение и ответ остаются в игре, бот не отправляет переписку");
 }finally{globalThis.fetch=originalFetch}
 db.prepare("UPDATE users SET clan=0 WHERE id=?").run(contact);
 ok((await preview()).res?.contact.uid===owner,"контакт после выхода участника возвращается к главе");
 ok(!(await call(applicant,"dm_send",{uid:contact,text:"Повтор",recruitmentClan:id})).ok,"устаревший контакт отклонён");
 const request=await call(applicant,"clan_join",{id});
 ok(request.res?.req===1&&(await call(owner,"clan_info")).res?.reqs.some(r=>r.uid===applicant),"после подтверждения глава видит заявку");
 ok((await call(owner,"clan_accept",{uid:applicant})).ok&&db.prepare("SELECT clan FROM users WHERE id=?").get(applicant).clan===id,"глава принимает кандидата");
}
sec("Охота за печатями — дневной прогресс, загадка и награды");
{
  const uid=4741212, at=(h,m=0)=>Date.UTC(2026,11,12,h-3,m);
  let now=at(7,55);
  Date.now=()=>now;
  await call(uid,"sync");
  const event=db.prepare("INSERT INTO tk_events(cid,uid,ev,g,t,n,token) VALUES(?,?,?,?,?,?,?)");
  let idx=0;
  const record=(g,n,t=now)=>{const k="sh"+(++idx);event.run("wb2026",uid,k,g+"@2026-12-12",t,n,k)};
  record("fight",2);record("fight",2);record("fight",2);
  record("fight",2,at(0)-1);
  record("pet",3);record("camp",150);
  db.prepare("INSERT INTO act_u(d,k,uid,n) VALUES('2026-12-12','spin',?,15)").run(uid);
  const get=async()=>(await call(uid,"seal_hunt_get")).res;
  const claim=need=>call(uid,"seal_hunt_claim",{need});
  const answer=text=>call(uid,"seal_hunt_answer",{answer:text});
  ok((await get()).count===0,"действия не открывают печати раньше срока");
  now=at(8);ok((await get()).count===1,"утренние бои учитываются с 08:00");
  now=at(11);ok((await get()).count===2,"утренние открытия карт учитываются с 11:00");
  ok(!(await claim(3)).ok&&!(await answer("яма")).ok,"преждевременная выдача и ответ отклоняются");
  now=at(14);
  const startSpins=(await call(uid,"sync")).S.spins;
  const results=await Promise.all([claim(3),claim(3)]);
  ok(results.filter(r=>r.ok).length===1&&(await call(uid,"sync")).S.spins===startSpins+10,"ровно 10 прокруток при двух запросах");
  now=at(17);
  ok((await claim(4)).ok&&!(await claim(4)).ok&&JSON.parse(db.prepare("SELECT state FROM users WHERE id=?").get(uid).state).prz.some(x=>x.k==="small"&&x.pid==="seal-hunt:2026-12-12:4"),"Малый сундук появился в призах один раз");
  now=at(20);
  ok(!(await answer("не знаю")).ok&&(await answer("Яма!")).res?.count===5,"верный ответ открывает пятую печать");
  ok((await claim(5)).ok&&(await call(uid,"sync")).S.frames.includes("seal_hunter"),"рамка сохраняется в профиле");
  now=at(24);
  ok((await get()).on&&(await get()).count===5,"пятая печать и награды остаются на второй день");
  now=at(48);
  ok(!(await get()).on&&!(await claim(5)).ok,"в полночь Охота закрывается");
}
sec("ЗИМА30 — рассылка, подарок и срок пополнения");
{
  const start=Date.UTC(2026,11,12,10),end=start+3*36e5,early=471201,late=471202,micro=471203;
  let now=start;
  Date.now=()=>now;
  for(const uid of [early,late,micro])await call(uid,"sync");
  db.prepare("UPDATE users SET pm=0").run();
  db.prepare("UPDATE users SET pm=1 WHERE id=?").run(early);
  const workerSource=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {winterRushTick};";
  const feature=await import("data:text/javascript;base64,"+Buffer.from(workerSource).toString("base64"));
  const dm=[],saved=globalThis.fetch;
  globalThis.fetch=async(url,o)=>{dm.push(JSON.parse(o.body));return Response.json({ok:true,result:{message_id:1212}})};
  try{
    await feature.winterRushTick({...env,BOT_TOKEN:"fake",NOTIFY_TEST:true});
    now=start+100;
    await feature.winterRushTick({...env,BOT_TOKEN:"fake",NOTIFY_TEST:true});
    const reboot=await import("data:text/javascript;base64,"+Buffer.from(workerSource+"\n// restart").toString("base64"));
    await reboot.winterRushTick({...env,BOT_TOKEN:"fake",NOTIFY_TEST:true});
    ok(dm.filter(m=>m.chat_id===early&&m.text.includes("16:00:00")).length===1,
      "сообщение один раз, только с включёнными уведомлениями и точным дедлайном");
    const reports=dm.filter(m=>m.chat_id===ADMIN&&m.text.includes("Рассылка «ЗИМА30» завершена"));
    ok(reports.length===1&&reports[0].text.includes("1 игрокам")&&dm.length===2,
      "отчёт главному админу считает доставку без дубля после перезапуска");
  }finally{globalThis.fetch=saved}
  const code="ЗИМА30",balance=()=>db.prepare("SELECT star_bal,gift_spins FROM users WHERE id=?").get(early);
  const before=balance();
  const res=await Promise.all([call(early,"promo_use",{code}),call(early,"promo_use",{code})]);
  ok(res.filter(r=>r.ok).length===1&&balance().gift_spins===before.gift_spins+30&&balance().star_bal===before.star_bal+50,
    "30 прокруток и 50 звёзд начисляются один раз");
  await call(late,"promo_use",{code});await call(micro,"promo_use",{code});
  const pay=(uid,amount,paid)=>Number(db.prepare("INSERT INTO payments(uid,item,p,stars,status,charge,created,paid) VALUES(?,'bal',?,?,'paid','sim',?,?)")
    .run(uid,JSON.stringify({n:amount}),amount,start,paid).lastInsertRowid);
  const good=pay(early,500,end-1),repeated=pay(early,500,end-1),expired=pay(late,500,end),small=pay(micro,499,end-1);
  now=end;
  ok(!(await call(141212,"promo_use",{code})).ok&&(await call(late,"promo_x2")).res.bon===0,"ровно через три часа код и ожидающий бонус исчезают");
  for(const id of [good,good,repeated,expired,small])await payApply(env,id);
  const b=id=>JSON.parse(db.prepare("SELECT res FROM payments WHERE id=?").get(id).res).b;
  ok(b(good)===1000&&b(repeated)===0&&b(expired)===0&&b(small)===0,"тысяча только за один платёж от 500 до дедлайна");
  ok((await call(early,"tk_ping")).res.id==="wb2026","старая гонка скрыта, Зимняя битва доступна");
}
sec("Десять оттисков — пороги, честный финиш, тираж и цена");
{
 const text=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {imprintTick,imprintPosts,imprintCheckProfile,imprintAward,imprintRecord,TEN_IMPRINTS,priceOf,cardUpgradeCap,STAR_V};";
 const H=await import("data:text/javascript;base64,"+Buffer.from(text).toString("base64"));
 let time=Date.UTC(2026,11,13,10);
 Date.now=()=>time;
 const uids=Array.from({length:12},(_,i)=>9012120+i);
 for(const uid of uids)await call(uid,"sync");
 await H.imprintTick(env);
 const postEnv={...env,BOT_TOKEN:"fake",NOTIFY_TEST:true,CHANNEL:"@test"};
 const postFetch=globalThis.fetch,posts=[];
 const catchPost=async(url,o)=>{
   posts.push([url,JSON.parse(o.body)]);
   return Response.json({ok:true,result:{message_id:100+posts.length}});
 };
 globalThis.fetch=catchPost;
 try{
   await H.imprintPosts(postEnv);
   ok(posts.length===0,"анонс не выходит сразу при старте");
   time+=15*60e3;
   await Promise.all([H.imprintPosts(postEnv),H.imprintPosts(postEnv)]);
   ok(posts.length===1&&posts[0][0].endsWith("/sendPhoto")&&posts[0][1].photo.endsWith("ten-imprints-launch.jpg"),"первый анонс с фото, один раз");
 }finally{globalThis.fetch=postFetch}
 const candidate=uids[0];
 const first=await call(candidate,"imprint_get");
 ok(first.ok&&first.res.left===10&&first.res.tasks.length===20&&!first.res.question,"все задания и 10 карт видны, загадка закрыта",first.err||first.res?.on);
 ok(!(await call(candidate,"imprint_answer",{answer:"имя"})).ok,"ответ не обходит условия");
 const P={};
 const n=(a,r,p={},ctx={})=>H.imprintRecord(a,r,p,{now:time,oppUid:2,...ctx},P,time);
 for(let j=0;j<4;j++)n("duel",{w:2,l:1});
 n("duel",{w:2,l:1},{mode:1});
 n("duel",{w:2,l:1},{mode:1},{recovery:true});
 n("open_multi",{cards:[{},{}]});
 n("assemble",{card:{h:1}});n("assemble",{card:{h:1}});
 ok(P.tenImprints.fight===4&&P.tenImprints.fightWins===2&&P.tenImprints.stake===1&&P.tenImprints.spin===2&&P.tenImprints.assemble.length===1,
   "обычные бои, повторный соперник, ставки, реванши, массовое открытие и дубли сборки");
 db.prepare("UPDATE users SET state=json_set(state,'$.tenImprints',json(?)) WHERE id=?").run(JSON.stringify({
   fight:300,ordinaryOpponents:Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,2])),stake:25,stakeWins:10,spin:800,camp:12500,assemble:[1,2],exp:8,dragonBattles:35,dragonExp:4,tower:33,conqBattles:21}),candidate);
 for(let j=0;j<35;j++)db.prepare("INSERT INTO kn_duels(a,b,win,ha,hb,combo,day,t,r) VALUES(?,?,1,0,0,0,'2026-12-12',?,'[]')").run(candidate,uids[1],time);
 for(let j=0;j<16;j++)db.prepare("INSERT INTO b3_log(t,a,d,win,crown,n,dr,data) VALUES(?,?,?,1,0,1,0,'{}')").run(time,candidate,uids[1]);
 for(let j=0;j<10;j++)db.prepare("INSERT INTO rm(a,b,ghost,st,phase,applied,created) VALUES(?,?,0,?,'done',1,?)").run(candidate,uids[1+(j%5)],JSON.stringify({win:"a"}),time);
 const morning=Date.UTC(2026,11,12,5);
 const receipt=db.prepare("INSERT INTO tk_events(cid,uid,ev,g,t,n,token) VALUES('wb2026',?,?,?,?,?,?)");
 for(const [name,size] of [["tower",2],["tower",2],["conq",2],["dga",2]]){
   const key="imprint-morning-"+crypto.randomUUID();
   receipt.run(candidate,key,name+"@2026-12-12",morning,size,key);
 }
 const morningState=await call(candidate,"imprint_get");
 ok(morningState.res?.tasks.find(t=>t.key==="tower")?.n===35&&morningState.res.tasks.find(t=>t.key==="conq")?.n===22,
   "утренние этажи и бои дополняют старые счётчики без двойного зачёта");
 const oneDay=await call(candidate,"imprint_get");
 ok(oneDay.res?.tasks.find(t=>t.key==="knightDays")?.n===1&&oneDay.res?.tasks.find(t=>t.key==="rankedDays")?.n===1&&!oneDay.res.question,
   "даже при полном общем прогрессе один боевой день не открывает загадку");
 // Use verified records from the previous Minsk day to complete the new tasks.
 const yesterday=time-864e5;
 for(let i=0;i<5;i++)db.prepare("INSERT INTO kn_duels(a,b,win,ha,hb,combo,day,t,r) VALUES(?,?,1,0,0,0,'2026-12-12',?,'[]')").run(candidate,uids[1],yesterday);
 for(const peer of uids.slice(1,3))db.prepare("INSERT INTO rm(a,b,ghost,st,phase,applied,created) VALUES(?,?,0,?,'done',1,?)").run(candidate,peer,JSON.stringify({win:"a"}),yesterday);
 const socialStart=time;
 for(const friend of uids.slice(1,4)){
   db.prepare("INSERT INTO friends(uid,fid,t) VALUES(?,?,?)").run(candidate,friend,time-1);
   db.prepare("INSERT INTO trades(kind,a,b,ac,status,t,done,av) VALUES('gift',?,?,?,'done',?,?,0)").run(candidate,friend,friend,time,time);
 }
 db.prepare("INSERT INTO trades(kind,a,b,ac,status,t,done,av) VALUES('gift',?,?,?,'done',?,?,0)").run(candidate,uids[1],42,time,time);
 db.prepare("UPDATE users SET ref=?,created=?,state=json_set(state,'$.nOp',15) WHERE id=?").run(candidate,time,uids[4]);
 const social=(await call(candidate,"imprint_get")).res;
 ok(social.tasks.find(t=>t.key==="gifts").n===3&&social.tasks.find(t=>t.key==="invite").n===1&&!social.question,"три разных друга, живой реферал и обязательная отметка");
 globalThis.fetch=async()=>Response.json({ok:true,result:{id:candidate,type:"private",bio:"Играю в @VoinyEpohBot"}});
 try{
   await H.imprintCheckProfile(postEnv,candidate);
   time=socialStart+864e5-1;
   await H.imprintCheckProfile(postEnv,candidate);
   ok(!(await call(candidate,"imprint_get")).res.tasks.find(t=>t.key==="mention").n,"отметка не засчитывается раньше 24 часов");
   time++;
   await H.imprintCheckProfile(postEnv,candidate);
   ok((await call(candidate,"imprint_get")).res.tasks.find(t=>t.key==="mention").n===1,"повторная проверка через сутки засчитывает отметку");
 }finally{time=socialStart;globalThis.fetch=postFetch}
 const ready=await call(candidate,"imprint_get");
 ok(ready.res?.ready&&ready.res?.question,"два подтверждённых дня открывают загадку",ready.err);
 ok(!(await call(candidate,"imprint_answer",{answer:"время"})).ok,"неверная загадка не тратит карту");
 const win=await Promise.all([call(candidate,"imprint_answer",{answer:"Имя"}),call(candidate,"imprint_answer",{answer:"Имя"})]);
 ok(win.filter(r=>r.ok).length===1&&win.find(r=>r.ok)?.res.mine.place===1,"два одновременных ответа. одна карта и первое место");
 const receipts=await Promise.allSettled(uids.slice(1).map(uid=>H.imprintAward(env,uid,time)));
 const stock=db.prepare("SELECT owner,h,sn,v FROM cards WHERE how='ten-imprints'").all();
 ok(receipts.filter(r=>r.status==="fulfilled").length===9&&stock.length===10&&new Set(stock.map(x=>x.owner)).size===10&&new Set(stock.map(x=>x.h)).size===10,
   "десять отдельных владельцев и десять уникальных карт при конкуренции",{size:stock.length,errors:receipts.filter(r=>r.reason).slice(0,2).map(r=>String(r.reason))});
 ok((await call(candidate,"imprint_get")).res?.closed,"после десятой выдачи открыты итоги");
 ok(stock.every(x=>{const cap=HEROES[x.h][4].imprintCap;const c={h:x.h,f:4,v:1e9};H.cardUpgradeCap(c);
   return cap>=3e6&&cap<=7e6&&c.v===cap&&Math.abs(x.v*H.STAR_V**5-cap)<1}),"оценка при 5★ в диапазоне 3–7 млн, кап ограничивает и слияния");
 globalThis.fetch=catchPost;
 try{
   time+=24*36e5-1;
   await H.imprintPosts(postEnv);
   ok(posts.length===1,"второй пост ожидает 24 часа");
   time++;
   const restarted=await import("data:text/javascript;base64,"+Buffer.from(text+"\n// another process").toString("base64"));
   await Promise.all([H.imprintPosts(postEnv),restarted.imprintPosts(postEnv)]);
   ok(posts.length===2&&posts[1][0].endsWith("/sendPhoto")&&posts[1][1].photo.endsWith("ten-imprints-route.jpg")&&posts[1][1].caption.includes("ВСЕ ДЕСЯТЬ"),
     "на второй день своё фото, итоги при закрытом пуле, без дубля после перезапуска");
   ok(posts.every(([,m])=>m.caption.length<=1024&&m.reply_markup.inline_keyboard[0][0].url.endsWith("startapp=imprints")),
     "обе подписи помещаются в Telegram и ведут во вкладку события");
 }finally{globalThis.fetch=postFetch}
 Date.now=realNow;
}
sec("Копировальня — обмен лишних ключей");
{
 const uid=4712912;
 await call(uid,"sync");
 db.prepare("UPDATE users SET state=json_set(state,'$.ink',11,'$.inkUsed',1) WHERE id=?").run(uid);
 const start=(await call(uid,"sync")).S.spins;
 const attempts=await Promise.all([call(uid,"ink_exchange"),call(uid,"ink_exchange")]);
 const end=await call(uid,"sync");
 ok(attempts.filter(r=>r.ok).length===1&&end.S.spins===start+15&&end.S.ink===6,"5 ключей за 15 прокруток один раз за день");
}
sec("Фотопост об обновлении оттисков");
{
 const source=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {imprintUpdatePost};";
 const load=async label=>(await import("data:text/javascript;base64,"+Buffer.from(source+"\n// "+label).toString("base64"))).imprintUpdatePost;
 const sent=[],saved=globalThis.fetch;
 globalThis.fetch=async(url,options)=>{sent.push([url,JSON.parse(options.body)]);return Response.json({ok:true,result:{message_id:313}})};
 try{
   const postEnv={...env,BOT_TOKEN:"fake",NOTIFY_TEST:true,CHANNEL:"@test"};
   const [first,restarted]=await Promise.all([load("first"),load("restart")]);
   await Promise.all([first(postEnv),restarted(postEnv)]);
   ok(sent.length===1&&sent[0][0].endsWith("/sendPhoto")&&sent[0][1].photo.endsWith("/ten-imprints-update.png")&&sent[0][1].caption.length<1024,"один фотопост после запуска, без дублей из двух процессов");
 }finally{globalThis.fetch=saved}
}
sec("Новые воины — снимок в 17:30 и пост с фото");
{
 const base=Date.UTC(2026,11,17,14,30);
 let when=base-60000;
 Date.now=()=>when;
 const names=["ТестовыйВоин","ТестовыйДозор","ПозднийИгрок"];
 for(let i=0;i<3;i++){
   if(i===2)when=base;
   const uid=71001301+i;
   await call(uid,"sync");
   db.prepare("UPDATE users SET nick=? WHERE id=?").run(names[i],uid);
 }
 when=base-1;
 ok(!(await call(71001301,"newcomer_wall")).res?.post,"до 17:30 итог дня не опубликован");
 when=base;
 const post=(await call(71001301,"newcomer_wall")).res?.post;
 ok(post.count===2&&post.names.join(",")===names.slice(0,2).join(","),"учтены только первые заходы до дедлайна",post);
 const source=readFileSync(path.join(dir,"worker.js"),"utf8")+"\nexport {newcomerChannelTick};";
 const load=async suffix=>(await import("data:text/javascript;base64,"+Buffer.from(source+suffix).toString("base64"))).newcomerChannelTick;
 const saved=globalThis.fetch,sent=[];
 globalThis.fetch=async(url,o)=>{sent.push([url,JSON.parse(o.body)]);return Response.json({ok:true,result:{message_id:54}})};
 try{
   const postEnv={...env,BOT_TOKEN:"fake",NOTIFY_TEST:true,CHANNEL:"@test"};
   const [a,b]=await Promise.all([load("// 1"),load("// 2")]);
   await Promise.all([a(postEnv),b(postEnv)]);
   ok(sent.length===1&&sent[0][0].endsWith("/sendPhoto")&&sent[0][1].caption.includes(names[0])&&!sent[0][1].caption.includes(names[2]),
     "один пост с фото и правильными никами при двух запусках");
   when=Date.UTC(2026,11,12,11,20);
   const immediate=await load("// first edition");
   await immediate(postEnv);
   const early=(await call(71001301,"newcomer_wall")).res?.post;
   ok(sent.length===2&&sent[1][1].caption.includes("До 14:20")&&early?.cutoff===when,
     "на 12 декабря первый пост выходит сразу с фактической отсечкой");
 }finally{globalThis.fetch=saved}
}
sec("Война за провинции");
{
  const a=71507001,b=71507002,c=71507003,day=Date.UTC(2026,11,14);
  let when=day+4*3600000+59*60000;
  Date.now=()=>when;
  const play=(uid,action,p={})=>call(uid,"province_"+action,{req:crypto.randomUUID(),...p});
  const cash=uid=>db.prepare("SELECT cash FROM users WHERE id=?").get(uid).cash;
  const keys=uid=>db.prepare("SELECT steel FROM kn_users WHERE uid=?").get(uid).steel;
  const scales=uid=>db.prepare("SELECT json_extract(state,'$.dg.sh') AS sh FROM users WHERE id=?").get(uid).sh;
  const snapshot=()=>db.prepare("SELECT id,owner,away,room_id FROM cards WHERE owner IN (?,?,?) ORDER BY id").all(a,b,c);
  const deck=uid=>Array.from({length:3},(_,i)=>Number(db.prepare(
    "INSERT INTO cards(owner,h,f,no,sn,v,stats,created) VALUES(?,0,0,?,?,0,?,?)"
  ).run(uid,uid*10+i,"province-test-"+uid+"-"+i,"[1300,1300,1300,1300,1300]",when).lastInsertRowid));
  for(const uid of [a,b,c])await call(uid,"sync");
  for(const uid of [a,b])db.prepare("UPDATE users SET cash=40000,state=json_set(state,'$.dg',json(?)) WHERE id=?")
    .run(JSON.stringify({b:0,name:"Тест",lv:1,xp:0,sat:80,satAt:when,inv:[],eq:{},sh:60,nid:0,t:when,ap:1}),uid);
  for(const uid of [a,b])db.prepare("INSERT INTO kn_users(uid,pow) VALUES(?,1200)").run(uid);
  const ids=deck(a),other=deck(b);
  const initial=await play(a,"get");
  ok(initial.ok&&initial.res.nodes.length===8&&initial.res.routes.length===8,"открывается пилотный маршрут",initial);
  const premature=await play(a,"attack",{id:0,ids});
  ok(!premature.ok&&/08:00/.test(premature.err),"до 08:00 штурм закрыт",premature);
  when=day+5*3600000;
  const duplicateDeck=await play(a,"attack",{id:0,ids:[ids[0],ids[0],ids[1]]});
  const foreign=await play(b,"attack",{id:0,ids});
  db.prepare("UPDATE cards SET room_id=999 WHERE id=?").run(ids[0]);
  const locked=await play(a,"attack",{id:0,ids});
  db.prepare("UPDATE cards SET room_id=NULL WHERE id=?").run(ids[0]);
  ok(!duplicateDeck.ok&&!foreign.ok&&!locked.ok,"чужие, повторные и занятые карты отклоняются");
  db.prepare("UPDATE users SET state=json_set(state,'$.dg.exp.end',?) WHERE id=?").run(when+60000,a);
  const awayDragon=await play(a,"scout",{id:0});
  db.prepare("UPDATE users SET state=json_remove(state,'$.dg.exp') WHERE id=?").run(a);
  const scouting=await play(a,"scout",{id:0});
  ok(!awayDragon.ok&&scouting.ok&&!scouting.res.nodes[0].defense,"дракон в походе заблокирован, разведка по таймеру",scouting);
  when+=600000;
  const before=await play(a,"get"),hidden=await play(b,"get");
  ok(before.res?.nodes[0].defense?.length===3&&!hidden.res?.nodes[0].defense,"разведка открывает гарнизон только своему игроку");
  const raid=await play(a,"raid",{id:0,moves:["s","d","c"]});
  ok(raid.res?.result?.win&&raid.res.nodes[0].raid>when,"победа рыцаря ослабляет заставу",raid);
  const cardsBefore=snapshot();
  const wins=await Promise.all([play(a,"attack",{id:0,ids}),play(b,"attack",{id:0,ids:other})]);
  ok(wins.filter(r=>r.ok&&r.res.result.win).length===1,"одновременный захват фиксирует одного владельца",wins);
  const winner=wins[0].ok&&wins[0].res.result.win?a:b, winnerDeck=winner===a?ids:other;
  const loser=winner===a?b:a, loserDeck=loser===a?ids:other;
  const shielded=await play(loser,"attack",{id:0,ids:loserDeck});
  ok(!shielded.ok&&/щит/.test(shielded.err),"соперник не может атаковать через щит",shielded);
  const capture=await play(winner,"attack",{id:1,ids:winnerDeck});
  ok(capture.ok&&capture.res.result.win&&capture.res.routes[0].owned,"владение двумя точками связывает торговый маршрут",capture);
  ok(JSON.stringify(snapshot())===JSON.stringify(cardsBefore),"захваты не меняют владение и блокировки карт");
  const beforeFort=cash(winner);
  const fort=await play(winner,"fortify",{id:0});
  ok(fort.ok&&fort.res.nodes[0].fort===1&&cash(winner)===beforeFort-800,"укрепление и списание монет атомарны",fort);
  const early=await play(winner,"claim",{id:0});
  ok(!early.ok,"доход доступен после часа владения");
  when=day+9*3600000+15*60000;
  const blocked=await play(winner,"claim",{id:0});
  ok(!blocked.ok,"в 12:15 по Минску угроза блокирует доход");
  const escort=await play(winner,"escort",{id:1,moves:["s","d","c"]});
  ok(escort.res?.result?.win&&escort.res.routes[0].claimable,"победа рыцаря восстанавливает доход",escort);
  const req=crypto.randomUUID(),coins=cash(winner),steel=keys(winner),sh=scales(winner);
  const claims=await Promise.all([play(winner,"claim",{id:0,req}),play(winner,"claim",{id:0,req})]);
  const replay=await play(winner,"claim",{id:0,req});
  const newAttempt=await play(winner,"claim",{id:0});
  ok(claims.some(r=>r.ok)&&replay.ok&&!newAttempt.ok&&cash(winner)===coins+7200&&keys(winner)===steel+1&&scales(winner)===sh+1,
    "доход начисляется один раз вместе со сталью и чешуёй",claims);
  const clanId=Number(db.prepare("INSERT INTO clans(name,name_key,owner,deputy) VALUES(?,?,?,?)").run("Тестовый дозор","province-test",a,b).lastInsertRowid);
  db.prepare("UPDATE users SET clan=? WHERE id IN (?,?)").run(clanId,a,b);
  const wrongLeader=await play(b,"target",{id:2,scope:"clan"});
  const target=await play(a,"target",{id:2,scope:"clan"});
  const shared=await play(b,"scout",{id:2,scope:"clan"});
  when+=600000;
  const ally=await play(a,"get",{scope:"clan"}),outsider=await play(c,"get");
  ok(!wrongLeader.ok&&target.res?.target===2&&shared.ok&&ally.res?.nodes[2].defense&&!outsider.res?.nodes[2].defense,
    "цель ставит глава, разведку видят соклановцы",ally);
  const wall=JSON.parse(db.prepare("SELECT v FROM kv WHERE k='province-war:v1:board'").get().v);
  wall.nodes[0].owner=wall.nodes[1].owner="clan:"+clanId;
  db.prepare("UPDATE kv SET v=? WHERE k='province-war:v1:board'").run(JSON.stringify(wall));
  when=day+12*3600000;
  const clanBefore=[cash(a),cash(b)];
  const clanIncome=await play(b,"claim",{id:0,scope:"clan"});
  ok(clanIncome.ok&&clanIncome.res.result.players===1&&cash(a)===clanBefore[0]&&cash(b)===clanBefore[1]+7200,
    "правая рука выдаёт награду только соклановцам с вкладом",clanIncome);
  when=day+21*3600000;
  const next=await play(a,"get",{scope:"clan"});
  ok(next.ok&&!next.res.used.attack&&!next.res.routes[0].claimed&&next.res.target===null,
    "полночь по Минску обновляет лимиты и доступность дохода");
}
sec("Покупка Звёздного дракона");
{
  const uid=71509001;
  await call(uid,"sync");
  db.prepare("UPDATE users SET star_bal=1100 WHERE id=?").run(uid);
  const h=HEROES.findIndex(H=>H[4].dgc&&H[2]===4);
  const buy=await call(uid,"pay_bal",{item:"star_dragon",stars:1,h:0,f:4});
  const cards=()=>db.prepare("SELECT h,f,stats,v,sn FROM cards WHERE owner=? AND how='star_dragon'").all(uid);
  const row=cards()[0];
  const paid=db.prepare("SELECT id,stars,status FROM payments WHERE uid=? AND item='star_dragon'").get(uid);
  ok(buy.ok&&paid?.stars===1100&&paid.status==="done"&&cards().length===1&&row.h===h&&row.f===0&&row.v===400
    &&JSON.stringify(JSON.parse(row.stats))===JSON.stringify(HEROES[h][4].p.map(n=>400+n*18)),
    "за 1100 звёзд выдана ровно одна карта с фиксированными характеристиками",buy.err);
  const noFunds=await call(uid,"pay_bal",{item:"star_dragon"});
  ok(!noFunds.ok&&cards().length===1,
    "вторая покупка при пустом балансе отклоняется");
  env.PAY_SIM="1";
  try {
    const invoice=await call(uid,"invoice",{item:"star_dragon"});
    const pid=invoice.res?.pid;
    ok(invoice.res?.stars===1100,"счёт Telegram использует цену 1100 звёзд",invoice);
    const sims=await Promise.all([call(uid,"pay_sim",{pid}),call(uid,"pay_sim",{pid})]);
    ok(sims.some(r=>r.res?.status==="done")&&cards().length===2&&cards()[0].sn!==cards()[1].sn,
      "один счёт выдаёт одну карту даже при повторной обработке",sims.map(r=>r.res?.status||r.err));
  } finally {
    delete env.PAY_SIM;
  }
}
sec("Гарантированные сеты дракона");
{
  {
    const u=71509108;
    await call(u,"sync");
    db.prepare("UPDATE users SET star_bal=25000 WHERE id=?").run(u);
    for(const [set,forge] of [["bronze",3],["steel",3],["legion",3],["imper",4],["gold",4],["gold",4]]){
      const r=await call(u,"pay_bal",{item:"knset",set,forge:1});
      const ids0=r.res?.res?.ids,ids=typeof ids0==="string"?JSON.parse(ids0):(ids0||[]);
      const row=db.prepare("SELECT count(distinct slot) n FROM kn_items WHERE owner=? AND set_id=? AND forge=? AND no<0 AND q=88 AND id IN (SELECT value FROM json_each(?))").get(u,set,forge,JSON.stringify(ids));
      ok(row.n===6,"Сет магазина "+set+" · 6 частей ковки "+forge,r);
    }
  }
  const uid=71509100;
  await call(uid,"sync");
  const set=async (k,action="pay_bal")=>call(uid,action,{item:"dgset",k,stars:1});
  const user=db.prepare("SELECT state,star_bal FROM users WHERE id=?");
  const dragon=()=>JSON.parse(user.get(uid).state).dg;
  const saveDragon=D=>db.prepare("UPDATE users SET state=json_set(state,'$.dg',json(?)),ver=ver+1 WHERE id=?").run(JSON.stringify(D),uid);
  const gear=(D,ids)=>D.inv.filter(it=>ids.includes(it.id));
  const missing=await set("night");
  ok(!missing.ok&&/получи дракона/.test(missing.err),"сет требует игрового дракона");
  saveDragon({b:6,nid:4,lv:12,xp:6000,sat:60,inv:[{id:9,s:"head",t:"fire",r:1,lv:2}],eq:{head:9},sh:80});
  db.prepare("UPDATE users SET star_bal=12000 WHERE id=?").run(uid);
  const bad=await set("__proto__");
  const fakeSkin=await call(uid,"invoice",{item:"dgskin",k:"constellation"});
  ok(!bad.ok&&!fakeSkin.ok,"неизвестный набор и отдельная покупка бонусного облика отклоняются");
  const first=await set("thunder");
  let D=dragon();
  const goods=first.res?.res?.ids||[];
  ok(first.res?.status==="done"&&user.get(uid).star_bal===10501&&goods.length===5&&D.inv.length===6
    &&new Set(gear(D,goods).map(it=>it.s)).size===5&&gear(D,goods).every(it=>it.t==="storm"&&it.r===2&&it.lv===0)
    &&D.eq.head===9&&D.inv[0].lv===2,"Громовой налёт: цена 1499, пять эпических деталей, текущая экипировка сохранена",first);
  const duplicate=await set("thunder");
  ok(!duplicate.ok&&user.get(uid).star_bal===10501,"повторная покупка того же комплекта отклонена");
  const racers=await Promise.all([set("night"),set("night")]);
  D=dragon();
  ok(racers.some(r=>r.res?.status==="done")&&user.get(uid).star_bal===8002&&D.inv.length===11
    &&D.inv.filter(it=>it.t==="shadow"&&it.r===3).length===5,"Ночной дозор: при двух одновременных покупках списана цена одного сета",racers.map(r=>r.res?.status||r.err));
  env.PAY_SIM="1";
  try{
    const quote=await set("crown","invoice");
    const pid=quote.res?.pid;
    const checkout={id:"dragon-crown",from:{id:uid},invoice_payload:"p"+pid,currency:"XTR"};
    const fetchBefore=globalThis.fetch,answers=[];
    globalThis.fetch=async (url,options)=>{
      answers.push({url,body:JSON.parse(options.body)});
      return Response.json({ok:true});
    };
    try {
      await preCheckout(env,{...checkout,total_amount:4998});
      await preCheckout(env,{...checkout,total_amount:4999});
    }finally{globalThis.fetch=fetchBefore}
    ok(answers.length===2&&answers.every(r=>r.url.endsWith("/answerPreCheckoutQuery"))
      &&answers[0].body.ok===false&&answers[1].body.ok===true,"Telegram Checkout принимает только точную сумму в XTR");
    const asks=await Promise.all([call(uid,"pay_sim",{pid}),call(uid,"pay_sim",{pid})]);
    D=dragon();
    ok(quote.res?.stars===4999&&asks.some(r=>r.res?.status==="done")&&D.inv.length===16
      &&D.inv.filter(it=>it.t==="gold"&&it.r===4&&it.lv===0).length===5&&D.skins.filter(k=>k==="constellation").length===1,
      "Корона созвездий: счёт Telegram на 4999, комплект и облик выдаются один раз",asks.map(r=>r.res?.status||r.err));
    const equipped=await call(uid,"dg_skin",{k:"constellation"});
    ok(equipped.ok&&dragon().skin==="constellation","купленный облик доступен в обликах дракона");
  }finally{delete env.PAY_SIM}
  // A payment already captured when the inventory fills must be refunded once.
  D=dragon();
  D.paidSets=D.paidSets.filter(k=>k!=="thunder");
  D.inv=Array.from({length:58},(_,i)=>({id:i+1,s:"head",t:"fire",r:0,lv:0}));
  saveDragon(D);
  const full=await set("thunder");
  ok(!full.ok&&/5 мест/.test(full.err),"при нехватке места счёт не создаётся");
  const balance=user.get(uid).star_bal;
  const pid=Number(db.prepare("INSERT INTO payments(uid,item,p,status,stars,charge,created,paid) VALUES(?, 'dgset', ?, 'paid',1499,'bal',?,?)")
    .run(uid,JSON.stringify({k:"thunder"}),Date.now(),Date.now()).lastInsertRowid);
  await Promise.all([payApply(env,pid),payApply(env,pid)]);
  const receipt=db.prepare("SELECT status FROM payments WHERE id=?").get(pid);
  ok(receipt.status==="refund"&&user.get(uid).star_bal===balance+1499&&dragon().inv.length===58,
    "если места стало мало после оплаты, возврат проходит ровно один раз");
}
sec("Вор Воинов Эпох — цена и Особый прокрут");
{
  const X=WORLD_THIEF_DAY,h=WORLD_THIEF_H;
  Date.now=()=>X.end-61000;
  ok(X.stars===4499&&X.start===Date.UTC(2026,11,13,14,45),"цена 4499 и открытие в 17:45 по Минску");
  ok(dcChance({h,until:X.end,ch:1,guarantee:1,gAt:X.start})===1/100000,
    "гарант и внешний параметр шанса не влияют на Вора даже перед закрытием");
  const c={h,f:4,v:9e6};cardUpgradeCap(c);
  ok(c.v===7000000,"стоимость после улучшений ограничена 7 миллионами");
  const u=71509500;
  await call(u,"sync");
  const live=await call(u,"dc_state");
  ok(live.res?.dc?.h===h&&live.res.on&&live.res.left.buy===1&&live.res.left.spin===1
    &&live.res.dc.ch===undefined,"доступны два отдельных экземпляра, шанс в витрине скрыт",live.res);
  db.prepare("UPDATE users SET star_bal=4499 WHERE id=?").run(u);
  const bought=await call(u,"pay_bal",{item:"daycard",h});
  const card=db.prepare("SELECT h,f,no,sn,v FROM cards WHERE owner=? AND h=?").get(u,h);
  ok(bought.res?.status==="done"&&card?.f===4&&card.no===1&&card.sn===X.snBuy[0]&&card.v===X.value,
    "за 4499 звёзд выдан первый экземпляр Вора",bought.err);
  const after=await call(u,"dc_state");
  ok(after.res?.left.buy===0&&after.res?.left.spin===1,"покупка не расходует экземпляр Особого прокрута");
  const v=71509501;
  await call(v,"sync");
  db.prepare("UPDATE users SET state=json_set(state,'$.dsp',3) WHERE id=?").run(v);
  const rand=Math.random;
  try{
   Math.random=()=>0.55;
   for(let i=0;i<2;i++)ok((await call(v,"dsp_roll")).res?.h===h,"Особый прокрут Вора");
  }finally{Math.random=rand}
  ok(db.prepare("SELECT count(*) n FROM kv WHERE k GLOB 'wt1213:entry:*'").get().n===1,"две попытки — одна запись");
  Date.now=()=>X.end-55000;
  const sent=[],old=globalThis.fetch;
  globalThis.fetch=async(url,opt)=>{sent.push(JSON.parse(opt.body));return Response.json({ok:true,result:{message_id:1}})};
  try{
    const e={...env,BOT_TOKEN:"test",NOTIFY_TEST:1,CHANNEL:"@test"};
    db.exec("SAVEPOINT early_win");
    try{
      db.prepare("INSERT INTO kv(k,v) VALUES(?,?)").run("dc:claimed:"+h+":dspin",JSON.stringify({uid:v,how:"dspin",t:X.end-90000}));
      await worldThiefTick(e);
      ok(sent.some(m=>m.caption?.includes("не понадобился"))&&!db.prepare("SELECT 1 FROM cards WHERE sn=?").get(X.snSpin[0]),"При раннем выпадении нет повторной выдачи");
    }finally{db.exec("ROLLBACK TO early_win; RELEASE early_win");sent.length=0}
    await Promise.all([worldThiefTick(e),worldThiefTick(e)]);
    await worldThiefTick(e);
    ok(sent.some(m=>m.chat_id===v)&&sent.filter(m=>m.chat_id==="@test").length===1,"Личное уведомление и один итог в канале",sent);
  }finally{globalThis.fetch=old}
  ok(db.prepare("SELECT owner FROM cards WHERE h=? AND sn=?").get(h,X.snSpin[0])?.owner===v,"ВЭ002 достаётся участнику");
  Date.now=()=>X.end;
  const closed=await call(u,"dc_state");
  ok(!closed.res?.on,"в полночь по Минску выпуск закрывается");
}
sec("Арена 13 декабря и совместный анонс");
{
  const uid=71509550, start=Date.UTC(2026,11,13,14,45);
  db.prepare("DELETE FROM kv WHERE k='tower_arena:arena-20261213'").run();
  Date.now=()=>start;
  await call(uid,"sync");
  const todayArena=await call(uid,"tower_arena_get");
  ok(todayArena.res?.phase==="reg"&&todayArena.res.open===Date.UTC(2026,11,13,18)
    &&todayArena.res.regClose===Date.UTC(2026,11,13,18,15),"13 декабря запись открыта, бои в 21:00 по Минску",todayArena);
  const oldFetch=globalThis.fetch, sent=[];
  globalThis.fetch=async(url,req)=>{
    sent.push({url,body:JSON.parse(req.body)});
    return Response.json({ok:true,result:{message_id:1213}});
  };
  const posts={...env,NOTIFY_TEST:true,CHANNEL:"@test"};
  try{
    await Promise.all([dec13ArenaCardPosts(posts),dec13ArenaCardPosts(posts)]);
    ok(sent.length===1&&sent[0].url.endsWith("/sendPhoto")&&sent[0].body.photo.endsWith("/dec13-arena-thief.jpg")
      &&sent[0].body.reply_markup.inline_keyboard[0].length===2&&sent[0].body.caption.includes("4 499"),
      "один совместный фотопост с двумя кнопками, без дублей");
    Date.now=()=>Date.UTC(2026,11,13,17,30);
    await dec13ArenaCardPosts(posts);
    ok(sent.length===2&&sent[1].url.endsWith("/sendPhoto")&&sent[1].body.caption.includes("21:00"),
      "в 20:30 по Минску публикуется фотонапоминание");
  }finally{globalThis.fetch=oldFetch}
  Date.now=()=>Date.UTC(2026,11,13,21,2);
  const tomorrowArena=await call(uid,"tower_arena_get");
  ok(tomorrowArena.res?.phase==="reg"&&tomorrowArena.res.open===Date.UTC(2026,11,14,18)
    &&tomorrowArena.res.regOpen===Date.UTC(2026,11,13,21,1),"Арена 14 декабря сохранила своё расписание");
}
Date.now = realNow;
console.log(`\n${fails === 0 ? "✅ ИВЕНТ РАБОТАЕТ" : "❌ ЕСТЬ ОШИБКИ"}: провалов ${fails}`);
process.exit(fails ? 1 : 0);
