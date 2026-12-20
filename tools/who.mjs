// Проверка игрока на твинков по уже имеющимся данным (только чтение базы).
// Запуск на VPS:  cd /opt/voiny && git pull -q && node tools/who.mjs SeFon
import { DatabaseSync } from "node:sqlite";
const q = (process.argv[2] || "").replace(/^@/, "");
if (!q) { console.log("Напиши: node tools/who.mjs НИК_или_ID"); process.exit(0); }
const db = new DatabaseSync(process.env.DB_PATH || "/var/lib/voiny/game.db", { readOnly: true });
const all = (s, ...a) => { try { return db.prepare(s).all(...a); } catch (e) { return []; } };
const one = (s, ...a) => all(s, ...a)[0];
const d = t => t ? new Date(+t + 3 * 36e5).toISOString().slice(0, 16).replace("T", " ") : "—";
const nm = id => { const u = one("SELECT nick,name FROM users WHERE id=?", id); return (u ? (u.nick || u.name || "без ника") : "?") + " (" + id + ")"; };
let U = /^\d{4,}$/.test(q) ? one("SELECT * FROM users WHERE id=?", +q) : one("SELECT * FROM users WHERE nick_key=? OR nick=? OR lower(nick)=lower(?)", q.toLowerCase(), q, q);
if (!U) { const L = all("SELECT id,nick FROM users WHERE nick LIKE ? LIMIT 10", "%" + q + "%"); console.log("Не нашёл точно. Похожие:", L.map(x => x.nick + " (" + x.id + ")").join(", ") || "нет"); process.exit(0); }
const id = U.id, score = new Map(), why = new Map();
const hit = (uid, pts, r) => { if (!uid || uid === id) return; score.set(uid, (score.get(uid) || 0) + pts); (why.get(uid) || why.set(uid, []).get(uid)).push(r); };
console.log("════════ ПРОВЕРКА: " + nm(id) + " ════════");
console.log("Создан: " + d(U.created) + " · был в игре: " + d(U.seen) + " · золото: " + Math.round(U.cash || 0).toLocaleString("ru") + " · оценка: " + Math.round(U.worth || 0).toLocaleString("ru"));
const pay = one("SELECT COUNT(*) n, COALESCE(SUM(stars),0) s FROM payments WHERE uid=? AND status='done'", id);
console.log("Донат: " + (pay ? pay.n + " платежей, " + pay.s + " ⭐" : "—") + " · звёзд на балансе: " + (U.star_bal || 0));

// 1) рефералы
if (U.ref) { hit(U.ref, 2, "пригласил его"); console.log("\n👥 Пригласил его: " + nm(U.ref)); }
const kids = all("SELECT id,nick,name,created,seen,worth FROM users WHERE ref=? ORDER BY created", id);
console.log("👥 Он пригласил: " + kids.length);
for (const k of kids) { hit(k.id, 1, "приглашён им"); console.log("   • " + (k.nick || k.name || "без ника") + " (" + k.id + ") создан " + d(k.created) + ", был " + d(k.seen) + ", оценка " + Math.round(k.worth || 0)); }

// 2) рынок: кто у кого покупал
const buys = all("SELECT seller uid, COUNT(*) n, SUM(price) s FROM sales WHERE buyer=? GROUP BY seller ORDER BY n DESC LIMIT 15", id);
const sells = all("SELECT buyer uid, COUNT(*) n, SUM(price) s FROM sales WHERE seller=? GROUP BY buyer ORDER BY n DESC LIMIT 15", id);
console.log("\n🏪 Рынок — покупал у:"); for (const r of buys) { if (r.n >= 3) hit(r.uid, r.n, "рынок: продал ему " + r.n); console.log("   • " + nm(r.uid) + ": " + r.n + " шт на " + Math.round(r.s).toLocaleString("ru")); }
console.log("🏪 Рынок — продавал:"); for (const r of sells) { if (r.n >= 3) hit(r.uid, r.n, "рынок: купил у него " + r.n); console.log("   • " + nm(r.uid) + ": " + r.n + " шт на " + Math.round(r.s).toLocaleString("ru")); }
// дешёвые продажи (подозрение на перекачку): цена сильно ниже оценки карты
const cheap = all("SELECT s.seller,s.buyer,s.price,c.v,s.t FROM sales s LEFT JOIN cards c ON c.id=s.card WHERE (s.seller=? OR s.buyer=?) AND c.v>0 AND s.price<c.v*0.3 ORDER BY s.t DESC LIMIT 15", id, id);
if (cheap.length) { console.log("⚠️ Продажи сильно ниже оценки (перекачка?):"); for (const r of cheap) { const o = r.seller === id ? r.buyer : r.seller; hit(o, 3, "дешёвая сделка"); console.log("   • " + (r.seller === id ? "продал → " : "купил ← ") + nm(o) + ": за " + Math.round(r.price) + " при оценке " + Math.round(r.v) + " (" + d(r.t) + ")"); } }

