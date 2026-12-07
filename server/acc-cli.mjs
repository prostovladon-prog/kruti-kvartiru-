/* acc-cli.mjs — всё про одного игрока из командной строки VPS (только чтение базы).
   Запуск на VPS:  cd /opt/voiny && node server/acc-cli.mjs СпорВлад
     node server/acc-cli.mjs СпорВлад 2026-12-06   — сводка за другой день (по Минску)
     node server/acc-cli.mjs СпорВлад --full       — плюс полный профиль: все покупки, карточки, продажи, состояние
   Базу берёт из DB_PATH (/etc/voiny.env) или /var/lib/voiny/game.db */
import { DatabaseSync } from "node:sqlite";
import { loadWorker } from "./node-server.mjs";

const args = process.argv.slice(2), full = args.includes("--full"), day = args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a));
const q = args.filter(a => a !== "--full" && a !== day).join(" ").trim();
if (!q) { console.log("Использование: node server/acc-cli.mjs <ник или id> [ГГГГ-ММ-ДД] [--full]"); process.exit(1); }
const file = process.env.DB_PATH || "/var/lib/voiny/game.db";
const db = new DatabaseSync(file, { readOnly: true });
db.exec("PRAGMA busy_timeout=5000;");
const fix = a => a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x);
class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args }
  bind(...a) { return new Stmt(this.sql, fix(a)) }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null }
  async all() { return { results: db.prepare(this.sql).all(...this.args) } }
  async run() { throw new Error("только чтение") }
}
const env = { DB: { prepare: sql => new Stmt(sql), async batch() { throw new Error("только чтение") } }, ADMINS: process.env.ADMINS || "" };
const W = await loadWorker();
const dayT = day ? Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) - 3 * 3600e3 : undefined;
try { console.log(await W.accSummary(env, q, dayT)); }
catch (e) { console.log("Ошибка: " + String(e && e.message || e).slice(0, 300) + (/no such column/.test(String(e)) ? "\nПохоже, база ещё не обновлена — выполни voiny-update и повтори." : "")); process.exit(1); }

if (full) {
  const all = (sql, ...a) => db.prepare(sql).all(...fix(a)), one = (sql, ...a) => db.prepare(sql).get(...fix(a));
  const t = x => x ? new Date(x + 3 * 3600e3).toISOString().replace("T", " ").slice(0, 16) : "—";
  const isId = /^\d{4,}$/.test(q);
  const u = isId ? one("SELECT * FROM users WHERE id=?", +q) : all("SELECT * FROM users WHERE nick IS NOT NULL").find(x => String(x.nick).toLowerCase() === q.toLowerCase());
  if (!u) { console.log("\n(для --full укажи точный ник или id)"); process.exit(0); }
  console.log("\n================ ПОЛНЫЙ ПРОФИЛЬ ================");
  const { state, ...cols } = u;
  for (const [k, v] of Object.entries(cols)) if (v !== null && v !== "" && v !== 0) console.log(k.padEnd(14), /(created|seen|until|_t|updated)$/.test(k) && v > 1e12 ? t(v) + "  (" + v + ")" : v);
  let st = {}; try { st = JSON.parse(state || "{}") } catch (e) {}
  console.log("\n— состояние (state), ключи:", Object.keys(st).length);
  for (const [k, v] of Object.entries(st)) { const s = JSON.stringify(v); console.log("  " + k.padEnd(12), s.length > 140 ? s.slice(0, 140) + "…" : s); }
  const P = all("SELECT id,item,stars,status,COALESCE(charge,'') AS ch,created,paid,p FROM payments WHERE uid=? ORDER BY id", u.id);
  const sum = P.filter(x => ["paid", "done"].includes(x.status) && x.ch !== "bal").reduce((a, x) => a + x.stars, 0);
  console.log("\n— платежи: " + P.length + " · реальными звёздами всего " + sum + " ⭐");
  for (const x of P) console.log("  " + t(x.paid || x.created), x.item.padEnd(10), String(x.stars).padStart(5) + " ⭐", x.status, x.ch === "bal" ? "(баланс)" : "", x.p && x.p !== "{}" ? x.p.slice(0, 80) : "");
  const G = all("SELECT amt,note,t FROM star_grants WHERE uid=? ORDER BY id", u.id);
  if (G.length) { console.log("\n— начисления звёзд: " + G.length); for (const g of G) console.log("  " + t(g.t), "+" + g.amt, g.note || ""); }
  const C = all("SELECT id,h,f,no,sn,v,stars,part,how,created FROM cards WHERE owner=? ORDER BY v DESC", u.id);
  const byF = {}; for (const c of C) byF[c.f] = (byF[c.f] || 0) + 1;
  console.log("\n— карточек: " + C.length + " · по отделкам (номер отделки: штук): " + JSON.stringify(byF));
  console.log("  самые ценные:"); for (const c of C.slice(0, 25)) console.log("  #" + c.id, "герой " + c.h, "отделка " + c.f, "№" + c.no, "sn " + c.sn, "оценка " + Math.round(c.v), c.stars ? "★" + c.stars : "", c.part ? "половинка " + c.part : "", c.how || "", t(c.created));
  const S1 = all("SELECT card,h,buyer_name,price,got,t FROM sales WHERE seller=? ORDER BY t DESC LIMIT 30", u.id), S2 = all("SELECT card,h,seller,price,t FROM sales WHERE buyer=? ORDER BY t DESC LIMIT 30", u.id);
  console.log("\n— продал на рынке (последние 30): " + S1.length); for (const x of S1) console.log("  " + t(x.t), "карта #" + x.card, "→", x.buyer_name || "", x.price, "🪙 (получил " + x.got + ")");
  console.log("— купил на рынке (последние 30): " + S2.length); for (const x of S2) console.log("  " + t(x.t), "карта #" + x.card, "у id " + x.seller, x.price, "🪙");
  const R = all("SELECT id,COALESCE(nick,name) AS n,created,ref_t,json_extract(state,'$.nOp') AS op FROM users WHERE ref=? ORDER BY COALESCE(ref_t,created) DESC LIMIT 50", u.id);
  console.log("\n— пригласил: " + R.length); for (const x of R) console.log("  " + t(x.ref_t || x.created), x.n, "id " + x.id, "прокруток " + (x.op || 0));
  const D = all("SELECT d FROM user_days WHERE uid=? ORDER BY d DESC LIMIT 30", u.id);
  console.log("\n— дни в игре (последние 30): " + D.map(x => new Date(x.d * 864e5).toISOString().slice(5, 10)).join(" "));
}
