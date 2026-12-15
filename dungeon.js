/* ⛏ 15.12.2026: Подземелье и снаряжение карт (по просьбе игроков).
   Спускаешься на этажи отрядом из 3 сильнейших карт, гемы в картах дают +4% силы за каждый уровень гема.
   Добыча — золото и снаряжение (оружие, доспех, амулет) с бонусом ко всем характеристикам карты. */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
let last=null,pickFor=0,dc=null;
const CEND=Date.UTC(2026,11,16,19);
async function dcLoad(){if(NOW()>CEND+36e5*6)return;const r=await act("dunc_get");if(r){dc=r;draw()}}
function dcHTML(){if(!dc)return "";const md=["🥇","🥈","🥉","4","5"];return '<div class="box dun-k"><h3>💎 Покоритель глубин — 1400 ⭐</h3><p class="dun-s">'+(dc.on?"Кто глубже всех до 22:00 по Минску. Топ-5: 700 · 300 · 200 · 100 · 100 ⭐":"Конкурс завершён — звёзды у победителей")+'</p>'+(dc.top.length?dc.top.map(x=>'<div class="dun-t'+(x.me?" me":"")+'"><span>'+(md[x.place-1]||x.place)+'</span><b>'+esc(x.name)+'</b><em>этаж '+x.d+'</em></div>').join(""):'<p class="cln">Пока никто не спустился — будь первым!</p>')+(dc.me&&dc.me.place>10?"":"")+'</div>'}
const slotOf=k=>DUN.slots.find(s=>s.k===k)||DUN.slots[0];
const itName=it=>slotOf(it.s).ic+" "+DUN.R[it.r].n+" "+slotOf(it.s).n.toLowerCase();
function D(){return (S&&S.dun)||{max:0,n:0,inv:[],eq:{}}}
function left(){const d=D(),t=today(NOW());return dunTries(S)-(d.d===t?(d.n|0):0)}
function wearer(id){const eq=D().eq||{};for(const k in eq)if((eq[k]||[]).includes(id))return S.cards.find(c=>String(c.id)===String(k));return null}
function html(){const d=D(),sq=dunSquad(S.cards),P=dunPow(S,S.cards),g=dunGems(S),nx=(d.max|0)+1,E=dunEnemy(nx),L=left();
  let h='<div class="box dun"><h3>⛏ Подземелье</h3><p class="dun-s">Рекорд: <b>'+(d.max|0)+' этаж</b> · попыток сегодня: <b>'+Math.max(0,L)+'</b> из '+dunTries(S)+'</p>'+
  '<div class="dun-p">Сила отряда: <b>'+nf(P)+'</b>'+(g?' · гемы +'+Math.round(DUN.gemB*g*100)+'%':'')+'<small>'+sq.map(x=>esc(HEROES[x.c.h][0])).join(" · ")+' — 3 сильнейшие свободные карты</small></div>'+
  (last?'<div class="dun-r '+(last.win?'w':'l')+'">'+(last.win?'🏆 Этаж '+last.d+' пройден! +'+nf(last.gold)+' 🪙'+(last.item?'<br>🎁 '+itName(last.item):''):'💀 Страж этажа '+last.d+' сильнее ('+nf(last.E)+'). Усиль карты, вставь гемы или надень снаряжение')+'</div>':'')+
  '<button type="button" class="craftbtn" data-dun="'+nx+'"'+(L>0?'':' disabled')+'>⚔️ Вглубь: этаж '+nx+' · страж '+nf(E)+(P*1.15<E?' (пока не по силам)':P*.85>=E?' (лёгкий)':'')+'</button>'+
  (d.max>0?'<button type="button" class="mini2" data-dun="'+d.max+'"'+(L>0?'':' disabled')+'>🔁 Фарм этажа '+d.max+' (половина золота)</button>':'')+
  '<details class="dun-h"><summary>Как это работает</summary><p>Каждый день '+DUN.tries+' попыток (VIP +'+DUN.vip+'). Сила отряда против стража: исход немного случаен (±15%). Победа даёт золото и шанс на снаряжение — чем глубже, тем реже и сильнее вещи. Гемы, вставленные в карты, дают подземелью +4% силы за каждый уровень. Снаряжение надевается на любую карту: +3…22% ко всем характеристикам во всех боях. Ушла карта — вещи возвращаются в сумку.</p></details></div>';
  h=dcHTML()+h;const inv=(d.inv||[]).slice().sort((a,b)=>b.r-a.r);
  h+='<div class="box"><h3>🎒 Снаряжение '+inv.length+'/'+DUN.invMax+'</h3>'+(inv.length?inv.map(it=>{const w=wearer(it.id);return '<div class="dun-i"><b style="color:'+DUN.R[it.r].c+'">'+itName(it)+'</b><small>+'+Math.round(DUN.R[it.r].b*100)+'% ко всем характеристикам'+(w?' · на «'+esc(HEROES[w.h][0])+'»':'')+'</small><span>'+
    (w?'<button type="button" class="mini2" data-uneq="'+it.id+'">Снять</button>':'<button type="button" class="mini2" data-eq="'+it.id+'">Надеть</button><button type="button" class="mini2" data-dis="'+it.id+'">♻️ '+nf(DUN.R[it.r].dis)+' 🪙</button>')+'</span></div>'}).join(""):'<p class="cln">Пусто — спустись в подземелье, вещи падают со стражей</p>')+'</div>';
  if(pickFor){const it=(d.inv||[]).find(x=>x.id===pickFor);const L2=S.cards.filter(c=>!c.part&&HEROES[c.h]&&!(FIN[c.f]&&FIN[c.f].excl)).map(c=>({c,p:[0,1,2,3,4].reduce((a,i)=>a+eff(c,i),0)})).sort((a,b)=>b.p-a.p).slice(0,30);
    h+='<div class="box"><h3>На какую карту надеть '+(it?itName(it):'')+'?</h3>'+L2.map(x=>'<button type="button" class="dun-c" data-to="'+x.c.id+'">'+esc(HEROES[x.c.h][0])+' <small>сила '+nf(x.p)+'</small></button>').join("")+'<button type="button" class="ghost" data-pickx="1">Отмена</button></div>'}
  return h}
