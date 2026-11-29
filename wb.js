/* ❄️ Зимняя Битва Эпох (29.11 18:00 → 31.12 23:59 по Минску).
   Данные приходят из tk_ping (race.js шлёт событие "tkdata"). Главный экран не двигаем: плитка в «Сейчас важно»,
   слайд в карусели, баннер в «Ещё», большой блок под «Испытанием», окно ивента и полные правила. */
(function () {
"use strict";
let W = null, off = 0;
const $$ = id => document.getElementById(id);
const E = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const NOW = () => Date.now() + off;
const fmt = n => Math.floor(n || 0).toLocaleString("ru-RU");
const T = ms => { ms = Math.max(0, ms); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
  return (d ? d + " д " : "") + (d || h ? h + " ч " : "") + (d ? "" : m + " мин") + (d || h ? "" : " " + s + " с"); };
const live = () => W && W.wb && NOW() >= W.start && NOW() < W.end;
const shown = () => W && W.wb && NOW() < W.end + 3 * 864e5;
const medal = ["🥇","🥈","🥉"];
const dayOf = t => new Intl.DateTimeFormat("ru-RU", {timeZone:"Europe/Minsk", day:"numeric", month:"short"}).format(t);
const rIc = r => r.sneg ? "❄️👸" : r.item ? "🎁" : r.sp ? "🎴" : "🪙";
const rTx = r => [r.sp ? r.sp + " прокруток" : "", r.cash ? fmt(r.cash) + " 🪙" : "", r.item || "", r.sneg ? "карта «Снегурочка»" : ""].filter(Boolean).join(" + ");
function stepInfo() {
  const P = W.wb.path, n = W.n, now = NOW();
  const can = P.filter(s => !s.got && now >= s.open && n >= s.need);
  const next = P.find(s => !s.got && n < s.need);
  const done = P.filter(s => s.got).length;
  return {can, next, done};
}
window.addEventListener("tkdata", e => { const was = W; W = e.detail.winter || e.detail; off = W.now - Date.now(); try { nowSig = ""; } catch (x) {}
  document.documentElement.classList.toggle("winter-live", !!live());
  if (W && W.wb) { hero(); slide(); if ($$("wbbox") && !$$("wbbox").dataset.busy) open(); }
  if (was && W && was.wb && W.wb && W.wb.dm && !was.wb.dm && typeof toast === "function") toast("🎅 Дед Мороз выбит! Хозяин — " + W.wb.dm.name); });

const CSS = `
.wbbox .cln{color:#cfe8ff!important}
.modal:has(.wbbox){align-items:flex-start!important;padding-top:calc(14px + max(var(--st,env(safe-area-inset-top,0px)),var(--tg-safe-area-inset-top,0px)) + var(--tg-content-safe-area-inset-top,0px))}
.wb-k{display:block;text-align:center;font-weight:900;font-size:11px;letter-spacing:2px;color:#bff3ff}
.wbbox h3{margin:2px 0 4px;text-align:center;font-size:24px;color:#fff;text-shadow:0 3px 0 #0a1a5a,0 0 18px #7fd0ff}
.wbbox{background:linear-gradient(180deg,#123a8a,#0a1a4a 40%,#06102e)!important;color:#fff!important;border:3px solid #bff3ff!important;box-shadow:0 0 30px rgba(127,208,255,.45)!important}
.wb-tm{text-align:center;font-weight:800;margin:4px 0 8px}.wb-tm b{color:#bff3ff}
.wb-me{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:8px 0}.wb-me div{background:rgba(255,255,255,.08);border:2px solid rgba(191,243,255,.35);border-radius:14px;padding:8px 4px;text-align:center}
.wb-me b{display:block;font-size:22px;font-weight:900;color:#bff3ff}.wb-me small{font-size:10.5px;font-weight:800;opacity:.85}
.wb-sec{background:rgba(0,0,0,.25);border:2px solid rgba(191,243,255,.25);border-radius:16px;padding:10px;margin:10px 0;text-align:left}
.wb-sec>b{display:block;font-size:15px;margin-bottom:6px;color:#fff}
.wb-bar{position:relative;height:14px;border-radius:9px;background:#06102e;border:1px solid #3a6ab0;overflow:hidden;margin:6px 0}
.wb-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#5ad0ff,#ffffff);border-radius:9px;transition:width .5s}
.wb-bar em{position:absolute;right:6px;top:0;font-style:normal;font-size:10px;font-weight:900;color:#06102e}
.wb-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.wb-d{position:relative;aspect-ratio:1;border-radius:11px;border:2px solid #2a4a8a;background:#0a1a4a;display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;color:#fff;padding:0;cursor:pointer}
.wb-d i{font-style:normal;font-size:17px;line-height:1}.wb-d small{font-size:9px;font-weight:900;opacity:.85}.wb-d u{text-decoration:none;position:absolute;top:1px;left:3px;font-size:8.5px;font-weight:900;opacity:.7}
.wb-d.can{border-color:#ffd23f;background:linear-gradient(135deg,#ffd23f,#ff9a1a);color:#2a1200;box-shadow:0 0 12px #ffd23f;animation:wbP 1.2s ease-in-out infinite}
.wb-d.got{border-color:#3dff9a;background:#0f3a2a;opacity:.8}.wb-d.lock{opacity:.45}.wb-d.fin{border-color:#bff3ff;box-shadow:0 0 12px #bff3ff}
@keyframes wbP{50%{transform:scale(1.07)}}
.wb-w{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08)}.wb-w:first-of-type{border-top:0}.wb-w span{flex:1;font-size:12.5px}.wb-w b{font-size:12px}
.wb-w .wb-btn{flex:0 0 auto;padding:6px 10px;min-height:0;font-size:12px}
.wb-btn{display:block;width:100%;border:0;border-radius:14px;padding:11px;font:inherit;font-weight:900;font-size:15px;color:#06204a;background:linear-gradient(135deg,#ffffff,#9fe2ff);box-shadow:0 4px 0 #2a6ab0;cursor:pointer;margin-top:8px}
.wb-btn.g{background:linear-gradient(135deg,#ffd23f,#ff9a1a);color:#2a1200;box-shadow:0 4px 0 #8a4a00}.wb-btn.s{background:rgba(255,255,255,.12);color:#fff;box-shadow:none}
.wb-btn:disabled{opacity:.5}
.wb-wk{display:flex;gap:8px;align-items:center;background:linear-gradient(135deg,#2a8aff,#5a2aff);border-radius:14px;padding:10px;font-weight:800}.wb-wk i{font-size:28px;font-style:normal}.wb-wk small{display:block;font-size:11.5px;opacity:.9;font-weight:700}
.wb-dm{display:flex;gap:10px;align-items:center;background:linear-gradient(135deg,#c8263a,#6a0a1a);border:2px solid #fff;border-radius:16px;padding:10px}.wb-dm i{font-size:40px;font-style:normal}.wb-dm small{display:block;font-size:11.5px;opacity:.9}
.wb-top div{display:flex;align-items:center;gap:8px;padding:5px 2px;font-size:13px}.wb-top div.me{background:rgba(191,243,255,.15);border-radius:10px}.wb-top em{font-style:normal;width:26px;text-align:center;font-weight:900}.wb-top span{flex:1}
.wb-caps div{display:flex;justify-content:space-between;gap:6px;font-size:12px;padding:3px 0}.wb-caps small{opacity:.8}
.wb-rl p{font-size:13px;line-height:1.45;margin:4px 0}.wb-rl .wb-how div{display:flex;gap:8px;padding:5px 0;font-size:12.5px}.wb-rl .wb-how i{font-style:normal;font-size:18px}
.wb-rt{width:100%;border-collapse:collapse;font-size:12px}.wb-rt td{padding:3px 4px;border-top:1px solid rgba(255,255,255,.08);white-space:nowrap}.wb-rt td:last-child{white-space:normal}
#wbh{position:relative;overflow:hidden;border-radius:22px;margin:12px 0;padding:14px;color:#fff;background:linear-gradient(160deg,#5ad0ff 0%,#2a6ad0 35%,#14286a 75%,#081440 100%);box-shadow:0 0 0 3px #bff3ff,0 0 26px rgba(127,208,255,.55),0 8px 0 #06102e}
#wbh:after{content:"❄ ❅ ❆ ❄ ❅ ❆ ❄ ❅";position:absolute;left:-10%;right:-10%;top:-30px;font-size:22px;letter-spacing:22px;opacity:.35;white-space:nowrap;animation:wbS 9s linear infinite;pointer-events:none}
@keyframes wbS{to{transform:translateY(260px)}}#wbh>*{position:relative;z-index:1}
.wbh-tag{display:inline-block;background:#06102e;color:#bff3ff;font-weight:900;font-size:11px;letter-spacing:2px;padding:5px 10px;border-radius:20px;border:2px solid #bff3ff}
.wbh-h{font-weight:900;font-size:28px;line-height:1;margin:8px 0 2px;text-shadow:0 3px 0 #06102e,0 0 18px #bff3ff}.wbh-h i{font-style:normal;color:#bff3ff}
.wbh-row{display:flex;align-items:center;gap:10px}.wbh-l{flex:1}.wbh-ic{font-size:60px;line-height:1;filter:drop-shadow(0 6px 0 #06102e) drop-shadow(0 0 14px #bff3ff);animation:wbB 2.4s ease-in-out infinite}@keyframes wbB{50%{transform:rotate(12deg) scale(1.06)}}
.wbh-g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.wbh-g div{background:rgba(6,16,46,.55);border:2px solid rgba(191,243,255,.35);border-radius:14px;padding:8px;text-align:center}.wbh-g b{display:block;font-size:22px;font-weight:900;color:#bff3ff}.wbh-g small{font-size:11px;font-weight:800}
`;
function css() { if ($$("wb-css")) return; const c = document.createElement("style"); c.id = "wb-css"; c.textContent = CSS; document.head.appendChild(c); }

function open() {
  if (!W || !W.wb) return; css();
  const m = $$("modal"), sh = $$("msheet"); m.hidden = false;
  const X = W.wb, now = NOW(), st = now < W.start ? 0 : now < W.end ? 1 : 2, I = stepInfo();
  const cell = s => { const lock = now < s.open, c = !s.got && !lock && W.n >= s.need;
    return `<button type="button" class="wb-d ${s.got ? "got" : c ? "can" : lock ? "lock" : ""} ${s.k === 31 ? "fin" : ""}" data-k="${s.k}"><u>${s.k}</u><i>${s.got ? "✅" : lock ? "🔒" : rIc(s.r)}</i><small>${s.got ? "взято" : c ? "забрать" : lock ? dayOf(s.open) : s.need + "❄"}</small></button>`; };
  const wl = X.worldGoals, wMax = wl[wl.length - 1].n;
  sh.innerHTML = `<div class="box nickbox wbbox" id="wbbox"><small class="wb-k">❄️ 29.11 – 31.12 · ПО МИНСКУ</small><h3>Зимняя Битва Эпох</h3>
    <div class="wb-tm">${st === 0 ? "Старт через <b>" + T(W.start - now) + "</b>" : st === 1 ? "До Нового года <b>" + T(W.end - now) + "</b>" : "<b>Ивент завершён</b>"}</div>
    <button type="button" class="wb-btn g" id="wb-rules">📖 Правила — всё подробно</button>
    <div class="wb-me"><div><b>${fmt(W.n)}</b><small>твоих ❄️</small></div><div><b>${I.done}/31</b><small>ступеней</small></div><div><b>${W.rank ? "#" + W.rank : "—"}</b><small>место из ${W.cnt}</small></div></div>
    ${X.week ? `<div class="wb-wk"><i>${X.week.ic}</i><div>${E(X.week.n)} · ×2<small>${E(X.week.d)} · ещё ${T(X.week.until - now)}</small></div></div>` : ""}
    <div class="wb-sec"><b>🗓 Путь из 31 ступени</b>
      <p class="cln" style="text-align:left;margin:0 0 6px">Каждый день открывается новая ступень. Набери нужные ❄️ — и забирай награду. Пропустил день — ничего страшного, ступень ждёт до конца ивента.</p>
      ${I.next ? `<div style="font-size:12.5px;font-weight:800">До ступени ${I.next.k}: ${fmt(W.n)} / ${fmt(I.next.need)} ❄️ → ${E(rTx(I.next.r))}</div><div class="wb-bar"><i style="width:${Math.min(100, W.n / I.next.need * 100)}%"></i></div>` : ""}
      <div class="wb-cal">${X.path.map(cell).join("")}</div>
      ${I.can.length > 1 ? `<button type="button" class="wb-btn g" id="wb-all">🎁 Забрать всё (${I.can.length})</button>` : ""}</div>
    <div class="wb-sec"><b>🌍 Мировая цель — все игроки вместе</b><div style="font-size:13px;font-weight:800">${fmt(X.world)} / ${fmt(wMax)} ❄️</div><div class="wb-bar"><i style="width:${Math.min(100, X.world / wMax * 100)}%"></i></div>
      ${wl.map((g, i) => `<div class="wb-w"><span>${g.done ? "✅" : "⬜"} ${fmt(g.n)} ❄️ — ${E(g.t)}</span>${g.got ? "<b>получено</b>" : g.done ? `<button type="button" class="wb-btn g" data-w="${i}">Забрать</button>` : "<b>🔒</b>"}</div>`).join("")}</div>
    <div class="wb-dm"><i>🎅</i><div><b>${X.dm ? "Деда Мороза выбил " + E(X.dm.name) + "!" : "Дед Мороз ещё не выбит"}</b><small>${X.dm ? "Единственная «Ошибка печати» 1 из 1 уже нашла хозяина." : "«Ошибка печати», 1 из 1 на всю игру. Шанс 1 на миллион в каждой прокрутке — а до Нового года он точно кому-то выпадет. Может, тебе?"}</small></div></div>
    ${X.clan ? `<div class="wb-sec"><b>🛡 Твой клан «${E(X.clan.name)}»</b><div style="font-size:13px">Вместе собрали <b>${fmt(X.clan.n)} ❄️</b> · играют ${X.clan.k}</div></div>` : ""}
    <div class="wb-sec wb-top"><b>🏆 Топ месяца · призы 31.12</b>${W.prizes.map((p, i) => `<div><em>${medal[i]}</em><span>${E(p)}</span></div>`).join("")}<hr style="border:0;border-top:1px solid rgba(255,255,255,.15)">
      ${(W.top || []).slice(0, 10).map((x, i) => `<div class="${x.me ? "me" : ""}"><em>${medal[i] || i + 1}</em><span>${E(String(x.name).slice(0, 18))}</span><b>${fmt(x.n)} ❄️</b></div>`).join("") || '<p class="cln">Пока пусто — стань первым!</p>'}</div>
    ${st === 1 && W.caps ? `<div class="wb-sec wb-caps"><b>❄️ Твои снежинки сегодня</b>${W.caps.filter(c => c.have || c.rate !== 1).concat(W.caps.filter(c => !c.have && c.rate === 1)).slice(0, 22).map(c => `<div><span>${E(c.n)}</span><small>${c.have} ❄️ · ${c.rate === 1 ? "×1" : c.rate === .5 ? "×½" : c.rate === .25 ? "×¼" : "лимит дня"}</small></div>`).join("")}</div>` : ""}
    <p class="cln">Снежинки нельзя купить — только сыграть. Покупки за звёзды их не дают.</p>
    <button type="button" class="wb-btn s" id="wb-x">Закрыть</button></div>`;
  $$("wb-x").onclick = closeModal; $$("wb-rules").onclick = rules;
  sh.querySelectorAll(".wb-d").forEach(b => b.onclick = () => { const s = X.path[+b.dataset.k - 1];
    if (b.classList.contains("can")) return claim({k:s.k});
    toast(s.got ? "Уже получено" : now < s.open ? "Ступень " + s.k + " откроется " + dayOf(s.open) + " · " + rTx(s.r) : "Нужно " + fmt(s.need) + " ❄️ (у тебя " + fmt(W.n) + ") · " + rTx(s.r)); });
  sh.querySelectorAll("[data-w]").forEach(b => b.onclick = () => claim({w:+b.dataset.w}));
  if ($$("wb-all")) $$("wb-all").onclick = async () => { const box = $$("wbbox"); box.dataset.busy = 1; for (const s of I.can) { const ok = await claim({k:s.k}, true); if (!ok) break; } delete box.dataset.busy; window.tkPing && window.tkPing(true); };
}
async function claim(p, quiet) {
  const r = await act("wb_claim", p); if (!r) return false;
  const g = r.r || {}; try { hapN("success"); } catch (e) {}
  toast("🎁 " + (rTx(g) || "Награда получена") + (g.item ? " — в призах" : g.sneg ? " — в коллекции!" : ""));
  try { draw && draw(); } catch (e) {}
  if (!quiet) { window.tkPing && window.tkPing(true); }
  return true;
}
function rules() {
  if (!W || !W.wb) return; css();
  const m = $$("modal"), sh = $$("msheet"); m.hidden = false; const X = W.wb;
  const sec = (t, b) => `<div class="wb-sec"><b>${t}</b>${b}</div>`, p = t => `<p>${t}</p>`;
  const how = (W.how || []).map(h => `<div><i>${h[0]}</i><span><b>${E(h[1])}</b><br><small>${E(h[2]).replace(/купон(ов|а|ы)?/g, "снежинк$1").replace(/снежинкы/g, "снежинки").replace(/снежинкову?/g, "снежинок")}</small></span></div>`).join("");
  sh.innerHTML = `<div class="box nickbox wbbox wb-rl" id="wbrules"><small class="wb-k">❄️ ЗИМНЯЯ БИТВА ЭПОХ</small><h3>📖 Правила</h3>
    ${sec("⏰ Когда", p("С <b>29 ноября 18:00</b> до <b>31 декабря 23:59</b> по Минску. Всё время — по Минску (UTC+3)."))}
    ${sec("❄️ Что такое снежинки", p("Снежинки — валюта ивента. Их дают почти за всё, что ты делаешь в игре: прокрутки, бои, Башню, рыцаря, дракона, задания «Раскола эпох», Арену, голосования за серии и просто за время в игре. Снежинки нельзя купить за звёзды и нельзя потратить — они только копятся и открывают награды."))}
    ${sec("🎯 Как получать снежинки", `<div class="wb-how">${how}</div>`)}
    ${sec("📉 Без лимитов, но с умом", p("У каждого действия есть полная цена в день (×1). После неё снежинки идут вдвое медленнее (×½), потом — вчетверо (×¼). В 00:00 по Минску всё снова ×1. Поэтому выгоднее заходить каждый день и играть разнообразно. Свой текущий множитель смотри в окне ивента в блоке «Твои снежинки сегодня»."))}
    ${sec("🔥 Недели ×2", X.weeks.map(w => p(`${w.ic} <b>${E(w.n)}</b> (с ${dayOf(w.from + 36e5 * 3)}): ${E(w.d)}`)).join(""))}
    ${sec("🗓 Путь из 31 ступени", p("С 30 ноября каждый день открывается новая ступень (31-я — 31 декабря). Чтобы забрать награду ступени, нужно, чтобы она уже открылась и у тебя было нужное число снежинок за весь ивент. Снежинки не тратятся. Пропущенные ступени не сгорают — их можно забрать позже, до конца ивента и ещё 7 дней после.") +
      `<table class="wb-rt">${X.path.map(s => `<tr><td>${s.k}</td><td>${dayOf(s.open)}</td><td>${fmt(s.need)} ❄️</td><td>${E(rTx(s.r))}</td></tr>`).join("")}</table>`)}
    ${sec("👸 Снегурочка", p("Новогодняя мифическая карта «Снегурочка» (Блестящая отделка, с номером). Её нельзя купить или выбить — только получить на 31-й ступени пути. Это главный трофей для всех, кто прошёл Зимнюю Битву до конца."))}
    ${sec("🎅 Дед Мороз", p("«Ошибка печати», 1 из 1 на всю игру. Пока идёт ивент, в каждой прокрутке есть шанс 1 на миллион, что выпадет он. До Нового года Дед Мороз обязательно кому-то выпадет — следи за прокрутками! Купить его нельзя."))}
    ${sec("🌍 Мировая цель", p("Снежинки всех игроков складываются в общий счётчик. На каждой отметке все, у кого есть хотя бы 1 снежинка, забирают подарок:") + X.worldGoals.map(g => p("• " + fmt(g.n) + " ❄️ — " + E(g.t))).join(""))}
    ${sec("🏆 Топ месяца", p("31 декабря в 23:59 таблица замирает. Трое с наибольшим числом снежинок получают:<br>" + W.prizes.map((x, i) => medal[i] + " " + E(x)).join("<br>") + "<br><br>Звёзды приходят на игровой баланс, сундук — во вкладку призов. При равенстве выше тот, кто набрал итоговую сумму раньше."))}
    ${sec("🛡 Клан", p("Твои снежинки идут и в общий счёт клана — его видно в окне ивента. А клановый поход «Раскол эпох» в декабре даёт ещё и снежинки за каждое задание."))}
    ${sec("🚫 Что НЕ даёт снежинок", p("Покупки за звёзды, казино, лотерея, рынок, ставки в боях, забеги Башни по купленным ключам, платные поединки рыцаря за монеты. Победу нельзя купить — только сыграть."))}
    ${sec("⚖️ Честная игра", p("Обычные бои засчитываются не чаще раза в 20 секунд. Рейтинговый бой — если ты сделал хотя бы один ход; с одним соперником — до 5 боёв в день. Время в игре идёт, только если игра открыта и ты что-то нажимаешь. Мультиаккаунты, автокликеры и договорные бои — бан и обнуление снежинок."))}
    ${sec("❓ Частые вопросы", p("<b>Снежинки сгорают?</b> Нет, всё за месяц суммируется.<br><b>VIP даёт больше?</b> Нет, у всех одинаково.<br><b>Не начислилось?</b> Подожди до 30 секунд — счёт обновляется сам.<br><b>Пропустил день?</b> Ступень не сгорает, забери позже.<br><b>Где награды?</b> Прокрутки и монеты — сразу, сундуки — во вкладке призов, Снегурочка — в коллекции."))}
    <button type="button" class="wb-btn" id="wb-back">← К ивенту</button><button type="button" class="wb-btn s" id="wb-x2">Закрыть</button></div>`;
  $$("wb-back").onclick = open; $$("wb-x2").onclick = closeModal;
}
window.wbOpen = open; window.wbRules = rules;

/* плитка в ленте «Сейчас важно» */
if (typeof nowItems === "function") { const ni = nowItems; nowItems = function () { const L = ni.apply(this, arguments); try { if (shown()) { const I = stepInfo();
  L.unshift({k:"wb", ic:"❄️", t:"Зимняя Битва Эпох", s:live() ? fmt(W.n) + " ❄️ · " + (I.can.length ? "🎁 есть награда!" : "ступень " + I.done + "/31") : NOW() < W.start ? "старт в 18:00" : "итоги", c:"#2a8aff,#0a1a6a", hot:live() && I.can.length > 0}); } } catch (e) {} return L; }; }
/* слайд в верхней карусели */
try { if (typeof EVENT_BARS !== "undefined" && !EVENT_BARS.includes("wb-slide")) EVENT_BARS.push("wb-slide"); } catch (e) {}
function slide() { const sp = $$("sec-spin"); if (!sp) return; let b = $$("wb-slide"); if (!shown()) { if (b) { b.remove(); try { evCar(); } catch (e) {} } return; }
  const I = stepInfo(), txt = `<i>❄️</i><span><b>${live() ? "Зимняя Битва: у тебя " + fmt(W.n) + " ❄️" : "Зимняя Битва Эпох"}</b><small>${live() ? (I.can.length ? "🎁 награда ждёт · " : "ступень " + I.done + "/31 · ") + "до НГ " + T(W.end - NOW()) : "старт 29.11 в 18:00"}</small></span><em>›</em>`;
  if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "wb-slide"; b.className = "lot-bar"; b.style.background = "linear-gradient(135deg,#2a8aff,#14286a)"; b.onclick = () => open(); sp.appendChild(b); b.innerHTML = txt; try { evCar(); } catch (e) {} return; }
  if (b.innerHTML !== txt) b.innerHTML = txt; }
/* большой блок на главной (на месте гонки купонов) */
function hero() { const sec = $$("sec-spin"); let b = $$("wbh"); if (!sec || !shown()) { if (b) b.remove(); return; } css();
  if (!b) { b = document.createElement("div"); b.id = "wbh"; const a = $$("chal"); if (a && a.parentNode) a.after(b); else sec.appendChild(b); }
  const I = stepInfo(), X = W.wb, now = NOW();
  const sig = [W.n, I.done, I.can.length, X.world, W.rank, X.week && X.week.n, !!X.dm].join("|"); if (b.dataset.s === sig) return; b.dataset.s = sig;
  b.innerHTML = `<div class="wbh-row"><div class="wbh-l"><span class="wbh-tag">❄️ ДО 31 ДЕКАБРЯ</span><div class="wbh-h">ЗИМНЯЯ БИТВА<br><i>ЭПОХ</i></div></div><div class="wbh-ic">❄️</div></div>
    ${X.week ? `<div class="wb-wk" style="margin-top:8px"><i>${X.week.ic}</i><div>${E(X.week.n)} · ×2<small>${E(X.week.d)}</small></div></div>` : ""}
    <div class="wbh-g"><div><b>${fmt(W.n)}</b><small>твоих ❄️</small></div><div><b>${I.done}/31</b><small>ступеней пути</small></div></div>
    <div style="font-size:12px;font-weight:800;margin-top:8px">🌍 Мир собрал ${fmt(X.world)} ❄️</div><div class="wb-bar"><i style="width:${Math.min(100, X.world / X.worldGoals[X.worldGoals.length - 1].n * 100)}%"></i></div>
    <div style="font-size:12px;font-weight:800">🎅 ${X.dm ? "Деда Мороза выбил " + E(X.dm.name) : "Дед Мороз ещё не выбит — 1 на миллион в каждой прокрутке"}</div>
    <button type="button" class="wb-btn g" id="wbh-go">${I.can.length ? "🎁 Забрать награды (" + I.can.length + ")" : "❄️ Открыть ивент"}</button><button type="button" class="wb-btn s" id="wbh-ru">📖 Правила — как получать снежинки</button>`;
  $$("wbh-go").onclick = () => open(); $$("wbh-ru").onclick = () => rules(); }
/* «Ещё»: баннер и переход */
{ const mo = window.menuOpen; if (typeof mo === "function") window.menuOpen = menuOpen = function () { const x = mo.apply(this, arguments); try { if (shown()) { const box = document.querySelector("#drw .drw-b");
  if (box && !box.querySelector("[data-go=wb]")) { const b = document.createElement("button"); b.type = "button"; b.className = "drw-ban"; b.dataset.go = "wb"; b.style.background = "linear-gradient(135deg,#2a8aff,#14286a)";
    b.innerHTML = '<i>❄️</i><span><b>Сейчас идёт: Зимняя Битва Эпох</b><small>У тебя ' + fmt(W.n) + ' ❄️ · путь из 31 ступени · Дед Мороз 1 из 1</small></span>'; b.onclick = () => { try { menuClose(); } catch (e) {} open(); }; box.prepend(b); } } } catch (e) {} return x; };
  const mg = window.menuGo; if (typeof mg === "function") window.menuGo = menuGo = function (k) { if (k !== "wb") return mg.apply(this, arguments); try { menuClose(); } catch (e) {} open(); }; }
setInterval(() => { try { if (!W || !W.wb) return; slide(); const o = $$("wbbox"), t = o && o.querySelector(".wb-tm b"); if (t && NOW() < W.end) t.textContent = T((NOW() < W.start ? W.start : W.end) - NOW()); } catch (e) {} }, 1000);
if (new URLSearchParams(location.search).get("wb")) { const t = setInterval(() => { if (typeof S === "undefined" || !S || !ONLINE || $$("boot") || !W) return; clearInterval(t); setTimeout(open, 400); }, 500); }
{ const q = (() => { try { return new URLSearchParams(location.search).get("startapp") || (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || ""; } catch (e) { return ""; } })();
  if (q === "wb") { const t = setInterval(() => { if (typeof S === "undefined" || !S || $$("boot") || !W) return; clearInterval(t); setTimeout(open, 1200); }, 500); } }
})();

