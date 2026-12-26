// Тест: снятые с игры действия сервер не принимает, клан получает очки только за открытые карты. Запуск: node server/closed-test.mjs
import { openDB, loadWorker } from "./node-server.mjs";
globalThis.fetch = async () => new Response(JSON.stringify({ ok: true, result: {} }));
const DB = openDB(":memory:"), db = DB.raw, w = await loadWorker(), env = { DB, DEV: "1", BOT_TOKEN: "" }; let bad = 0;
const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++ };
const call = async (a, p = {}) => (await w.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": "9001" }, body: JSON.stringify({ a, p }) }), env)).json();
await call("sync"); for (let i = 0; i < 2; i++) await w.tick(env);
db.prepare("UPDATE users SET cash=1000000,clan=77,state=json_set(state,'$.nOp',3000,'$.spins',40) WHERE id=9001").run();
const cash = () => db.prepare("SELECT cash FROM users WHERE id=9001").get().cash;
for (const a of ["cas_rk_go", "cas_rk"]) { const r = await call(a, { bet: 10000, take: 1 }); ok(!r.ok && cash() === 1000000, a + " закрыт, золото не меняется", r) }
let r = await call("roc_state"); ok(r.ok && r.res.cr === null, "общая ракетка работает, точка взрыва до полёта скрыта", r);
r = await call("open_multi", { n: 50 }); await new Promise(s => setTimeout(s, 50)); const c = db.prepare("SELECT SUM(n) AS n FROM clan_wk WHERE clan=77").get().n;
ok(r.ok && r.res.cards.length === c, "клану очки ровно за открытые карты", [r.res && r.res.cards.length, c]);
r = await call("cas_slot", { bet: 1000 }); ok(r.ok, "слоты работают", r);
const real = Date.now.bind(Date); let off = 0; Date.now = () => real() + off; const c0 = db.prepare("SELECT COUNT(*) AS n FROM cas_log WHERE g='case'").get().n; const L = await Promise.all(Array.from({ length: 10 }, () => call("cas_case")));
ok(L.filter(x => x.ok).length === 1 && L.filter(x => /ещё открывается/.test(x.err || "")).length === 9, "10 кейсов сразу: открылся один", L.map(x => x.err || "ok"));
let n = 0; for (let i = 0; i < 5; i++) { off += 5000; if ((await call("cas_case")).ok) n++ } ok(n === 5, "с паузой в 5 секунд, как в игре, открываются все", n); await new Promise(s => setTimeout(s, 30));
ok(db.prepare("SELECT COUNT(*) AS n FROM cas_log WHERE g='case'").get().n - c0 === 6, "в журнале ровно 6");
console.log(bad ? "✗ ошибок: " + bad : "✅ Закрытые действия закрыты"); process.exit(bad ? 1 : 0);
