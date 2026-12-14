/* ⚔️ 16.12.2026: Война кланов 3×3 — запись в тройку, сетка, живой бой с загадками на 8 секунд, плашка «Лучший клан недели» во вкладке Кланы */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const START=Date.UTC(2026,11,16,17),REG=Date.UTC(2026,11,16,16,55);
let D=null,timer=null,opened=false,busy=false,ansR=-1;
const RN=["🃏 Карты","🐉 Драконы","🛡 Рыцари + 🔥 Фениксы"];
function hm(ms){ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return h?h+" ч "+m+" мин":m?m+" мин "+s+" с":s+" с"}
const cn=id=>{const c=D&&D.w&&D.w.clans.find(x=>x.id===id);return c?c.name:"—"};
function draw(){if(!opened)return;const sh=$("msheet"),now=Date.now();if(!D){sh.innerHTML='<div class="box cwbox"><p>Загрузка…</p></div>';return}
  let h='<div class="box cwbox"><small class="tk-k">⚔️ ВОЙНА КЛАНОВ 3×3 · 16 ДЕКАБРЯ · 20:00</small>';
  if(D.best)h+='<div class="cw-best">🏆 Лучший клан недели: <b>'+esc(D.best.name)+'</b></div>';
  if(D.live){const L=D.live;h+='<div class="cw-live"><b>'+esc(cn(L.a))+'</b> ⚔️ <b>'+esc(cn(L.b))+'</b><div class="cw-rs">'+[0,1,2].map(i=>{const x=L.res[i];return '<div'+(x?' class="'+(x.win===D.my?'w':'l')+'"':'')+'>'+RN[i]+(x?'<small>'+x.A+' : '+x.B+(x.ans?' · 🧠 '+esc(x.ans):'')+'</small>':'<small>'+(i===L.r?'идёт…':'ждёт')+'</small>')+'</div>'}).join("")+'</div>';
    if(L.q&&L.fighter&&ansR!==L.r)h+='<div class="cw-q"><b>🧠 '+esc(L.q.q)+'</b><small>⏳ '+Math.max(0,Math.ceil((L.q.until-now)/1e3))+' с · первый верный ответ = +20% силы клану</small><div class="cw-o">'+L.q.o.map((o,i)=>'<button type="button" data-o="'+i+'">'+esc(o)+'</button>').join("")+'</div></div>';
    else if(L.q)h+='<p class="cw-s">🧠 Идёт загадка… '+(L.fighter?'ответ принят':'отвечают бойцы тройки')+'</p>';
    else h+='<p class="cw-s">Следующий раунд через '+hm(L.next-now)+'</p>';h+='</div>'}
  else if(now<START){h+='<h3>'+(now<REG?'Запись в тройки — ещё '+hm(REG-now):'Запись закрыта · бой через '+hm(START-now))+'</h3>';
    h+='<p class="cw-s">3 раунда: карты, драконы, рыцари с фениксами. Перед каждым — загадка на 8 секунд. Не записались — игра сама берёт 3 сильнейших.</p>';
    if(!D.my)h+='<div class="cw-my">Ты не в клане — вступи во вкладке «Кланы», чтобы воевать.</div>';
    else{h+='<div class="cw-my"><b>Тройка твоего клана ('+D.reg.length+'/3):</b><br>'+(D.reg.length?D.reg.map(x=>'⚔️ '+esc(x.n)).join("<br>"):'пока никого — места свободны')+'<br><small>Свободные места игра заполнит сильнейшими.</small></div>';
      if(now<REG)h+=D.inReg?'<button type="button" class="mini2" id="cw-un">Выйти из тройки</button>':D.reg.length<3?'<button type="button" class="gem-go" id="cw-reg">⚔️ Записаться в тройку</button>':''}}
  if(D.w){h+='<div class="cw-h">🗺 Сетка'+(D.w.champ?' · 🏆 победитель: '+esc(cn(D.w.champ)):'')+'</div>'+D.w.rounds.map((R,i)=>'<div class="cw-rd"><small>'+(R.length===1?'Финал':'Раунд '+(i+1))+'</small>'+R.map(m=>'<div class="cw-m'+([m.a,m.b].includes(D.my)?' me':'')+'"><span class="'+(m.w===m.a?'w':'')+'">'+esc(cn(m.a))+'</span>'+(m.bye?'<i>проход</i>':'<i>'+(m.w!=null?m.r.filter(x=>x.win===m.a).length+':'+m.r.filter(x=>x.win===m.b).length:'vs')+'</i><span class="'+(m.w===m.b?'w':'')+'">'+esc(cn(m.b))+'</span>')+'</div>').join("")+'</div>').join("")}
  sh.innerHTML=h+'<button type="button" class="mini2" id="cw-x">Закрыть</button></div>';
  $("cw-x").onclick=close;const R=$("cw-reg");if(R)R.onclick=()=>run("cwar_reg");const U=$("cw-un");if(U)U.onclick=()=>run("cwar_unreg");
  sh.querySelectorAll("[data-o]").forEach(b=>b.onclick=async()=>{if(busy)return;busy=true;ansR=D.live.r;const r=await act("cwar_ans",{o:+b.dataset.o});busy=false;
    if(r)toast(r.ok?(r.first?"🧠 Первым! +20% силы клану в этом раунде":"✅ Верно, но кто-то успел раньше"):"❌ Неверно");load()})}
async function run(a){if(busy)return;busy=true;const r=await act(a,{});busy=false;if(r){D=r;draw()}}
async function load(){const r=await act("cwar_get",{});if(r){if(D&&D.live&&r.live&&r.live.r!==D.live.r)ansR=-1;D=r;draw()}}
function close(){opened=false;clearInterval(timer);$("modal").hidden=true}
async function open(){opened=true;$("modal").hidden=false;D=null;draw();await load();clearInterval(timer);timer=setInterval(()=>{if(!opened||$("modal").hidden){clearInterval(timer);opened=false;return}
  const now=Date.now();if(now>=START-60e3&&now<START+3*36e5)load();else draw()},2000)}
window.cwOpen=open;
/* плашка во вкладке Кланы + вход в войну */
function plaque(){const sec=$("sec-clan");if(!sec||sec.hidden)return;let b=$("cw-plq");const now=Date.now(),show=now<START+3*36e5||(S&&S.cwBest);if(!show){if(b)b.remove();return}
  const best=S&&S.cwBest,html=(best?'<div class="cw-plq-b">🏆 ЛУЧШИЙ КЛАН НЕДЕЛИ<b>'+esc(best.name)+'</b></div>':'')+(now<START+3*36e5?'<div class="cw-plq-w">⚔️ Война кланов 3×3 · 16.12 в 20:00 <em>›</em></div>':'');
  if(!b){b=document.createElement("button");b.type="button";b.id="cw-plq";b.className="cw-plq";b.onclick=open;sec.insertBefore(b,sec.firstChild)}if(b.innerHTML!==html)b.innerHTML=html}
setInterval(()=>{try{plaque()}catch(e){}},2000);
try{if(typeof MENU_GROUPS!=="undefined"&&Date.now()<START+3*36e5)MENU_GROUPS[0][1].unshift({k:"cwar",ic:"⚔️",n:"Война кланов",c:["#ff8a5a","#6a1ad8"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="cwar"){try{menuClose()}catch(e){}return open()}return _mg.apply(this,arguments)}}
try{const q=new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||"";if(q==="cwar"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);open()},500)}}catch(e){}
})();
