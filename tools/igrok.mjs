/* Проверка игроков: что делали, откуда снежинки, прокрутки, ключи и золото. ТОЛЬКО ЧТЕНИЕ: база не меняется, сервер не трогаем.
   Запуск на сервере:  node tools/igrok.mjs НИК1 НИК2   (ник или id; можно часть ника) */
import { DatabaseSync } from "node:sqlite"; import { readFileSync, readdirSync, existsSync } from "node:fs";
const DBP = process.env.DB_PATH || "/var/lib/voiny/game.db", APP = process.env.VOINY_APP || "/opt/voiny", WB = "wb2026", H = 36e5, D = 864e5;
const db = new DatabaseSync(DBP, { readOnly: true }); try { db.exec("PRAGMA busy_timeout=5000; PRAGMA query_only=1") } catch (e) { }
const all = (q, ...a) => { try { return db.prepare(q).all(...a) } catch (e) { return [] } }, one = (q, ...a) => all(q, ...a)[0] || {};
const now = +process.env.NOW || Date.now(), day = t => new Date(t + 3 * H).toISOString().slice(0, 10), days = Array.from({ length: 5 }, (_, i) => day(now - (4 - i) * D)), t0 = Date.parse(days[0] + "T00:00:00Z") - 3 * H;
const n = x => Math.round(+x || 0).toLocaleString("ru-RU").replace(/[\u00a0\u202f]/g, " "), dm = d => d.slice(8) + "." + d.slice(5, 7), pad = (s, k) => (s = String(s), s.length >= k ? s.slice(0, k) : s + " ".repeat(k - s.length)), lp = (s, k) => String(s).padStart(k);
/* снежинки за день из сырых очков: те же правила, что на сервере */
const TIER = { fight: [120, 300], rk: [60, 150], camp: [3000, 9000], pet: [200, 600], play: [25, 75], time: [60, 120], spin: [60, 200] }, UNIT = { camp: 100, pet: 20 };
const NAME = { fight: "обычные бои", rk: "рейтинг", camp: "тапы в Лагере", pet: "погладить дракона", play: "игры с драконом", time: "время в игре", spin: "прокрутки", ref: "друзья", tower: "Башня", kn: "поединки рыцаря", dga: "Арена драконов", conq: "Покорение", login: "подарок дня", morning: "доброе утро", nest: "гнездо", dgexp: "походы дракона", exp: "походы воинов", vote: "голосование", arena: "Арена", rift: "Раскол эпох" };
const snow = (g, x) => { const [a, b] = TIER[g] || [1e9, 1e9]; return Math.floor((Math.min(x, a) + Math.max(0, Math.min(x, b) - a) * .5 + Math.max(0, x - b) * .25) / (UNIT[g] || 1)) };
const GAME = { rk: "ракетка", slot: "слоты", s5: "Сокровища дракона", hl: "больше-меньше", mn: "сапёр", tw: "Башня дракона", bj: "21 воин", hr: "скачки", case: "кейсы" };
let client = ""; try { client = readdirSync(APP).filter(f => /\.js$/.test(f) && f !== "rules.js").map(f => readFileSync(APP + "/" + f, "utf8")).join("\n") } catch (e) { }
const act = (u, k, d) => one("SELECT SUM(n) AS n FROM act_u WHERE uid=? AND k=? AND d" + (d ? "=?" : ">=?"), u, k, d || days[0]).n || 0;
const tk = u => { const r = {}; for (const x of all("SELECT k,n FROM tk_k WHERE cid=? AND uid=?", WB, u)) { const [g, d] = x.k.split("@"); (r[d || "всё"] || (r[d || "всё"] = {}))[g] = snow(g, x.n) } return r };
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0), net = (u, g) => one("SELECT SUM(win)-SUM(bet) AS n FROM cas_log WHERE uid=? AND at>=?" + (g ? " AND g='" + g + "'" : ""), u, t0).n || 0;
const name = u => { const r = one("SELECT COALESCE(nick,name) AS n FROM users WHERE id=?", u); return r.n || "игрок" };

