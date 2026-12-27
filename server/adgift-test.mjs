// Тест ссылки-подарка ?start=a_blogerok: 100 ⭐ и VIP 7 дней один раз, только после входа в игру; статистика; выключатель. Запуск: node server/adgift-test.mjs
import { openDB, loadWorker } from "./node-server.mjs";
let NOW = Date.UTC(2026, 11, 27, 12, 0); Date.now = () => NOW; const sent = [], D = 864e5, ADM = 6724818967;
globalThis.fetch = async (u, o) => { try { sent.push(JSON.parse(o.body)) } catch (e) { } return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })) };
const DB = openDB(":memory:"), db = DB.raw, env = { DB, DEV: "1", NOTIFY_TEST: "1", BOT_TOKEN: "1:T" }; let w = await loadWorker(), bad = 0, secret = "";
const ok = (c, t, x) => { console.log((c ? "✓ " : "✗ ") + t + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++ };
const call = async (u, a, p = {}) => (await w.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(u) }, body: JSON.stringify({ a, p }) }), env)).json();
const start = async (u, arg) => { sent.length = 0; const r = await w.fetch(new Request("https://x/tg", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify({ message: { chat: { id: u, type: "private" }, from: { id: u, first_name: "Т" }, text: "/start" + (arg ? " " + arg : "") } }) }), env); await new Promise(r => setTimeout(r, 30)); return sent.map(x => x.caption || x.text || "").join("\n") };
const U = u => db.prepare("SELECT star_bal s,vip_until v,vip_t t,seen FROM users WHERE id=?").get(u) || {};
await call(ADM, "sync"); { sent.length = 0; await w.fetch(new Request("https://x/setup", { headers: { "X-Dev-User": String(ADM) } }), env); secret = (sent.find(x => x.secret_token) || {}).secret_token || "" } ok(!!secret, "вебхук бота настроен");

let t = await start(8001, "a_blogerok"); ok(/Твой подарок: \+100 ⭐/.test(t) && t.length <= 1024, "новичку бот пишет про подарок", t);
ok(!U(8001).s && !U(8001).v, "за один «Старт» без входа в игру ничего нет", U(8001));
let r = await call(8001, "sync"); ok(r.ok && r.S.starBal === 100 && r.S.vipUntil === NOW + 7 * D && r.S.vipT === 1 && r.S.adGift, "первый вход: 100 ⭐ и VIP на 7 дней сразу на экране", [r.S?.starBal, r.S?.vipUntil, r.S?.vipT, r.S?.adGift]);
ok(sent.some(x => x.chat_id === 8001 && /Подарок начислен/.test(x.text || "")), "бот подтвердил начисление");
t = await start(8001, "a_blogerok"); await call(8001, "sync"); ok(U(8001).s === 100 && U(8001).v === NOW + 7 * D && /уже получил/.test(t), "второй раз по ссылке не даёт", U(8001));

await call(8002, "sync"); await start(8002, "a_Blogerok"); await call(8002, "sync"); ok(U(8002).s === 100, "старый игрок тоже получает, регистр метки не важен", U(8002));
await call(8003, "sync"); db.prepare("UPDATE users SET vip_until=?,vip_t=3,star_bal=40 WHERE id=8003").run(NOW + 10 * D); await start(8003, "a_blogerok"); await call(8003, "sync"); ok(U(8003).s === 140 && U(8003).t === 3 && U(8003).v === NOW + 17 * D, "свой VIP не понижается, 7 дней прибавляются", U(8003));
await start(8004, ""); await call(8004, "sync"); await start(8005, "a_tgads_a"); await call(8005, "sync"); ok(!U(8004).s && !U(8004).v && !U(8005).v, "без этой ссылки подарка нет", [U(8004), U(8005)]);
await start(8006, "a_blogerok"); await Promise.all([1, 2, 3, 4, 5].map(() => call(8006, "sync"))); ok(U(8006).s === 100, "пять запросов сразу: начислено один раз", U(8006));
await start(8007, "a_blogerok"); w = (await import("data:text/javascript;base64," + Buffer.concat([(await import("node:fs")).readFileSync(new URL("./worker.js", import.meta.url)), Buffer.from("\n//2")]).toString("base64"))).default; await call(8007, "sync"); ok(U(8007).s === 100, "перезапуск сервера подарок не теряет", U(8007));
await start(8008, "a_blogerok");

const L = async () => (await call(ADM, "ad_list")).res.links.find(x => x.code === "blogerok"); let x = await L();
ok(x && x.starts === 6 && x.startsNew === 4 && x.opened === 3 && x.gift.n === 5 && x.gift.old === 2 && x.gift.today === 5 && /start=a_blogerok$/.test(x.direct), "статистика: старты, новые, зашли в игру, подарки", x);
ok((await call(8001, "ad_list")).ok === false, "статистику видит только админ");
await w.fetch(new Request("https://x/go/blogerok", { headers: { "user-agent": "Mozilla" } }), env); ok((await L()).clicks === 1, "ссылка со счётчиком переходов считает");
await call(ADM, "ad_hide", { code: "blogerok", hidden: 1 }); t = await start(8009, "a_blogerok"); await call(8009, "sync"); ok(!U(8009).s && !/подарок/i.test(t), "после «Скрыть» новым не выдаётся и не обещается", [U(8009), t]);
await call(8008, "sync"); ok(U(8008).s === 100, "кому обещали до выключения, тот получит");
ok(db.prepare("SELECT COUNT(*) n FROM star_grants WHERE note LIKE 'Подарок по ссылке%'").get().n === 6, "каждая выдача записана в журнал звёзд");
console.log(bad ? "✗ ошибок: " + bad : "✅ ссылка-подарок верна"); process.exit(bad ? 1 : 0);
