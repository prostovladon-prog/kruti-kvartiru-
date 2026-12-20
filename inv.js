/* 👹 20.12: Нашествие «Пепельного легиона» — общий фронт сервера: шкала, пороги, мой вклад, топ-10, рейд на Повелителя. Кнопка в «Ещё», вход из канала ?startapp=inv. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const now=()=>typeof NOW==="function"?NOW():Date.now();
const tm=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d?d+" дн "+h+" ч":h?h+" ч "+m+" мин":m+" мин"};
const online=()=>typeof ONLINE!=="undefined"&&ONLINE;
let R=null;
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh||!R)return;m.hidden=false;
  const n=now(),pc=Math.min(100,R.total*100/Math.max(1,R.goal)),raid=n>=R.raid&&n<R.end;
  let h='<div class="box inv"><h3>👹 Нашествие</h3><div class="inv-foe">«'+esc(R.foe)+'»</div>';
  h+='<p class="inv-p">'+(n<R.end?(raid?"⚔️ Идёт рейд на «"+esc(R.lord)+"» · до конца "+tm(R.end-n):"До рейда на «"+esc(R.lord)+"» — "+tm(R.raid-n)):"Нашествие завершено")+'</p>';
  h+='<div class="inv-bar"><i style="width:'+pc+'%"></i>'+R.th.map(t=>'<b style="left:'+t.p+'%"></b>').join("")+'<span>Фронт: '+fm(R.total)+' / '+fm(R.goal)+' · '+Math.floor(pc)+'%</span></div>';
  h+='<ul class="inv-th">'+R.th.map(t=>'<li class="'+(pc>=t.p?"ok":"")+'">'+(pc>=t.p?"✅":"🔒")+' '+t.p+'% — '+esc(t.n)+'</li>').join("")+'</ul>';
  h+='<p class="inv-p">Твой вклад: <b>'+fm(R.my)+'</b>'+(R.my<R.min?' · для наград порогов нужно от '+R.min:' ✅ награды порогов твои')+'</p>';
  if(raid||R.last){const hp=Math.max(0,R.hp-R.dmg);h+='<div class="inv-boss"><b>👑 '+esc(R.lord)+'</b><div class="inv-bar red"><i style="width:'+(hp*100/Math.max(1,R.hp))+'%"></i><span>'+(R.last?"Повержен! Последний удар — "+esc(R.last.name):"Здоровье: "+fm(hp)+" / "+fm(R.hp))+'</span></div></div>'}
  h+='<p class="inv-p"><b>Как бить захватчиков:</b> ⚔️ победа в бою — '+R.pts.fight+' · 🗼 этаж Башни — '+R.pts.tower+' · ⛏ победа в Подземелье — '+R.pts.dun+' · 🗺 победа в Покорении — '+R.pts.conq+' · 🌋 удар по мировому боссу — '+R.pts.boss+'</p>';
  h+='<b class="inv-h">🛡 Топ-10 защитников</b><ol class="c18-top">'+(R.top.length?R.top.map((x,i)=>'<li class="'+(x.me?"me":"")+'"><i>'+(["🥇","🥈","🥉"][i]||i+1+".")+'</i><span>'+esc(x.name)+'</span><b>'+fm(x.n)+'</b></li>').join(""):'<li>Пока никого — стань первым!</li>')+'</ol>';
  h+='<button type="button" class="ghost" id="inv-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("inv-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}}}
async function open(){if(!online())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("nsh_get");if(r){R=r;draw()}}
window.invOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="inv")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(online()&&box&&!box.querySelector("[data-go=inv]")&&(!R||now()<R.end+2*864e5)){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="inv";b.style.background="linear-gradient(135deg,#8a1a1a,#2a0404)";b.innerHTML='<i>👹</i><span><b>Нашествие</b><small>Весь сервер держит фронт · награды всем</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}catch(e){}return x}}
let tries=0;const boot=setInterval(()=>{if(++tries>40){clearInterval(boot);return}if(!online()||typeof S==="undefined"||!S)return;clearInterval(boot);let sp="";try{sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get("startapp")||""}catch(e){}if(sp==="inv")setTimeout(open,900)},500);
})();
