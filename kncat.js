/* 🕯 16.12.2026: Катакомбы рыцаря — 8 шагов, три закрытые двери на каждом. */
(function(){
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
let V=null;
async function call(a,p){const r=await act(a,p);if(r){V=r;draw()}return r}
function lootTxt(L){return [L.steel?"⛓ "+L.steel+" стали":"",L.keys?"🗝 "+L.keys+" ключ"+(L.keys>1?"а":""):"",L.cash?"🪙 "+nf(L.cash):"",L.xp?"✨ "+L.xp+" опыта":""].filter(Boolean).join(" · ")||"пока пусто"}
function evTxt(e){if(!e)return "";if(e.t==="fight")return e.win?"⚔️ Бой! Страж ("+nf(e.E)+") повержен — +"+e.steel+" стали":"⚔️ Страж сильнее ("+nf(e.E)+" против твоих "+nf(e.pw)+") — −1 ❤️";
  if(e.t==="chest")return "📦 Сундук: "+(e.keys?"🗝 ключ кузни!":e.steel?"⛓ "+e.steel+" стали":"🪙 "+nf(e.cash));if(e.t==="trap")return "🕸 Ловушка! −1 ❤️";if(e.t==="shop")return "🧙 Торговец предлагает ключ кузни за "+nf(e.price)+" 🪙";return ""}
function html(){if(!V)return '<p class="cln">Зажигаю факел…</p>';const R=V.run;
  let h='<div class="box kc"><h3>🕯 Катакомбы рыцаря</h3><p class="dun-s">Уровень рыцаря: <b>'+V.lv+'</b> (+'+V.lv+'% к силе) · опыт '+V.xp+' / '+V.next+'</p>'+
    '<details class="dun-h"'+(V.pts>0?' open':'')+'><summary>🌳 Древо умений · свободных очков: '+V.pts+'</summary>'+Object.entries(KNSK).map(([k,K])=>'<div class="cit-r"><span class="cit-ic">'+K.ic+'</span><div><b>'+K.n+' · '+((V.sk||{})[k]|0)+'/'+K.max+'</b><small>'+K.d+'</small></div><button type="button" class="mini2" data-sk="'+k+'"'+(V.pts>0&&((V.sk||{})[k]|0)<K.max?'':' disabled')+'>+1</button></div>').join("")+'</details>';
  if(!R||R.done){h+=(R&&R.done?'<div class="dun-r w">Спуск окончен: '+lootTxt(R.loot)+(R.last&&R.last.clear?'<br>🏆 Все 8 шагов! +1 ключ и +100 опыта':'')+'</div>':'')+
    '<p class="cln">8 шагов вниз. На каждом — три закрытые двери: бой, сундук, ловушка или торговец. У тебя 3 ❤️. Добыча — сталь, ключи кузни, золото и опыт рыцаря. Можно уйти в любой момент с добычей.</p>'+
    '<button type="button" class="craftbtn" data-start="1"'+(V.used>=V.runs?' disabled':'')+'>🕯 Спуститься ('+Math.max(0,V.runs-V.used)+' из '+V.runs+' сегодня)</button></div>';return h}
  h+='<div class="kc-s"><span>Шаг <b>'+(R.step+1)+'</b> / 8</span><span>'+"❤️".repeat(Math.max(0,R.hp))+"🖤".repeat(Math.max(0,3-R.hp))+'</span></div><div class="kc-l">🎒 '+lootTxt(R.loot)+'</div>'+(R.last?'<div class="dun-r">'+evTxt(R.last)+'</div>':'');
  if(R.shop)h+='<div class="kc-d"><button type="button" class="craftbtn" data-buy="1">🗝 Купить ключ · '+nf(150000)+' 🪙</button><button type="button" class="mini2" data-buy="0">Пройти мимо</button></div>';
  else h+='<div class="kc-d">'+[0,1,2].map(i=>'<button type="button" class="kc-door" data-door="'+i+'"><i>🚪</i><small>Дверь '+(i+1)+'</small></button>').join("")+'</div><button type="button" class="ghost" data-leave="1">🎒 Уйти с добычей</button>';
  return h+'</div>'}
function draw(){const sh=$("msheet"),r=sh&&sh.querySelector(".kc-root");if(!r||$("modal").hidden)return;r.innerHTML=html()}
async function click(e){const t=e.target.closest("button");if(!t||t.disabled)return;t.disabled=true;
  if(t.dataset.start)return call("kn_cat_start");
  if(t.dataset.sk){const r=await call("kn_cat_skill",{k:t.dataset.sk});if(r)toast("🌳 Умение улучшено");return}
  if(t.dataset.door!=null){const r=await call("kn_cat_pick",{i:+t.dataset.door});if(r&&r.run&&r.run.last){const e2=r.run.last;if(e2.t==="trap"||(e2.t==="fight"&&!e2.win))hapN&&hapN("error");else{sfx.coin&&sfx.coin();hapN&&hapN("success")}}return}
  if(t.dataset.buy!=null){await call("kn_cat_shop",{buy:t.dataset.buy==="1"?1:0});updCash&&updCash();return}
  if(t.dataset.leave){await call("kn_cat_leave");updCash&&updCash();return}}
function open(){if(!S)return;if(!ONLINE){toast("Катакомбы работают в игре через Telegram");return}V=null;const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="kc-root"></div><button type="button" class="ghost" id="kc-x">Закрыть</button>';sh.querySelector(".kc-root").onclick=click;$("kc-x").onclick=()=>closeModal();draw();call("kn_cat_get")}
window.knCatOpen=open;
})();
