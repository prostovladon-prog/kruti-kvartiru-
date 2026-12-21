/* 🛟 Поддержка: баги и предложения прямо из игры (чтобы не писали в личку).
   Входы: строка в меню ⚡ (под чатом), плашка вверху «Все разделы», плитка в «Помощь».
   Сервер: sup_list / sup_send. Админу обращение приходит в бот. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const WH=["Крутилка","Карты","Бой","Клан","Рыцарь","Таверна","Башня","Осада","Рынок","Оплата/звёзды","Другое"];
const ST={new:["🕓","Принято"],seen:["👀","Смотрим"],work:["🔧","Исправляем"],done:["✅","Готово"],no:["💬","Ответ"]};
let tab="new",kind="bug",where="",img=null,vid=null,list=null,unread=0;const VMAX=45*1024*1024;
const css=`
#sup{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#sup .sb{width:100%;max-width:560px;max-height:90vh;overflow:auto;background:linear-gradient(180deg,#22307a,#141c50);border-top:3px solid #ffd23f;border-radius:22px 22px 0 0;padding:8px 14px calc(18px + env(safe-area-inset-bottom));color:#fff}
#sup .gr{width:44px;height:5px;border-radius:3px;background:rgba(255,255,255,.35);margin:2px auto 8px}
#sup .hd{display:flex;align-items:center;gap:10px;margin-bottom:6px}
#sup .hd b{font-size:19px;font-weight:900}
#sup .hd button{margin-left:auto;background:#fff;color:#1a1430;border:2px solid #1a1430;border-radius:50%;width:32px;height:32px;font-weight:900}
#sup .lead{font-size:13px;line-height:1.4;color:#d7e6ff;margin:0 0 10px}
#sup .tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;background:rgba(0,0,0,.25);padding:4px;border-radius:14px}
#sup .tabs button{border:0;border-radius:10px;padding:9px;font:inherit;font-weight:900;font-size:13px;background:transparent;color:#cfe0ff}
#sup .tabs button.on{background:#ffd23f;color:#2a1200}
#sup .tabs em{font-style:normal;background:#ff2e63;color:#fff;border-radius:9px;padding:0 6px;font-size:11px;margin-left:4px}
#sup .kinds{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
#sup .kinds button{border:2.5px solid rgba(255,255,255,.25);border-radius:16px;padding:12px 8px;font:inherit;color:#fff;background:rgba(255,255,255,.06);display:grid;justify-items:center;gap:3px;text-align:center}
#sup .kinds button i{font-style:normal;font-size:30px}
#sup .kinds button b{font-size:15px}
#sup .kinds button small{font-size:11px;color:#cfe0ff;line-height:1.25}
#sup .kinds button.on{border-color:#ffd23f;background:linear-gradient(180deg,rgba(255,210,63,.28),rgba(255,140,0,.12));box-shadow:0 0 14px rgba(255,210,63,.35)}
#sup label.l{display:block;font-size:12px;font-weight:900;color:#ffe9a8;margin:10px 2px 6px;text-transform:uppercase;letter-spacing:.04em}
#sup .wh{display:flex;flex-wrap:wrap;gap:6px}
#sup .wh button{border:2px solid rgba(255,255,255,.25);border-radius:20px;padding:6px 11px;font:inherit;font-size:12.5px;font-weight:800;color:#fff;background:rgba(255,255,255,.06)}
#sup .wh button.on{border-color:#ffd23f;background:#ffd23f;color:#2a1200}
#sup textarea{width:100%;box-sizing:border-box;min-height:110px;border-radius:14px;border:2px solid rgba(255,255,255,.3);background:#0d1440;color:#fff;font:inherit;font-size:14px;padding:10px 12px;resize:vertical}
#sup textarea::placeholder{color:#8a9ad0}
#sup .cnt{text-align:right;font-size:11px;color:#9fb0e0;margin-top:3px}
#sup .att{display:flex;align-items:center;gap:10px;margin-top:8px}
#sup .att label{border:2px dashed rgba(255,255,255,.4);border-radius:12px;padding:9px 12px;font-size:13px;font-weight:800;color:#dfe8ff;cursor:pointer}
#sup .att img{width:54px;height:54px;object-fit:cover;border-radius:10px;border:2px solid #ffd23f}
#sup .vchip{display:inline-flex;align-items:center;gap:6px;padding:7px 10px;border-radius:10px;background:rgba(255,210,63,.15);border:1.5px solid #ffd23f;font-size:12.5px;font-weight:800}
#sup .prog{margin-top:10px;height:22px;border-radius:11px;background:rgba(255,255,255,.12);position:relative;overflow:hidden}
#sup .prog i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#3ddc84,#b8ffd0);width:0}
#sup .prog span{position:relative;display:block;text-align:center;font-size:12px;font-weight:900;line-height:22px;color:#0a2a14}
#sup .att button{background:none;border:0;color:#ff8aa0;font:inherit;font-weight:800}
#sup .send{display:block;width:100%;margin-top:14px;border:2.5px solid #1a1430;border-radius:16px;padding:14px;font:inherit;font-weight:900;font-size:16px;color:#2a1200;background:linear-gradient(180deg,#ffe066,#ffb21e);box-shadow:0 4px 0 #1a1430}
#sup .send:disabled{opacity:.5}
#sup .note{font-size:11.5px;color:#9fb0e0;line-height:1.4;margin-top:10px;text-align:center}
#sup .sup-it{display:block;border-radius:14px;background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.15);padding:10px 12px;margin-bottom:8px}
#sup .sup-it .sup-t{display:flex;gap:8px;align-items:center;font-size:12px;color:#cfe0ff;font-weight:800}
#sup .sup-it .sup-t span{margin-left:auto;border-radius:10px;padding:2px 8px;background:rgba(255,255,255,.12);color:#fff}
#sup .sup-it .sup-t span.done{background:#1e9a52}
#sup .sup-it .sup-t span.work{background:#c46a00}
#sup .sup-it p{margin:6px 0 0;font-size:13.5px;line-height:1.4;color:#fff;white-space:pre-wrap;word-break:break-word}
#sup .sup-it .ans{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(255,210,63,.14);border-left:3px solid #ffd23f;font-size:13px;line-height:1.4}
#sup .sup-it .ans b{color:#ffe9a8}
#sup .empty{text-align:center;color:#9fb0e0;font-size:13px;padding:24px 0}
/* входы */
#h2sh .h2sup{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;padding:9px 12px;border-radius:16px;background:linear-gradient(90deg,#ff7a2a,#ffb21e);border:2.5px solid #1a1430;color:#2a1200;text-align:left;font:inherit;font-weight:900;font-size:14px}
#h2sh .h2sup i{font-style:normal;font-size:24px}
#h2sh .h2sup small{display:block;font-weight:700;font-size:11.5px;opacity:.8}
#h2sh .h2sup span{flex:1;min-width:0}
#drw .supban{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:4px 0 10px;padding:10px 12px;border-radius:16px;background:linear-gradient(90deg,#ff7a2a,#ffb21e);border:2.5px solid #1a1430;color:#2a1200;text-align:left;font:inherit;font-weight:900;font-size:14.5px;box-shadow:0 3px 0 #1a1430}
#drw .supban i{font-style:normal;font-size:28px}
#drw .supban small{display:block;font-weight:700;font-size:11.5px;opacity:.85}
#drw .supban span{flex:1}
#drw .supban em{font-style:normal;font-size:20px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

