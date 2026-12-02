/* 🤝 «День союзников» 02.12: Сбор войска (друзья) + Казна эпох (общие подарки) */
(function(){
const AL_SHOW=[Date.UTC(2026,11,2,3,0),Date.UTC(2026,11,3,21,0)],AL_END=Date.UTC(2026,11,2,20,59);
const alVisible=()=>Date.now()>=AL_SHOW[0]&&Date.now()<AL_SHOW[1];
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h+" ч "+String(m).padStart(2,"0")+" мин"};
let busy=false;
async function allyOpen(a="ally_get",p={}){
  if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;let R;try{R=await act(a,p,20000)}finally{busy=false}if(!R)return;
  if(R.got)toast("🎁 +"+R.got.sp+" прокруток и +"+R.got.st+" ⭐"+(R.got.cs?" · "+R.got.cs+" крутки в Реф-кейсе":"")+"!");
  const now=Date.now(),live=now>=R.start&&now<R.end,soon=now<R.start,m=$("modal"),sh=$("msheet");m.hidden=false;
  const top=R.steps[R.steps.length-1].n,cur=[...R.steps].reverse().find(x=>R.tot>=x.n),nx=R.steps.find(x=>R.tot<x.n);
  let h='<div class="box nickbox tkbox allybox"><small class="tk-k">'+(soon?"⏳ СТАРТ СЕГОДНЯ В 08:00 ПО МИНСКУ":live?"⏰ ДО КОНЦА "+left(R.end-now):"🏁 ДЕНЬ СОЮЗНИКОВ ЗАВЕРШЁН")+'</small><h3>🤝 День союзников</h3>';
  /* Сбор войска */
  h+='<div class="al-sec"><div class="al-h">👥 СБОР ВОЙСКА</div><div class="al-s">Друг засчитывается, когда откроет '+R.op+' карт. Чем выше общая ступень — тем больше звёзд топ-3 пригласившим.</div>';
  h+='<div class="al-big"><b>'+R.tot+'</b><small>новых воинов'+(nx?' · до ступени '+nx.n+': '+(nx.n-R.tot):' · все ступени взяты!')+'</small></div>';
  h+='<div class="al-bar"><i style="width:'+Math.min(100,R.tot/top*100)+'%"></i>'+R.steps.map(x=>'<em style="left:'+(x.n/top*100)+'%" class="'+(R.tot>=x.n?"on":"")+'">'+x.n+'</em>').join("")+'</div>';
  h+='<table class="al-tab"><tr><th>Ступень</th><th>🥇</th><th>🥈</th><th>🥉</th></tr>'+R.steps.map(x=>'<tr class="'+(cur&&cur.n===x.n?"on":"")+'"><td>'+x.n+' 👥</td>'+x.pr.map(v=>'<td>'+v+' ⭐</td>').join("")+'</tr>').join("")+'</table>';
  h+='<div class="al-top">'+(R.top.length?R.top.map((t,i)=>'<div class="'+(t.me?"me":"")+'"><span>'+(["🥇","🥈","🥉"][i]||(i+1)+".")+'</span><b>'+esc(t.name)+'</b><em>'+t.n+' 👥</em></div>').join(""):'<p>Пока никого — стань первым!</p>')+'</div>';
  h+='<div class="al-my">Ты привёл: <b>'+R.my.ok+'</b>'+(R.my.pend?' · ещё '+R.my.pend+' открывают первые карты':'')+'</div>';
  if(live)h+='<button type="button" class="craftbtn" id="al-inv">📨 Позвать друга</button>';
  h+='</div>';
  /* Казна эпох */
  const kmax=R.kz[R.kz.length-1].n;
  h+='<div class="al-sec al-kz"><div class="al-h">💰 КАЗНА ЭПОХ</div><div class="al-s">Все покупки за ⭐ сегодня идут в общую казну. Набрали ступень — подарок открывается <b>каждому</b> игроку.</div>';
  h+='<div class="al-big"><b>'+fmtN(R.sum)+' ⭐</b><small>в казне</small></div><div class="al-bar al-gold"><i style="width:'+Math.min(100,R.sum/kmax*100)+'%"></i>'+R.kz.map(x=>'<em style="left:'+(x.n/kmax*100)+'%" class="'+(R.sum>=x.n?"on":"")+'">'+fmtN(x.n)+'</em>').join("")+'</div>';
  h+=R.kz.map((x,k)=>{const open=R.sum>=x.n,got=R.got[k];return '<div class="al-gift '+(open?"open":"")+'"><i>'+(got?"✅":open?"🎁":"🔒")+'</i><div><b>'+fmtN(x.n)+' ⭐ в казне</b><small>'+x.sp+' прокруток + '+x.st+' ⭐'+(x.cs?' + '+x.cs+' крутки в Реф-кейсе':'')+'</small></div>'+
    (got?'<span class="al-ok">забрано</span>':open&&now<R.claimUntil?'<button type="button" class="al-get" data-k="'+k+'">Забрать</button>':'<span class="al-wait">'+(open?"":"ещё "+fmtN(x.n-R.sum)+" ⭐")+'</span>')+'</div>'}).join("");
  if(live)h+='<button type="button" class="craftbtn al-shop" id="al-shop">⭐ Пополнить казну — магазин</button>';
  h+='<div class="al-note">Подарки казны можно забрать до 03.12, 23:59 по Минску.</div></div>';
  h+='<button type="button" class="ghost" id="al-x">Закрыть</button></div>';
  sh.innerHTML=h;
  $("al-x").onclick=closeModal;
  const inv=$("al-inv");if(inv)inv.onclick=()=>{const url="https://t.me/VoinyEpohBot?startapp=r_"+R.uid;if(typeof sendLink==="function")sendLink("⚔️ Залетай в «Воинов Эпох» — собираем войско! Открой 10 карт, и ты в деле 🤝",url)};
  const shp=$("al-shop");if(shp)shp.onclick=()=>{closeModal();if(typeof openGold==="function")openGold("chest")};
  sh.querySelectorAll(".al-get").forEach(b=>b.onclick=()=>allyOpen("ally_claim",{k:+b.dataset.k}));
}
window.allyOpen=allyOpen;window.allyVisible=alVisible;
function allyBar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  if(!alVisible()){$("ally-slide")&&$("ally-slide").remove();return}
  if($("ally-slide"))return;const b=document.createElement("button");b.type="button";b.id="ally-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">🤝</i><span><b>День союзников</b><small>'+(Date.now()<AL_END?'зови друзей · общая казна · подарки всем':'забери подарки казны до 23:59')+'</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>allyOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
setInterval(allyBar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="ally"&&alVisible()){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);allyOpen()},500)}}
})();
