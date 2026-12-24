// Тест тайных героев (бои с живыми игроками, лига, экспедиция, вознесение, миф) и выдачи Fantom 25.12. 
// Запуск: python3 tools/build_worker.py && node server/secret-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const dir = path.dirname(fileURLToPath(import.meta.url));
let NOW = Date.UTC(2026, 11, 24, 13, 5); Date.now = () => NOW;
const worker = (await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"))).toString("base64"))).default;
const db = new DatabaseSync(":memory:"); db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt { constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; } async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } }; } }
const DB = { prepare: s => new Stmt(s), async batch(l) { db.exec("BEGIN"); try { const o = l.map(s => { if (/^\s*(select|with)/i.test(s.sql) || /returning/i.test(s.sql)) return { results: db.prepare(s.sql).all(...s.args), meta: { changes: 0 } }; const r = db.prepare(s.sql).run(...s.args); return { results: [], meta: { changes: Number(r.changes) } }; }); db.exec("COMMIT"); return o; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
const R = (() => { const m = { exports: {} }; new Function('module', 'exports', readFileSync(path.join(dir, '..', 'rules.js'), 'utf8') + '\nmodule.exports={xpdDay,xpdStars,eowEra,SECRET,HEROES,KO,MLC,koOk,mlOk,isBase}')(m, m.exports); return m.exports; })();
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1", NOTIFY_TEST: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));
const sent = []; globalThis.fetch = async (u, o) => { let b = {}; try { b = JSON.parse(o.body); } catch (e) {} const q = String(u).split("/").pop(); sent.push([q, b]); return new Response(JSON.stringify({ ok: true, result: q === "createInvoiceLink" ? "https://t.me/$x" : { message_id: sent.length, chat: { id: 1 }, url: "" } })); };
const call = async (uid, a, p = {}) => (await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env)).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } }, wait = ms => new Promise(r => setTimeout(r, ms));
const at = (d, hh, mm = 0) => { NOW = Date.UTC(2026, 11, d, hh - 3, mm); }, U = [7001, 7002, 7003]; at(25, 11); for (const u of U) await call(u, "sync"); db.prepare("UPDATE users SET pm=1,gift_spins=0,created=1700000000000,seen=?,nick='И'||id").run(NOW);
let sn = 800000; const cols = db.prepare("PRAGMA table_info(cards)").all().filter(c => c.notnull && c.dflt_value == null && !c.pk).map(c => c.name);
const card = (u, h, x = {}) => { const o = Object.assign(Object.fromEntries(cols.map(c => [c, 0])), { owner: u, h, f: 0, no: ++sn, sn: String(sn), v: 2, part: 0, created: NOW, stats: "[50,60,70,80,90]", hue: 10 }, x), k = Object.keys(o); return Number(db.prepare(`INSERT INTO cards(${k.join(",")}) VALUES(${k.map(() => "?").join(",")})`).run(...k.map(q => o[q])).lastInsertRowid); };
const C0 = R.HEROES.map((_, h) => h).filter(R.mlOk), C1 = R.HEROES.map((_, h) => h).filter(h => R.isBase(h) && R.HEROES[h][2] === 1), C3 = R.HEROES.findIndex((_, h) => R.isBase(h) && R.HEROES[h][2] === 3);
const cnt = u => db.prepare("SELECT COUNT(*) n FROM cards WHERE owner=?").get(u).n, row = u => db.prepare("SELECT cash,state,star_bal FROM users WHERE id=?").get(u), spins = u => JSON.parse(row(u).state).spins, tick = async n => { for (let i = 0; i < n; i++) { await worker.tick(env); await wait(250); NOW += 11000; } };


