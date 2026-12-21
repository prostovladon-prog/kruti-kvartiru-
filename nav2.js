/* Нижняя навигация: картинки-иконки вместо эмодзи (assets/nav/*.png).
   Обработчики вкладок не трогаем — только вид. Эмодзи <b> остаётся запасным
   вариантом: если картинка не загрузилась, она убирается и <b> снова видна. */
(function(){
  const V="1";
  const MAP={"tab-spin":"spin","tab-cards":"cards","tab-fight":"battle","tab-clan":"clan",
    "tab-dragon":"knight","tab-map":"map","tab-cas":"tavern","tab-more":"more"};
  const css=`
nav.tabs.nv2{z-index:45!important;background:linear-gradient(180deg,#141a3e,#0c1030)!important;border-top:2px solid #f5c542!important;
  box-shadow:0 -6px 18px rgba(0,0,0,.35);padding-bottom:env(safe-area-inset-bottom)}
nav.tabs.nv2 div{gap:2px!important;padding:4px 3px 3px}
nav.tabs.nv2 button{background:none!important;animation:none!important;color:#dfe4ff!important;
  font-size:10.5px!important;font-weight:800;letter-spacing:-.03em;padding:4px 0 5px!important;gap:2px!important;
  border:1.5px solid transparent!important;border-radius:12px!important;transition:background .15s,border-color .15s}
nav.tabs.nv2 button .nv-ic{width:32px;height:32px;object-fit:contain;display:block;pointer-events:none;
  filter:drop-shadow(0 2px 2px rgba(0,0,0,.45));transition:transform .15s}
nav.tabs.nv2 button.nv-has>b{display:none!important}
nav.tabs.nv2 button[aria-selected="true"]{background:radial-gradient(ellipse at 50% 40%,rgba(255,210,90,.28),rgba(120,60,90,.35) 70%)!important;
  border-color:#f5c542!important;color:#ffe08a!important;box-shadow:0 0 10px rgba(245,197,66,.35),inset 0 0 8px rgba(245,197,66,.2)}
nav.tabs.nv2 button[aria-selected="true"] .nv-ic{transform:scale(1.08)}
nav.tabs.nv2 button:focus-visible{outline:2px solid #fff;outline-offset:1px}
nav.tabs.nv2 #tab-more[aria-expanded="true"]{background:#2a2f6a!important}
nav.tabs.nv2 .tdot{top:3px!important;right:calc(50% - 19px)!important;width:11px!important;height:11px!important;border-radius:50%!important;
  background:radial-gradient(circle at 35% 35%,#ff7a90,#e0123f 70%)!important;border:2px solid #fff!important;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 8px rgba(255,46,99,.8)!important;box-sizing:border-box;z-index:2;animation:nv2pulse 2s ease-in-out infinite}
nav.tabs.nv2 .tbn{top:-2px!important;right:calc(50% - 27px)!important;left:auto!important;min-width:20px!important;height:20px!important;padding:0 5px!important;border-radius:10px!important;
  background:linear-gradient(180deg,#ff4d6d,#e0123f)!important;color:#fff!important;border:2px solid #fff!important;font:900 10.5px/16px system-ui,sans-serif!important;
  box-shadow:0 2px 5px rgba(0,0,0,.45)!important;box-sizing:border-box;z-index:2;text-align:center}
@keyframes nv2pulse{50%{box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 14px rgba(255,46,99,1)}}
@media (prefers-reduced-motion:reduce){nav.tabs.nv2 .tdot{animation:none}}
@media (max-width:370px){nav.tabs.nv2 button{font-size:9.8px!important}nav.tabs.nv2 button .nv-ic{width:29px;height:29px}}
`;
  const st=document.createElement("style");st.id="nav2-css";st.textContent=css;document.head.appendChild(st);
  function label(b){const t=b.querySelector("span:not(.t2)")||null;return (t?t.textContent:[...b.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("")).trim()}
  function apply(){
    const nav=document.querySelector("nav.tabs");if(!nav)return;nav.classList.add("nv2");
    for(const id in MAP){const b=document.getElementById(id);if(!b)continue;
      if(!b.querySelector(".nv-ic")&&!b.dataset.nvFail){
        const im=new Image();im.className="nv-ic";im.alt="";im.decoding="async";
        im.onerror=()=>{b.dataset.nvFail="1";im.remove();b.classList.remove("nv-has")};
        im.src="assets/nav/"+MAP[id]+".png?v="+V;
        b.insertBefore(im,b.firstChild);b.classList.add("nv-has")}
      const sel=b.getAttribute("aria-selected")==="true";
      if(sel)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
      const l=label(b);if(l&&b.getAttribute("aria-label")!==l)b.setAttribute("aria-label",l)}
  }
  apply();
  /* Если поверх нижней панели лёг невидимый слой — нажатие всё равно доходит до вкладки */
  document.addEventListener("click",e=>{try{
    const nav=document.querySelector("nav.tabs");if(!nav||nav.contains(e.target)||!e.isTrusted)return;
    if(e.target.closest&&e.target.closest(".modal,#h2sh,.sheet,[role=dialog],.hnt,.tut"))return;
    /* 21.12: не перехватываем нажатия по кнопкам полноэкранных окон (Башня и т.п.), которые лежат поверх нижней панели */
    if(e.target.closest("button,a,input,select,textarea,label,[role=button],[role=tab],[onclick],[tabindex],[data-t],[data-k]"))return;
    for(let el=e.target;el&&el!==document.body;el=el.parentElement){const cs=getComputedStyle(el);if((cs.position==="fixed"||cs.position==="absolute")&&el.getBoundingClientRect().height>innerHeight*.5)return}
    const x=e.clientX,y=e.clientY;const nr=nav.getBoundingClientRect();if(y<nr.top||y>nr.bottom)return;
    for(const b of nav.querySelectorAll("button")){if(b.hidden||getComputedStyle(b).display==="none")continue;const r=b.getBoundingClientRect();
      if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){e.preventDefault();e.stopPropagation();b.click();return}}
  }catch(err){}},true);
  const nav=document.querySelector("nav.tabs");
  if(nav)new MutationObserver(()=>{clearTimeout(apply.t);apply.t=setTimeout(apply,60)}).observe(nav,{subtree:true,attributes:true,attributeFilter:["aria-selected","hidden"],childList:true});
})();
