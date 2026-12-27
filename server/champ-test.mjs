// Тест: чемпион Башни за каждую победу получает новую карту; доплата за 21–27.12; без двойной выдачи.
// Запуск: python3 tools/build_worker.py && node server/champ-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 26, 13, 0); Date.now = () => NOW;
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
const sent = []; let slow = 0; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} sent.push([String(u).split("/").pop(), b]); return new Response(JSON.stringify({ ok: true, result: { message_id: sent.length, chat: { id: 1 } } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) bad++; };
const text = x => x[1].caption || x[1].text || "", wait = ms => new Promise(r => setTimeout(r, ms)), kv = k => { const r = db.prepare("SELECT v FROM kv WHERE k=?").get(k); return r ? JSON.parse(r.v) : null; }, put = (k, v) => db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)").run(k, JSON.stringify(v));
const cards = u => db.prepare("SELECT id,h,f,sn,created FROM cards WHERE owner=? AND how='tower_champ' ORDER BY id").all(u), ticks = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(60); NOW += 5000; } };
const T0 = (d, m = 11) => Date.UTC(2026, m, d, 18); /* 21:00 по Минску */ const F = 5001, S = 5002, G = 5003;
NOW = Date.UTC(2026, 11, 13, 10); for (const u of [F, S, G]) await call(u, "sync"); db.exec("UPDATE users SET pm=1");
const tour = (wk, champ, t0, card) => ({ wk, phase: "done", top: [{ uid: F, name: "Fantom", place: 1 }, { uid: S, name: "SeFoon", place: 2 }, { uid: G, name: "Гость", place: 3 }], matches: {}, champion: champ, card, granted: card ? 1 : 0, note10: {}, t: t0, T0: t0 });
// неделя 07.12: Fantom выиграл первый раз и получил карту; неделя 14.12: другой чемпион, честно; неделя 21.12: снова Fantom, но показали старую
const give = async (uid, t) => { NOW = t; const had = cards(uid).map(c => c.id); put("tower_tour:TMP", null); const wk = new Date(t + 3 * 36e5 - 6 * 864e5).toISOString().slice(0, 10); put("tower_tour:" + wk, tour(wk, uid, t)); await call(uid, "tower_tour_get"); return [wk, cards(uid).filter(c => !had.includes(c.id))]; };
put("towerfix:2812", { t: 1 }); let [w1, c1] = await give(F, T0(13) + 31 * 6e4); ok(w1 === "2026-12-07" && c1.length === 1 && c1[0].f === 4, "первая победа: одна новая «Ошибка печати»", [w1, c1]); ok(kv("towerchamp:" + w1).id === c1[0].id && kv("tower_tour:" + w1).card.id === c1[0].id, "выдача отмечена по неделе");
await Promise.all([1, 2, 3, 4, 5].map(() => call(F, "tower_tour_get"))); ok(cards(F).length === 1, "повторные запросы второй карты не дают");
let [w2, c2] = await give(G, T0(20) + 31 * 6e4); ok(c2.length === 1, "другой чемпион получил свою"); const old = cards(F)[0];
// старая ошибка: в турнире 21.12 стоит карта прошлой победы
NOW = T0(27) + 5 * 36e5; put("tower_tour:2026-12-21", tour("2026-12-21", F, T0(27), { ...kv("tower_tour:" + w1).card, id: old.id })); db.prepare("DELETE FROM kv WHERE k='towerfix:2812'").run(); sent.length = 0;
await ticks(3); let n = cards(F); ok(n.length === 2 && n[1].f === 4 && n[1].id !== old.id && n[1].sn !== old.sn, "доплата: у Fantom вторая, новая «Ошибка печати», старая на месте", n); ok(cards(G).length === 1 && cards(S).length === 0, "честно получившим лишнего не дали"); const mine = sent.filter(x => x[1].chat_id === F && /Исправили ошибку Башни/.test(text(x))), adm = sent.filter(x => /доплачена новая карта/.test(text(x))); ok(mine.length === 1 && adm.length === 1, "сообщения игроку и админу по одному", [mine.length, adm.length]); if (process.env.SHOW) console.log(text(mine[0]) + "\n\n" + text(adm[0]));
ok(!sent.some(x => /^@/.test(String(x[1].chat_id)) && /ЧЕМПИОН БАШНИ/.test(text(x))), "в канал повторный пост не ушёл"); ok(kv("tower_tour:2026-12-21").card.id === n[1].id && kv("towerfix:2812"), "в турнире теперь новая карта"); NOW += 11 * 6e4; await ticks(3); ok(cards(F).length === 2, "второй раз не доплачивается");
// третья победа подряд, много зрителей одновременно
sent.length = 0; const t3 = Date.UTC(2027, 0, 3, 18, 31); NOW = t3; put("tower_tour:2026-12-28", tour("2026-12-28", F, t3)); await Promise.all([F, S, G, F, S, G].map(u => call(u, "tower_tour_get"))); await ticks(3); await call(F, "tower_tour_get"); n = cards(F); ok(n.length === 3, "третья победа: ровно одна новая карта, хотя экран открыли шестеро", n); ok(sent.filter(x => x[1].chat_id === F && /Ты чемпион Башни/.test(text(x))).length === 1 && sent.filter(x => /ЧЕМПИОН БАШНИ НЕДЕЛИ/.test(text(x))).length === 1, "поздравление и пост по одному разу");
// сбой выдачи: повторяется сама, админу пишет один раз
sent.length = 0; const t4 = Date.UTC(2027, 0, 10, 18, 31); NOW = t4; put("tower_tour:2027-01-04", tour("2027-01-04", S, t4)); db.exec("CREATE TRIGGER x1 BEFORE INSERT ON cards WHEN NEW.how='tower_champ' BEGIN SELECT RAISE(ABORT,'сбой'); END"); await ticks(4); ok(cards(S).length === 0 && sent.filter(x => /Не удалось выдать карту чемпиону/.test(text(x))).length === 1, "сбой: админу одно сообщение", sent.filter(x => /Не удалось/.test(text(x))).length); db.exec("DROP TRIGGER x1"); await ticks(3); ok(cards(S).length === 1, "после сбоя карта пришла сама", cards(S));
console.log(bad ? "✗ ошибок: " + bad : "✅ Карта чемпиона Башни: каждая победа — новая карта, доплата верна"); process.exit(bad ? 1 : 0);
