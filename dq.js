/* 🎯 «Испытания дня» (07.12 — 15 заданий, 08.12 — 25): награда за каждое + Королевский сундук за все */
(function(){
let D=null,last=0,busy=false;
const esc=s=>typeof escH==="function"?escH(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE)return null;if(!force&&D&&Date.now()-last<45e3)return D;
  const _t=toast;toast=()=>{};let r=null;try{r=await act("dt7_get")}finally{toast=_t}if(r){D=r;last=Date.now()}return D}
const done=()=>D&&D.tasks?D.tasks.filter(t=>t.got).length:0;
const ready=()=>D&&D.tasks?D.tasks.filter(t=>!t.got&&t.n>=t.need).length+(D.milestones||[]).filter(m=>!m.got&&done()>=m.need).length+(!D.finGot&&done()>=D.fin?1:0):0;
function go(k){closeModal();try{
  if(k==="invite")return sendLink("Залетай в «Воины Эпох» — крути карточки воинов, собирай легенды и сражайся! По моей ссылке тебе бонус 🎁",linkFor("r_"+S.uid));if(k==="b3")return window.b3Open&&b3Open();if(k==="inv")return window.invOpen&&invOpen();if(k==="chat")return openChat();
  if(k==="knight"){const b=$("tab-dragon");if(b)b.click();return}
  return menuGo(k)}catch(e){}}
function view(){const d=D;if(!d||!d.tasks)return;const sh=$("msheet"),n=done();
  const rows=d.tasks.map(t=>{const pc=Math.round(100*t.n/t.need),ok=t.n>=t.need;
    return '<div class="dq-t'+(t.got?" got":ok?" ok":"")+'"><i>'+t.ic+'</i><span><b>'+esc(t.t)+'</b><small>'+(t.got?"✅ забрано":t.n+" / "+t.need)+' · '+esc(t.rw)+'</small>'+(t.got?'':'<u><s style="width:'+pc+'%"></s></u>')+'</span>'+
      (t.got?'':ok?'<button type="button" class="buy sm" data-dqc="'+t.k+'">Забрать</button>':(d.on&&t.go?'<button type="button" class="buy sm alt" data-dqg="'+t.go+'">Вперёд</button>':''))+'</div>'}).join("");
  const fin=d.finGot?'<div class="dq-fin got">👑 '+esc(d.finCh)+' забран — он в «Призах»!</div>':
    n>=d.fin?'<button type="button" class="craftbtn" data-dqc="fin">👑 Забрать '+esc(d.finCh)+'</button>':'<div class="dq-fin">👑 Все '+d.fin+' заданий → '+esc(d.finCh)+'<br><small>забрано '+n+' из '+d.fin+'</small><u><s style="width:'+Math.round(100*n/d.fin)+'%"></s></u></div>';
  const route=d.milestones?.length?'<div class="dq-fin"><b>🧭 Маршрут дня</b><br><small>Забрано наград за задания: '+n+'</small>'+d.milestones.map(m=>'<div style="margin-top:8px">'+(m.got?'✅ ':n>=m.need?'<button type="button" class="buy sm" data-dqc="'+m.k+'">Забрать</button> ':'🔒 ')+m.need+' заданий · +'+m.sp+' прокруток</div>').join('')+'</div>':'';
  sh.innerHTML='<div class="box dq-box"><h3>🎯 Испытания дня</h3><p class="cln">'+(d.on?"⏳ До полуночи: <b>"+left(d.end-Date.now())+"</b>":"Испытания закончились")+'</p>'+route+fin+rows+
    '<p class="cln">Прогресс обновляется сам. Бои и поединки считаются те же, что и в Зимней битве — без ставок и не чаще раза в 20 секунд.</p><button type="button" class="ghost" id="dq-x">Закрыть</button></div>';
  $("dq-x").onclick=closeModal;
  sh.querySelectorAll("[data-dqg]").forEach(b=>b.onclick=()=>go(b.dataset.dqg));
  sh.querySelectorAll("[data-dqc]").forEach(b=>b.onclick=async()=>{b.disabled=true;const k=b.dataset.dqc;const r=await act("dt7_claim",{k});if(!r){b.disabled=false;return}D=r;last=Date.now();
    try{sfx.coin();hapN("success");burst&&burst(k==="fin"?6:2)}catch(e){}toast(k==="fin"?"👑 Королевский сундук — в «Призах»!":"Награда получена!");try{renderAll()}catch(e){}view();bar()})}
async function dqOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;
  try{if(!await load(true))return}finally{busy=false}if(!D.tasks){toast("Испытания дня ещё не начались");return}$("modal").hidden=false;view()}
