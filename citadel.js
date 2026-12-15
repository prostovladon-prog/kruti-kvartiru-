/* 🏰 16.12.2026: Цитадель клана — здания из общей казны, осады клан на клан, лига недели. */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
let D=null,tab="b",last=null;
async function load(){const r=await act("cit_get");if(r){D=r;draw()}}
function bar(v,m){const p=m?Math.max(0,Math.min(100,v/m*100)):0;return '<div class="cit-bar"><i style="width:'+p+'%"></i></div>'}
function html(){if(!D)return '<p class="cln">Загружаю цитадель…</p>';const b=D.b||{};
  let h='<div class="box cit-h"><h3>🏰 Цитадель «'+esc(D.clan.name)+'»</h3><div class="cit-s"><span>💰 Казна: <b>'+nf(D.fund)+' 🪙</b></span><span>🏆 Очки недели: <b>'+nf(D.pts)+'</b></span><span>👥 Мест: <b>'+D.max+'</b></span></div>'+
   '<div class="cit-w">🧱 Стены сегодня: <b>'+nf(D.hp)+'</b> / '+nf(D.full)+(D.shield?' · 🛡 щит':'')+bar(D.hp,D.full)+'</div>'+
   '<div class="cit-act"><button type="button" class="mini2" data-give="1">➕ Внести золото</button>'+(D.daily&&((b.bank|0)||(b.temple|0))?'<button type="button" class="craftbtn" data-daily="1">🎁 Награда цитадели</button>':'')+'</div></div>'+
   '<div class="cs-seg cit-tabs">'+[["b","🏗 Стройка"],["s","⚔️ Осада"],["l","🏆 Лига"]].map(([k,n])=>'<button type="button" data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+n+'</button>').join("")+'</div>';
  if(tab==="b"){h+='<div class="box">'+CIT.B.map(B=>{const l=b[B.k]|0,c=CIT.cost(l);return '<div class="cit-r"><span class="cit-ic">'+B.ic+'</span><div><b>'+B.n+' · ур. '+l+'/'+CIT.max+'</b><small>'+B.d(l)+(l<CIT.max?' → '+B.d(l+1):'')+'</small></div>'+
      (l<CIT.max&&D.lead?'<button type="button" class="mini2" data-level="'+l+'" data-build="'+B.k+'"'+(D.fund<c?' disabled':'')+'>'+nf(c)+' 🪙</button>':'')+'</div>'}).join("")+
    '<h4>Осадные машины</h4>'+Object.entries(CIT.eng).map(([k,E])=>'<div class="cit-r"><span class="cit-ic">'+E.ic+'</span><div><b>'+E.n+(D.eng[k]?' · осталось '+D.eng[k]:'')+'</b><small>'+E.d+'</small></div>'+(D.lead?'<button type="button" class="mini2" data-eng="'+k+'"'+(D.fund<E.cost?' disabled':'')+'>'+nf(E.cost)+' 🪙</button>':'')+'</div>').join("")+
    (D.lead?'':'<p class="cln">Строят глава и заместитель. Ты можешь пополнять казну.</p>')+'</div>'}
  if(tab==="s"){h+='<div class="box"><p class="cit-s">Твоя сила в осаде: <b>'+nf(Math.round(D.pow*(1+.04*(b.forge|0))))+'</b>'+(D.breath?' · 🐉 Дыхание дракона +'+D.breath+'%':'')+' · атак сегодня: <b>'+Math.max(0,D.hits)+'</b> из '+CIT.hits+'</p>'+
    (last?'<div class="dun-r '+(last.breach?'w':'')+'">💥 Урон '+nf(last.dmg)+(last.eng?' (с машиной)':'')+' · +'+last.pts+' очков'+(last.breach?'<br>🔥 СТЕНЫ ПРОРВАНЫ! +'+CIT.breach.pts+' очков, в казну +'+nf(last.loot)+' 🪙':' · у стен осталось '+nf(last.left))+'</div>':'')+
    (D.targets.length?D.targets.map(T=>'<div class="cit-r"><div style="flex:1"><b>'+esc(T.name)+'</b><small>👥 '+T.n+' · 🏹 '+T.tower+(T.shield?' · 🛡 щит':'')+'</small>'+bar(T.hp,T.full)+'<small>'+nf(T.hp)+' / '+nf(T.full)+'</small></div><button type="button" class="mini2" data-hit="'+T.id+'"'+(D.hits>0&&!T.shield&&T.hp>0?'':' disabled')+'>⚔️</button></div>').join(""):'<p class="cln">Пока нет кланов для осады</p>')+
    '<details class="dun-h"><summary>Как идут осады</summary><p>Каждый день '+CIT.hits+' атаки. Урон = сила 3 твоих лучших карт (с гемами и снаряжением) × Кузница × осадная машина, минус защита Башен цели. Стены каждый день восстанавливаются. Пробил стены до нуля — клан получает +'+CIT.breach.pts+' очков и '+Math.round(CIT.breach.loot*100)+'% казны цели (до '+nf(CIT.breach.lootMax)+'), а у цели щит на '+CIT.breach.shieldH+' ч. Оборона держится сама — даже ночью.</p></details>'+
    (D.log.length?'<h4>Журнал</h4>'+D.log.map(x=>'<div class="cit-l">'+(x.breach?'🔥':'⚔️')+' '+esc(x.un||"Игрок")+' («'+esc(x.an||"")+'») → «'+esc(x.dn||"")+'»: '+nf(x.dmg)+'</div>').join(""):'')+'</div>'}
  if(tab==="l"){h+='<div class="box"><h3>🏆 Лига цитаделей — неделя</h3><p class="cln">Очки за урон в осадах и прорывы стен. В понедельник топ-3 клана получают по '+CIT.prize.join(" / ")+' ⭐ каждому участнику.</p>'+
    (D.league.length?D.league.map((x,i)=>'<div class="dun-t'+(x.id===D.clan.id?' me':'')+'"><span>'+(["🥇","🥈","🥉"][i]||i+1)+'</span><b>'+esc(x.name)+'</b><em>'+nf(x.pts)+'</em></div>').join(""):'<p class="cln">На этой неделе ещё никто не осаждал</p>')+'</div>'}
  return h}
function draw(){const sh=$("msheet"),root=sh&&sh.querySelector(".cit-root");if(!root||$("modal").hidden)return;root.innerHTML=html()}
async function click(e){const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.tab){tab=t.dataset.tab;draw();return}
  if(t.dataset.give){const v=prompt("Сколько золота внести в казну клана? (от "+nf(CIT.minGive)+")","");if(v==null)return;const n=Math.floor(+String(v).replace(/\s/g,"")||0);if(n<CIT.minGive){toast("Взнос от "+nf(CIT.minGive)+" 🪙");return}
    const r=await act("cit_give",{n});if(r){sfx.coin&&sfx.coin();toast("💰 +"+nf(n)+" 🪙 в казну клана");updCash&&updCash();load()}return}
  if(t.dataset.daily){t.disabled=true;const r=await act("cit_daily");if(r){sfx.coin&&sfx.coin();toast("🎁 Цитадель: "+(r.cash?"+"+nf(r.cash)+" 🪙 ":"")+(r.sp?"+"+r.sp+" 🎴":""));updCash&&updCash();load()}else t.disabled=false;return}
  if(t.dataset.build){t.disabled=true;const r=await act("cit_build",{k:t.dataset.build,level:Number(t.dataset.level)});if(r){sfx.fanfare&&sfx.fanfare();toast("🏗 Построено: уровень "+r.l)}load();return}
  if(t.dataset.eng){t.disabled=true;const r=await act("cit_eng",{k:t.dataset.eng});if(r)toast("🪵 Осадная машина готова");load();return}
  if(t.dataset.hit){t.disabled=true;const r=await act("cit_hit",{clan:+t.dataset.hit});if(r){last=r;if(r.breach){sfx.fanfare&&sfx.fanfare();burst&&burst(3)}else hap&&hap("medium")}load();return}}
