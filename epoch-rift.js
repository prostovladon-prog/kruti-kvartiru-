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
        <li><b>Выбор пути.</b> Выбирайте крепость, затопленный город или степной курган. Голосование длится до 24 часов, но как только наберётся 10 голосов (или проголосует весь состав клана) — поход стартует сразу. У каждого участника один голос, его можно поменять до старта. При равенстве побеждает маршрут, который выше в списке.</li>
        <li><b>Этапы.</b> Пройдите шесть этапов по порядку, на каждом три общих задания. Нужный вклад считается на каждого участника (не меньше 40% состава клана) и растёт с номером этапа — каждому придётся тратить большую часть дневных попыток. Следующий этап открывается с началом следующих суток похода. Сутки отсчитываются от первого голоса.</li>
        <li><b>Рыцарь.</b> Выполняй задания в надетой экипировке. Каждое действие даёт 1 очко, ещё 1 при силе от 180 и ещё 1 с двумя нужными предметами. Для разведки нужны шлем и сапоги, для подготовки — наплечники и нагрудник, для боя — поножи и оружие. Стоимость — одна попытка. Монеты, карты и вещи сохраняются.</li>
        <li><b>Вклад.</b> На каждого игрока — ${config.actions} попыток за сутки похода на любые из открытых заданий. Остаток попыток сгорает. Очки сверх цели задания не начисляются. В разделе «Вклад» видны текущие соклановцы, в том числе игроки с нулём.</li>
        <li><b>Финал.</b> После шестого этапа участники с вкладом голосуют до 24 часов или до конца срока похода, в зависимости от того, что наступит раньше. При ничьей и без голосов поход завершается с гарантированным Королевским сундуком. Если победит тайное хранилище, клан получает доступ к дополнительному этапу из трёх заданий. Королевский сундук уже заработан.</li>
        <li><b>Награды.</b> От ${config.minimum} очков личного вклада — Малый сундук. С тем же вкладом после шести этапов — Королевский. За закрытое хранилище — Легендарный, если у тебя от ${config.minimum} очков всего и есть вклад в хранилище. Забирай сундуки кнопкой во вкладке «Финал», они попадут в призы и доступны после окончания похода. За вклад на втором или четвёртом этапе после его закрытия полагается дополнительный сундук. Первый клан, закрывший каждое задание, появляется в канале с иллюстрацией. Первый клан, закрывший шестой этап, получает отметку «Первооткрыватели эпох» в этом ивенте.</li>
        <li><b>Помощь экспедиции.</b> Один участник может оплатить поддержку всего клана. На основном этапе доступны либо приказ с разовой вылазкой каждого рыцаря, либо обоз с дополнительными попытками до смены суток или этапа. Можно купить только один вид основной помощи на этап. Приказ действует на указанное в счёте задание, помощь в сумме ограничена четвертью его цели с округлением вверх.</li>
        <li><b>Подкрепление.</b> На этапе «Переправа» кроме трёх заданий клан должен привести в игру 3 новых воинов по своим пригласительным ссылкам (кнопка «Позвать друга в поход»). Пока подкрепления нет, этап не закрывается.</li>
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

  const STAGE_IC = ["🔭","🎒","🌉","🚩","💎","🐉","👑"];
  const JOB_IC = ["🔍","🔨","⚔️"];
  const ROUTE_D = ["Штурм каменной твердыни: стены, осадные орудия и гарнизон.","Ночной город под водой: ключи, переправа и стража.","Древний курган в степи: тайные метки, лагерь и набег кочевников."];
  const ART = k => "assets/er/" + k + ".webp";
  const stageArt = (d, route) => d.stage === 6 ? ART("vault") : d.stage === 5 ? ART("boss") : ART("r" + (d?.route?.winner ?? 0));
  const pct = (a, b) => Math.max(0, Math.min(100, b ? Math.round(a / b * 100) : 0));
  const left = ms => { ms = Math.max(0, ms); if (ms >= 864e5) return Math.floor(ms / 864e5) + " дн " + Math.floor(ms % 864e5 / 36e5) + " ч"; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return (h ? h + " ч " : "") + String(m).padStart(h ? 2 : 1, "0") + " мин" + (h ? "" : " " + String(s).padStart(2, "0") + " с"); };

  function stageMap(d) {
    const done = i => i < d.stage || (i === 6 && d.finished);
    return `<div class="er-map">${config.stages.map((name, i) => `<div class="er-node ${done(i) ? "ok" : d.stage === i ? "on" : ""}${i === 6 ? " vault" : ""}">
      <i>${done(i) ? "✓" : STAGE_IC[i]}</i><small>${name}</small></div>`).join('<b class="er-link"></b>')}</div>`;
  }

  function gateCard(d) {
    const g = d.gate; if (!g) return "";
    const ready = g.have >= g.need;
    return `<div class="er-gate ${ready ? "ready" : ""}">
      <div class="er-gate-h"><span>📨</span><div><b>${g.title || "Подкрепление для переправы"}</b><small>${g.sub || "Без него клан не перейдёт на другой берег"}</small></div></div>
      <p>Каждый соклановец может позвать друга. Нужно <b>${g.need} новых воина</b> в игре по вашим ссылкам — тогда этап закроется.</p>
      <div class="er-slots">${Array.from({length:g.need}, (_, i) => `<span class="${i < g.have ? "on" : ""}">${i < g.have ? "🛡" : "?"}</span>`).join("")}</div>
      <div class="er-bar er-g"><i style="width:${pct(g.have, g.need)}%"></i><em>${g.have} / ${g.need}</em></div>
      ${ready ? (g.tasksDone ? button("gate", g.btn || "🌉 Переправиться!") : `<p class="er-ok">✅ Подкрепление собрано! Закройте задания этапа.</p>`) : button("invite", "📨 Позвать друга в поход")}
    </div>`;
  }

  let topData = null, topAt = 0;
  async function loadTop() {
    if (topData && Date.now() - topAt < 30000) return;
    try { topData = ONLINE ? await act("er_top", {}, 12000) : null; topAt = Date.now(); } catch (e) {}
    if (view === "top") paint();
  }
  function topPanel() {
    const T = topData;
    if (!T) return `<div class="er-panel er-empty">Загружаем гонку кланов…</div>`;
    const ic = ["🔭","🎒","🌉","🚩","💎","🐉","👑"];
    const row = x => `<div class="er-tr ${x.me ? "me" : ""} ${x.assisted ? "aid" : ""}"><span class="er-pl">${x.assisted ? "🛡" : ["🥇","🥈","🥉"][x.place - 1] || x.place}</span>
      <div class="er-mn"><div><b>${esc(x.name)}</b>${x.me ? " <small>· твой клан</small>" : ""}</div>
      <small>${x.finished ? "🏁 Поход пройден" : ic[x.stage] + " " + config.stages[x.stage] + " · " + x.pct + "%"} · ${x.team} в составе${x.assisted ? " · с платной помощью, вне призов" : ""}</small>
      <div class="er-bar"><i style="width:${Math.min(100, x.score / 7 * 100)}%"></i></div></div></div>`;
    return `<div class="er-panel er-top"><h3>🏆 Гонка кланов</h3>
      <div class="er-wait">Финиш через <b data-er-until="${T.end}">${left(T.end - Date.now())}</b> · 13 декабря, 22:00 по Минску</div>
      <div class="er-pzr">${T.prizes.map((p, i) => `<div class="er-pzc p${i}"><span>${["🥇","🥈","🥉"][i]}</span><small>${p.map(esc).join(" + ")}</small></div>`).join("")}</div>
      <p class="er-note">Сундуки получает каждый участник клана с вкладом от ${T.min} очков. Решает, кто дальше прошёл; при равенстве — кто раньше.</p>
      ${T.mine ? `<div class="er-mine-row">${row(T.mine)}</div>` : ""}
      ${T.list.length ? T.list.map(row).join("") : '<p class="er-note">Пока ни один клан не вышел в поход. Будьте первыми!</p>'}
      ${T.total > T.list.length ? `<p class="er-note">Всего кланов в походе: ${T.total}</p>` : ""}</div>`;
  }

  function paint() {
    const d = current;
    const route = config.routes[d?.route?.winner ?? 0];
    const phase = d?.phase;
    const eligible = d?.eligible;
    const phaseText = {signup:"Клан ещё не выбрал путь",route:"Голосование за маршрут",work:"Поход идёт",wait:"Следующий этап откроется",final:"Решение клана",done:"Поход завершён",ended:"Время похода вышло"};
    let body = "";
    if (view === "rules") body = rules();
    else if (view === "sponsor") body = sponsorPanel();
    else if (view === "top") body = topPanel();
    else if (!d) body = `<div class="er-panel er-empty">Не удалось загрузить поход. ${button("refresh","↻ Повторить")}</div>`;
    else if (view === "top") body = topPanel();
    else if (phase === "noclan") body = `<div class="er-panel er-empty"><div class="er-big">🛡</div><b>Поход идёт кланами</b><p>Вступи в клан или создай свой — и веди его через Раскол эпох.</p>${button("clan","🛡 Открыть кланы")}</div>`;
    else if (view === "members") {
      const members = [...d.members].sort((a,b) => b.total - a.total), max = Math.max(1, ...members.map(x => x.total));
      body = `<div class="er-panel"><h3>👥 Вклад клана · ${members.length}/${CLAN.max}</h3>
        ${members.map((x, i) => `<div class="er-mem ${x.me ? "me" : ""} ${x.eligible ? "" : "off"}"><span class="er-pl">${i < 3 && x.total ? ["🥇","🥈","🥉"][i] : i + 1}</span>
          <div class="er-mn"><div><b>${esc(x.name)}${x.me ? " · ты" : ""}</b>${x.eligible ? "" : "<small> · наблюдатель</small>"}</div><div class="er-bar"><i style="width:${pct(x.total, max)}%"></i></div></div><b class="er-pts">${x.total}</b></div>`).join("")}
        <p class="er-note">От ${d.minimum || config.minimum} очков — ${esc(SHOP[(d.prizeItems || config.prizes).personal].n)}. Не отставай от клана!</p></div>`;
    } else if (view === "final") {
      const labels = Object.fromEntries(Object.entries(d.prizeItems || config.prizes).map(([kind,item]) => [kind, esc(SHOP[item].n) + (kind === "stage2" ? " · этап 2" : kind === "stage4" ? " · этап 4" : "")]));
      body = `<div class="er-panel"><h3>👑 Решение клана</h3>
        ${phase === "final" ? `<p>Гарантированный сундук уже заработан. Открыть тайное хранилище?</p><div class="er-two">
        ${["🏁 Завершить поход","🗝 Открыть хранилище"].map((text,i) => button("final",text + `<small>${d.final.counts[i]} гол.${d.finalVote === i ? " · твой ✓" : ""}</small>`,i,!eligible || !d.total)).join("")}</div>` :
        phase === "done" ? "<p>Поход завершён. Забирай награды!</p>" : d.stage === 6 && phase === "work" ? "<p>Клан выбрал тайное хранилище.</p>" : "<p>Голосование откроется после шестого этапа.</p>"}
        <h3>🎁 Награды</h3><div class="er-prz">${Object.entries(labels).map(([key,label]) => `<div class="er-pz ${d.claim[key] && eligible ? "can" : d.prizes?.[key] ? "got" : ""}"><span>${d.prizes?.[key] ? "✅" : d.claim[key] ? "🎁" : "🔒"}</span><b>${label}</b>${d.claim[key] && eligible ? button("claim","Забрать",key) : `<small>${d.prizes?.[key] ? "Получено" : "Закрыто"}</small>`}</div>`).join("")}</div></div>`;
    } else if (["signup","route"].includes(phase)) {
      const total = Math.max(1, (d.route?.counts || []).reduce((a,b) => a + b, 0)), q = d.quick || {need:10,have:0};
      body = `<div class="er-panel er-vote"><h3>🗺 Куда идёт клан?</h3>
        <div class="er-quick"><div><b>Голосов: ${q.have} / ${q.need}</b><small>${q.have >= q.need ? "Поход стартует!" : q.need <= 1 ? "Проголосуй — и поход стартует сразу" : "Наберите " + q.need + " — и поход стартует сразу, без ожидания суток"}</small></div><div class="er-bar er-g"><i style="width:${pct(q.have, q.need)}%"></i></div></div>
        ${config.routes.map((r,i) => { const n = d.route?.counts[i] || 0, mine = d.vote === i;
          return `<button type="button" class="er-route ${mine ? "mine" : ""}" data-er="vote" data-key="${i}" ${!eligible ? "disabled" : ""}>
          <img src="${ART("r" + i)}" alt=""><div class="er-rt"><b>${r.icon} ${r.name}</b><small>${ROUTE_D[i] || ""}</small>
          <div class="er-bar"><i style="width:${pct(n, total)}%"></i><em>${n} гол.</em></div></div>${mine ? '<span class="er-mine">✓ твой выбор</span>' : ""}</button>`; }).join("")}
        ${eligible ? "" : '<p class="er-note">Ты вступил после старта похода — можешь смотреть прогресс.</p>'}</div>`;
    } else {
      const jobs = config.stageJobs[d.stage] || route.jobs, att = Math.max(0, d.limit - d.used);
      body = `<div class="er-panel er-work">
        <div class="er-sb" style="background-image:linear-gradient(180deg,rgba(10,6,30,.1),rgba(10,6,30,.92)),url(${stageArt(d)})"><small>${route.icon} ${route.name} · этап ${d.stage + 1} из 7</small><b>${STAGE_IC[d.stage]} ${config.stages[d.stage]}</b></div>
        <div class="er-stats"><div><small>⚔️ Сила рыцаря</small><b>${d.pow || "—"}</b></div><div><small>⚡ Попытки на сутки</small><b class="er-pips">${Array.from({length:d.limit}, (_, i) => `<i class="${i < att ? "on" : ""}"></i>`).join("")}</b></div><div><small>⭐ Твой вклад</small><b>${d.total}</b></div></div>
        ${!d.pow ? `<div class="er-warn">Без рыцаря в поход не пустят. ${button("knight","🛡 Открыть рыцаря")}</div>` : ""}
        ${d.aid ? `<p class="er-aid">🛡 ${esc(d.aid.helper)} активировал «${esc(d.aid.name)}»</p>` : ""}
        ${phase === "wait" ? `<div class="er-wait">⏳ Этап пройден! Следующий откроется через <b data-er-until="${d.until}">${left(d.until - Date.now())}</b></div>` : ""}
        ${d.stage === 6 && ["final","done"].includes(phase) && !d.finished ? "" : jobs.map((job,i) => { const done = d.tasks[i] >= d.goals[i];
          return `<div class="er-job ${done ? "done" : d.locks[i] ? "lock" : ""}"><span class="er-ji">${done ? "✅" : d.locks[i] ? "🔒" : JOB_IC[i]}</span>
          <div class="er-jb"><div class="er-jt"><b>${job}</b><em>${d.tasks[i]}/${d.goals[i]}</em></div><div class="er-bar"><i style="width:${pct(d.tasks[i], d.goals[i])}%"></i></div>
          ${done ? "" : button("work",d.locks[i] ? "Сначала половина прошлого задания" : "⚔️ Отправить рыцаря",i,phase !== "work" || !eligible || !d.pow || d.used >= d.limit || d.locks[i])}
          ${d.aid?.job === i && d.aid.available && eligible && d.pow ? button("assault","🏹 Вылазка (помощь клана)",i) : ""}</div></div>`; }).join("")}
        ${gateCard(d)}
        ${phase === "final" ? button("view","👑 Перейти к решению клана","final") : ""}
        <p class="er-note">Очки: 1 за действие, +1 при силе от 180, +1 если надеты нужные 2 предмета.</p></div>`;
    }
    if (d?.s2open && !["rules","top","sponsor"].includes(view)) body = `<div class="er-panel er-s2"><h3>⚔️ Открыт 2 сезон!</h3>
      <p>Ваш клан прошёл поход — эпохи раскололись снова. Во 2 сезоне цели почти вдвое выше, 5 попыток в сутки, нет платной помощи, и <b>дважды</b> нужно привести по 5 новых воинов: на «Переправе» и на «Поиске реликвии».</p>
      <p>🎁 Награды: ${["personal","stage2","stage4","clan","elite"].map(k => esc(SHOP[{personal:"warrior",stage2:"general",stage4:"royal",clan:"legend",elite:"mythic"}[k]].n)).join(" · ")}</p>
      <p class="er-note">Сначала забери награды 1 сезона во вкладке «🎁 Финал». Первый голос за маршрут запускает 2 сезон для всего клана.</p>
      <div class="er-two">${config.routes.map((r, i) => button("vote2", r.icon + " " + r.name, i)).join("")}</div></div>` + body;
    if (d?.prev && view === "final") { const P = d.prev; body += `<div class="er-panel"><h3>🎁 Награды 1 сезона</h3><div class="er-prz">${Object.entries(P.items).map(([key, item]) =>
      `<div class="er-pz ${P.claim[key] ? "can" : P.prizes?.[key] ? "got" : ""}"><span>${P.prizes?.[key] ? "✅" : P.claim[key] ? "🎁" : "🔒"}</span><b>${esc(SHOP[item].n)}</b>${P.claim[key] ? button("claim", "Забрать", "s1:" + key) : ""}</div>`).join("")}</div></div>`; }
    const timed = d?.until && ["route","wait","final","work"].includes(phase);
    root.innerHTML = `<div class="er-hero" style="background-image:linear-gradient(180deg,rgba(12,6,40,0) 25%,rgba(12,6,40,.55) 55%,rgba(12,6,40,.97)),url(${ART("hero")})">
        <button type="button" class="er-help" data-er="view" data-key="${view === "rules" ? "route" : "rules"}">${view === "rules" ? "✕" : "📖"}</button>
        <div class="er-ht"><small>КЛАНОВЫЙ ПОХОД · ${config.days} ДНЕЙ${d?.season === 2 ? " · СЕЗОН 2" : ""}</small><h2>РАСКОЛ ЭПОХ</h2>
        ${phaseText[phase] ? `<div class="er-chip"><i class="er-dot ${["work","route"].includes(phase) ? "live" : ""}"></i>${phaseText[phase]}${timed ? (phase === "work" ? " · ещё " : " · ") + `<b data-er-until="${d.until}">${left(d.until - Date.now())}</b>` : ""}</div>` : ""}</div></div>
      ${d?.pioneer ? '<div class="er-pio">🚩 Ваш клан — Первооткрыватели эпох!</div>' : ""}
      ${d && d.phase !== "noclan" && !["rules","top"].includes(view) ? stageMap(d) : ""}
      <div class="er-tabs">${[["route","🗺 Поход"],["members","👥 Вклад"],["top","🏆 Топ"],["final","🎁 Финал"],["sponsor","🛡 Помощь"]].map(([key,label]) => button("view",label,key)).join("")}</div>
      ${body}`;
    for (const tab of root.querySelectorAll('.er-tabs [data-er="view"]')) tab.setAttribute("aria-pressed", String(tab.dataset.key === view));
    const on = root.querySelector(".er-node.on"); if (on) try { on.scrollIntoView({block:"nearest", inline:"center"}); } catch (e) {}
    if (d?.gate && d.gate.have >= d.gate.need && d.gate.tasksDone && !autoGate) { autoGate = 1; }
  }
  let autoGate = 0;
  setInterval(() => { for (const el of root.querySelectorAll("[data-er-until]")) { const ms = +el.dataset.erUntil - Date.now(); el.textContent = left(ms); if (ms <= 0 && !loading && !root.hidden) { el.removeAttribute("data-er-until"); refresh(); } } }, 1000);

  async function refresh() {
    if (loading) return;
    loading = true;
    try {
      current = ONLINE ? await act("er_state", {}, 12000) : {phase:"noclan"};
      paint();
    } finally { loading = false; }
  }

  {
    const q = new URLSearchParams(location.search).get("startapp") || (() => { try { return tg?.initDataUnsafe?.start_param || INITP.get("start_param"); } catch (e) { return ""; } })();
    if (q === "rift") { const t = setInterval(() => { if (!S || document.getElementById("boot")) return; clearInterval(t); setTimeout(() => { try { setTab("duel"); window.openEpochRift(); } catch (e) {} }, 1200); }, 400); }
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
      if (view === "top") await loadTop();
      return;
    }
    if (er === "sponsorRefresh") return window.refreshEpochRiftSponsor();
    if (er === "sponsorBuy") return buyItem({item:"er_sponsor",offer:key});
    if (er === "invite") { hap("light"); return sendLink("⚔️ Мой клан идёт в поход «Раскол эпох» в игре «Воины Эпох» — нам нужно подкрепление! Залетай, крути карточки воинов и помоги переправиться 👇", linkFor("r_" + S.uid)); }
    if (er === "clan") return openClan();
    if (er === "knight") { window.knOpen?.(); return; }
    if (loading) return;
    if (er === "refresh") return refresh();
    loading = true;
    target.disabled = true;
    try {
      const data = er === "work" || er === "assault" ? {job:+key,stage:current.stage,period:current.period,used:current.used,mode:er}
        : er === "cache" ? {job:+key,period:current.period,used:current.cache.used}
        : er === "claim" ? {kind:key} : er === "gate" ? {} : er === "vote2" ? {choice:+key, s:2} : {choice:+key};
      const result = await act("er_" + (er === "assault" ? "work" : er === "vote2" ? "vote" : er), data, 12000);
      if (result && er === "vote2") toast("⚔️ Голос за маршрут 2 сезона принят!");
      if (result && er === "claim") toast("🎁 Сундук добавлен в призы");
      if (result && er === "gate") { toast("🌉 Подкрепление прибыло — переправа пройдена!"); try { hapN("success"); } catch (e) {} }
      if (result && er === "work") try { hap("medium"); } catch (e) {}
    } finally { loading = false; }
    await refresh();
  };
})();
