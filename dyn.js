/* 👑 20.12: Династия — ступень аккаунта по оценке коллекции и альбому, прогресс до следующей, бонусы всех ступеней. Кнопка в «Ещё». */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>{n=Number(n||0);return n>=1e9?(n/1e9).toFixed(n>=1e10?0:1).replace(".",",")+" млрд":n>=1e6?(n/1e6).toFixed(n>=1e7?0:1).replace(".",",")+" млн":n.toLocaleString("ru")};
const online=()=>typeof ONLINE!=="undefined"&&ONLINE;
function draw(R){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;const T=R.tiers,cur=R.dyn,nx=T[cur];
  let h='<div class="box dyn"><h3>👑 Династия</h3><div class="dyn-cur">'+(cur?T[cur-1].ic+" "+esc(T[cur-1].n):"Пока без титула")+'</div>';
  h+='<p class="dyn-p">Оценка коллекции: <b>'+fm(R.worth)+' 🪙</b> · героев в альбоме: <b>'+R.album+'</b></p>';
  if(nx){const a=Math.min(100,R.worth*100/nx.worth),b=Math.min(100,R.album*100/nx.album);
    h+='<p class="dyn-p">До ступени <b>'+nx.ic+' '+esc(nx.n)+'</b>:</p><div class="dyn-bar"><i style="width:'+a+'%"></i><span>Оценка '+fm(R.worth)+' / '+fm(nx.worth)+'</span></div><div class="dyn-bar"><i style="width:'+b+'%"></i><span>Альбом '+R.album+' / '+nx.album+'</span></div>'}
  h+='<ul class="dyn-l">'+T.map((t,i)=>'<li class="'+(i<cur?"ok":"")+'">'+t.ic+' <b>'+esc(t.n)+'</b> — от '+fm(t.worth)+' и '+t.album+' героев<small>'+esc(t.b)+'</small></li>').join("")+'</ul>';
  h+='<p class="dyn-p"><small>Ступень пересчитывается раз в 10 минут. Если оценка упадёт ниже порога — ступень тоже опустится. Каждая ступень даёт герб и титул.</small></p><button type="button" class="ghost" id="dyn-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("dyn-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}}}
async function open(){if(!online())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("dyn_get");if(r)draw(r)}
window.dynOpen=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="dyn")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(online()&&box&&!box.querySelector("[data-go=dyn]")){const d=typeof S!=="undefined"&&S&&S.dyn|0,b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="dyn";b.style.background="linear-gradient(135deg,#7a5a10,#2a1e04)";b.innerHTML='<i>'+(d?DYN[d-1].ic:"👑")+'</i><span><b>Династия'+(d?": "+DYN[d-1].n:"")+'</b><small>Ступени за богатство коллекции · постоянные бонусы</small></span><em>›</em>';box.appendChild(b)}}catch(e){}return x}}
})();
