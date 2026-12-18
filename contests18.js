/* 🏅 18.12: «Конкурсы дня» — «Многоборье» и «Золотая жила». Окно со своими очками и топ-10, кнопка в «Ещё». */
(function(){
const C18={from:Date.UTC(2026,11,17,21),to:Date.UTC(2026,11,20,3)};   // видно 18.12 по Минску и ещё утро 19.12 — посмотреть итоги
const on=()=>{const n=typeof NOW==="function"?NOW():Date.now();return n>=C18.from&&n<C18.to&&typeof ONLINE!=="undefined"&&ONLINE};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const tm=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
const medal=i=>["🥇","🥈","🥉"][i]||(i+1)+".";
function stamp(c){const n=typeof NOW==="function"?NOW():Date.now();return n<c.from?"старт через "+tm(c.from-n):n<c.end?"до финиша "+tm(c.end-n):"завершён — призы выданы"}
function draw(r){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  const mb=r.mb,df=r.df,mbMy=mb.kinds.reduce((s,k)=>s+k.my,0)+mb.bonus*mb.kinds.filter(k=>k.my>0).length;
  let h='<div class="box c18"><h3>🏅 Конкурсы дня</h3>';
  h+='<section class="c18-s"><b class="c18-h">🏅 «Многоборье» · '+mb.prizes.reduce((a,b)=>a+b,0)+' ⭐</b><small class="c18-t">'+hm(mb.from)+'–'+hm(mb.end)+' · '+stamp(mb)+'</small>';
  h+='<p class="c18-p">Очки за разное, у каждого вида потолок. За каждый вид, где есть хоть одно очко, ещё +'+mb.bonus+'.</p><div class="c18-k">'+mb.kinds.map(k=>'<div><span>'+esc(k.n)+' · '+k.p+'</span><b>'+k.my+' / '+k.cap+'</b></div>').join("")+'</div>';
  h+='<p class="c18-my">Твои очки: <b>'+mbMy+'</b></p>'+top(mb.top,x=>x.s+" очк.",mb.prizes)+'</section>';
  h+='<section class="c18-s"><b class="c18-h">⛏ «Золотая жила» · '+df.prizes.reduce((a,b)=>a+b,0)+' ⭐</b><small class="c18-t">'+hm(df.from)+'–'+hm(df.end)+' · '+stamp(df)+'</small>';
  h+='<p class="c18-p">Всё золото из забегов в Подземелье. Сегодня всем +'+df.extra+' попытки.</p><p class="c18-my">Ты добыл: <b>'+fm(df.my)+' 🪙</b></p>'+top(df.top,x=>fm(x.g)+" 🪙",df.prizes);
  h+='<button type="button" class="craftbtn" id="c18-dun">⛏ В Подземелье</button></section>';
  h+='<button type="button" class="ghost" id="c18-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("c18-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};
  document.getElementById("c18-dun").onclick=()=>{try{closeModal()}catch(e){}try{if(typeof window.openDungeon==="function")window.openDungeon();else if(typeof menuGo==="function")menuGo("dun")}catch(e){}}}
function top(L,f,pr){if(!L.length)return '<p class="c18-p">Пока никого — будь первым!</p>';
  return '<ol class="c18-top">'+L.map((x,i)=>'<li class="'+(x.me?"me":"")+'"><i>'+medal(i)+'</i><span>'+esc(x.name)+'</span><b>'+f(x)+'</b>'+(pr[i]?'<em>'+pr[i]+' ⭐</em>':'')+'</li>').join("")+'</ol>'}
async function open(){if(!on())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("d18_get");if(r)draw(r)}
window.c18Open=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="c18")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=c18]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="c18";b.style.background="linear-gradient(135deg,#1f8a5b,#0b4a7a)";b.innerHTML='<i>🏅</i><span><b>Конкурсы дня</b><small>«Многоборье» и «Золотая жила» · 2500 ⭐</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}}catch(e){}return x}}
})();
