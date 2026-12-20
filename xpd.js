/* 🧭 20.12: Экспедиции — 6 в день по эпохам, отряд из 3 карт, звёзды за условия, награда: копия героя на выбор из 3, золото, Эссенция.
   Правила — XPD, xpdDay, xpdStars, xpdSlots в rules.js; действия xpd_send / xpd_claim. Кнопка в «Ещё». */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const now=()=>typeof NOW==="function"?NOW():Date.now();
const tm=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
const condTxt=(E,k)=>{const C=XPD.conds.find(c=>c.k===k);return C?C.n(E.pw):k};
let V={sel:null,ids:[],pick:{}};
function X(){const d=new Date(now()+3*36e5).toISOString().slice(0,10),x=S.xpd||{d,done:[],run:[]};return {d,done:x.d===d?x.done||[]:[],run:x.run||[]}}
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  const L=xpdDay(now()),x=X(),slots=xpdSlots(S),eow=eowEra(now());let h='<div class="box xpd"><h3>🧭 Экспедиции</h3>';
  if(V.sel==null){
    h+='<p class="xpd-p">Отряды в пути: <b>'+x.run.length+' / '+slots+'</b>'+(vipTier(S)?"":" · с VIP — "+(XPD.slots+XPD.vip))+((S.xpdPass||0)>now()?' · 🧭 Пропуск до '+new Date(S.xpdPass+3*36e5).toISOString().slice(0,10).split("-").reverse().join("."):' · <a href="#" id="xpd-pass">🧭 +1 слот на 30 дней — 149 ⭐</a>')+'. Каждую экспедицию можно пройти раз в день. Карты в экспедиции заняты во всех режимах.</p>';
    if(x.run.length){h+='<section class="xpd-s"><b>🏕 В пути</b>';for(const R of x.run){const left=R.end-now(),done=left<=0;
      h+='<div class="xpd-r"><div><b>'+esc(R.era)+' · '+R.h+' ч</b> · '+"⭐".repeat(R.stars)+'<small>'+(done?"✅ Вернулись!":"ещё "+tm(left))+'</small></div>';
      if(done){h+='<div class="xpd-pick">Выбери героя:'+R.opt.map(o=>'<button type="button" class="xpd-h'+((V.pick[R.d+":"+R.i]??R.opt[0])===o?" on":"")+'" data-k="'+R.d+":"+R.i+'" data-h="'+o+'">'+esc(HEROES[o][0])+'<small>'+HT[HEROES[o][2]].k+'</small></button>').join("")+'</div><button type="button" class="craftbtn xpd-cl" data-d="'+R.d+'" data-i="'+R.i+'">Забрать награду</button>'}
      h+='</div>'}h+='</section>'}
    h+='<section class="xpd-s"><b>📜 Сегодня</b>';
    for(const E of L){const busy=x.run.some(r=>r.d===x.d&&r.i===E.i),dn=x.done.includes(E.i),st=dn?"✅ пройдена":busy?"🏕 в пути":"";
      h+='<div class="xpd-e'+(dn||busy?" off":"")+'" data-i="'+E.i+'"><div><b>'+esc(E.era)+(E.era===eow?' 🏛':'')+' · '+E.h+' ч</b><small>⭐ 2+ героя эпохи · ⭐ '+E.ks.map(k=>condTxt(E,k)).join(" · ⭐ ")+'</small><small>🎁 копия: '+E.opt.map(o=>esc(HEROES[o][0])).join(" / ")+' · до '+fm(XPD.gold*E.h*3)+' 🪙 · до '+XPD.ess*E.h*3+' Эссенции'+(E.era===eow?' · 🏛 копий ×2':'')+'</small></div><em>'+(st||"›")+'</em></div>'}
    h+='</section><button type="button" class="ghost" id="xpd-x">Закрыть</button></div>';sh.innerHTML=h;
    sh.querySelectorAll(".xpd-e:not(.off)").forEach(e=>e.onclick=()=>{if(x.run.length>=slots)return toast("Все отряды в пути");V.sel=+e.dataset.i;V.ids=[];draw()});
    sh.querySelectorAll(".xpd-h").forEach(b=>b.onclick=()=>{V.pick[b.dataset.k]=+b.dataset.h;draw()});
    sh.querySelectorAll(".xpd-cl").forEach(b=>b.onclick=async()=>{const d=b.dataset.d,i=+b.dataset.i,R=x.run.find(r=>r.d===d&&r.i===i);b.disabled=true;
      const r=await act("xpd_claim",{d,i,h:V.pick[d+":"+i]??R.opt[0]});if(r){try{renderAll()}catch(e){}toast("🧭 +"+r.n+" × «"+HEROES[r.cards[0].h][0]+"» · +"+fm(r.gold)+" 🪙 · +"+r.ess+" Эссенции")}draw()})}
  else{const E=L[V.sel],free=S.cards.filter(c=>!c.away&&!c.listed&&!c.lock&&!c.part),cs=V.ids.map(id=>S.cards.find(c=>c.id===id)).filter(Boolean),R=cs.length===3?xpdStars(E,cs):null;
    const fit=c=>(HEROES[c.h][1]===E.era?2:0)+(E.ks.includes("heavy")&&wclass(c.h)===2?1:0)+(E.ks.includes("light")&&wclass(c.h)===0?1:0)+(E.ks.includes("epic")&&HEROES[c.h][2]>=2?1:0)+(E.ks.includes("low")&&HEROES[c.h][2]<=1?.5:0)+towerCardPow(c)/1e5;
    h+='<p class="xpd-p"><b>'+esc(E.era)+' · '+E.h+' ч</b></p><ul class="xpd-c">'+['2+ героя эпохи «'+esc(E.era)+'»'].concat(E.ks.map(k=>condTxt(E,k))).map((t,j)=>'<li class="'+(R&&R.met[j]?"ok":"")+'">⭐ '+t+'</li>').join("")+'</ul>';
    h+='<p class="xpd-p">Отряд: <b>'+cs.length+' / 3</b>'+(R?' · '+"⭐".repeat(R.stars)+' · сила '+fm(towerSquadPow(cs)):"")+'</p><div class="xpd-l">'+free.sort((a,b)=>fit(b)-fit(a)).slice(0,60).map(c=>'<button type="button" class="xpd-c1'+(V.ids.includes(c.id)?" on":"")+'" data-id="'+c.id+'"><span>'+esc(HEROES[c.h][0])+'<small>'+esc(HEROES[c.h][1])+' · '+HT[HEROES[c.h][2]].k+' · '+WC_IC[wclass(c.h)]+'</small></span><b>⚔ '+fm(towerCardPow(c))+'</b></button>').join("")+'</div>';
    h+='<button type="button" class="craftbtn" id="xpd-go"'+(cs.length===3?"":" disabled")+'>🧭 Отправить на '+E.h+' ч</button><button type="button" class="ghost" id="xpd-back">Назад</button></div>';sh.innerHTML=h;
    sh.querySelectorAll(".xpd-c1").forEach(b=>b.onclick=()=>{const id=+b.dataset.id||b.dataset.id;if(V.ids.includes(id))V.ids=V.ids.filter(z=>z!==id);else if(V.ids.length<3)V.ids.push(id);draw()});
    document.getElementById("xpd-back").onclick=()=>{V.sel=null;draw()};
    document.getElementById("xpd-go").onclick=async()=>{const r=await act("xpd_send",{i:E.i,ids:V.ids});if(r){V.sel=null;V.ids=[];try{renderAll()}catch(e){}toast("🧭 Отряд ушёл · "+"⭐".repeat(r.stars))}draw()}}
  const xp=document.getElementById("xpd-pass");if(xp)xp.onclick=e=>{e.preventDefault();try{buyItem({item:"xpdpass"})}catch(err){}};const xb=document.getElementById("xpd-x");if(xb)xb.onclick=()=>{try{closeModal()}catch(e){m.hidden=true}}}
function open(){if(typeof S==="undefined"||!S||!S.cards)return;V={sel:null,ids:[],pick:{}};try{if(typeof menuClose==="function")menuClose()}catch(e){}draw()}
window.xpdOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="xpd")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=xpd]")&&(typeof S!=="undefined"&&S)&&S.cards){const r=X().run,ready=r.filter(z=>z.end<=now()).length,b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="xpd";b.style.background="linear-gradient(135deg,#1a6a5a,#06241e)";b.innerHTML='<i>🧭</i><span><b>Экспедиции'+(ready?' · ✅ '+ready:'')+'</b><small>Отряды по эпохам → копии героев, золото, Эссенция</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}catch(e){}return x}}
})();
