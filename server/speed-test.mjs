// Тест скорости и точности тиражей: память (makeCtx) должна во всём совпадать с полным пересчётом базы (makeCtxScan).
// Запуск: python3 tools/build_worker.py && node server/speed-test.mjs
import { openDB, loadWorker } from "./node-server.mjs";
import { readFileSync, writeFileSync } from "node:fs"; import { createRequire } from "node:module"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const dir = path.dirname(fileURLToPath(import.meta.url)), tmp = path.join(os.tmpdir(), "sp-rules.cjs");
writeFileSync(tmp, readFileSync(path.join(dir, "..", "rules.js"), "utf8") + "\nObject.assign(module.exports,{HEROES,FIN,COMP,GOLD_COMP_FIRST,GOLD_COMP,DIA_F,compRun,compFinish,NBASE});"); const R = createRequire(import.meta.url)(tmp);
globalThis.fetch = async () => new Response(JSON.stringify({ ok: false }));
let bad = 0; const ok = (c, m, x) => { console.log((c ? "✓ " : "✗ ") + m + (c || x == null ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) { bad++; process.exitCode = 1; } };
const DB = openDB(":memory:"), raw = DB.raw, env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "", ADMINS: "" }, W = await loadWorker();
const api = async (id, a, p = {}) => (await W.fetch(new Request("http://x/api", { method: "POST", headers: { "content-type": "application/json", "x-dev-user": String(id) }, body: JSON.stringify({ a, p }) }), env)).json();
await api(1, "sync"); await api(2, "sync");
const rnd = n => Math.floor(Math.random() * n), NH = R.HEROES.length; let sn = 5e6;
const ins = raw.prepare("INSERT OR IGNORE INTO cards(owner,h,f,no,sn,nice,v,stats,created,part) VALUES(?,?,?,?,?,?,1,'[1,1,1,1,1]',1,?)");
const add = n => { for (let i = 0; i < n; i++) { const h = rnd(12) ? rnd(NH) : R.COMP[rnd(R.COMP.length)], f = rnd(4) ? rnd(5) : rnd(R.FIN.length), run = R.FIN[f].run, comp = R.HEROES[h][4].comp;
  ins.run(rnd(30) ? 1 + rnd(3) : -1, h, f, f && run !== Infinity ? 1 + rnd(run) : comp ? 1 + rnd(330) : 1e6 + rnd(2e9), "S" + (++sn), rnd(9) ? 0 : 1 + rnd(2), comp || f === R.DIA_F ? rnd(3) : 0); } };
const cmp = async m => { const a = await W.makeCtx(env, false), b = await W.makeCtxScan(env, false), D = [], eq = (n, x, y) => { if (x !== y) D.push([n, x, y]); };
  for (let h = 0; h < NH; h++) { for (let f = 1; f < R.FIN.length; f++) eq("issuedOf " + h + "-" + f, a.issuedOf(h, f), b.issuedOf(h, f)); for (const p of [0, 1, 2]) { eq("diacFree " + h + "-" + p, a.diacFree(h, p), b.diacFree(h, p)); eq("compErr " + h + "-" + p, a.compErr(h, p), b.compErr(h, p)); } }
  for (const h of R.COMP) { eq("compLeft " + h, a.compLeft(h), b.compLeft(h)); for (let i = 0; i < 3; i++) eq("compSlot " + h, a.compSlot(h), b.compSlot(h)); }
  for (let f = 1; f < R.FIN.length; f++) eq("issuedFin " + f, a.issuedFin(f), b.issuedFin(f));
  for (let k = 0; k < 900; k++) { const h = rnd(NH), f = 1 + rnd(R.FIN.length - 1); if (R.FIN[f].run === Infinity) continue; for (let i = 0; i < 3; i++) eq("nextNo " + h + "-" + f, a.nextNo(h, f), b.nextNo(h, f)); eq("после " + h + "-" + f, a.issuedOf(h, f), b.issuedOf(h, f)); eq("fin после", a.issuedFin(f), b.issuedFin(f)); }
  for (const x of raw.prepare("SELECT sn FROM cards ORDER BY RANDOM() LIMIT 400").all()) eq("snFree " + x.sn, a.snFree(x.sn), b.snFree(x.sn));
  ok(!D.length, m + ": тиражи в памяти = в базе", D.slice(0, 5)); };
