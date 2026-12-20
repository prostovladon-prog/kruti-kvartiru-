/* ✍️ 20.12: «Слово от Влада» — короткая записка админа в каждой новой механике (сворачивается, запоминается). */
(function(){
const N={
 frg:["🔥 Горнило","Ненужные дубли не пропадают зря: плавите их в Эссенцию, а Эссенцией возносите любимых героев. Ошибки печати, особые и залоченные 🔒 карты сюда не попадают — это специально, чтобы никто случайно не сжёг редкость."],
 "asc-box":["🌟 Вознесение","Хотел, чтобы у каждой карты была своя история роста, а не только «выбил и забыл». Ступени дорожают по нарастающей — до 10-й дойдут самые упорные, и это будет видно всем."],
 eow:["🗓 Эпоха недели","Каждый понедельник одна эпоха получает +10% силы в PvE и ×1.5 Эссенции. Так старые карты снова становятся нужными — заглядывайте в начале недели и планируйте."],
 xpd:["🧭 Экспедиции","Отправляйте отряд из трёх карт (минимум двое — из нужной эпохи) и забирайте добычу, пока занимаетесь своими делами. Сделал это для тех, у кого мало времени, — игра работает и без вас."],
 inv:["👹 Нашествие","Это общий бой всего сервера: пороги урона открывают награды для всех, а лучшим — звёзды. Чем больше нас бьёт, тем больше получает каждый. Вместе!"],
 lg:["🏆 Лига","Честные бои один на один по рейтингу. Ставьте защиту, поднимайтесь по дивизионам — Алмаз и Легенда получают звёзды и титул. Удачи на арене!"],
 dyn:["👑 Династия","Награда за то, что вы долго собираете коллекцию: чем ценнее альбом — тем выше ступень и тем больше бонусов к экспедициям, подземельям и замку."],
 sec:["❔ Тайные герои","Пять героев спрятаны в игре — условий я не скажу 😉 Кто найдёт первым, тот войдёт в историю. Подсказки иногда буду давать в канале."],
 nb:["🌱 Путь новичка","Первые дни — самые важные. Двойной опыт и золото, задания на каждый день — чтобы вы быстро догнали остальных. Добро пожаловать!"]
};
const K="voiny_an_hide";let hid={};try{hid=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){}
const css=document.createElement("style");css.textContent=`.an-c{margin:8px 0 10px;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,rgba(255,200,90,.16),rgba(255,120,60,.08));border:1px solid rgba(255,190,90,.45);color:inherit;text-align:left;font-size:13px;line-height:1.4}
.an-c b{display:flex;align-items:center;gap:6px;font-size:13px}.an-c b i{font-style:normal;margin-left:auto;opacity:.6;font-weight:400;font-size:12px;cursor:pointer}
.an-c p{margin:6px 0 0}.an-c em{display:block;margin-top:6px;font-style:normal;opacity:.75;font-size:12px;text-align:right}.an-c.min p,.an-c.min em{display:none}`;
document.head.appendChild(css);
function put(box,k){if(box.querySelector(".an-c"))return;const n=N[k],d=document.createElement("div");d.className="an-c"+(hid[k]?" min":"");
 d.innerHTML='<b>✍️ Слово от Влада · '+n[0]+'<i>'+(hid[k]?"показать":"свернуть")+'</i></b><p>'+n[1]+'</p><em>— Влад, админ «Воинов Эпох»</em>';
 d.querySelector("i").onclick=()=>{hid[k]=!hid[k];d.classList.toggle("min",!!hid[k]);d.querySelector("i").textContent=hid[k]?"показать":"свернуть";try{localStorage.setItem(K,JSON.stringify(hid))}catch(e){}};
 const h=box.querySelector("h3,h2");if(h)h.after(d);else box.prepend(d)}
function scan(){for(const k in N)document.querySelectorAll(".box."+k).forEach(b=>put(b,k))}
let pend=0;new MutationObserver(()=>{if(pend)return;pend=setTimeout(()=>{pend=0;scan()},300)}).observe(document.body,{childList:true,subtree:true});scan();
})();
