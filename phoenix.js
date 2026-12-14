/* 🔥 14.12.2026: питомец Феникс — бесплатно всем. Кормление монетами (3 раза в день), растёт от ударов по Мировому боссу и побед в Башне.
   Польза: урон по боссу +2% за уровень, сила на Арене +1% за уровень, с 5 ур. раз в день возрождает проигранный этаж Башни, на 30 ур. +1 удар по боссу. */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
const dayM=()=>new Date(Date.now()+3*36e5).toISOString().slice(0,10);
let busy=false;
/* рисунок феникса: растёт и разгорается со стадией */
function fxSVG(st,big){
  const P=[["#ffb347","#ff6a1a","#ffd36b"],["#ff9a3c","#ff3d1a","#ffe066"],["#ff7a2a","#e8170f","#fff07a"],["#ff5ad1","#ff2e1a","#fff3a0"]][st];
  const s=[.72,.84,.94,1][st],id="fx"+Math.random().toString(36).slice(2,7),ink='stroke="#1a0a12" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const flame=(d,c)=>`<path d="${d}" fill="${c}" ${ink}/>`;
  return `<svg viewBox="0 0 300 300" width="${big?260:64}" height="${big?260:64}" aria-hidden="true"><defs>
   <radialGradient id="${id}g"><stop offset="0" stop-color="${P[2]}" stop-opacity=".95"/><stop offset="1" stop-color="${P[1]}" stop-opacity="0"/></radialGradient>
   <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P[2]}"/><stop offset=".55" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient>
   <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P[2]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient></defs>
   <circle cx="150" cy="150" r="${110+st*12}" fill="url(#${id}g)"${st===3?' class="fx-pulse"':''}/>
   <g transform="translate(150 158) scale(${s}) translate(-150 -158)">
   ${flame("M150 200 Q120 250 95 285 Q140 262 150 236 Q160 262 205 285 Q180 250 150 200Z","url(#"+id+"w)")}
   ${st>=1?flame("M150 205 Q140 260 150 292 Q160 260 150 205Z",P[2]):""}
   ${flame("M118 150 Q60 120 22 60 Q58 74 70 70 Q50 40 52 18 Q86 52 96 62 Q96 36 108 22 Q122 70 136 118Z","url(#"+id+"w)")}
   ${flame("M182 150 Q240 120 278 60 Q242 74 230 70 Q250 40 248 18 Q214 52 204 62 Q204 36 192 22 Q178 70 164 118Z","url(#"+id+"w)")}
   <ellipse cx="150" cy="168" rx="44" ry="54" fill="url(#${id}b)" ${ink}/>
   <path d="M128 176 Q150 196 172 176" fill="none" stroke="${P[2]}" stroke-width="5" stroke-linecap="round"/>
   <circle cx="150" cy="104" r="36" fill="url(#${id}b)" ${ink}/>
   ${flame("M138 72 Q128 40 140 18 Q146 44 152 52 Q156 28 170 16 Q168 46 162 74Z",P[1])}
   <path d="M150 108 L172 116 L150 126 Z" fill="#ffd23f" ${ink}/>
   <ellipse cx="138" cy="100" rx="7" ry="${st>=2?6:8}" fill="#1a0a12"/><ellipse cx="164" cy="100" rx="7" ry="${st>=2?6:8}" fill="#1a0a12"/>
   <circle cx="140" cy="97" r="2.6" fill="#fff"/><circle cx="166" cy="97" r="2.6" fill="#fff"/>
   ${st>=2?'<path d="M128 88 L146 94 M176 88 L158 94" stroke="#1a0a12" stroke-width="5" stroke-linecap="round"/>':''}
   ${st===3?'<g fill="#fff6b0"><circle cx="60" cy="190" r="5"/><circle cx="246" cy="200" r="4"/><circle cx="90" cy="250" r="3"/><circle cx="220" cy="248" r="4"/></g>':''}
   </g></svg>`}
