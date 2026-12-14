/* 🔥 14.12.2026: питомец Феникс — бесплатно всем. 50 уровней, 6 стадий (картинка меняется каждые 10 ур.), доспехи 5 сетов, фоны, облики.
   Польза: урон по Мировому боссу, сила на Арене, возрождение в Башне, +1 удар по боссу на 50 ур. */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
const dayM=()=>new Date(Date.now()+3*36e5).toISOString().slice(0,10);
const A="assets/fx/";
let busy=false,tab="pet";
const slotN=k=>(FX_SLOT.find(x=>x.k===k)||{}).n||k;
const itName=it=>slotN(it.s)+" «"+FX_SET[it.r].n+"»";
const itIc=it=>'<img src="'+A+'i_'+FX_SET[it.r].k+'_'+it.s+'.webp" alt="" loading="lazy">';
/* сцена: фон + феникс по стадии + надетые доспехи слоями (все картинки в одной позе) */
function scene(F,big){const st=fxStage(F?F.lv:1),sc=.78+st*.044,K=F&&F.skin&&FX_SKIN[F.skin],eq=F?fxEq(F):[];
  const order=["wings","claws","body","amul","head"],lay=order.map(s=>{const it=eq.find(x=>x.s===s);return it?'<img class="fx-l" src="'+A+FX_SET[it.r].k+'_'+s+'.webp" alt="">':""}).join("");
  return '<div class="fx-scene'+(big?" big":"")+'" style="background-image:url('+A+'bg_'+((F&&F.bg)||"nest")+'.webp)"><div class="fx-fig st'+st+'" style="transform:scale('+sc+')'+(K?';filter:'+K.f:'')+'"><img class="fx-l" src="'+A+'stage'+(st+1)+'.webp" alt="">'+lay+'</div></div>'}
function perks(F){const lv=F?F.lv:0,g=F?fxGear(F):0,on=x=>lv>=x?' class="on"':'';
  return '<ul class="fx-p"><li'+on(1)+'>🌋 Урон по Мировому боссу <b>+'+Math.round(1.2*Math.max(1,lv)+g)+'%</b> <small>(+1,2% за уровень + доспехи)</small></li>'+
   '<li'+on(1)+'>🏟 Сила отряда на Арене <b>+'+Math.round(.6*Math.max(1,lv)+g/2)+'%</b> <small>(+0,6% за уровень + половина доспехов)</small></li>'+
   '<li'+on(FX.reb)+'>🏰 Возрождение: раз в день проигранный этаж Башни можно пройти ещё раз <small>(с '+FX.reb+' ур.)</small></li>'+
   '<li'+on(FX.max)+'>💥 +1 удар по Мировому боссу каждый день <small>(на '+FX.max+' ур.)</small></li></ul>'}
function petTab(F){const st=fxStage(F.lv),need=fxNeed(F.lv),pc=F.lv>=FX.max?100:Math.min(100,(F.xp||0)/need*100),fn=F.fd===dayM()?F.fn|0:0,left=FX.feeds-fn,emb=F.emb|0,cost=fxFeedCost(F.lv);
  return '<h3>'+esc(F.name||FX.stages[st][1])+' <span>ур. '+F.lv+' / '+FX.max+'</span></h3><small class="fx-s">'+FX.stages[st][1]+(st<5?' · новая стадия на '+FX.stages[st+1][0]+' ур.':' · высшая стадия')+'</small>'+
   '<div class="fx-bar"><i style="width:'+pc+'%"></i><span>'+(F.lv>=FX.max?'МАКС':nf(F.xp|0)+' / '+nf(need)+' опыта')+'</span></div>'+perks(F)+
   '<button type="button" class="gem-go" id="fx-feed"'+((left<=0&&!emb)||F.lv>=FX.max?' disabled':'')+'>🔥 Покормить · '+(left>0?nf(cost)+' 🪙':'уголёк')+'<small>сегодня: '+Math.max(0,left)+' из '+FX.feeds+(emb?' · угольков: '+emb:'')+' · +'+FX.feedXp+' опыта</small></button>'+
   tripBtn(F)+'<p class="fx-s">Ещё опыт: удар по Мировому боссу +'+FX.bossXp+', победа в Башне +'+FX.towerXp+'. Как получить доспехи — во вкладке «📜 Правила».</p><button type="button" class="mini2" id="fx-name">✏️ Дать имя</button>'}
function tripBtn(F){const now=Date.now();if(!F.trip)return '<button type="button" class="gem-go" id="fx-trip">🪽 Отправить в поход · 8 ч<small>вернётся с перьями 🪶 и иногда с доспехом</small></button>';
  if(now<F.trip){const m=Math.ceil((F.trip-now)/6e4);return '<button type="button" class="gem-go" disabled>🪽 Феникс в полёте<small>вернётся через '+(m>=60?Math.floor(m/60)+' ч ':'')+(m%60)+' мин</small></button>'}
  return '<button type="button" class="gem-go" id="fx-trip">🎁 Феникс вернулся! Забрать добычу</button>'}