// 3) обмены и подарки
const tr = all("SELECT CASE WHEN a=? THEN b ELSE a END uid, COUNT(*) n FROM trades WHERE (a=? OR b=?) AND status='done' GROUP BY uid ORDER BY n DESC LIMIT 10", id, id, id);
if (tr.length) { console.log("\n🔁 Обмены:"); for (const r of tr) { hit(r.uid, 2 * r.n, "обменов " + r.n); console.log("   • " + nm(r.uid) + ": " + r.n); } }
const gf = all("SELECT from_uid uid, COUNT(*) n FROM gifts WHERE owner=? AND from_uid IS NOT NULL GROUP BY from_uid ORDER BY n DESC LIMIT 10", id);
const gt = all("SELECT owner uid, COUNT(*) n FROM gifts WHERE from_uid=? GROUP BY owner ORDER BY n DESC LIMIT 10", id);
if (gf.length || gt.length) { console.log("\n🎁 Подарки:"); for (const r of gf) { hit(r.uid, r.n, "дарил ему " + r.n); console.log("   • от " + nm(r.uid) + ": " + r.n); } for (const r of gt) { hit(r.uid, r.n, "получал от него " + r.n); console.log("   • ему → " + nm(r.uid) + ": " + r.n); } }
for (const T of ["nut_gift", "snow_gift", "ded_gift"]) for (const r of all("SELECT by uid, COUNT(*) n FROM " + T + " WHERE uid=? GROUP BY by UNION ALL SELECT uid, COUNT(*) n FROM " + T + " WHERE by=? GROUP BY uid", id, id)) hit(r.uid, r.n, T + " " + r.n);

// 4) похожие ники и аккаунты, созданные рядом по времени
const base = String(U.nick || "").toLowerCase().replace(/[\d_.\-]+/g, "");
if (base.length >= 3) { const L = all("SELECT id,nick,created FROM users WHERE id<>? AND lower(nick) LIKE ? LIMIT 15", id, "%" + base + "%");
  if (L.length) { console.log("\n🔤 Похожие ники:"); for (const x of L) { hit(x.id, 2, "похожий ник"); console.log("   • " + x.nick + " (" + x.id + ") создан " + d(x.created)); } } }
if (U.created) { const L = all("SELECT id,nick,name,created FROM users WHERE id<>? AND created BETWEEN ? AND ? ORDER BY created", id, U.created - 15 * 6e4, U.created + 15 * 6e4);
  console.log("\n🕐 Создано в ±15 мин от него: " + L.length); for (const x of L.slice(0, 12)) { hit(x.id, 1, "создан рядом"); console.log("   • " + (x.nick || x.name || "без ника") + " (" + x.id + ") " + d(x.created)); } }

// итог
const top = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
console.log("\n════════ ИТОГ ════════");
if (!top.length) console.log("✅ Явных связей с другими аккаунтами нет.");
else for (const [uid, s] of top) console.log((s >= 8 ? "🔴 " : s >= 4 ? "🟠 " : "🟡 ") + nm(uid) + " — баллы " + s + ": " + why.get(uid).join("; "));
console.log("\n🔴 много связей — очень похоже на твинка · 🟠 стоит посмотреть · 🟡 слабая связь (друг, случайность)");
console.log("IP и устройства в базе не хранятся — проверка только по действиям в игре.");
