(function () {
  "use strict";
  const config = EPOCH_RIFT;
  const root = document.getElementById("epoch-rift");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let current, sponsorship, view = "route", loading = false, sponsorLoading = false;
  const when = ms => new Intl.DateTimeFormat("ru-RU", {timeZone:"Europe/Minsk",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(ms);
  const button = (action, label, key = "", disabled = false) => `<button type="button" class="er-button" data-er="${action}" data-key="${key}" ${disabled ? "disabled" : ""}>${label}</button>`;

  function rules() {
    return `<div class="er-panel er-rules">
      <h3>Правила «Раскола эпох»</h3>
      <ol>
        <li><b>Старт.</b> Нужен клан. Первый голос запускает поход на ${config.days} суток и фиксирует состав из текущих соклановцев. Присоединившиеся позже могут смотреть прогресс. Голосовать и выполнять задания можно только за один клан. После выхода из него участие и получение наград доступны при возвращении.</li>
        <li><b>Выбор пути.</b> Первые 24 часа выбирайте крепость, затопленный город или степной курган. У каждого участника один голос, его можно поменять до окончания голосования. При равенстве побеждает маршрут, который выше в списке.</li>
        <li><b>Этапы.</b> Пройдите шесть этапов по порядку, на каждом три общих задания. Нужный вклад растёт с числом проголосовавших и номером этапа. Следующий этап открывается с началом следующих суток похода. Сутки отсчитываются от первого голоса.</li>
        <li><b>Рыцарь.</b> Выполняй задания в надетой экипировке. Каждое действие даёт 1 очко, ещё 1 при силе от 180 и ещё 1 с двумя нужными предметами. Для разведки нужны шлем и сапоги, для подготовки — наплечники и нагрудник, для боя — поножи и оружие. Стоимость — одна попытка. Монеты, карты и вещи сохраняются.</li>
        <li><b>Вклад.</b> На каждого игрока — ${config.actions} попыток за сутки похода на любые из открытых заданий. Остаток попыток сгорает. Очки сверх цели задания не начисляются. В разделе «Вклад» видны текущие соклановцы, в том числе игроки с нулём.</li>
        <li><b>Финал.</b> После шестого этапа участники с вкладом голосуют до 24 часов или до конца срока похода, в зависимости от того, что наступит раньше. При ничьей и без голосов поход завершается с гарантированным Королевским сундуком. Если победит тайное хранилище, клан получает доступ к дополнительному этапу из трёх заданий. Королевский сундук уже заработан.</li>
        <li><b>Награды.</b> От ${config.minimum} очков личного вклада — Малый сундук. С тем же вкладом после шести этапов — Королевский. За закрытое хранилище — Легендарный, если у тебя от ${config.minimum} очков всего и есть вклад в хранилище. Забирай сундуки кнопкой во вкладке «Финал», они попадут в призы и доступны после окончания похода. За вклад на втором или четвёртом этапе после его закрытия полагается дополнительный сундук. Первый клан, закрывший каждое задание, появляется в канале с иллюстрацией. Первый клан, закрывший шестой этап, получает отметку «Первооткрыватели эпох» в этом ивенте.</li>
        <li><b>Помощь экспедиции.</b> Один участник может оплатить поддержку всего клана. На основном этапе доступны либо приказ с разовой вылазкой каждого рыцаря, либо обоз с дополнительными попытками до смены суток или этапа. Можно купить только один вид основной помощи на этап. Приказ действует на указанное в счёте задание, помощь в сумме ограничена четвертью его цели с округлением вверх.</li>
        <li><b>Поздние этапы.</b> На этапах 4–6 второе задание открывается после половины первого, третье — после половины второго. При завершении этапа клан всё равно ждёт следующие сутки похода.</li>
        <li><b>Тайник.</b> С четвёртого этапа ключ или печать один раз за поход открывают параллельное испытание. У каждого рыцаря 3 отдельные попытки в сутки. Подходящая пара предметов удваивает вклад. Награда доступна каждому, кто внёс вклад в закрытый тайник. Тайник закрывается спустя ${config.days} суток от старта похода.</li>
        <li><b>Первенство.</b> После покупки приказа или обоза клан выходит из гонки за новые анонсы и отметку первопроходцев. Тайник на основной маршрут и первенство не влияет.</li>
      </ol></div>`;
  }

  function sponsorPanel() {
    if (!sponsorship) return `<div class="er-panel">${sponsorLoading ? "Загружаем подарки…" : button("sponsorRefresh","Обновить подарки")}</div>`;
    const d = current;
    const cache = d?.cache;
    const jobs = ["Расшифровать печать","Укрепить проход","Остановить хранителя"];
    return `<div class="er-panel"><h3>Помощь экспедиции</h3>
      <p>Один игрок открывает возможность для всего клана. Рыцари выполняют задания вместе.</p>
      ${d?.aid ? `<p>🛡 ${esc(d.aid.helper)} активировал «${esc(d.aid.name)}».</p>` : ""}
      ${config.sponsor.map(offer => {
        const available = sponsorship.offers.includes(offer.id);
        return `<div class="er-job"><b>${offer.name}</b><p>${offer.desc}</p>
          ${button("sponsorBuy","Помочь за " + offer.stars.toLocaleString("ru-RU") + " ⭐",offer.id,!available)}</div>`;
      }).join("")}
      <h3>Тайник хранителя</h3>
      ${cache ? `<p>${esc(cache.keeper)} открыл тайник · попытки ${Math.max(0,3-cache.used)}/3</p>
        ${cache.tasks.map((n,i) => `<div class="er-job"><div class="er-row"><span>${jobs[i]}</span><b>${n}/${cache.goal}</b></div>
          <progress value="${n}" max="${cache.goal}"></progress>
          ${button("cache","Отправить рыцаря",i,!d.eligible || !d.pow || !cache.active || cache.used >= 3 || n >= cache.goal)}</div>`).join("")}
        ${cache.claim && d.eligible ? button("claim","Забрать награду тайника","cache") : ""}` : "<p>Ключ или печать открывают тайник с четвёртого этапа.</p>"}
      <h3>Меценаты клана</h3>
      ${sponsorship.leaders.length ? sponsorship.leaders.map(player => `<div class="er-row"><span>${esc(player.name)}</span><b>${player.stars.toLocaleString("ru-RU")} ⭐</b></div>`).join("") : "<p>Подаренных наборов пока нет.</p>"}
    </div>`;
  }

  window.refreshEpochRiftSponsor = async function () {
    if (sponsorLoading) return;
    sponsorLoading = true;
    if (view === "sponsor" && !sponsorship) paint();
    try {
      sponsorship = ONLINE ? await act("er_sponsor_view", {}, 12000) : {offers:[],leaders:[]};
    } finally {
      if (view === "sponsor") await refresh();
      sponsorLoading = false;
      if (view === "sponsor") paint();
    }
  };

  function paint() {
    const d = current;
    const route = config.routes[d?.route?.winner ?? 0];
    const phase = d?.phase;
    const eligible = d?.eligible;
    const phaseText = {signup:"Голосование ещё не началось",route:"Выбор маршрута",work:"Поход идёт",wait:"Следующий этап",final:"Решение клана",done:"Поход завершён",ended:"Время похода вышло"};
    let body = "";
    if (view === "rules") body = rules();
    else if (view === "sponsor") body = sponsorPanel();
    else if (!d) body = `<div class="er-panel">Не удалось загрузить поход. ${button("refresh","Повторить")}</div>`;
    else if (phase === "noclan") body = `<div class="er-panel">Вступи в клан, чтобы присоединиться к походу. ${button("clan","Открыть кланы")}</div>`;
    else if (view === "members") {
      const members = [...d.members].sort((a,b) => b.total - a.total);
      body = `<div class="er-panel"><h3>Вклад клана · ${members.length}/${CLAN.max}</h3>
        ${members.map(x => `<div class="er-row"><span>${esc(x.name)}${x.me ? " · ты" : ""}${x.eligible ? "" : " · наблюдатель"}</span><b>${x.total}</b></div>`).join("")}</div>`;
    } else if (view === "final") {
      const labels = Object.fromEntries(Object.entries(config.prizes).map(([kind,item]) => [
        kind, esc(SHOP[item].n) + (kind === "stage2" ? " · этап 2" : kind === "stage4" ? " · этап 4" : "")
      ]));
      body = `<div class="er-panel"><h3>Решение клана</h3>
        ${phase === "final" ? `<p>Гарантированный сундук уже заработан. Открыть тайное хранилище?</p>
        ${["Завершить поход","Открыть хранилище"].map((text,i) => button("final",text + " · " + d.final.counts[i] + (d.finalVote === i ? " ✓" : ""),i,!eligible || !d.total)).join("")}` :
        phase === "done" ? "<p>Поход завершён.</p>" : d.stage === 6 && phase === "work" ? "<p>Клан выбрал тайное хранилище.</p>" : "<p>Голосование откроется после шестого этапа.</p>"}
        <h3>Награды</h3>${Object.entries(labels).map(([key,label]) => `<div class="er-row"><span>${label}</span>${d.claim[key] && eligible ? button("claim","Забрать",key) : `<b>${d.prizes?.[key] ? "Получено" : "Закрыто"}</b>`}</div>`).join("")}</div>`;
    } else if (["signup","route"].includes(phase)) {
      body = `<div class="er-panel"><h3>Куда идёт клан?</h3>
        ${config.routes.map((r,i) => button("vote",`${r.icon} ${r.name} · ${d.route?.counts[i] || 0}${d.vote === i ? " ✓" : ""}`,i,!eligible)).join("")}</div>`;
    } else {
      body = `<div class="er-panel"><h3>${route.icon} ${route.name}</h3>
        <div class="er-row"><span>⚔️ Сила рыцаря · ${d.pow}</span><b>Попытки · ${Math.max(0,d.limit - d.used)}/${d.limit}</b></div>
        ${!d.pow ? button("knight","Открыть рыцаря") : ""}
        ${d.aid ? `<p>🛡 ${esc(d.aid.helper)} активировал «${esc(d.aid.name)}»</p>` : ""}
        ${d.assisted ? '<p>Поход идёт с поддержкой клана.</p>' : ""}
        <ol class="er-stages">${config.stages.map((name,i) => `<li class="${d.stage === i ? "er-active" : ""}">${name}${i < d.stage || (i === 6 && d.finished) ? " ✓" : ""}</li>`).join("")}</ol>
        <h3>${config.stages[d.stage]}</h3>
        ${d.stage === 6 && ["final","done"].includes(phase) && !d.finished ? "" : (config.stageJobs[d.stage] || route.jobs).map((job,i) => `<div class="er-job"><div class="er-row"><span>${job}</span><b>${d.tasks[i]}/${d.goals[i]}</b></div>
          <progress value="${d.tasks[i]}" max="${d.goals[i]}"></progress>
          ${button("work",d.locks[i] ? "Нужно пройти половину предыдущего" : "Выполнить",i,phase !== "work" || !eligible || !d.pow || d.used >= d.limit || d.tasks[i] >= d.goals[i] || d.locks[i])}
          ${d.aid?.job === i && d.aid.available && eligible && d.pow ? button("assault","Отправить рыцаря на вылазку",i) : ""}</div>`).join("")}
        ${phase === "final" ? button("view","Перейти к голосованию","final") : ""}</div>`;
    }
    const timed = d?.until && ["route","wait","final"].includes(phase);
    root.innerHTML = `<header class="er-head"><h2>⚔️ Раскол эпох</h2>${button("view","📖 Правила","rules")}</header>
      ${phaseText[phase] ? `<div class="er-row er-status"><span>${phaseText[phase]}${timed ? " · до " + when(d.until) : ""}</span>${button("refresh","↻ Обновить")}</div>` : ""}
      ${d?.pioneer ? '<div class="er-panel">🚩 Первооткрыватели эпох</div>' : ""}
      <div class="er-tabs">${[["route","Маршрут"],["members","Вклад"],["final","Финал"],["sponsor","Помощь"]].map(([key,label]) => button("view",label,key)).join("")}</div>
      ${body}${button("old","Поколение эпох")}`;
    for (const tab of root.querySelectorAll('[data-er="view"]')) tab.setAttribute("aria-pressed", String(tab.dataset.key === view));
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    try {
      current = ONLINE ? await act("er_state", {}, 12000) : {phase:"noclan"};
      paint();
    } finally { loading = false; }
  }

  window.openEpochRift = function () {
    setTab("epoch-rift");
    if (!current && !loading) root.textContent = "Загружаем поход…";
    return refresh();
  };

  root.onclick = async event => {
    const target = event.target.closest("[data-er]");
    if (!target) return;
    const {er, key} = target.dataset;
    if (er === "view") {
      view = key;
      paint();
      if (view === "sponsor") await window.refreshEpochRiftSponsor();
      return;
    }
    if (er === "sponsorRefresh") return window.refreshEpochRiftSponsor();
    if (er === "sponsorBuy") return buyItem({item:"er_sponsor",offer:key});
    if (er === "old") return openConq();
    if (er === "clan") return openClan();
    if (er === "knight") { window.knOpen?.(); return; }
    if (loading) return;
    if (er === "refresh") return refresh();
    loading = true;
    target.disabled = true;
    try {
      const data = er === "work" || er === "assault" ? {job:+key,stage:current.stage,period:current.period,used:current.used,mode:er}
        : er === "cache" ? {job:+key,period:current.period,used:current.cache.used}
        : er === "claim" ? {kind:key} : {choice:+key};
      const result = await act("er_" + (er === "assault" ? "work" : er), data, 12000);
      if (result && er === "claim") toast("🎁 Сундук добавлен в призы");
    } finally { loading = false; }
    await refresh();
  };
})();