function draw(){const sh=$("msheet");if(!sh||$("modal").hidden||!sh.querySelector(".dun-root"))return;sh.querySelector(".dun-root").innerHTML=html()}
async function click(e){const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.dun){t.disabled=true;const r=await act("dun_run",{d:+t.dataset.dun});if(r){last=r;if(r.deeper)dcLoad();if(r.win){sfx.coin&&sfx.coin();hapN&&hapN("success")}else hapN&&hapN("error");updCash&&updCash()}draw();return}
  if(t.dataset.eq){pickFor=+t.dataset.eq;draw();return}
  if(t.dataset.pickx){pickFor=0;draw();return}
  if(t.dataset.to){const r=await act("dun_equip",{id:pickFor,card:+t.dataset.to});pickFor=0;if(r)toast("🛡 Снаряжение надето");draw();return}
  if(t.dataset.uneq){const r=await act("dun_unequip",{id:+t.dataset.uneq});if(r)toast("Снято");draw();return}
  if(t.dataset.dis){const r=await act("dun_dis",{ids:[+t.dataset.dis]});if(r){sfx.coin&&sfx.coin();toast("♻️ +"+nf(r.got)+" 🪙");updCash&&updCash()}draw();return}}
function open(){if(!S)return;if(!ONLINE){toast("Подземелье работает в игре через Telegram");return}last=null;pickFor=0;dcLoad();const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="dun-root"></div><button type="button" class="ghost" id="dun-x">Закрыть</button>';sh.querySelector(".dun-root").onclick=click;$("dun-x").onclick=()=>closeModal();draw()}
window.dunOpen=open;
try{if(typeof MENU_GROUPS!=="undefined")MENU_GROUPS[0][1].unshift({k:"dun",ic:"⛏",n:"Подземелье",c:["#d0b48a","#4a3020"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="dun"){try{menuClose()}catch(e){}return open()}return _mg.apply(this,arguments)}}
})();