function rulesTab(){return '<div class="fx-rules"><div class="fx-h">🥚 Как получить Феникса</div><p>Бесплатно. Любое одно условие: '+FX_EGG.sp+' прокруток карточек, или '+FX_EGG.bh+' удара по Мировому боссу, или 1 приглашённый друг, который сделал '+FX_EGG.refSp+' прокруток.</p>'+
 '<div class="fx-h">📈 Рост</div><p>'+FX.max+' уровней и 6 стадий — новая картинка каждые 10 уровней: '+FX.stages.map(x=>x[1]).join(' → ')+'.</p><p>Опыт: кормление (3 раза в день за монеты, +'+FX.feedXp+'), удар по Мировому боссу (+'+FX.bossXp+'), победа в Башне (+'+FX.towerXp+'), возвращение из похода (+30), сожжённый доспех (от +30 до +500).</p>'+
 '<div class="fx-h">⚔️ Чем помогает</div><p>Урон по Мировому боссу +1,2% за уровень, сила на Арене +0,6% за уровень. Доспехи добавляют ещё (полный сет одной редкости +10%). С '+FX.reb+' уровня — раз в день возрождает проигранный этаж Башни. На '+FX.max+' уровне — +1 удар по боссу в день.</p>'+
 '<div class="fx-h">🛡 Где брать доспехи</div><ul class="fx-rl">'+
 '<li>🪽 <b>Поход</b> — раз в 8 часов: перья 🪶 ('+FX_TRIP.fe(1)+'+, больше с уровнем) и '+Math.round(FX_TRIP.item*100)+'% шанс на доспех</li>'+
 '<li>🪶 <b>Сундуки гнезда за перья</b> — '+Object.values(FX_NEST).map(K=>K.n+' за '+K.fe+' 🪶').join(', ')+'</li>'+
 '<li>🎁 <b>Подарок за стадию</b> — гарантированный доспех на '+Object.entries(FX_GIFT).map(([l,r])=>l+' ур. ('+FX_SET[r].r.toLowerCase()+')').join(', ')+'</li>'+
 '<li>🌋 <b>Мировой босс</b> — '+Math.round(FX_DROP.boss*100)+'% шанс с каждого удара</li><li>🏰 <b>Башня</b> — '+Math.round(FX_DROP.tower*100)+'% шанс с каждой победы</li>'+
 '<li>🏆 <b>Арена и «Великий призыв»</b> — призёрам: 1 место — мифический, 2 — легендарный, 3 — эпический доспех</li>'+
 '<li>⭐ <b>Сундуки за звёзды</b> — во вкладке «Магазин»</li></ul>'+
 '<p class="fx-s">Редкость случайных находок: обычная 60%, редкая 28%, эпическая 9%, легендарная 2,7%, мифическая 0,3%. Лишние доспехи можно сжечь в опыт.</p></div>'}
function gearTab(F){const inv=(F.inv||[]).slice().sort((a,b)=>b.r-a.r),eqIds=Object.values(F.eq||{});
  let h='<div class="fx-eqrow">'+FX_SLOT.map(S=>{const it=(F.inv||[]).find(x=>x.id===(F.eq||{})[S.k]);return '<div class="fx-eqs"'+(it?' style="--c:'+FX_SET[it.r].c+'"':'')+'>'+(it?itIc(it):'<b>'+S.ic+'</b>')+'<small>'+S.n+'</small></div>'}).join("")+'</div>'+
   '<p class="fx-s">Бонус доспехов: <b>+'+fxGear(F)+'%</b> к урону по боссу. Полный сет одной редкости: ещё +10%.</p>'+
   '<div class="fx-h">🪶 Перья: '+(F.fe|0)+'</div>'+Object.entries(FX_NEST).map(([k,K])=>'<div class="fx-shop"><div><b>'+K.n+'</b><small>'+K.p.map((p,r)=>p?FX_SET[r].r+' '+String(p).replace(".",",")+'%':'').filter(Boolean).join(' · ')+'</small></div><button type="button" class="buy" data-nest="'+k+'"'+((F.fe|0)>=K.fe?'':' disabled')+'>🪶 '+K.fe+'</button></div>').join("")+
   '<div class="fx-h">🎒 Сумка</div>';
  if(!inv.length)h+='<p class="fx-s">Доспехов пока нет. Они выпадают при ударах по Мировому боссу и победах в Башне, а также в сундуках во вкладке «Магазин».</p>';
  else h+='<div class="fx-inv">'+inv.map(it=>{const on=eqIds.includes(it.id);return '<div class="fx-it'+(on?" on":"")+'" style="--c:'+FX_SET[it.r].c+'">'+itIc(it)+'<small>'+esc(itName(it))+'<br><i>'+FX_SET[it.r].r+' · +'+FX_SET[it.r].b+'%</i></small><button type="button" class="mini2" data-eq="'+it.id+'">'+(on?'Снять':'Надеть')+'</button>'+(on?'':'<button type="button" class="mini2 g" data-burn="'+it.id+'">🔥 +'+FX_SET[it.r].dis+' опыта</button>')+'</div>'}).join("")+'</div>';
  return h}