function newHtml(){return `
 <div class="kinds"><button type="button" data-kind="bug" class="${kind==="bug"?"on":""}"><i>🐞</i><b>Баг</b><small>что-то сломалось или работает не так</small></button>
 <button type="button" data-kind="idea" class="${kind==="idea"?"on":""}"><i>💡</i><b>Предложение</b><small>идея, как сделать игру лучше</small></button></div>
 <label class="l">Где?</label><div class="wh">${WH.map(w=>`<button type="button" data-wh="${E(w)}" class="${where===w?"on":""}">${E(w)}</button>`).join("")}</div>
 <label class="l">${kind==="bug"?"Что случилось?":"Твоя идея"}</label>
 <textarea id="sup-t" maxlength="1000" placeholder="${kind==="bug"?"Например: в Башне не нажимается «Магазин», меня выкидывает в «Бой». Телефон Android.":"Например: добавить поиск по клану в топе…"}"></textarea>
 <div class="cnt"><span id="sup-n">0</span> / 1000</div>
 <div class="att"><label>📷 Скрин<input type="file" accept="image/*" id="sup-f" hidden></label><label>🎬 Видео<input type="file" accept="video/*" id="sup-v" hidden></label></div>
 <div class="att" id="sup-im"></div><div class="prog" id="sup-pr" hidden><i></i><span></span></div>
 <button type="button" class="send" id="sup-go" disabled>Отправить</button>
 <p class="note">Скрин или видео очень помогают найти баг (видео до 45 МБ).<br>Ответ придёт в бот и сюда, во вкладку «Мои обращения». В личку админу писать не нужно — здесь быстрее 🙌</p>`}
