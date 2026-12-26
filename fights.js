/* ⚔️ 27.12: «Все бои» — одна панель во вкладке «Бой»: дуэль, рейтинг, Лига, Арена драконов, Битва Трёх, рыцарь.
   Заменяет две отдельные плашки сверху (Битва Трёх и Арена драконов). Только входы: правила и награды боёв не меняются. */
(function(){
const el=id=>document.getElementById(id),art=h=>{try{return portrait(h,null,true)}catch(e){return ""}},pl=(n,a,b,c)=>{const x=n%100,y=n%10;return n+" "+(x>10&&x<20?c:y===1?a:y>1&&y<5?b:c)};
const css=`#fg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:0 0 14px}
#sec-duel.fgon>#b3-entry,#sec-duel.fgon>#ar-ent{display:none!important}
#fg .fgt{position:relative;display:block;height:122px;min-width:0;padding:0;overflow:hidden;isolation:isolate;border:3px solid var(--ink);border-radius:18px;box-shadow:3px 4px 0 var(--ink);cursor:pointer;background:radial-gradient(circle at 50% 34%,var(--a),var(--b) 78%);color:#fff;-webkit-tap-highlight-color:transparent}
#fg .fgt:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(rgba(255,255,255,.2) 1.4px,transparent 1.7px) 0 0/9px 9px;-webkit-mask:linear-gradient(#000,transparent 75%);mask:linear-gradient(#000,transparent 75%)}
#fg .fgt:active{transform:translate(2px,3px);box-shadow:1px 1px 0 var(--ink)}#fg .fgt:focus-visible{outline:3px solid var(--yellow);outline-offset:2px}
#fg .fga{position:absolute;inset:0 0 38px;display:flex;justify-content:center;align-items:flex-end;pointer-events:none}#fg .fga img.one{max-width:96%;height:96%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 3px 0 rgba(13,16,48,.55))}#fg .fga img.full{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
#fg .fga i{position:relative;flex:1 1 0;min-width:0;height:100%;overflow:hidden}#fg .fga i+i{border-left:3px solid var(--ink)}#fg .fga i>*{width:100%!important;height:100%!important;display:block;object-fit:cover}#fg .fga i.r{transform:scaleX(-1)}
#fg .fgl{position:absolute;left:0;right:0;bottom:0;height:40px;padding:0 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--ink);border-top:3px solid var(--ink)}
#fg .fgl b{font:900 13px/1.1 var(--body);white-space:nowrap}#fg .fgl small{margin-top:2px;font:700 11px/1.1 var(--body);color:#ffe27a;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
@media(max-width:374px){#fg{gap:7px}#fg .fgl b{font-size:12px}#fg .fgl small{font-size:10.5px}}`;
const jump=id=>{const e=el(id);if(e)scrollTo({top:e.getBoundingClientRect().top+scrollY-12,behavior:typeof reduce!=="undefined"&&reduce?"auto":"smooth"})};
const T=[
 {k:"duel",n:"Дуэль",a:"#ff8a4a",b:"#8a1f2a",h:()=>'<i>'+art(11)+'</i><i class="r">'+art(10)+'</i>',s:()=>"три раунда",go(){btView="duel";renderBattle();jump("bt-seg")}},
 {k:"rk",n:"Рейтинг",a:"#ffd34a",b:"#a8501a",h:()=>'<i>'+art(30)+'</i>',s:()=>"живой соперник",on:()=>el("rk-box")&&!el("rk-box").hidden,go(){jump("rk-box")}},
 {k:"lg",n:"Лига",a:"#8f7aff",b:"#2a1a6a",h:()=>'<i>'+art(14)+'</i><i>'+art(19)+'</i><i>'+art(20)+'</i>',s:()=>"отряд из 3 карт",on:()=>!!window.lgOpen,go(){lgOpen()}},
 {k:"dga",n:"Арена драконов",sn:"Драконы",a:"#ffb04a",b:"#7a1f3a",h:()=>'<img class="one" src="assets/fight/dragon.webp" alt="">',on:()=>!!window.arOpen,go(){arOpen()},
  s(){try{const d=today(NOW()),n=S.dgA&&S.dgA.d===d?S.dgA.n:0,l=Math.max(0,dgaLim(NOW(),S.vipUntil>NOW())-n);return l?"ещё "+pl(l,"бой","боя","боёв"):"завтра снова"}catch(e){return "бои по ходам"}}},
 {k:"b3",n:"Битва Трёх",a:"#6a8aff",b:"#3a1a7a",h:()=>'<img class="full" src="assets/fight/b3.webp" alt="">',s:()=>"бой за Корону",on:()=>!!window.b3Open,go(){b3Open()}},
 {k:"kn",n:"Рыцарь",a:"#7ad0ff",b:"#1f3a8a",h:()=>'<img class="one" src="assets/fight/knight.webp" alt="">',s:()=>"поединки",on:()=>!!window.knOpen,go(){knOpen("duel")}}];
function draw(){const D=el("sec-duel"),R=el("rk-box");if(!D||!R||typeof S==="undefined"||!S||typeof ONLINE==="undefined"||!ONLINE)return;
 let g=el("fg");if(!g){if(!el("fg-css")){const s=document.createElement("style");s.id="fg-css";s.textContent=css;document.head.appendChild(s)}
  g=document.createElement("div");g.id="fg";g.setAttribute("role","group");g.setAttribute("aria-label","Все бои");
  g.innerHTML=T.map(t=>'<button type="button" class="fgt" data-f="'+t.k+'" aria-label="'+t.n+'" style="--a:'+t.a+';--b:'+t.b+'"><span class="fga" aria-hidden="true">'+t.h()+'</span><span class="fgl"><b>'+(t.sn||t.n)+'</b><small></small></span></button>').join("");
  g.querySelectorAll(".fga svg").forEach(x=>x.setAttribute("preserveAspectRatio","xMidYMid slice"));
  g.onclick=e=>{const b=e.target.closest("[data-f]");if(!b)return;try{hap("light")}catch(e){}T.find(t=>t.k===b.dataset.f).go()};D.insertBefore(g,R);D.classList.add("fgon")}
 T.forEach(t=>{const b=g.querySelector('[data-f="'+t.k+'"]'),s=b.querySelector("small"),x=t.s();b.style.display=t.on&&!t.on()?"none":"";if(s.textContent!==x)s.textContent=x})}
{const s=setTab;setTab=function(){const r=s.apply(this,arguments);try{draw()}catch(e){console.error("fights",e)}return r}}
setInterval(()=>{const D=el("sec-duel");if(D&&!D.hidden)try{draw()}catch(e){}},3000);
})();