function shopTab(F){const own=(a,k)=>(a||[]).includes(k);
  let h='<div class="fx-h">📦 Сундуки доспехов</div>'+Object.entries(FX_CHEST).map(([k,C])=>'<div class="fx-shop"><div><b>'+C.n+'</b><small>'+C.p.map((p,r)=>p?FX_SET[r].r+' '+p+'%':'').filter(Boolean).join(' · ')+'</small></div><button type="button" class="buy" data-fxb="'+k+'">⭐ '+C.stars+'</button></div>').join("")+
   '<div class="fx-shop"><div><b>🔥 '+FX_SHOP.embers.n+'</b><small>'+FX_SHOP.embers.d+'</small></div><button type="button" class="buy" data-fxb="embers">⭐ '+FX_SHOP.embers.stars+'</button></div>'+
   '<div class="fx-h">🏞 Фоны гнезда</div><div class="fx-bgs">'+Object.entries(FX_BG).map(([k,B])=>{const has=!B.stars||own(F.bgs,k),on=(F.bg||"nest")===k;return '<button type="button" class="fx-bgb'+(on?" on":"")+'" '+(has?'data-bg="'+k+'"':'data-fxb="'+k+'"')+' style="background-image:url('+A+'bg_'+k+'.webp)"><span>'+B.n+'<br>'+(on?'✓ выбран':has?'выбрать':'⭐ '+B.stars)+'</span></button>'}).join("")+'</div>'+
   '<div class="fx-h">🎨 Облики (только внешний вид)</div><div class="fx-bgs">'+'<button type="button" class="fx-skb'+(!F.skin?" on":"")+'" data-skin=""><img src="'+A+'stage'+(fxStage(F.lv)+1)+'.webp" alt=""><span>Огненный<br>'+(!F.skin?'✓':'выбрать')+'</span></button>'+
   Object.entries(FX_SKIN).map(([k,K])=>{const has=own(F.skins,k),on=F.skin===k;return '<button type="button" class="fx-skb'+(on?" on":"")+'" '+(has?'data-skin="'+k+'"':'data-fxb="skin:'+k+'"')+'><img src="'+A+'stage'+(fxStage(F.lv)+1)+'.webp" style="filter:'+K.f+'" alt=""><span>'+K.n+'<br>'+(on?'✓':has?'выбрать':'⭐ '+K.stars)+'</span></button>'}).join("")+'</div>';
  return h}
