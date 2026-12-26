// Тест кода КРУТИ60: пост в канал и личка каждому по одному разу, не раньше 22:15 и не ночью, код на 60 прокруток. Запуск: node server/kruti-test.mjs
import { openDB, loadWorker } from "./node-server.mjs";
let NOW = Date.UTC(2026, 11, 26, 18, 55); Date.now = () => NOW; const sent = [];
globalThis.fetch = async (u, o) => { try { sent.push(JSON.parse(o.body)) } catch (e) { } return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })) };
const DB = openDB(":memory:"), db = DB.raw, w = await loadWorker(), env = { DB, DEV: "1", NOTIFY_TEST: "1", BOT_TOKEN: "1:T" }; let bad = 0;
const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++ };
const call = async (u, a, p = {}) => (await w.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(u) }, body: JSON.stringify({ a, p }) }), env)).json();
const tick = async n => { for (let i = 0; i < n; i++) { NOW += 5000; await w.tick(env); await new Promise(r => setTimeout(r, 40)) } }, P = () => sent.filter(x => /КРУТИ60/.test(x.caption || x.text || "")), T = x => x.caption || x.text;
for (let u = 7001; u <= 7060; u++) await call(u, "sync"); db.exec("UPDATE users SET pm=1 WHERE id>=7001 AND id<=7060");
await tick(3); ok(!P().length, "до 22:15 тихо"); db.exec("UPDATE users SET pm=0 WHERE id=7060"); NOW = Date.UTC(2026, 11, 26, 19, 15); await tick(8);
const ch = P().filter(x => x.chat_id === "@voinyepoh"), dm = P().filter(x => x.chat_id >= 7001 && x.chat_id <= 7060).map(x => x.chat_id);
ok(ch.length === 1 && /kruti60/.test(ch[0].photo) && T(ch[0]).length <= 1024, "один пост с картинкой в канал", ch.length); ok(dm.length === 59 && new Set(dm).size === 59, "личка каждому по разу, кроме отключивших", [dm.length, new Set(dm).size, dm.includes(7060), dm.filter((x, i) => dm.indexOf(x) !== i)]); if (process.env.SHOW) console.log(T(ch[0]));
sent.length = 0; await tick(4); ok(!P().length, "повторов нет");
const sp = () => { const r = db.prepare("SELECT gift_spins g,json_extract(state,'$.spins') s FROM users WHERE id=7001").get(); return r.g + r.s }, a = sp(); let r = await call(7001, "promo_use", { code: "крути60" }); ok(r.ok && sp() - a === 60, "код даёт 60 прокруток", r); ok(!(await call(7001, "promo_use", { code: "КРУТИ60" })).ok, "второй раз нельзя");
db.exec("DELETE FROM kv WHERE k='blast:kr60'"); NOW = Date.UTC(2026, 11, 26, 23, 0); await tick(3); ok(!P().length, "ночью не пишем"); NOW = Date.UTC(2026, 11, 27, 7, 1); await tick(8); ok(P().filter(x => x.chat_id === "@voinyepoh").length === 1, "сервер обновили поздно — уйдёт утром в 10:00");
NOW = Date.UTC(2026, 11, 27, 21, 1); ok(!(await call(7002, "promo_use", { code: "КРУТИ60" })).ok, "28.12 код не работает");
console.log(bad ? "✗ ошибок: " + bad : "✅ КРУТИ60 верен"); process.exit(bad ? 1 : 0);