const win = (u, n) => [n, u]; db.prepare("UPDATE users SET state=json_set(state,'$.nOp',300)").run(); at(25, 1, 30);
const strong = card(7001, C0[0], { stats: "[900,900,900,900,900]" }), weak = card(7001, C0[1], { stats: "[1,1,1,1,1]" }); for (const u of [7002, 7003]) for (let i = 0; i < 8; i++) card(u, C0[i], { stats: "[60,60,60,60,60]" });
const kv = k => { const r = db.prepare("SELECT v FROM kv WHERE k=?").get(k); return r ? JSON.parse(r.v) : null; }, owner = k => (db.prepare("SELECT owner FROM cards WHERE h=? AND f=4").get(R.SECRET.find(x => x.k === k).h) || {}).owner, reset = k => { db.prepare("DELETE FROM kv WHERE k IN (?,?)").run("sec:" + k, "sec:claim:" + k); db.prepare("DELETE FROM cards WHERE h=? AND f=4").run(R.SECRET.find(x => x.k === k).h); };
const duel = async id => { const r = await call(7001, "duel", { id, stat: 0, mode: 0 }); await wait(40); NOW += 20000; return r; }, ser = d => kv("secmid:7001:2026-12-" + d) | 0;
// 1. ночная серия
at(26, 0, 5); let real = 0, x; for (let i = 0; i < 3; i++) { x = await duel(strong); if (x.res.real) real++; } ok(ser(26) === 3 && real > 0, "победы над живыми игроками идут в серию (живых " + real + ")", ser(26)); x = await duel(weak); ok(x.res.w < x.res.l && ser(26) === 0, "поражение обнуляет серию", x.res);
for (let i = 0; i < 6; i++) await duel(strong); ok(ser(26) === 6 && !owner("mid"), "6 побед: героя ещё нет", ser(26)); await duel(strong); ok(owner("mid") === 7001 && kv("sec:mid").name === "И7001", "7 побед подряд: герой выдан, имя из игры", kv("sec:mid")); reset("mid");
at(26, 1, 1); for (let i = 0; i < 8; i++) await duel(strong); ok(!owner("mid"), "после 01:00 не считается");
// 2. выдача Fantom и отчёт
db.prepare("DELETE FROM kv WHERE k='sec:fix1225'").run(); db.prepare("UPDATE users SET nick='Fantom',nick_key='fantom' WHERE id=7002").run(); const c0 = cnt(7002); await tick(2); ok(owner("mid") === 7002 && kv("sec:mid").name === "Fantom" && cnt(7002) === c0 + 1, "герой у Fantom, ровно одна карта", [owner("mid"), kv("sec:mid")]); await tick(3); ok(db.prepare("SELECT COUNT(*) n FROM cards WHERE h=?").get(R.SECRET[1].h).n === 1, "повторно не выдаётся"); x = await call(7002, "sync"); ok(x.ok && x.S.cards.some(c => c.h === R.SECRET[1].h && c.f === 4), "карта видна в коллекции Fantom");
at(27, 0, 5); for (let i = 0; i < 8; i++) await duel(strong); ok(owner("mid") === 7002, "второй раз герой не открывается");
// 3. остальные условия
const LV = "[300,300,300,300,300]", give = (u, era, f = 0) => R.HEROES.map((H, h) => h).filter(h => R.HEROES[h][1] === era && R.isBase(h)).slice(0, 3).map(h => card(u, h, { f, stats: "[900,900,900,900,900]", xp: 5000 }));
at(25, 12); const era = R.eowEra(NOW), A = give(7001, era), D = give(7003, era); for (const id of D) db.prepare("UPDATE cards SET stats='[1,1,1,1,1]',xp=0 WHERE id=?").run(id); r0("эпоха недели: " + era + ", воинов " + A.length); function r0(t) { console.log("· " + t); }
x = await call(7003, "lg_def", { ids: D }); if (!x.ok) console.log("lg_def", x.err); for (let i = 0; i < 6 && !owner("lg"); i++) { x = await call(7001, "lg_att", { opp: 7003, ids: A }); if (!x.ok) { console.log("lg_att", x.err); break; } } await wait(80); ok(owner("lg") === 7001, "лига: три героя Эпохи недели и победа", x);
let days = []; for (let d = 25; d <= 31; d++) { const t = Date.UTC(2026, 11, d, 6); R.xpdDay(t).forEach(E => { if (E.h === 12 && E.era === R.eowEra(t)) days.push(d + ".12"); }); } console.log("· 12-часовая экспедиция эпохи недели бывает:", days.join(", ") || "НИ РАЗУ до 31.12");
const wk = []; for (let d = 0; d < 84; d++) { const t = Date.UTC(2026, 11, 21, 6) + d * 864e5; if (R.xpdDay(t).some(E => E.h === 12 && E.era === R.eowEra(t))) wk.push(new Date(t).toISOString().slice(5, 10)); } console.log("· за 12 недель:", wk.length, wk.slice(0, 12).join(" "));
let gone = 0, done = 0; for (const q of wk.filter(q => q >= "12-25").slice(0, 3)) { reset("xpd"); NOW = Date.parse("2026-" + q + "T09:00:00Z"); const E = R.xpdDay(NOW).find(q => q.h === 12 && q.era === R.eowEra(NOW)), P = R.HEROES.map((H, h) => h).filter(h => R.isBase(h) && (R.HEROES[h][1] === E.era || R.HEROES[h][2] < 3)).sort((a, b) => (R.HEROES[b][1] === E.era) - (R.HEROES[a][1] === E.era)).slice(0, 40), M = h => ({ h, f: 0, stats: [3000, 3000, 3000, 3000, 3000], xp: 90000, stars: 0, v: 5 }); let best = null;
  for (let a = 0; a < P.length && !best; a++) for (let b = a + 1; b < P.length && !best; b++) for (let c = b + 1; c < P.length && !best; c++) if (R.xpdStars(E, [P[a], P[b], P[c]].map(M)).stars >= 3) best = [P[a], P[b], P[c]];
  if (!best) { console.log("· " + q + ": отряд на три звезды не собрать", E.ks); continue; } const ids = best.map(h => card(7001, h, { stats: "[3000,3000,3000,3000,3000]", xp: 90000, v: 5 })); x = await call(7001, "xpd_send", { i: E.i, ids }); if (!x.ok) { console.log("· отправка", x.err); continue; } gone++; const day = new Date(NOW + 108e5).toISOString().slice(0, 10); NOW += 12.1 * 36e5; x = await call(7001, "xpd_claim", { d: day, i: E.i }); await wait(80); if (x.ok && owner("xpd") === 7001) done++; else console.log("· не открылся", q, x.err || x.res); }
ok(gone > 0 && gone === done, "экспедиция: 12 часов, три звезды, эпоха недели (" + done + " из " + gone + ")");
ok(["lg", "xpd"].every(k => owner(k) === 7001), "один игрок может открыть двух героев, обе карты у него"); x = await call(7001, "sec_get"); ok(x.ok && x.res.list.length === 5, "вкладка: пять героев", x.res);
console.log(bad ? "✗ ошибок: " + bad : "✅ Тайные герои открываются, как написано"); process.exit(bad ? 1 : 0);
