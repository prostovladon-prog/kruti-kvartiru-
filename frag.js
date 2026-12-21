/* 🔎 21.12 «Тёмный лот» (идея игрока Fantom): «Угадай героя» по кусочку портрета + «Аукцион вслепую» за Осколки.
   Открывается: ☰ Ещё → 🔎 Тёмный лот, по ссылке ?startapp=fr. Сервер: fr_get / fr_ans / fr_buy. */
(function(){
const FROM=Date.UTC(2026,11,21,15),END=Date.UTC(2026,11,21,19,30);
const css=document.createElement("style");css.textContent=`.frx{max-height:88vh;overflow:auto;background:#17112a!important;color:#f3eeff!important}.frx *{color:inherit}.frx .fr-s{color:#cfc6e8!important}.frx h3{margin:0 0 2px}.frx .fr-s{opacity:.75;font-size:12.5px;margin:0 0 8px}
.frx .fr-img{position:relative;width:280px;height:280px;max-width:78vw;max-height:78vw;margin:6px auto 8px;border-radius:20px;overflow:hidden;border:3px solid #ffd23a;box-shadow:0 10px 30px rgba(0,0,0,.35);background:#111}
.frx .fr-img img{width:100%!important;height:100%!important;max-height:none!important;display:block;object-fit:cover}.frx #fr-x{color:#17112a!important}.frx .fr-trap{position:absolute;left:8px;top:8px;background:#ff2e63;color:#fff;font-weight:800;font-size:12px;padding:3px 8px;border-radius:10px}
.frx .fr-dots{display:flex;justify-content:center;gap:6px;margin:4px 0}.frx .fr-dots i{width:34px;height:6px;border-radius:4px;background:rgba(127,127,127,.3)}.frx .fr-dots i.on{background:#ffd23a}
.frx .fr-row{display:flex;gap:8px;margin:8px 0}.frx .fr-row input{flex:1 1 auto;width:auto;min-width:0;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid rgba(127,127,127,.4);background:rgba(127,127,127,.12);color:inherit}
.frx .fr-row button{white-space:nowrap;flex:0 0 auto;width:auto!important;padding:10px 16px}.frx .fr-msg{min-height:20px;font-size:13.5px;text-align:center;font-weight:700}
.frx .fr-bal{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-radius:12px;background:rgba(255,210,58,.14);border:1px solid rgba(255,210,58,.4);margin:6px 0;font-size:13.5px}
.frx .fr-top{font-size:13px;margin:6px 0}.frx .fr-top div{display:flex;justify-content:space-between;padding:3px 2px;border-bottom:1px solid rgba(127,127,127,.15)}.frx .fr-top .me{font-weight:800;color:#e0a800}
.frx .fr-lots{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.frx .fr-lot{border-radius:14px;padding:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);font-size:12px;display:flex;flex-direction:column;gap:4px}
.frx .fr-lot b{font-size:13px}.frx .fr-lot.dark{grid-column:1/-1;background:linear-gradient(135deg,#1a0a2a,#3a1a5a);color:#fff;border-color:#a06bff}.frx .fr-lot.sold{opacity:.55}.frx .fr-lot.mine{opacity:1;border-color:#2ecc71;background:rgba(46,204,113,.18)}.frx .fr-top .me{color:#ffd23a!important}.frx .fr-bal{color:#fff3c4!important}
.frx .fr-lot ul{margin:0;padding-left:14px}.frx .fr-lot li{margin:2px 0}.frx .fr-lot button{margin-top:auto;padding:7px;border-radius:10px;font-weight:800}
.frx .fr-rules{font-size:12.5px;line-height:1.45;opacity:.9}.frx .fr-rules li{margin:3px 0}`;
document.head.appendChild(css);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
const mmss=ms=>{ms=Math.max(0,ms);const s=Math.ceil(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const IMG=n=>"event-assets/frag/"+n+".jpg";
let sh=null,D=null,dAt=0,timer=null,poll=null,msg="",busy=false,lastImg="";
async function load(){try{const r=await act("fr_get",{});if(r&&r.phase){D=r;dAt=Date.now()}}catch(e){}draw()}
function rules(){return '<ul class="fr-rules"><li>🖼 <b>18:00–20:00</b> — «Угадай героя»: 24 раунда по 5 минут. Каждые 15 секунд картинка отдаляется, а награда падает: <b>10 → 7 → 5 → 3</b> Осколка.</li><li>🥇 Первые трое в раунде — ещё <b>+3 / +2 / +1</b>. ⚠️ Раунды-ловушки — <b>×2</b>. 🔥 5 верных подряд — <b>×1.5</b>. На раунд — 5 попыток.</li><li>🏷 <b>20:30–22:30</b> — «Аукцион вслепую»: 30 лотов и «Тёмный лот». Видно 2–3 туманных факта, они открываются постепенно. <b>Кто первым купил — тот забрал</b>, до 3 лотов в руки.</li><li>🏆 Топ-3 угадайки — <b>50 / 30 / 20 ⭐</b>, первому — титул «🔎 Зоркий глаз». Осколки нельзя передать, после ивента они сгорают.</li></ul>'}
function top(){if(!D||!D.top||!D.top.length)return "";return '<div class="fr-top"><b>🏆 Топ угадайки</b>'+D.top.map((x,i)=>'<div class="'+(x.me?"me":"")+'"><span>'+(i+1)+'. '+esc(x.name)+'</span><span>'+x.pts+' 💠</span></div>').join("")+'</div>'}
function draw(){if(!sh)return;const box=sh.querySelector(".frx");if(!box)return;const t=D?(D.now+(Date.now()-dAt)):Date.now();
  let h='<h3>🔎 Тёмный лот</h3><p class="fr-s">Идея игрока <b>'+esc(D&&D.author||"Fantom")+'</b> ✍️ — спасибо! А «проявка», ловушки, серии и «Тёмный лот» — от нас.</p>';
  if(!D){box.innerHTML=h+'<p>Загружаю…</p><button type="button" class="ghost" id="fr-x" style="width:100%">Закрыть</button>';bind();return}
  const bal='<div class="fr-bal"><span>💠 Осколки: <b>'+D.bal+'</b></span><span>заработано '+D.earned+(D.nl?' · лотов '+D.nl+'/'+D.lim:'')+'</span></div>';
  if(D.phase==="soon"){h+='<div class="fr-bal" style="justify-content:center">⏳ Старт «Угадай героя» через <b>&nbsp;'+mmss(D.from-t)+'</b>&nbsp;('+hm(D.from)+' по Минску)</div>'+rules()}
  else if(D.phase==="guess"||D.phase==="reveal"){const g=D.phase==="guess";
    h+='<div style="display:flex;justify-content:space-between;font-size:13px"><b>Раунд '+(D.r+1)+' / '+D.n+'</b><span>'+(g?'⏱ '+mmss(D.end-t):'Следующий через '+mmss(D.end-t))+'</span></div>';
    h+='<div class="fr-img"><img src="'+IMG(D.img)+'" alt="">'+(D.trap?'<span class="fr-trap">⚠️ Ловушка ×2</span>':'')+'</div>';
    if(g){h+='<div class="fr-dots">'+[0,1,2,3].map(i=>'<i class="'+(i<=D.stage?"on":"")+'"></i>').join("")+'</div><p class="fr-s" style="text-align:center">Сейчас за ответ: <b>'+D.worth+' 💠</b>'+(D.next?' · через '+mmss(D.next-t)+' картинка отдалится':'')+'</p>';
      if(D.mine.ok)h+='<div class="fr-msg" style="color:#2ecc71">✅ Угадал! +'+D.mine.pts+' 💠 — жди следующий раунд</div>';
      else if(D.mine.tries>=5)h+='<div class="fr-msg" style="color:#ff5a5a">Попытки в этом раунде закончились</div>';
      else h+='<div class="fr-row"><input id="fr-a" maxlength="60" placeholder="Кто это? Например: Самурай" autocomplete="off"><button type="button" class="craftbtn" id="fr-go">Ответить</button></div><div class="fr-msg">'+esc(msg)+'</div><p class="fr-s" style="text-align:center">Попыток осталось: '+(5-D.mine.tries)+'</p>'}
    else h+='<div class="fr-msg">Это был: <b>'+esc(D.answer)+'</b>'+(D.mine.ok?' · ты угадал (+'+D.mine.pts+' 💠)':'')+'</div>';
    h+=bal+top()}
  else if(D.phase==="break"){h+=bal+'<div class="fr-bal" style="justify-content:center">🏷 «Аукцион вслепую» через <b>&nbsp;'+mmss(D.auc-t)+'</b>&nbsp;('+hm(D.auc)+')</div>'+top()+rules()}
  else{const live=D.phase==="auc";h+=bal+'<p class="fr-s">'+(live?'🏷 Аукцион до '+hm(D.aucEnd)+' по Минску. Кто первым купил — тот забрал. Факты открываются в '+hm(D.auc+40*6e4)+' и '+hm(D.auc+80*6e4)+'.':'🏁 Аукцион завершён.')+'</p><div class="fr-lots">';
    for(const L of (D.lots||[]).slice().sort((a,b)=>a.dark-b.dark)){h+='<div class="fr-lot'+(L.dark?" dark":"")+(L.sold?" sold":"")+(L.mine?" mine":"")+'"><b>'+(L.dark?'🌑 Тёмный лот':'Лот №'+(L.id+1))+' · '+L.price+' 💠</b><ul>'+L.facts.map(f=>'<li>'+esc(f)+'</li>').join("")+'</ul>'+
      (L.mine?'<div>✅ Твой: <b>'+esc(L.got)+'</b></div>':L.sold?'<div>Забрал: <b>'+esc(L.sold)+'</b></div>':live?'<button type="button" class="craftbtn" data-buy="'+L.id+'"'+(D.bal<L.price||D.nl>=D.lim?' disabled':'')+'>Купить</button>':'<div>Не продан</div>')+'</div>'}
    h+='</div><div class="fr-msg">'+esc(msg)+'</div>'+top()}
  h+='<button type="button" class="ghost" id="fr-x" style="width:100%;margin-top:8px">Закрыть</button>';
  const inp=box.querySelector("#fr-a"),keep=inp?inp.value:"",foc=inp&&document.activeElement===inp;box.innerHTML=h;const ni=box.querySelector("#fr-a");if(ni){ni.value=keep;if(foc)ni.focus()}bind()}
function bind(){const b=sh.querySelector(".frx");const x=b.querySelector("#fr-x");if(x)x.onclick=close;
  const go=b.querySelector("#fr-go"),inp=b.querySelector("#fr-a");const send=async()=>{if(busy||!inp)return;const a=inp.value.trim();if(!a)return;busy=true;try{const r=await act("fr_ans",{a});if(r.ok){msg="✅ Это "+r.name+"! +"+r.pts+" 💠"+(r.place<=3?" ("+r.place+"-й!)":"")+(r.streak>=5?" 🔥 серия "+r.streak:"");inp.value=""}else msg="❌ Не угадал. Осталось попыток: "+r.left}catch(e){msg=(e&&e.message)||"Нет связи, попробуй ещё раз"}busy=false;await load()};
  if(go)go.onclick=send;if(inp)inp.onkeydown=e=>{if(e.key==="Enter")send()};
  b.querySelectorAll("[data-buy]").forEach(el=>el.onclick=async()=>{if(busy)return;busy=true;el.disabled=true;try{const r=await act("fr_buy",{id:+el.dataset.buy});msg="🎉 Твой лот: «"+r.name+"» · "+r.fin+" — уже в коллекции!";try{if(typeof sync==="function")sync()}catch(_){}}catch(e){msg=(e&&e.message)||"Нет связи"}busy=false;await load()})}
function close(){if(sh)sh.remove();sh=null;clearInterval(timer);clearInterval(poll)}
function open(){close();msg="";sh=document.createElement("div");sh.className="sheet";sh.style.cssText="position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)";
  sh.innerHTML='<div class="box frx" style="width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:16px 14px 18px"></div>';document.body.appendChild(sh);sh.onclick=e=>{if(e.target===sh)close()};
  draw();load();timer=setInterval(()=>{if(!D)return;const t=D.now+(Date.now()-dAt);const need=(D.phase==="guess"&&((D.next&&t>=D.next)||t>=D.end))||(D.phase==="reveal"&&t>=D.end)||(D.phase==="soon"&&t>=D.from)||(D.phase==="break"&&t>=D.auc);if(need)load();else if(!(document.activeElement&&document.activeElement.id==="fr-a"))draw()},1000);
  poll=setInterval(()=>{if(D&&(D.phase==="auc"||D.phase==="guess"))load()},8000)}
window.fragOpen=open;
/* пункт в меню ☰ Ещё — только в день ивента */
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="fr")return mg.apply(this,arguments);try{if(typeof menuClose==="function")menuClose()}catch(e){}open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const now=Date.now();if(now>FROM-20*36e5&&now<END+2*36e5){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=fr]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="fr";b.style.background="linear-gradient(135deg,#5a2a9a,#12061e)";b.innerHTML='<i>🔎</i><span><b>Тёмный лот</b><small>Угадай героя 18:00 · Аукцион 20:30</small></span><em>›</em>';box.prepend(b)}}}catch(e){}return x}}
try{const q=new URLSearchParams(location.search).get("startapp")||(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initDataUnsafe&&Telegram.WebApp.initDataUnsafe.start_param)||"";if(q==="fr"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||document.getElementById("boot"))return;clearInterval(tm);open()},500)}}catch(e){}
})();