function stageOf(lv){return FX.stages[fxStage(lv)]}
function draw(){const m=$("modal"),sh=$("msheet");m.hidden=false;const F=S&&S.fx;
  let h='<div class="box fxbox"><small class="tk-k">🔥 ПИТОМЕЦ · ФЕНИКС</small>';
  if(!F){h+='<div class="fx-egg">'+fxSVG(0,1)+'</div><h3>Яйцо Феникса</h3><p class="fx-s">Бесплатно для всех. Феникс растёт вместе с тобой и помогает в боях:</p>'+perks(0)+'<button type="button" class="gem-go" id="fx-hatch">🥚 Вывести феникса</button>'}
  else{const st=fxStage(F.lv),need=fxNeed(F.lv),pc=F.lv>=FX.max?100:Math.min(100,(F.xp||0)/need*100),fn=F.fd===dayM()?F.fn|0:0,left=FX.feeds-fn,cost=fxFeedCost(F.lv);
    h+='<div class="fx-pet st'+st+'">'+fxSVG(st,1)+'</div><h3>'+esc(F.name||stageOf(F.lv)[1])+' <span>ур. '+F.lv+' / '+FX.max+'</span></h3>'+
      '<small class="fx-s">'+stageOf(F.lv)[1]+(st<3?' · следующая стадия на '+FX.stages[st+1][0]+' ур.':' · высшая стадия')+'</small>'+
      '<div class="fx-bar"><i style="width:'+pc+'%"></i><span>'+(F.lv>=FX.max?'МАКС':nf(F.xp|0)+' / '+nf(need)+' опыта')+'</span></div>'+perks(F.lv)+
      '<button type="button" class="gem-go" id="fx-feed"'+(left<=0||F.lv>=FX.max?' disabled':'')+'>🔥 Покормить · '+nf(cost)+' 🪙 <small>осталось сегодня: '+Math.max(0,left)+' из '+FX.feeds+' · +'+FX.feedXp+' опыта</small></button>'+
      '<p class="fx-s">Ещё опыт: каждый удар по Мировому боссу +'+FX.bossXp+', каждая победа в Башне +'+FX.towerXp+'.</p>'+
      '<button type="button" class="mini2" id="fx-name">✏️ Дать имя</button>'}
  sh.innerHTML=h+'<button type="button" class="mini2" id="fx-x">Закрыть</button></div>';
  $("fx-x").onclick=()=>{m.hidden=true};
  const H=$("fx-hatch");if(H)H.onclick=async()=>{if(busy)return;busy=true;const r=await act("fx_hatch",{});busy=false;if(r){try{sfx.fanfare();burst(3)}catch(e){}toast("🔥 Феникс вылупился!");draw()}};
  const Fd=$("fx-feed");if(Fd)Fd.onclick=async()=>{if(busy)return;busy=true;Fd.disabled=true;const r=await act("fx_feed",{});busy=false;if(r){try{hapN("success");sfx.coin()}catch(e){}toast(r.up?"🔥 Феникс вырос до "+r.fx.lv+" уровня!":"🔥 Феникс доволен: +"+FX.feedXp+" опыта");try{renderAll()}catch(e){}}draw()};
  const N=$("fx-name");if(N)N.onclick=async()=>{const n=prompt("Как зовут твоего феникса? (2–16 символов)",F&&F.name||"");if(!n)return;const r=await act("fx_name",{name:n});if(r)draw()};
}
function perks(lv){const on=x=>lv>=x?' class="on"':'';
  return '<ul class="fx-p"><li'+on(1)+'>🌋 Урон по Мировому боссу <b>+'+(2*Math.max(1,lv))+'%</b> <small>(+2% за уровень, до +60%)</small></li>'+
   '<li'+on(1)+'>🏟 Сила отряда на Арене <b>+'+Math.max(1,lv)+'%</b> <small>(+1% за уровень, до +30%)</small></li>'+
   '<li'+on(FX.reb)+'>🏰 Возрождение: раз в день проигранный этаж Башни можно пройти ещё раз <small>(с '+FX.reb+' ур.)</small></li>'+
   '<li'+on(FX.max)+'>💥 +1 удар по Мировому боссу каждый день <small>(на '+FX.max+' ур.)</small></li></ul>'}
window.fxOpen=draw;
})();
