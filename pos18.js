/* 🔱 18.12: «Кто забирает Посейдона?» — голосование в игре. Не мешает: кнопка в «Ещё», одна короткая подсказка-тост, окно — только по нажатию
   (или по кнопке из канала ?startapp=pos). Голос один, за него +10 🎴. До 20:00 по Минску. */
(function(){
const P18={from:Date.UTC(2026,11,17,21),end:Date.UTC(2026,11,18,17),show:Date.UTC(2026,11,18,21)};
const now=()=>typeof NOW==="function"?NOW():Date.now();
const on=()=>now()>=P18.from&&now()<P18.show&&typeof ONLINE!=="undefined"&&ONLINE;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const tm=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
let R=null;
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh||!R)return;m.hidden=false;
  const voted=R.my>=0,open=R.on&&now()<R.end,tot=R.votes?R.votes.reduce((a,b)=>a+b,0):0;
  let h='<div class="box p18"><h3>🔱 Кто забирает Посейдона?</h3><p class="p18-s">'+(open?(voted?"Твой голос принят ✅ · до конца "+tm(R.end-now()):"Выбери одного · за голос <b>+"+R.sp+" 🎴</b> · до 20:00 по Минску"):"Голосование закончилось")+'</p><div class="p18-l">';
  R.cands.forEach((n,i)=>{const v=R.votes?R.votes[i]:0,pc=tot?Math.round(v*100/tot):0;
    h+='<button type="button" class="p18-o'+(R.my===i?" me":"")+'" data-i="'+i+'"'+(voted||!open?" disabled":"")+'>'+(R.votes?'<i style="width:'+pc+'%"></i>':'')+'<span>'+esc(n)+'</span>'+(R.votes?'<b>'+pc+'%</b>':'')+'</button>'});
  h+='</div>'+(R.votes?'<small class="p18-s">Голосов в игре: '+tot+' · в канале идёт свой опрос</small>':'')+'<button type="button" class="ghost" id="p18-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("p18-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};
  sh.querySelectorAll(".p18-o:not([disabled])").forEach(b=>b.onclick=async()=>{const i=+b.dataset.i;if(!confirm("Голосуешь за «"+R.cands[i]+"»?\n\nГолос один — поменять его нельзя."))return;
    sh.querySelectorAll(".p18-o").forEach(x=>x.disabled=true);const r=await act("pos18_vote",{i});if(r){R=r;try{renderAll()}catch(e){}toast("🔱 Голос принят! +"+r.got+" 🎴");draw()}else draw()})}
async function open(){if(!on())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("pos18_get");if(r){R=r;draw()}}
window.pos18Open=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="pos18")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=pos18]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="pos18";b.style.background="linear-gradient(135deg,#0a6fa8,#0b2a5a)";b.innerHTML='<i>🔱</i><span><b>Кто заберёт Посейдона?</b><small>'+(now()<P18.end?"Голосуй до 20:00 · +10 🎴":"Голосование закончилось")+'</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}}catch(e){}return x}}
/* вход по кнопке из канала + одна подсказка за день (тост, без окна) */
let tries=0;const boot=setInterval(()=>{if(++tries>40){clearInterval(boot);return}if(!on()||typeof S==="undefined"||!S||!S.id&&!S.cards)return;clearInterval(boot);
  let sp="";try{sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get("startapp")||""}catch(e){}
  if(sp==="pos"){setTimeout(open,900);return}
  try{if(now()<P18.end&&localStorage.getItem("pos18tip")!=="1"){localStorage.setItem("pos18tip","1");setTimeout(()=>{try{toast("🔱 Голосование: кто заберёт Посейдона? +10 🎴 — в меню «Ещё»")}catch(e){}},4000)}}catch(e){}},500);
})();