function open(){if(!S)return;if(!ONLINE){toast("Цитадель работает в игре через Telegram");return}if(!S.clan&&!(S.clanId)){/* сервер всё равно проверит */}
  D=null;last=null;tab="b";const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="cit-root"></div><button type="button" class="ghost" id="cit-x">Закрыть</button>';sh.querySelector(".cit-root").onclick=click;$("cit-x").onclick=()=>closeModal();draw();load()}
window.citOpen=open;
try{if(typeof MENU_GROUPS!=="undefined")MENU_GROUPS[3][1].unshift({k:"cit",ic:"🏰",n:"Цитадель клана",c:["#ffd36b","#7a3a10"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="cit"){try{menuClose()}catch(e){}return open()}return _mg.apply(this,arguments)}}
/* кнопка в разделе «Клан» */
if(typeof drawClan==="function"){const _dc=drawClan;drawClan=function(){const r=_dc.apply(this,arguments);try{const b=$("clan-body");if(b&&typeof clData!=="undefined"&&clData&&clData.clan&&!b.querySelector(".cit-btn")){const x=document.createElement("button");x.type="button";x.className="craftbtn cit-btn";x.textContent="🏰 Цитадель клана: стройка, осады, лига";x.onclick=open;b.prepend(x)}}catch(e){}return r}}
})();
