/* 🏛 20.12: Эпоха недели — экран с героями эпохи (есть / нет), бонусами и календарём на 3 недели. Кнопка в «Ещё». Правила — EOW/eowEra в rules.js. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const now=()=>typeof NOW==="function"?NOW():Date.now();
const heroesOf=era=>HEROES.map((H,i)=>i).filter(i=>HEROES[i][1]===era&&isBase(i)&&!HEROES[i][4].nc&&!HEROES[i][4].day&&!HEROES[i][4].don&&!HEROES[i][4].collab&&!HEROES[i][4].one);
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  const era=eowEra(now()),wk=mskWeek(now());let h='<div class="box eow"><h3>🏛 Эпоха недели</h3>';
  if(!era){const d=new Date(Date.parse(EOW.from));h+='<p class="eow-p">Первая Эпоха недели — «<b>'+esc(eowEra(Date.parse(EOW.from)+36e5))+'</b>» — начнётся в понедельник '+d.toISOString().slice(8,10)+'.'+d.toISOString().slice(5,7)+'.</p>'}
  else{const L=heroesOf(era),own=new Set(S.cards.map(c=>c.h)),have=L.filter(x=>own.has(x)).length;
    h+='<div class="eow-era">«'+esc(era)+'»</div><p class="eow-p">Неделя с '+wk.slice(8)+'.'+wk.slice(5,7)+'. Герои этой эпохи:<br>⚔️ <b>+10% силы</b> в Башне, Покорении, Подземелье и против боссов<br>🔥 <b>+50% Эссенции</b> в Горниле<br><small>На Арену, ставки и бои с игроками не влияет.</small></p>';
    h+='<p class="eow-p">Собрано: <b>'+have+' / '+L.length+'</b></p><div class="eow-l">'+L.map(x=>'<span class="'+(own.has(x)?"on":"")+'">'+(own.has(x)?"✅ ":"❔ ")+esc(HEROES[x][0])+'</span>').join("")+'</div>'}
  h+='<div class="eow-cal"><b>📅 Дальше</b>'+[1,2,3].map(k=>{const t=Date.parse(mskWeek(now()))+k*7*864e5+36e5,w=mskWeek(t);return '<div><span>с '+w.slice(8)+'.'+w.slice(5,7)+'</span><b>'+esc(eowEra(t)||"—")+'</b></div>'}).join("")+'</div>';
  h+='<button type="button" class="ghost" id="eow-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("eow-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}}}
function open(){try{if(typeof menuClose==="function")menuClose()}catch(e){}draw()}
window.eowOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="eow")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=eow]")&&(typeof S!=="undefined"&&S)&&S.cards){const era=eowEra(now())||eowEra(Date.parse(EOW.from)+36e5),b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="eow";b.style.background="linear-gradient(135deg,#6a4a12,#2a1a04)";b.innerHTML='<i>🏛</i><span><b>Эпоха недели: '+esc(era)+'</b><small>'+(eowEra(now())?"+10% силы в PvE и +50% Эссенции":"начнётся в понедельник")+'</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}catch(e){}return x}}
})();