(function(){
  const start=Date.UTC(2026,10,29,21), until=Date.UTC(2026,10,30,3);
  let box,state,offset=0,busy=false;
  function renderHades(){
    if(!state?.end)return;
    if(!box){
      box=document.createElement("section");
      box.className="hades-raffle";
      document.querySelector(".app").prepend(box);
    }
    const ms=Math.max(0,state.end-Date.now()-offset);
    if(state.winner||state.empty||!ms){
      box.textContent=state.winner?"🔥 Аида выиграл "+state.winner+"!":
        state.empty?"Розыгрыш Аида завершился без заявок.":"🔥 Приём закрыт. Выбираем победителя…";
      return;
    }
    if(!box.querySelector("form")){
      box.innerHTML='<form><strong>🔥 Розыгрыш Аида</strong><span data-hades-timer></span><label for="hades-nick">Твой ник в игре</label><div><input id="hades-nick" name="nick" required maxlength="24" autocomplete="off"><button type="submit">Участвовать</button></div><small>Один аккаунт — одна заявка.</small></form>';
      box.querySelector("form").onsubmit=async e=>{
        e.preventDefault();
        if(busy||state.joined)return;
        busy=true;
        const button=e.currentTarget.querySelector("button");
        button.disabled=true;
        try{
          const data=await act("hades_join",{nick:e.currentTarget.elements.nick.value},10000);
          if(data){state=data;offset=data.now-Date.now();renderHades()}
        }finally{busy=false;if(!state.joined)button.disabled=false}
      };
    }
    const seconds=Math.ceil(ms/1000);
    box.querySelector("[data-hades-timer]").textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
    if(state.joined){
      box.querySelector("label").hidden=true;
      box.querySelector("form div").hidden=true;
      box.querySelector("small").textContent="Заявка принята. Победитель появится здесь.";
    }
  }
  async function pollHades(){
    if(!ONLINE||!S||document.hidden||busy||Date.now()<start||Date.now()>until||state?.winner||state?.empty)return;
    const data=await act("hades_state",{},7000);
    if(data){state=data;offset=data.now-Date.now();renderHades()}
  }
  if(Date.now()<until){
    setInterval(pollHades,15000);
    setInterval(renderHades,1000);
    window.addEventListener("tkdata",()=>{if(!state)pollHades()});
  }
})();
