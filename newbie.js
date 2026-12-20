/* 🌱 20.12: «Путь новичка» — дорожка новичка на 7 дней + ускоритель на 14 дней (×2 опыт карт, ×2 золото за победы).
   Видно только тем, у кого сервер прислал S.nbFrom (зарегистрировались с 13.12, первые 14 дней). Кнопка в «Ещё», одна подсказка-тост. */
(function(){
const now=()=>typeof NOW==="function"?NOW():Date.now();
const md=t=>new Date(t+3*36e5).toISOString().slice(0,10);
const day=()=>(typeof S!=="undefined"&&S)&&S.nbFrom?Math.floor((Date.parse(md(now()))-Date.parse(md(S.nbFrom)))/864e5)+1:0;
const on=()=>(typeof S!=="undefined"&&S)&&S.nbFrom>0&&typeof NBW!=="undefined"&&typeof ONLINE!=="undefined"&&ONLINE;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const left=()=>{const ms=Math.max(0,S.nbFrom+NBW.boost-now()),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d?d+" дн "+h+" ч":h+" ч"};
let pick=-1;
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh||!on())return;m.hidden=false;
  const cur=day(),got=(S.nbw&&S.nbw.c)||[];let h='<div class="box nb"><h3>🌱 Путь новичка</h3>';
  if(now()<S.nbFrom+NBW.boost)h+='<p class="nb-boost">⚡ Ускоритель новичка: <b>×2 опыт карт</b> и <b>×2 золото за победы</b> · ещё '+left()+'</p>';
  h+='<div class="nb-days">';
  NBW.plan.forEach((P,i)=>{const d=i+1,done=got.includes(d),open=d<=cur&&cur<=NBW.grace,ok=P.t.every(([k,v])=>(S[k]||0)>=v);
    h+='<section class="nb-d'+(done?" done":open?" open":"")+'"><b>День '+d+(d===cur?" · сегодня":"")+'</b>';
    h+='<ul>'+P.t.map(([k,v])=>{const x=Math.min(S[k]||0,v);return '<li class="'+(x>=v?"ok":"")+'">'+esc(NBW.tn[k])+': '+fm(x)+' / '+fm(v)+'</li>'}).join("")+'</ul>';
    h+='<small>🎁 '+[P.sp?P.sp+" 🎴":"",P.cash?fm(P.cash)+" 🪙":"",P.leg?"🌟 Легендарная карта":"",P.myth?"💎 Мифическая карта на выбор":""].filter(Boolean).join(" + ")+'</small>';
    if(P.myth&&!done){const o=nbwMyth(S.nbFrom);h+='<div class="nb-pick">'+o.map(x=>'<button type="button" class="nb-h'+(pick===x?" on":"")+'" data-h="'+x+'">'+esc(HEROES[x][0])+'<small>'+esc(HEROES[x][1])+'</small></button>').join("")+'</div>'}
    h+=done?'<em class="nb-st">✅ Забрано</em>':d>cur?'<em class="nb-st">🔒 Откроется в день '+d+'</em>':cur>NBW.grace?'<em class="nb-st">⌛ Время вышло</em>':'<button type="button" class="craftbtn nb-go" data-d="'+d+'"'+(ok?"":" disabled")+'>'+(ok?"Забрать награду":"Выполни задания")+'</button>';
    h+='</section>'});
  h+='</div><button type="button" class="ghost" id="nb-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("nb-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};
  sh.querySelectorAll(".nb-h").forEach(b=>b.onclick=()=>{pick=+b.dataset.h;draw()});
  sh.querySelectorAll(".nb-go:not([disabled])").forEach(b=>b.onclick=async()=>{const d=+b.dataset.d,P=NBW.plan[d-1];if(P.myth&&pick<0)return toast("Сначала выбери мифическую карту");
    b.disabled=true;const r=await act("nbw_claim",{d,h:pick});if(r){try{renderAll()}catch(e){}toast("🌱 День "+d+": +"+r.sp+" 🎴"+(r.cash?" · +"+fm(r.cash)+" 🪙":"")+(r.card?" · карта «"+HEROES[r.card.h][0]+"»!":""))}draw()})}
function open(){if(!on())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}draw()}
window.nbOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="nbw")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()&&day()<=NBW.grace){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=nbw]")){const got=((S.nbw&&S.nbw.c)||[]).length,b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="nbw";b.style.background="linear-gradient(135deg,#2f9e44,#14532d)";b.innerHTML='<i>🌱</i><span><b>Путь новичка</b><small>Награды за 7 дней: '+got+'/7 · ускоритель ×2</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}}catch(e){}return x}}
let tries=0;const boot=setInterval(()=>{if(++tries>40){clearInterval(boot);return}if(typeof S==="undefined"||!S||!S.cards)return;clearInterval(boot);
  try{if(on()&&day()<=NBW.grace&&localStorage.getItem("nbtip"+md(now()))!=="1"){localStorage.setItem("nbtip"+md(now()),"1");setTimeout(()=>{try{toast("🌱 «Путь новичка»: награды за 7 дней и ускоритель ×2 — в меню «Ещё»")}catch(e){}},5000)}}catch(e){}},500);
})();