function listHtml(){if(!list)return `<p class="empty">Загружаю…</p>`;if(!list.length)return `<p class="empty">Пока нет обращений</p>`;
 return list.map(x=>{const s=ST[x.st]||ST.new;return `<div class="sup-it"><div class="sup-t">${x.k==="bug"?"🐞 Баг":"💡 Идея"} · ${E(x.w||"")} · ${E(x.d||"")}${x.img?" 📷":""}${x.vid?" 🎬":""}<span class="${x.st}">${s[0]} ${s[1]}</span></div><p>${E(x.t)}</p>${x.a?`<div class="ans"><b>Ответ:</b> ${E(x.a)}</div>`:""}</div>`}).join("")}
function draw(){const box=$("sup");if(!box)return;const unread=(list||[]).filter(x=>x.a&&!x.r).length;
 box.querySelector(".sb").innerHTML=`<div class="gr"></div><div class="hd"><b>🛟 Поддержка</b><button type="button" data-x aria-label="Закрыть">✕</button></div>
 <p class="lead">Нашёл баг или есть идея? Пиши сюда — всё попадает прямо к разработчику.</p>
 <div class="tabs"><button type="button" data-tab="new" class="${tab==="new"?"on":""}">✍️ Написать</button><button type="button" data-tab="my" class="${tab==="my"?"on":""}">📋 Мои обращения${unread?`<em>${unread}</em>`:""}</button></div>
 ${tab==="new"?newHtml():listHtml()}`;
 const t=$("sup-t");if(t){t.oninput=()=>{$("sup-n").textContent=t.value.length;chk()};chk()}
 const v=$("sup-v");if(v)v.onchange=()=>{const file=v.files&&v.files[0];if(!file)return;if(file.size>VMAX){try{toast("Видео больше 45 МБ — обрежь или сожми его")}catch(e){}v.value="";return}vid=file;pv()};
 const f=$("sup-f");if(f)f.onchange=()=>{const file=f.files&&f.files[0];if(!file)return;shrink(file).then(d=>{img=d;pv()}).catch(()=>{try{toast("Не получилось прикрепить скрин")}catch(e){}})};pv()}