function draw(){const m=$("modal"),sh=$("msheet");m.hidden=false;const F=S&&S.fx;
  let h='<div class="box fxbox"><small class="tk-k">🔥 ПИТОМЕЦ · ФЕНИКС</small>';
  if(!F){const sp=S.fxSp|0,bh=S.fxBh|0,rf=S.fxRef|0,ok=sp>=FX_EGG.sp||bh>=FX_EGG.bh||rf>=FX_EGG.ref,row=(ic,t,v,n)=>'<li'+(v>=n?' class="on"':'')+'>'+ic+' '+t+' <b>'+Math.min(v,n)+' / '+n+'</b>'+(v>=n?' ✓':'')+'</li>';
    h+=scene(null,1)+'<h3>Яйцо Феникса</h3><p class="fx-s">Феникс растёт вместе с тобой, меняется каждые 10 уровней и помогает в боях. Чтобы яйцо согрелось, выполни <b>любое одно</b> условие:</p>'+
     '<ul class="fx-p">'+row("🎴","Прокрутки карточек",sp,FX_EGG.sp)+row("🌋","Удары по Мировому боссу (19:00–23:00)",bh,FX_EGG.bh)+row("👥","Друг пришёл по твоей ссылке и сделал "+FX_EGG.refSp+" прокруток",rf,FX_EGG.ref)+'</ul>'+perks(null)+rulesTab()+
     '<button type="button" class="gem-go" id="fx-hatch"'+(ok?'':' disabled')+'>'+(ok?'🥚 Вывести феникса':'🥚 Яйцо ещё греется')+'</button>'}
  else{h+=scene(F,1)+'<div class="fx-tabs">'+[["pet","🔥 Феникс"],["gear","🛡 Доспехи"],["shop","⭐ Магазин"],["rules","📜 Правила"]].map(([k,n])=>'<button type="button" data-tab="'+k+'" class="'+(tab===k?"on":"")+'">'+n+'</button>').join("")+'</div>'+
    (tab==="gear"?gearTab(F):tab==="shop"?shopTab(F):tab==="rules"?rulesTab():petTab(F))}
  sh.innerHTML=h+'<button type="button" class="mini2" id="fx-x">Закрыть</button></div>';
  $("fx-x").onclick=()=>{m.hidden=true};
  sh.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw()});
  const run=async(a,p,ok)=>{if(busy)return;busy=true;const r=await act(a,p);busy=false;if(r){if(ok)ok(r);try{renderAll()}catch(e){}}draw()};
  const H=$("fx-hatch");if(H)H.onclick=()=>run("fx_hatch",{},()=>{try{sfx.fanfare();burst(3)}catch(e){}toast("🔥 Феникс вылупился!")});
  const Fd=$("fx-feed");if(Fd)Fd.onclick=()=>run("fx_feed",{},r=>{try{hapN("success")}catch(e){}toast(r.up?"🔥 Феникс вырос до "+r.fx.lv+" уровня!":"🔥 +"+FX.feedXp+" опыта")});
  const N=$("fx-name");if(N)N.onclick=async()=>{const n=prompt("Как зовут твоего феникса? (2–16 символов)",F&&F.name||"");if(n)run("fx_name",{name:n})};
  const Tr=$("fx-trip");if(Tr)Tr.onclick=()=>run("fx_trip",{},r=>{if(r.back){try{sfx.coin()}catch(e){}toast("🪽 Феникс вернулся: +"+r.fe+" 🪶"+(r.item?" и доспех «"+itName(r.item)+"»!":""))}else toast("🪽 Феникс улетел в поход на 8 часов")});
  sh.querySelectorAll("[data-nest]").forEach(b=>b.onclick=()=>run("fx_nest",{k:b.dataset.nest},r=>{try{sfx.fanfare()}catch(e){}toast("🔥 Из сундука: "+FX_SET[r.item.r].r.toLowerCase()+" «"+itName(r.item)+"»")}));
  sh.querySelectorAll("[data-eq]").forEach(b=>b.onclick=()=>run("fx_equip",{id:+b.dataset.eq}));
  sh.querySelectorAll("[data-burn]").forEach(b=>b.onclick=()=>{if(confirm("Сжечь вещь и отдать опыт фениксу?"))run("fx_burn",{id:+b.dataset.burn},r=>toast("🔥 +"+r.xp+" опыта"+(r.up?" · новый уровень!":"")))});
  sh.querySelectorAll("[data-bg]").forEach(b=>b.onclick=()=>run("fx_look",{bg:b.dataset.bg}));
  sh.querySelectorAll("[data-skin]").forEach(b=>b.onclick=()=>run("fx_look",{skin:b.dataset.skin}));
  sh.querySelectorAll("[data-fxb]").forEach(b=>b.onclick=()=>{try{hap("light")}catch(e){}buyItem({item:"fx",k:b.dataset.fxb})});
}
window.fxOpen=draw;
/* слайд в «горящей строке», пока у игрока нет феникса; диплинк startapp=phoenix */
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("fx-slide");
  if(S.fx){if(b){b.remove();try{const i=EVENT_BARS.indexOf("fx-slide");if(i>=0)EVENT_BARS.splice(i,1);evCar()}catch(e){}}return}
  if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("fx-slide"))EVENT_BARS.unshift("fx-slide")}catch(e){}
    b=document.createElement("button");b.type="button";b.id="fx-slide";b.className="lot-bar wb-bar";b.onclick=()=>draw();sp.appendChild(b);if(typeof evCar==="function")evCar()}
  const ok=(S.fxSp|0)>=FX_EGG.sp||(S.fxBh|0)>=FX_EGG.bh||(S.fxRef|0)>=FX_EGG.ref;
  const html='<i aria-hidden="true">🔥</i><span>'+(ok?'<b>Яйцо Феникса согрелось!</b><small>выведи своего питомца — он поможет в боях</small>':'<b>Новый питомец — Феникс!</b><small>яйцо за '+FX_EGG.sp+' прокруток, '+FX_EGG.bh+' удара по боссу или 1 друга</small>')+'</span><em aria-hidden="true">›</em>';if(b.innerHTML!==html)b.innerHTML=html}
setInterval(bar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="phoenix"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);draw()},500)}}
/* после оплаты — обновить окно и показать находку */
if(typeof payShow==="function"){const _ps=payShow;payShow=function(r){if(r&&r.status==="done"&&r.item==="fx"){const R=r.res||{};if(R.item)toast("🔥 Выпало: "+FX_SET[R.item.r].r.toLowerCase()+" «"+itName(R.item)+"»");try{renderAll()}catch(e){}setTimeout(draw,300);return}return _ps.apply(this,arguments)}}
})();
