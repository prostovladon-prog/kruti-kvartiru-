(() => {
  const drawWorld = mapDraw, drawRegion = mapSheet;
  const title = "⚔️ Война за провинции";
  let panel, data, scope, region, pending, picks, moves, result, rules, clock, refreshTimer;
  const time = ms => {
    const minutes = Math.ceil(Math.max(0, ms) / 60000);
    return minutes >= 60 ? Math.floor(minutes / 60) + " ч " + minutes % 60 + " мин" : minutes + " мин";
  };
  const remaining = (action) => Math.max(0, data.limits[action] - (data.used[action] || 0));
  const button = (action, label, disabled, id = "") =>
    `<button type="button" class="pw-btn" data-pw="${action}" data-id="${id}"${disabled ? " disabled" : ""}>${label}</button>`;
  const ruleText = `<div class="pw-card pw-rules">
    <p>Захваты открыты с 08:00 до 23:00 по Минску. Лимиты действий обновляются в 00:00. Личная игра и клан используют одну карту и общие личные лимиты кампании.</p>
    <p>Дракон разведывает оборону за 4–10 минут. Готовая разведка на 3 часа даёт отряду +7%. Победа рыцаря на заставе даёт ещё +12% на 3 часа. Подготовка расходуется при попытке захвата, а в клане ею может воспользоваться любой соклановец.</p>
    <p>Выбери три разные свободные карты. Первая бьётся атакой, вторая — бронёй, третья — скоростью. Нужно выиграть два из трёх раундов. Равенство очков в пользу защитника. Карты остаются в твоей коллекции, а отряд оставляет гарнизон с силой на момент захвата.</p>
    <p>После захвата действует щит на 4 часа. Укрепление добавляет +4% гарнизону за уровень, всего два уровня за 800 и 1 600 монет.</p>
    <p>Удерживай обе провинции маршрута час, чтобы забрать доход. Каждый маршрут платит один раз в день. С 12:00 до 15:00 караваны под угрозой. Победа рыцаря в охране или новый захват на маршруте снимают блокировку.</p>
    <p>Цель клана отмечает глава. Доход забирает глава или правая рука. Монеты делятся между участниками с вкладом за день. Если их больше шести, приоритет у бойцов с наибольшим вкладом. Сталь получает игрок с профилем рыцаря, чешую — игрок с драконом.</p>
  </div>`;
  const options = (cards, selected, stat) => '<option value="">Выбрать карту</option>' +
    cards.map(c => `<option value="${c.id}"${c.id === selected ? " selected" : ""}>${escH(HEROES[c.h][0])} №${escH(String(c.sn ?? c.id))} · ${Math.round(eff(c, stat))}</option>`).join("");
  function draw() {
    if (!panel) return;
    const content = panel.querySelector(".pw-scroll"), offset = content.scrollTop;
    if (!data) {
      content.innerHTML = pending ? "<p>Открываем карту…</p>" : button("reload", "Загрузить карту");
      return;
    }
    const now = Date.now() + clock;
    const loc = data.nodes[region], isOpen = now >= data.phase.opens && now < data.phase.closes;
    const cards = (S.cards || []).filter(c => !away(c) && !c.part && !c.lp && !FIN[c.f]?.excl && HEROES[c.h]);
    const ordered = [0, 1, 2].map(stat => {
      const list = [...cards].sort((a, b) => eff(b, stat) - eff(a, stat)).slice(0, 50);
      const picked = cards.find(c => c.id === picks[stat]);
      if (picked && !list.includes(picked)) list.push(picked);
      if (!picked) picks[stat] = list.find(c => !picks.includes(c.id))?.id || 0;
      return list;
    });
    const scout = loc.scout?.end > now ? (loc.scout.ready > now
      ? `Разведка завершится через ${time(loc.scout.ready - now)}`
      : `Разведка готова · +7%${loc.defense ? " · оборона " + loc.defense.join(" / ") : ""}`) : "Разведки нет";
    const recap = result && result.id === region && ["raid", "escort", "attack"].includes(result.move)
      ? `<div class="pw-card" role="status"><b>${result.win ? "🏆 Победа" : "🛡 Оборона устояла"}</b>${result.move === "attack" ? result.rounds.map(r => `<p>${r.win ? "✓" : "•"} ${r.a} : ${r.b}</p>`).join("") : ""}</div>` : "";
    content.innerHTML = `<div class="pw-hero"><strong>РИМ → СПАРТА → ТРОЯ</strong>
      <p>Разведай путь, прорви оборону и открой торговлю.</p>
      <small>${isOpen ? "⚔️ Захваты открыты до 23:00" : "🌙 Захваты с 08:00 до 23:00"} по Минску</small></div>
      <div class="pw-modes">${button("scope", "Лично", scope === "solo", "solo")}${button("scope", "Клан", scope === "clan" || !data.clan, "clan")}${button("reload", "Обновить", pending)}</div>
      ${rules ? ruleText : ""}
      <div class="pw-nodes">${data.nodes.map(n => `<button type="button" class="pw-node" data-pw="node" data-id="${n.id}" aria-pressed="${n.id === region}"><span>${n.icon}</span><b>${n.name}</b><small>${n.mine ? "Наш регион" : n.occupied ? "Занят" : "Гарнизон"}</small>${data.target === n.id ? "<small>🎯 Цель</small>" : ""}</button>`).join("")}</div>
      <div class="pw-card">
        <h3>${loc.icon} ${loc.name} · ${loc.role}</h3>
        <p>${loc.owner ? "Владеет " + escH(loc.owner) : "Нейтральный гарнизон"} · Укрепления ${loc.fort}/2</p>
        ${loc.shield > now ? `<p>🛡 Щит ещё ${time(loc.shield - now)}</p>` : ""}
        <p>🐉 ${scout}</p>
        ${loc.raid > now ? "<p>⚔️ Застава ослаблена · +12%</p>" : ""}
        ${loc.escort > now ? `<p>🛡 Караван под охраной ещё ${time(loc.escort - now)}</p>` : ""}
        <div class="pw-actions">
          ${!loc.mine ? button("scout", `Разведка · ${remaining("scout")}`, pending || !remaining("scout") || loc.scout?.end > now) : ""}
          ${loc.mine ? button("fortify", loc.fort < 2 ? `Укрепить · ${800 * (loc.fort + 1)} 🪙` : "Укреплено", pending || loc.fort >= 2 || !remaining("fortify")) : ""}
          ${data.canTarget ? button("target", "Отметить целью клана", pending || !remaining("target") || data.target === region) : ""}
        </div>
      </div>
      ${recap}
      <div class="pw-card"><h3>🛡 ${loc.mine ? "Охрана каравана" : "Рыцарь на заставе"}</h3>
      <div class="pw-moves">${moves.map((move, i) => `<label>${i + 1}-й ход <select data-move="${i}"${pending ? " disabled" : ""}>${[["s","Удар"],["d","Защита"],["c","Хитрость"]].map(([v,label]) => `<option value="${v}"${move === v ? " selected" : ""}>${label}</option>`).join("")}</select></label>`).join("")}</div>
      ${loc.mine ? button("escort", `Охранять · ${remaining("escort")}`, pending || !remaining("escort") || loc.escort > now)
        : button("raid", `Атаковать заставу · ${remaining("raid")}`, pending || !remaining("raid") || loc.raid > now)}</div>
      ${!loc.mine ? `<div class="pw-card"><h3>🎴 Отряд из трёх карт</h3>
      ${ordered.map((list,i) => `<label class="pw-pick">${["Атака","Броня","Скорость"][i]}<select data-pick="${i}"${pending ? " disabled" : ""}>${options(list,picks[i],i)}</select></label>`).join("")}
      ${button("attack", `Штурмовать · ${remaining("attack")}`, pending || !isOpen || loc.shield > now || !remaining("attack") || cards.length < 3)}</div>` : ""}
      <h3>🪙 Торговые маршруты <small>· вклад сегодня ${data.points}</small></h3>
      ${data.routes.map(r => `<div class="pw-card"><b>${data.nodes[r.a].name} ↔ ${data.nodes[r.b].name}</b>
        <p>${r.cash.toLocaleString("ru-RU")} 🪙${r.id === 0 ? " · сталь" : ""} · чешуя</p>
        <p>${r.claimed ? "Доход сегодня получен" : !r.owned ? "Захвати обе провинции" : r.blocked ? "Каравану нужна охрана" : r.at > now ? "Доход через " + time(r.at - now) : data.canClaim ? "Доход готов" : "Доход заберёт глава или правая рука"}</p>
        ${button("claim", "Забрать доход", pending || !data.canClaim || !r.claimable || !remaining("claim"), r.id)}</div>`).join("")}
       ${data.history.length ? '<h3>📜 Сводка</h3><div class="pw-card">' + data.history.map(h => `<p>${escH(h.name)} · ${data.nodes[h.region]?.name || ""} · ${escH(h.label)}</p>`).join("") + "</div>" : ""}`;
    content.scrollTop = offset;
  }
  async function update(nextScope = scope, action, params = {}) {
    if (pending) return;
    const root = panel;
    pending = true;
    draw();
    try {
      const response = await act(action ? "province_" + action : "province_get", {scope:nextScope,...params}, 12000);
      if (!response || panel !== root) return;
      clock = response.now - Date.now();
      scope = response.scope;
      data = response;
      if (action) result = response.result;
      if (action === "claim") toast("Доход получен · " + result.cash.toLocaleString("ru-RU") + " 🪙");
      if (action === "fortify") toast("Гарнизон укреплён");
    } finally {
      if (panel === root) {
        pending = false;
        draw();
      }
    }
  }
  function open(id) {
    if (panel || !ONLINE) return;
    scope = "solo";
    region = id;
    picks = [0, 0, 0];
    moves = ["s", "d", "c"];
    data = result = null;
    pending = rules = false;
    panel = document.createElement("div");
    panel.id = "province-war";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Война за провинции");
    panel.innerHTML = `<header>${button("close", "‹ Назад")}<b>${title}</b>${button("rules", "📖 Правила")}</header><div class="pw-scroll"></div>`;
    document.body.append(panel);
    document.body.classList.add("pw-open");
    refreshTimer = setInterval(() => {
      if (panel && !pending && !panel.contains(document.activeElement)) update();
    }, 30000);
    panel.onchange = ({target}) => {
      if (target.dataset.pick != null) picks[+target.dataset.pick] = +target.value;
      if (target.dataset.move != null) moves[+target.dataset.move] = target.value;
    };
    panel.onclick = ({target}) => {
      const el = target.closest("[data-pw]");
      if (!el || el.disabled) return;
      const {pw, id} = el.dataset;
      if (pw === "close") {
        clearInterval(refreshTimer);
        document.body.classList.remove("pw-open");
        panel.remove();
        panel = null;
        return;
      }
      if (pw === "rules") { rules = !rules; draw(); return; }
      if (pw === "scope") { if (!pending) { result = null; update(id); } return; }
      if (pw === "node") { region = +id; draw(); return; }
      if (pw === "reload") { update(); return; }
      if (pw === "attack" && (picks.includes(0) || new Set(picks).size !== 3)) {
        toast("Выбери три разные карты");
        return;
      }
      update(scope,pw,{id:pw === "claim" ? +id : region,ids:picks.slice(),moves:moves.slice(),
        req:globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`});
    };
    update();
  }
  function link(root, id, after) {
    if (!root) return;
    const entry = document.createElement("button");
    entry.type = "button";
    entry.className = "pw-entry";
    entry.textContent = title;
    entry.onclick = () => {
      if (after) closeModal();
      open(id);
    };
    if (after) root.querySelector(".ms-h")?.after(entry);
    else root.after(entry);
  }
  mapDraw = function () {
    drawWorld();
    if (mapView === "w") link(document.querySelector("#mapscr .mp-tabs"), 0, false);
  };
  mapSheet = function () {
    drawRegion();
    if (mapView === "w" && [0, 1, 2, 3, 4, 5, 6, 7].includes(mapSel)) link($("msheet"), mapSel, true);
  };
})();