function chk(){const t=$("sup-t"),g=$("sup-go");if(g&&t)g.disabled=t.value.trim().length<10||!where}
function pv(){const s=$("sup-im");if(!s)return;s.innerHTML=(img?`<img src="${img}" alt="скрин"><button type="button" data-noimg>✕</button>`:"")+(vid?`<span class="vchip">🎬 ${E(String(vid.name||"видео").slice(0,18))} · ${(vid.size/1048576).toFixed(1)} МБ</span><button type="button" data-novid>✕</button>`:"")}
function upVid(id,file){return new Promise(ok=>{try{const x=new XMLHttpRequest();x.open("POST",API_URL.replace(/\/$/,"")+"/sup_vid?id="+id);x.setRequestHeader("Content-Type",file.type&&/^video\//.test(file.type)?file.type:"video/mp4");x.setRequestHeader("X-Init-Data",INIT||"");
 const pr=$("sup-pr");if(pr)pr.hidden=false;x.upload.onprogress=e=>{if(!e.lengthComputable||!pr)return;const p=Math.round(e.loaded/e.total*100);pr.querySelector("i").style.width=p+"%";pr.querySelector("span").textContent="Загружаю видео… "+p+"%"};
 x.onload=()=>{let j={};try{j=JSON.parse(x.responseText)}catch(e){}ok(j.ok?"":(j.err||"Видео не отправилось"))};x.onerror=()=>ok("Нет связи — видео не отправилось");x.timeout=180000;x.ontimeout=()=>ok("Слишком долго — видео не отправилось");x.send(file)}catch(e){ok("Видео не отправилось")}})}
function shrink(file){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.8))};im.onerror=no;im.src=r.result};r.onerror=no;r.readAsDataURL(file)})}
async function load(){if(window.__supMock){list=window.__supMock;draw();return}if(typeof ONLINE!=="undefined"&&!ONLINE){list=[];draw();return}try{const r=await act("sup_list");list=r&&r.list||[];draw()}catch(e){list=[];draw()}}
function open(t){tab=t||"new";let box=$("sup");if(!box){box=document.createElement("div");box.id="sup";box.setAttribute("role","dialog");box.setAttribute("aria-label","Поддержка");box.innerHTML='<div class="sb"></div>';document.body.appendChild(box);
  box.addEventListener("click",onClick)}
 try{if(typeof menuClose==="function")menuClose()}catch(e){}try{const q=$("h2sh");if(q)q.remove()}catch(e){}
 draw();load()}
function close(){const b=$("sup");if(b)b.remove()}
async function onClick(e){const b=e.target;if(b.id==="sup"||b.closest("[data-x]"))return close();
 const k=b.closest("[data-kind]");if(k){kind=k.dataset.kind;draw();return}
 const w=b.closest("[data-wh]");if(w){const t=$("sup-t")?.value||"";where=w.dataset.wh;draw();$("sup-t").value=t;$("sup-n").textContent=t.length;chk();return}
 const tb=b.closest("[data-tab]");if(tb){tab=tb.dataset.tab;draw();if(tab==="my")load();return}
 if(b.closest("[data-noimg]")){img=null;pv();return}
 if(b.closest("[data-novid]")){vid=null;const v=$("sup-v");if(v)v.value="";pv();return}
 if(b.closest("#sup-go")){if(typeof ONLINE!=="undefined"&&!ONLINE){try{toast("Поддержка работает в игре через Telegram")}catch(x){}return}const g=$("sup-go"),t=$("sup-t").value.trim();g.disabled=true;g.textContent="Отправляю…";
  try{const r=await act("sup_send",{k:kind,w:where,t,img});if(r){let ve="";if(vid&&r.id){g.textContent="Отправляю видео…";ve=await upVid(r.id,vid)}
   try{toast(ve?"✅ Текст отправлен, но "+ve.toLowerCase():"✅ Отправлено! Ответ придёт в бот")}catch(x){}img=null;vid=null;where="";tab="my";list=null;draw();load()}}catch(x){g.disabled=false;g.textContent="Отправить"}}}
window.supOpen=open;

/* ---- входы: меню ⚡, плашка в «Все разделы», плитка в «Помощь» ---- */
function entries(){const sh=$("h2sh");if(sh&&!sh.querySelector(".h2sup")){const ch=sh.querySelector(".h2ch");if(ch){const b=document.createElement("button");b.type="button";b.className="h2sup";b.innerHTML='<i>🛟</i><span>Поддержка: баг или идея<small>пиши сюда — ответ придёт в бот</small></span>';b.onclick=()=>open();ch.after(b)}}
 const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector(".supban")){const b=document.createElement("button");b.type="button";b.className="supban";b.innerHTML='<i>🛟</i><span>Нашёл баг или есть идея?<small>Напиши в поддержку — ответ придёт в бот</small></span><em>›</em>';b.onclick=()=>open();box.prepend(b)}}
/* startapp=sup — сразу «Мои обращения» */
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initDataUnsafe&&Telegram.WebApp.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="sup"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);open("my")},500)}}
new MutationObserver(()=>{clearTimeout(entries.t);entries.t=setTimeout(entries,30)}).observe(document.body,{childList:true,subtree:true});
})();