window.dqOpen=dqOpen;
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("dq-slide");
  if(!D||!D.tasks||!D.on){if(b)b.remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("dq-slide"))EVENT_BARS.unshift("dq-slide")}catch(e){}
  if(!b){b=document.createElement("button");b.type="button";b.id="dq-slide";b.className="lot-bar dq-bar";b.onclick=()=>dqOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const r=ready(),t='<i aria-hidden="true">🎯</i><span><b>Испытания дня</b><small>'+(r?"🎁 можно забрать: "+r:"выполнено "+done()+" из "+D.fin+" · все "+D.fin+" → Королевский сундук")+'</small></span><em aria-hidden="true">›</em>';
  if(b.innerHTML!==t)b.innerHTML=t}
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(D&&D.tasks&&D.on&&!D.finGot){const r=ready();
  L.unshift({k:"dq",ic:"🎯",t:"Испытания дня",s:r?"можно забрать: "+r:"сделано "+done()+" из "+D.fin,c:"#c4400a,#7a1a8a",hot:!!r,em:r?r:""})}}catch(e){}return L}}
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest('[data-nk="dq"]');if(el){e.preventDefault();e.stopPropagation();dqOpen()}},true);
let hunt=null,huntBusy=false;
const huntWindow=()=>Date.now()>=Date.UTC(2026,11,11,21)&&Date.now()<Date.UTC(2026,11,12,21);
function huntLabel(){
  const next=hunt.stages.find(stage=>!stage.open);
  const canClaim=hunt.prizes.some(prize=>!prize.got&&hunt.count>=prize.need);
  const status=canClaim?"Можно забрать награду":next?"Следующая в "+String(next.hour).padStart(2,"0")+":00":"Все печати открыты";
  return hunt.count+"/5 печатей · "+status;
}
function huntBar(){
  const spin=$("sec-spin");
  if(!spin)return;
  let button=$("seal-hunt-slide");
  if(!hunt?.on||Date.now()>=hunt.end){button?.remove();return}
  if(!button){
    if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("seal-hunt-slide"))EVENT_BARS.push("seal-hunt-slide");
    button=document.createElement("button");
    button.id="seal-hunt-slide";
    button.type="button";
    button.className="lot-bar dq-bar";
    button.onclick=openHunt;
    spin.insertBefore(button,spin.firstChild);
    if(typeof evCar==="function")evCar();
  }
  const content='<i aria-hidden="true">🔏</i><span><b>Охота за печатями</b><small>'+esc(huntLabel())+'</small></span><em aria-hidden="true">›</em>';
  if(button.innerHTML!==content)button.innerHTML=content;
}
async function huntRefresh(){
  if(!ONLINE||!huntWindow()||huntBusy){huntBar();return}
  huntBusy=true;
  try{
    const result=await act("seal_hunt_get");
    if(result)hunt=result;
    huntBar();
  }finally{huntBusy=false}
}
async function openHunt(){
  await huntRefresh();
  if(!hunt?.on||Date.now()>=hunt.end){toast("Охота закрыта");return}
  $("modal").hidden=false;
  renderHunt();
}
function renderHunt(){
  const sheet=$("msheet");
  const rows=hunt.stages.map(stage=>{
    const complete=stage.n>=stage.need;
    const status=complete?"✅ Печать получена":stage.open?esc(stage.task)+(stage.id==="riddle"?"":" · "+stage.n+"/"+stage.need):"🔒 Откроется в "+String(stage.hour).padStart(2,"0")+":00";
    const control=stage.open&&!complete&&stage.go?'<button type="button" class="mini2" data-hunt-go="'+stage.go+'">Перейти</button>':"";
    const riddle=stage.id==="riddle"&&stage.open&&!complete?'<form id="seal-hunt-answer" class="seal-hunt-answer"><input aria-label="Ответ на загадку" name="answer" maxlength="50" required placeholder="Твой ответ"><button type="submit" class="mini2">Проверить</button></form>':"";
    return '<div class="dq-t'+(complete?" got":"")+'"><i>'+stage.icon+'</i><span><b>'+esc(stage.title)+'</b><small>'+status+'</small>'+riddle+'</span>'+control+'</div>';
  }).join("");
  const prizes=hunt.prizes.map(prize=>{
    const button=!prize.got&&hunt.count>=prize.need?'<button type="button" class="mini2" data-hunt-claim="'+prize.need+'">Забрать</button>':"";
    return '<div class="dq-t"><span><b>'+prize.need+' печатей · '+esc(prize.text)+'</b>'+(prize.got?'<small>✅ Получено</small>':'')+'</span>'+button+'</div>';
  }).join("");
  sheet.innerHTML='<div id="seal-hunt-sheet" class="box dq-box"><h3>🔏 Охота за печатями</h3><p class="cln">'+esc(huntLabel())+' · до полуночи по Минску.</p><p class="cln">Действия с начала дня засчитываются автоматически, когда открывается печать.</p>'+rows+prizes+'<button type="button" class="ghost" id="seal-hunt-close">Назад</button></div>';
  const panel=$("seal-hunt-sheet");
  const submit=async(action,p,btn)=>{
    btn.disabled=true;
    try{
      const result=await act(action,p);
      if(!result)return;
      hunt=result;
      huntBar();
      if(action==="seal_hunt_claim"){renderAll();toast(p.need===4?"Малый сундук в «Призах»":p.need===5?"Рамка доступна в оформлении карт":"Начислено 10 прокруток")}
      if($("seal-hunt-sheet")===panel)renderHunt();
    }finally{btn.disabled=false}
  };
  $("seal-hunt-close").onclick=closeModal;
  sheet.querySelectorAll("[data-hunt-go]").forEach(button=>button.onclick=()=>go(button.dataset.huntGo));
  sheet.querySelectorAll("[data-hunt-claim]").forEach(button=>button.onclick=()=>submit("seal_hunt_claim",{need:Number(button.dataset.huntClaim)},button));
  const form=$("seal-hunt-answer");
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    submit("seal_hunt_answer",{answer:form.elements.answer.value},form.querySelector("button"));
  };
}
if(typeof nowItems==="function"){
  const previous=nowItems;
  nowItems=function(){
    const items=previous.apply(this,arguments);
    if(hunt?.on&&Date.now()<hunt.end)items.unshift({k:"seal-hunt",ic:"🔏",t:"Охота за печатями",s:huntLabel(),c:"#493172,#b67727"});
    return items;
  };
}
document.addEventListener("click",e=>{
  if(e.target.closest?.('[data-nk="seal-hunt"]')){e.preventDefault();e.stopPropagation();openHunt()}
},true);
setInterval(async()=>{try{if(typeof S==="undefined"||!S||$("boot"))return;await load();bar();await huntRefresh()}catch(e){}},30000);
setTimeout(async()=>{try{await load();bar();await huntRefresh()}catch(e){}},5000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="dq"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);dqOpen()},500)}}
})();