console.log("\n=== ТОП СНЕЖИНОК: последние 2 дня (" + dm(days[3]) + " и " + dm(days[4]) + ") и 5 дней ===\n" + pad("ник", 15) + lp("❄ всего", 9) + lp("❄ 2 дня", 9) + lp("прокр.", 8) + lp("ковок", 7) + lp("кейсов", 8) + lp("скрытая ракетка", 17) + lp("таверна 5 дн.", 17));
for (const r of all("SELECT uid,n FROM tk WHERE cid=? ORDER BY n DESC LIMIT 12", WB)) {
  const T = tk(r.uid), s2 = sum(T[days[3]]) + sum(T[days[4]]), two = k => act(r.uid, k, days[3]) + act(r.uid, k, days[4]);
  console.log(pad(name(r.uid), 15) + lp(n(r.n), 9) + lp(n(s2), 9) + lp(n(two("spin")), 8) + lp(n(two("q:forge")), 7) + lp(n(two("cas_case")), 8) + lp(n(act(r.uid, "cas_rk_go")), 17) + lp(n(net(r.uid)), 17))
}
const hid = all("SELECT uid,SUM(n) AS n FROM act_u WHERE k='cas_rk_go' AND d>='2026-12-23' GROUP BY uid ORDER BY n DESC LIMIT 15");
console.log("\n=== КТО ЗАПУСКАЛ СКРЫТУЮ РАКЕТКУ с 23.12 (кнопки в игре для неё нет) ===\n" + (hid.length ? hid.map(r => "🔴 " + name(r.uid) + " (id " + r.uid + "): " + n(r.n) + " раз, вся ракетка за 5 дней: " + n(net(r.uid, "rk")) + " золота").join("\n") : "никто"));

