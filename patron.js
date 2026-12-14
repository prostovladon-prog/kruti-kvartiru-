/* 🏛 13.12.2026: Путь Покровителя (50 уровней, 1 ⭐ = 1 очко), ежедневный VIP-сундук и 7 новых сундуков во вкладке «Сундуки». */
(function(){
  if(typeof renderGold!=="function")return;
  Object.assign(CHEST_COL,{imperial:["#fff2b0","#5a2a00","#ffd23a"],era:["#ffe7c2","#5a3410","#ffb35a"],gemc:["#d9fff4","#0a4a3a","#45f0c0"],
    starg:["#e6e0ff","#1a1050","#a58cff"],dgpath:["#ffd9c2","#5a1a0a","#ff7a3a"],duo:["#ffd6ec","#5a0a3a","#ff5aa8"],marshal:["#f2f2f2","#2a2f3a","#c8d0e0"]});
  const NEW=["imperial","era","gemc","starg","dgpath","duo","marshal"],TAG={imperial:"👑 НОВЫЙ",era:"🏛 ТОЛЬКО ЭТА НЕДЕЛЯ",gemc:"💎 НОВЫЙ",starg:"🌙 НОВЫЙ",dgpath:"🐉 НОВЫЙ",duo:"🎁 ДРУГУ",marshal:"🏰 НОВЫЙ"};
  const lvNeed=L=>PASS_NEED[L-1],esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
  let open=false;
  function rwTxt(L){const R=passRw(L),a=["🎴 "+R.sp,"🪙 "+fmtN(R.cash)];if(R.dsp)a.push("🌙 "+R.dsp);if(R.title)a.push("🏷 «"+TITLES[R.title].n+"»");
    if(R.card!=null)a.push(L===100?"👑 «Покровитель Эпох» 1/1":"🖨 «"+HEROES[R.card][0]+"» · Ошибка печати 1/1");return a.join(" · ")}
  function patronHTML(){const P=S.patron;if(!P)return "";const lv=P.lv,got=new Set(P.got||[]),nx=Math.min(PASS_N,lv+1),prev=lv?lvNeed(lv):0,need=lvNeed(nx),
      pc=lv>=PASS_N?100:Math.max(0,Math.min(100,(P.pts-prev)/(need-prev)*100)),ready=[];for(let L=1;L<=lv;L++)if(!got.has(L))ready.push(L);
    let v='<div class="patbox"><div class="pat-h">🏛 ПУТЬ ПОКРОВИТЕЛЯ <span>ур. <b>'+lv+'</b> / '+PASS_N+'</span></div>'+
      '<div class="pat-s">1 ⭐ = 1 очко пути. Считаются звёзды, которые ты задонатил, и звёзды, выигранные в конкурсах и в игре. <b>Звёзды с промокодов не считаются.</b> Уровни и награды — навсегда.</div>'+
      '<div class="pat-bar"><i style="width:'+pc.toFixed(1)+'%"></i><em>'+(lv>=PASS_N?"Путь пройден 👑":fmtN(P.pts)+" / "+fmtN(need)+" до ур. "+nx)+'</em></div>'+
      (lv<PASS_N?'<div class="pat-nx">Следующая награда: '+rwTxt(nx)+'</div>':"")+
      (ready.length?'<button type="button" class="buy" data-patall="1">🎁 Забрать награды ('+ready.length+')</button>':"")+
      '<button type="button" class="linkbtn" data-patopen="1">'+(open?"Свернуть уровни ▲":"Все 50 уровней ▼")+'</button>';
    if(open){v+='<div class="pat-list">';for(let L=1;L<=PASS_N;L++){const big=L%5===0;
        v+='<div class="pat-l'+(L<=lv?" on":"")+(big?" big":"")+'"><b>'+L+'</b><span>'+rwTxt(L)+'<small>'+fmtN(lvNeed(L))+' ⭐</small></span>'+(got.has(L)?"<i>✓</i>":L<=lv?'<button type="button" class="craftbtn" data-patl="'+L+'">Забрать</button>':"")+'</div>'}
      v+='</div>'}
    return v+'</div>'}
  function vipHTML(){if(!isVip())return "";const V=VIP_T[vipTier(S)],C=V.chest,done=S.vipD===today(NOW()+3*36e5);
    return '<div class="patvip"><b>'+V.ic+' VIP-сундук дня</b><span>'+C.sp+' 🎴 + '+fmtN(C.cash)+' 🪙'+(C.dsp?' + '+C.dsp+' 🌙':'')+'</span><button type="button" class="buy" data-vipd="1"'+(done?" disabled":"")+'>'+(done?"Забран · завтра новый":"Забрать")+'</button></div>'}
  function newHTML(){const L=NEW.filter(k=>SHOP[k]&&!SHOP[k].off);if(!L.length)return "";
    return '<div class="epbox"><div class="ep-h">✨ НОВЫЕ СУНДУКИ</div><div class="ep-s">Много прокруток + гарантированная ценная находка · эпоха недели: <b>'+ERA_WEEK(NOW())+'</b></div>'+
      L.map(k=>k==="duo"?goldOfferHTML(k,TAG[k]).replace(/data-buy="duo"/,'data-duo="1"'):goldOfferHTML(k,TAG[k])).join("")+'</div>'}
  function dreamHTML(){if(!S.dream||S.dream<=NOW()||!SHOP.dream)return "";
    return '<div class="epbox"><div class="ep-h">🎨 КАРТОЧКА МЕЧТЫ · ПРОМОКОД «МЕЧТА»</div><div class="ep-s">Твой собственный герой и твоя подпись на карте — одна в мире, навсегда. Админ напишет тебе и вместе придумаете героя. Осталось '+Math.max(1,Math.ceil((S.dream-NOW())/6e4))+' мин.</div><button type="button" class="gem-go" data-dream="1">🎨 Купить за 2 500 ⭐</button></div>'}
  function knHTML(){if(typeof KN_SETS==="undefined")return "";const L=Object.keys(KN_SETS).filter(knSetBuyable).sort((a,b)=>KN_SETS[a].r-KN_SETS[b].r);if(!L.length)return "";
    return '<div class="epbox"><div class="ep-h">⚔️ СЕТЫ РЫЦАРЯ</div><div class="ep-s">Все 6 частей сразу в арсенал · качество 88%. До 1 200 ⭐ включительно — золотая ковка, выше — «Ошибка ковки». Серия «Магазин» без ограничения тиража, отдельно от кузни.</div><div class="pat-kn">'+
      L.map(k=>{const S0=KN_SETS[k],Rr=KN_RAR[S0.r];return '<button type="button" class="pat-knb" data-knset="'+k+'" style="--c:'+Rr.c+'"><b>'+esc(S0.n)+'</b><small>'+Rr.k+'</small><small>'+(knShopForge(k)===3?'Золотая ковка':'Ошибка ковки')+'</small><em>⭐ '+fmtN(KN_SET_STARS[S0.r])+'</em></button>'}).join("")+'</div></div>'}
  const _rg=renderGold;renderGold=function(){_rg.apply(this,arguments);if(goldTab!=="chest"||!S)return;const B=$("gold-body");if(!B)return;
    if(newbieQuiet&&newbieQuiet())return;B.insertAdjacentHTML("afterbegin",dreamHTML()+patronHTML()+vipHTML()+newHTML()+knHTML())};
  async function claim(L){const r=await act("patron_claim",{L});if(!r)return null;return r}
  $("gold-body").addEventListener("click",async e=>{const t=e.target.closest("button");if(!t||t.disabled)return;
    if(t.dataset.patopen){open=!open;hap("light");renderGold();return}
    if(t.dataset.patl){t.disabled=true;const r=await claim(+t.dataset.patl);if(r){sfx.coin();hapN("success");toast("🏛 Награда уровня "+r.L+": +"+r.sp+" 🎴, +"+fmtN(r.cash)+" 🪙"+(r.card?" · карта в коллекции!":"")+(r.alt?" · карта уже занята — +100 🎴 и 1 000 000 🪙":""));renderAll()}renderGold();return}
    if(t.dataset.patall){t.disabled=true;const got=new Set(S.patron.got||[]);let sp=0,cash=0,n=0;for(let L=1;L<=S.patron.lv;L++)if(!got.has(L)){const r=await claim(L);if(!r)break;sp+=r.sp;cash+=r.cash;n++}
      if(n){sfx.fanfare();burst(3);hapN("success");toast("🏛 Забрано наград: "+n+" · +"+sp+" 🎴 · +"+fmtN(cash)+" 🪙");renderAll()}renderGold();return}
    if(t.dataset.vipd){t.disabled=true;const r=await act("vip_daily",{});if(r){sfx.coin();hapN("success");toast("🎁 VIP-сундук: +"+r.sp+" 🎴, +"+fmtN(r.cash)+" 🪙"+(r.dsp?", +"+r.dsp+" 🌙":""));renderAll()}renderGold();return}
    if(t.dataset.dream){hap("light");return buyItem({item:"dream"})}
    if(t.dataset.knset){hap("light");return buyItem({item:"knset",set:t.dataset.knset})}
    if(t.dataset.duo){hap("light");if(typeof presW!=="undefined")presW="duo";goldTab="flex";renderGold();setTimeout(()=>{const x=$("pres-n");if(x){x.scrollIntoView({block:"center"});x.focus()}},60);toast("🎁 Напиши ник друга — он получит сундук, а ты 30 🎴 и титул");return}});
})();