await cmp("пустая база"); add(4000); await cmp("4 000 карт");
for (let i = 0; i < 12; i++) { add(rnd(400)); raw.exec(`DELETE FROM cards WHERE id IN (SELECT id FROM cards ORDER BY RANDOM() LIMIT ${rnd(300)})`); raw.exec(`UPDATE cards SET owner=-1 WHERE id IN (SELECT id FROM cards ORDER BY RANDOM() LIMIT 9)`); raw.exec(`UPDATE cards SET owner=2 WHERE id IN (SELECT id FROM cards WHERE owner=-1 ORDER BY RANDOM() LIMIT 9)`);
  raw.exec("UPDATE OR IGNORE cards SET no=no+1 WHERE id IN (SELECT id FROM cards WHERE f=1 ORDER BY RANDOM() LIMIT 20)"); raw.exec("UPDATE cards SET nice=1-MIN(nice,1),v=2 WHERE id IN (SELECT id FROM cards ORDER BY RANDOM() LIMIT 20)"); await cmp("правки, круг " + (i + 1)); }
/* откат неудачной записи не должен попасть в память */
try { await DB.batch([DB.prepare("DELETE FROM cards WHERE f=2"), DB.prepare("INSERT INTO нет_таблицы VALUES(1)")]); } catch (e) {} await cmp("после отката");
raw.exec("INSERT INTO auc SELECT * FROM auc"); add(9000); await cmp("большая пачка"); { const n = raw.prepare("SELECT COUNT(*) n FROM card_log").get().n; ok(n <= 6000, "журнал тиражей сам чистится: " + n); add(300); await cmp("после чистки"); }
/* настоящая игра: прокрутки, продажа */
raw.exec("UPDATE users SET gift_spins=500 WHERE id IN(1,2)"); raw.exec("DELETE FROM cards WHERE owner IN(1,2,3)"); const G = []; for (let i = 0; i < 40; i++) G.push(api(1, "open"), api(2, "open")); const Z = await Promise.all(G); ok(Z.filter(x => x.ok).length > 60, "80 прокруток двух игроков разом: " + Z.filter(x => x.ok).length, Z.find(x => !x.ok)); await cmp("после прокруток");
{ const r = await api(1, "sync"), o = {}; for (const x of raw.prepare("SELECT h,f,COUNT(*) AS m FROM cards WHERE (f>0 OR h>=26) AND owner<>-1 GROUP BY f,h").all()) o[x.h + "-" + x.f] = x.m; await new Promise(z => setTimeout(z, 5100)); const r2 = await api(1, "sync"); const P = r2.S.prints, d = [...new Set([...Object.keys(o), ...Object.keys(P)])].filter(k => o[k] !== P[k]); ok(r.ok && !d.length, "счётчики тиражей у игрока верные (" + Object.keys(o).length + ")", d.slice(0, 5)); }
/* скорость: одно действие не должно обходить базу сотнями запросов */
{ let n = 0; const op = DB.prepare; DB.prepare = q => { n++; return op(q); }; await api(1, "camp_tap", { n: 1 }); n = 0; await api(1, "camp_tap", { n: 1 }); DB.prepare = op; ok(n < 110, "запросов на одно действие: " + n); }
for (const q of ["SELECT k,v FROM kv WHERE k LIKE ?", "SELECT 1 FROM payments WHERE uid=? AND status='done'", "SELECT SUM(bet) FROM cas_log WHERE uid=? AND at>=0"]) { const pl = raw.prepare("EXPLAIN QUERY PLAN " + q.replace("LIKE ?", "LIKE 'ch15:%'")).all(...(q.includes("LIKE") ? [] : [1])).map(x => x.detail).join(" "); ok(/SEARCH/.test(pl), "по индексу: " + q.slice(0, 50), pl); }
console.log(bad ? "❌ СКОРОСТЬ: ошибок " + bad : "✅ СКОРОСТЬ: тиражи в памяти точные, лишних запросов нет"); process.exit(bad ? 1 : 0);