/* до 26.12 с включённым в телефоне «Уменьшением движения» кнопка почти не ждала: быстрые кейсы сами по себе НЕ доказательство программы */
console.log("\n=== БЫСТРЫЕ КЕЙСЫ, 5 дней (до 26.12 так позволяла сама кнопка при «Уменьшении движения») ===\n" + pad("ник", 15) + lp("кейсов", 9) + lp("быстрее 4 с", 13) + lp("обычная пауза", 15) + lp("макс. за минуту", 17) + lp("рекорд за сутки", 17));
for (const r of all("SELECT uid,COUNT(*) AS n FROM cas_log WHERE g='case' AND at>=? GROUP BY uid HAVING n>=300 ORDER BY n DESC LIMIT 20", t0)) {
  const A = all("SELECT at FROM cas_log WHERE uid=? AND g='case' AND at>=? ORDER BY at", r.uid, t0).map(x => x.at), g = [], mn = {}, dd = {}; A.forEach((t, i) => { if (i) g.push(t - A[i - 1]); const m = Math.floor(t / 6e4), d = day(t); mn[m] = (mn[m] || 0) + 1; dd[d] = (dd[d] || 0) + 1 });
  const fast = g.filter(x => x < 4000).length, md = g.sort((x, y) => x - y)[g.length >> 1] || 0; console.log(pad((fast / g.length > .2 ? "🟡 " : "") + name(r.uid), 15) + lp(n(r.n), 9) + lp(Math.round(100 * fast / g.length) + "%", 13) + lp((md / 1000).toFixed(1).replace(".", ",") + " с", 15) + lp(n(Math.max(...Object.values(mn))), 17) + lp(n(Math.max(...Object.values(dd))), 17))
}
const users = all("SELECT id,name,nick FROM users"), ids = [];
for (const q of process.argv.slice(2)) {
  const l = q.toLowerCase(), eq = users.filter(u => String(u.id) === q || (u.nick || u.name || "").toLowerCase() === l), f = eq.length ? eq : users.filter(u => (u.nick || u.name || "").toLowerCase().includes(l));
  if (!f.length) console.log("\nНе нашёл игрока «" + q + "»"); else if (f.length > 5) console.log("\nПо «" + q + "» нашлось " + f.length + " игроков, напиши ник точнее"); else for (const u of f) if (!ids.includes(u.id)) ids.push(u.id)
}
for (const id of ids) {
  const u = one("SELECT * FROM users WHERE id=?", id); let st = {}; try { st = JSON.parse(u.state || "{}") } catch (e) { }
  const kn = one("SELECT keys,forged,steel FROM kn_users WHERE uid=?", id), pay = one("SELECT SUM(stars) AS s,COUNT(*) AS c FROM payments WHERE uid=? AND item='bal' AND status='done'", id);
  console.log("\n\n########## " + name(id) + " · id " + id + " ##########");
  console.log("В игре с " + (u.created ? dm(day(u.created)) : "?") + " · золото " + n(u.cash) + " · прокруток " + n((st.spins || 0) + (u.gift_spins || 0)) + " · открыл всего " + n(st.nOp) + " · ⭐ " + n(u.star_bal) + " · пополнил " + n(pay.s) + " ⭐ (" + n(pay.c) + ") · друзей " + n(u.refs));
  console.log("Кузня: ключей " + n(kn.keys) + ", ковок всего " + n(kn.forged) + ", сталь " + n(kn.steel));
  if (st.warn) console.log("⚠️ Предупреждений: " + st.warn.n + ", последнее " + dm(day(st.warn.t)) + (st.warn.ok ? ", прочитал " + dm(day(st.warn.ok)) : ", ещё не прочитал"));
  console.log("\nПо дням:\n" + pad("день", 7) + lp("прокр.", 8) + lp("❄", 7) + lp("ковок", 7) + lp("кейсов", 8) + lp("скр.рак.", 9) + lp("часов", 7) + lp("макс/мин", 9) + "   откуда ❄");
  const T = tk(id), flags = [];
  for (const d of days) {
    const a = Date.parse(d + "T00:00:00Z") - 3 * H, ev = all("SELECT t,n FROM tk_events WHERE cid=? AND uid=? AND g=? AND t>=? AND t<? ORDER BY t", WB, id, "spin@" + d, a, a + D), hrs = new Set(), mn = {}, mul = d >= "2026-12-22" ? 2 : 1;
    for (const e of ev) { hrs.add(Math.floor(e.t / H)); const m = Math.floor(e.t / 6e4); mn[m] = (mn[m] || 0) + e.n / mul } const mx = Math.max(0, ...Object.values(mn));
    const gap = {}; for (let i = 1; i < ev.length; i++) { const g = Math.round((ev[i].t - ev[i - 1].t) / 100); if (g < 300) gap[g] = (gap[g] || 0) + 1 } const gs = Object.values(gap), tot = gs.reduce((x, y) => x + y, 0), best = Math.max(0, ...gs);
    console.log(pad(dm(d), 7) + lp(n(act(id, "spin", d)), 8) + lp(n(sum(T[d])), 7) + lp(n(act(id, "q:forge", d)), 7) + lp(n(act(id, "cas_case", d)), 8) + lp(n(act(id, "cas_rk_go", d)), 9) + lp(hrs.size, 7) + lp(n(mx), 9) + "   " + Object.entries(T[d] || {}).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([g, x]) => (NAME[g] || g) + " " + n(x)).join(", "));
    if (hrs.size >= 19) flags.push(dm(d) + ": крутил в " + hrs.size + " разных часах из 24, похоже на автокликер"); if (tot > 200 && best / tot > .5) flags.push(dm(d) + ": " + Math.round(100 * best / tot) + "% прокруток с одинаковой паузой, похоже на автокликер");
  }
  /* паузы между кейсами. Быстро — не обман (см. выше); след автокликера — много часов быстрых нажатий без отдыха */
  const CA = all("SELECT at FROM cas_log WHERE uid=? AND g='case' AND at>=? ORDER BY at", id, t0).map(x => x.at);
  if (CA.length) {
    console.log("\nПаузы между кейсами:\n" + pad("день", 7) + lp("кейсов", 8) + lp("до 1 с", 8) + lp("1-4 с", 8) + lp("4-7 с", 8) + lp("7-30 с", 8) + lp("дольше", 8) + lp("обычная", 10) + lp("в минуту", 10) + lp("часов", 7) + lp("подряд без отдыха", 19));
    for (const d of days) {
      const A = CA.filter(t => day(t) === d); if (!A.length) continue; const g = A.slice(1).map((t, i) => t - A[i]), c = (x, y) => g.filter(v => v >= x && v < y).length, pc = v => g.length ? Math.round(100 * v / g.length) + "%" : "-", mn = {};
      let run = 0, best = 0, s0 = A[0]; A.forEach((t, i) => { const m = Math.floor(t / 6e4); mn[m] = (mn[m] || 0) + 1; if (i && t - A[i - 1] > 12e4) s0 = t; run = t - s0; if (run > best) best = run });
      const md = g.slice().sort((x, y) => x - y)[g.length >> 1] || 0, fast = c(0, 4000);
      console.log(pad(dm(d), 7) + lp(n(A.length), 8) + lp(pc(c(0, 1000)), 8) + lp(pc(c(1000, 4000)), 8) + lp(pc(c(4000, 7000)), 8) + lp(pc(c(7000, 3e4)), 8) + lp(pc(c(3e4, 1e15)), 8) + lp((md / 1000).toFixed(1).replace(".", ",") + " с", 10) + lp(n(Math.max(...Object.values(mn))), 10) + lp(new Set(A.map(t => Math.floor(t / H))).size, 7) + lp(Math.floor(best / H) + " ч " + Math.round(best % H / 6e4) + " мин", 19));
      if (best >= 3 * H && fast / g.length > .5) flags.push(dm(d) + ": " + Math.floor(best / H) + " ч " + Math.round(best % H / 6e4) + " мин быстрых нажатий без отдыха, похоже на автокликер")
    }
  }
  console.log("\nТаверна за 5 дней (игра · ставок и выигрышей · поставил · выиграл · итог):");
  const cg = all("SELECT g,COUNT(*) AS c,SUM(bet) AS b,SUM(win) AS w FROM cas_log WHERE uid=? AND at>=? GROUP BY g ORDER BY SUM(win)-SUM(bet) DESC", id, t0); console.log(cg.length ? cg.map(r => "  " + pad(GAME[r.g] || r.g, 18) + lp(n(r.c), 8) + lp(n(r.b), 17) + lp(n(r.w), 17) + lp((r.w > r.b ? "+" : "") + n(r.w - r.b), 17)).join("\n") : "  не играл");
  const L = all("SELECT k,SUM(n) AS n FROM act_u WHERE uid=? AND d>=? GROUP BY k ORDER BY n DESC", id, days[3]).filter(r => !/:/.test(r.k)); console.log("\nЧто делал чаще всего за 2 дня: " + L.slice(0, 22).map(r => r.k + " " + n(r.n)).join(", "));
  const odd = client ? L.filter(r => !/^(spin|inv|dunf\d+|pos18|newcomer_wall|rk_poll)$/.test(r.k) && !new RegExp("[\"'`]" + r.k.replace(/[^a-zA-Z0-9_]/g, "") + "[\"'`]").test(client)) : []; if (odd.length) console.log("Нет таких кнопок в игре (проверить, не обязательно обман): " + odd.map(r => r.k + " " + n(r.n)).join(", "));
  const rk = act(id, "cas_rk_go"); if (rk) flags.unshift("скрытая ракетка: " + n(rk) + " запусков в обход игры");
  const pr = all("SELECT code FROM promo_uses WHERE uid=? AND t>=? ORDER BY t", id, t0).map(r => r.code); console.log("Промокоды за 5 дней: " + (pr.join(", ") || "нет"));
  const how = all("SELECT COALESCE(how,'прокрутка') AS h,COUNT(*) AS c FROM cards WHERE owner=? AND created>=? GROUP BY h ORDER BY c DESC LIMIT 8", id, t0); console.log("Новые карты за 5 дней: " + (how.map(r => r.h + " " + n(r.c)).join(", ") || "нет"));
  const fr = one("SELECT COUNT(*) AS c FROM users WHERE ref=? AND created>=?", id, t0).c || 0; console.log("Приглашённых за 5 дней: " + fr); if (fr >= 20) flags.push("приглашённых за 5 дней: " + fr + ", проверить, живые ли");
  console.log("\nИТОГ: " + (flags.length ? "\n" + flags.map(x => "  🔴 " + x).join("\n") : "явных следов обмана эта проверка не нашла"));
}
if (ids.length > 1) {
  console.log("\n\n=== СВЯЗИ МЕЖДУ НИМИ (5 дней) ===");
  for (let i = 0; i < ids.length; i++)for (let j = i + 1; j < ids.length; j++) {
    const [a, b] = [ids[i], ids[j]], c = (q, ...x) => one(q, ...x).c || 0;
    console.log(name(a) + " и " + name(b) + ": обменов " + c("SELECT COUNT(*) AS c FROM trades WHERE t>=? AND (a=? AND b=? OR a=? AND b=?)", t0, a, b, b, a) + ", продаж карт друг другу " + c("SELECT COUNT(*) AS c FROM sales WHERE t>=? AND (seller=? AND buyer=? OR seller=? AND buyer=?)", t0, a, b, b, a) + ", частей рыцаря " + c("SELECT COUNT(*) AS c FROM kn_sales WHERE t>=? AND (seller=? AND buyer=? OR seller=? AND buyer=?)", t0, a, b, b, a) + ", общий адрес сети: " + (c("SELECT COUNT(*) AS c FROM dev_log x JOIN dev_log y ON y.ip=x.ip WHERE x.uid=? AND y.uid=?", a, b) ? "да" : "не найден"))
  }
}
console.log("\nГотово. База не изменена.\n");
