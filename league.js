/* 🏆 20.12: Ранговая лига отрядов — моя ступень, отряд защиты, соперники, атака (отряд из 3 в порядке выхода), топ-20. Кнопка в «Ещё», вход ?startapp=lg. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const now=()=>typeof NOW==="function"?NOW():Date.now();
const online=()=>typeof ONLINE!=="undefined"&&ONLINE;
const tm=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d?d+" дн "+h+" ч":h+" ч"};
const nm=h=>HEROES[h]?HEROES[h][0]:"?";
let R=null,V={mode:"main",ids:[],opps:null,opp:null,res:null};
const free=()=>S.cards.filter(c=>!c.part).map(c=>({c,p:towerCardPow(c)})).sort((a,b)=>b.p-a.p).slice(0,40);
function pickList(){return '<p class="lg-p">Порядок выхода: '+(V.ids.length?V.ids.map((id,i)=>(i+1)+". "+esc(nm(S.cards.find(c=>c.id===id).h))).join(" · "):"выбери 3 карты по очереди")+'</p><div class="lg-l">'+free().map(x=>{const k=V.ids.indexOf(x.c.id);return '<button type="button" class="lg-c'+(k>=0?" on":"")+'" data-id="'+x.c.id+'"><span>'+(k>=0?"<b>"+(k+1)+".</b> ":"")+esc(nm(x.c.h))+'<small>'+FIN[x.c.f].k+'</small></span><b>⚔ '+fm(x.p)+'</b></button>'}).join("")+'</div>'}
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh||!R)return;m.hidden=false;let h='<div class="box lg">';
  if(!R.on){h+='<h3>🏆 Ранговая лига</h3><p class="lg-p">Первый сезон стартует в понедельник 21.12.</p>'}
  else if(V.mode==="main"){h+='<h3>🏆 Ранговая лига · сезон '+(R.s+1)+'</h3><div class="lg-tier">'+R.ic+' '+esc(R.tn)+' '+R.div+' · <b>'+fm(R.pts)+'</b> очков</div><p class="lg-p">До конца сезона '+tm(R.end-now())+' · атак сегодня: <b>'+R.left+' / '+R.att+'</b> · победы '+R.w+' / поражения '+R.l+' · защита '+R.dw+'–'+R.dl+'</p>';
    h+='<section class="lg-s"><b>🛡 Отряд защиты</b>'+(R.def?'<p class="lg-p">'+R.def.map((x,i)=>(i+1)+". "+esc(nm(x.h))+" ⚔ "+fm(x.p)).join("<br>")+'</p>':'<p class="lg-p">Не задан — без него тебя не атакуют и очки за защиту не идут.</p>')+'<button type="button" class="ghost" id="lg-def">'+(R.def?"Сменить отряд защиты":"Поставить отряд защиты")+'</button></section>';
    h+='<button type="button" class="craftbtn" id="lg-find"'+(R.left?"":" disabled")+'>⚔️ Найти соперника</button>';
    if(R.hist&&R.hist.length)h+='<section class="lg-s"><b>📜 Последние бои</b><p class="lg-p">'+R.hist.slice(0,5).map(x=>(x.win?"🏆 ":"💢 ")+(x.d>0?"+":"")+x.d).join(" · ")+'</p></section>';
    h+='<section class="lg-s"><b>Ступени</b><p class="lg-p">'+R.tiers.map(t=>t.ic+" "+t.n+" от "+fm(t.min)).join(" · ")+' · 👑 Легенда — топ-50 от '+fm(R.legend)+'<br>Награды сезона: 🥉 Малый сундук · 🥈 Сундук воина · 🥇 Сундук полководца · 💎 Легендарный сундук + 30 ⭐ · 👑 Легендарный сундук + 80 ⭐ + титул</p></section>';
    h+='<b class="lg-h">Топ-20</b><ol class="c18-top">'+R.top.map((x,i)=>'<li class="'+(x.me?"me":"")+'"><i>'+(x.leg?"👑":(i+1)+".")+'</i><span>'+esc(x.name)+'</span><b>'+fm(x.pts)+'</b></li>').join("")+'</ol>'}
  else if(V.mode==="def"){h+='<h3>🛡 Отряд защиты</h3><p class="lg-p">Сила карт запоминается в момент установки. Сами карты остаются у тебя и играют как обычно.</p>'+pickList()+'<button type="button" class="craftbtn" id="lg-save"'+(V.ids.length===3?"":" disabled")+'>Сохранить</button>'}
  else if(V.mode==="opps"){h+='<h3>⚔️ Соперники</h3>'+(V.opps&&V.opps.length?V.opps.map(o=>'<div class="lg-o"><div><b>'+esc(o.name)+'</b> · '+fm(o.pts)+' очков<small>'+o.def.map((x,i)=>(i+1)+". "+esc(nm(x.h))+" ⚔ "+fm(x.p)).join(" · ")+'</small></div><button type="button" class="craftbtn lg-go" data-u="'+o.uid+'">Атака</button></div>').join(""):'<p class="lg-p">Пока никого с отрядом защиты — загляни позже.</p>')+'<button type="button" class="ghost" id="lg-more">Других соперников</button>'}
  else if(V.mode==="att"){const o=V.opp;h+='<h3>⚔️ Атака на '+esc(o.name)+'</h3><p class="lg-p">Их порядок: '+o.def.map((x,i)=>(i+1)+". "+esc(nm(x.h))+" ⚔ "+fm(x.p)).join(" · ")+'</p>'+pickList()+'<button type="button" class="craftbtn" id="lg-hit"'+(V.ids.length===3?"":" disabled")+'>⚔️ В бой</button>'}
  else if(V.mode==="res"){const x=V.res;h+='<h3>'+(x.win?"🏆 Победа!":"💢 Поражение")+'</h3><p class="lg-p">Против '+esc(x.name)+': <b>'+(x.d>0?"+":"")+x.d+'</b> очков</p><ul class="lg-r">'+x.rounds.map((r,i)=>'<li class="'+(r.win?"ok":"")+'">'+(i+1)+'. '+esc(nm(r.a))+' ⚔ '+fm(r.pa)+' vs '+esc(nm(r.b))+' ⚔ '+fm(r.pb)+' '+(r.win?"✅":"❌")+'</li>').join("")+'</ul>'}
  h+='<button type="button" class="ghost" id="lg-x">'+(V.mode==="main"?"Закрыть":"Назад")+'</button></div>';sh.innerHTML=h;
  const $$=id=>document.getElementById(id),go=md=>{V.mode=md;draw()};
  $$("lg-x").onclick=()=>{if(V.mode==="main"){try{closeModal()}catch(e){m.hidden=true}}else{V.ids=[];go(V.mode==="att"?"opps":"main")}};
  const d=$$("lg-def");if(d)d.onclick=()=>{V.ids=R.def?R.def.map(x=>x.id).filter(id=>S.cards.some(c=>c.id===id)):[];go("def")};
  const f=$$("lg-find");if(f)f.onclick=async()=>{const r=await act("lg_opps");if(r){V.opps=r.list;go("opps")}};
  const mo=$$("lg-more");if(mo)mo.onclick=async()=>{const r=await act("lg_opps");if(r){V.opps=r.list;draw()}};
  sh.querySelectorAll(".lg-go").forEach(b=>b.onclick=()=>{V.opp=V.opps.find(o=>o.uid===+b.dataset.u);V.ids=R.def?R.def.map(x=>x.id).filter(id=>S.cards.some(c=>c.id===id)):[];go("att")});
  sh.querySelectorAll(".lg-c").forEach(b=>b.onclick=()=>{const id=+b.dataset.id||b.dataset.id;if(V.ids.includes(id))V.ids=V.ids.filter(z=>z!==id);else if(V.ids.length<3)V.ids.push(id);draw()});
  const sv=$$("lg-save");if(sv)sv.onclick=async()=>{const r=await act("lg_def",{ids:V.ids});if(r){R=r;V.ids=[];toast("🛡 Отряд защиты сохранён");go("main")}};
  const hit=$$("lg-hit");if(hit)hit.onclick=async()=>{hit.disabled=true;const r=await act("lg_att",{opp:V.opp.uid,ids:V.ids});if(r){R=r.lg;V.res=r.res;V.ids=[];go("res")}else draw()}}
async function open(){if(!online())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("lg_get");if(r){R=r;V={mode:"main",ids:[],opps:null,opp:null,res:null};draw()}}
window.lgOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="lg")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(online()&&box&&!box.querySelector("[data-go=lg]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="lg";b.style.background="linear-gradient(135deg,#3a2a8a,#0c0628)";b.innerHTML='<i>🏆</i><span><b>Ранговая лига</b><small>Отряд защиты и 8 атак в день · сезоны по 4 недели</small></span><em>›</em>';box.appendChild(b)}}catch(e){}return x}}
let tries=0;const boot=setInterval(()=>{if(++tries>40){clearInterval(boot);return}if(!online()||typeof S==="undefined"||!S)return;clearInterval(boot);let sp="";try{sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get("startapp")||""}catch(e){}if(sp==="lg")setTimeout(open,900)},500);
})();
