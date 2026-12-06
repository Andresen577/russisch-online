"use strict";
const LEVELS=[["a1","A1","Anfänger"],["a2","A2","Grundkenntnisse"],["b1","B1","Mittelstufe"],["b2","B2","Fortgeschrittene"],["c1","C1","Kompetente Sprachverwendung"]];
const $=s=>document.querySelector(s);
const app=$("#app");
const cache={};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function load(name){
  if(cache[name])return cache[name];
  try{const r=await fetch("data/"+name+".json?v="+Date.now());if(!r.ok)throw 0;cache[name]=await r.json();}
  catch(e){cache[name]=null;}
  return cache[name];
}
/* ---------- Sprachausgabe ---------- */
let ruVoice=null;
function pickVoice(){const v=(window.speechSynthesis&&speechSynthesis.getVoices())||[];ruVoice=v.find(x=>/^ru/i.test(x.lang))||null;}
if(window.speechSynthesis){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}
function speak(t,rate){
  if(!window.speechSynthesis){alert("Dein Browser unterstützt keine Sprachausgabe.");return;}
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);u.lang="ru-RU";if(ruVoice)u.voice=ruVoice;u.rate=rate||0.9;
  speechSynthesis.speak(u);
}
const spk=t=>`<button class="spk" data-say="${esc(t)}" title="Anhören" aria-label="Anhören">▶</button>`;
/* ---------- Fortschritt ---------- */
function done(){try{return JSON.parse(localStorage.getItem("ro_done")||"{}");}catch(e){return{};}}
function markDone(id){try{const d=done();d[id]=1;localStorage.setItem("ro_done",JSON.stringify(d));}catch(e){}}
/* ---------- Übungen ---------- */
const norm=s=>String(s).toLowerCase().replace(/ё/g,"е").replace(/[.!?,;:]/g,"").replace(/\s+/g," ").trim();
function exHTML(ex){
  const id=esc(ex.id);
  if(ex.type==="mc"){
    return `<div class="panel ex" data-ex="${id}" data-type="mc"><div class="ru">${esc(ex.q)}</div>`+
    ex.options.map((o,i)=>`<button class="opt" data-opt="${i}">${esc(o)}</button>`).join("")+
    `<button class="btn sec" data-check>Antwort überprüfen</button><div class="fb"></div></div>`;
  }
  return `<div class="panel ex" data-ex="${id}" data-type="fill"><div class="ru">${esc(ex.q)}</div>
  <input class="fill" type="text" autocomplete="off" autocapitalize="off" placeholder="Antwort eintippen"> <button class="btn sec" data-check>Prüfen</button><div class="fb"></div></div>`;
}
function checkEx(box,ex){
  const fb=box.querySelector(".fb");let ok=false;
  if(ex.type==="mc"){
    const sel=box.querySelector(".opt.sel");if(!sel){fb.className="fb no";fb.textContent="Bitte wähle eine Antwort.";return;}
    const i=+sel.dataset.opt;ok=i===ex.answer;
    box.querySelectorAll(".opt").forEach((b,k)=>{b.classList.remove("right","wrong");if(k===ex.answer)b.classList.add("right");else if(b===sel)b.classList.add("wrong");});
  }else{
    const v=norm(box.querySelector("input").value);
    ok=[ex.answer].concat(ex.alt||[]).some(a=>norm(a)===v);
  }
  fb.className="fb "+(ok?"ok":"no");
  fb.innerHTML=ok?"✔ Richtig!":"✘ Leider falsch."+(ex.type==="fill"?" Richtig wäre: <b>"+esc(ex.answer)+"</b>":"");
  if(ex.explain)fb.innerHTML+=` <span class="muted">${esc(ex.explain)}</span>`;
  if(ok)markDone(ex.id);
}
let exReg={};
function reg(list){list.forEach(e=>exReg[e.id]=e);}
document.addEventListener("click",e=>{
  const t=e.target;
  if(t.closest("#menuBtn")){$("#nav").classList.toggle("open");return;}
  if(t.closest("#nav a"))$("#nav").classList.remove("open");
  const s=t.closest("[data-say]");if(s){speak(s.dataset.say);return;}
  const o=t.closest(".opt");
  if(o&&o.closest(".ex")){o.closest(".ex").querySelectorAll(".opt").forEach(b=>b.classList.remove("sel"));o.classList.add("sel");return;}
  const c=t.closest("[data-check]");
  if(c){const box=c.closest(".ex");checkEx(box,exReg[box.dataset.ex]);return;}
  const tr=t.closest("[data-toggle]");
  if(tr){const el=document.getElementById(tr.dataset.toggle);const h=el.hidden;el.hidden=!h;tr.textContent=h?tr.dataset.off:tr.dataset.on;return;}
  const sp=t.closest("[data-playall]");
  if(sp){playAll(JSON.parse(sp.dataset.playall));return;}
  const tab=t.closest("[data-tab]");
  if(tab){const p=location.hash.split("/");location.hash="#/level/"+p[2]+"/"+tab.dataset.tab;return;}
});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.classList.contains("fill")){e.target.closest(".ex").querySelector("[data-check]").click();}});
function playAll(lines){
  if(!window.speechSynthesis){alert("Dein Browser unterstützt keine Sprachausgabe.");return;}
  speechSynthesis.cancel();
  lines.forEach((l,i)=>{const u=new SpeechSynthesisUtterance(l);u.lang="ru-RU";if(ruVoice)u.voice=ruVoice;u.rate=.9;u.pitch=i%2?1.25:0.9;speechSynthesis.speak(u);});
}
/* ---------- Bausteine ---------- */
const toggle=(id,on,off,inner)=>`<button class="btn ghost" data-toggle="${id}" data-on="${on}" data-off="${off}">${on}</button><div id="${id}" hidden>${inner}</div>`;
function dialogHTML(lines,id){
  const ru=lines.map(l=>l.ru);
  return `<button class="btn sec" data-playall='${esc(JSON.stringify(ru))}'>▶ Ganzen Dialog anhören</button> <button class="btn ghost" onclick="speechSynthesis&&speechSynthesis.cancel()">■ Stopp</button>`+
  lines.map(l=>`<p class="ru"><span class="badge">${esc(l.who||"")}</span>${esc(l.ru)} ${spk(l.ru)}</p>`).join("")+
  toggle(id,"Übersetzung anzeigen","Übersetzung schließen",lines.map(l=>`<p class="de"><span class="badge">${esc(l.who||"")}</span>${esc(l.de)}</p>`).join(""));
}
function vocabTable(v){
  return `<table><tr><th>Russisch</th><th>Aussprache</th><th>Deutsch</th><th></th></tr>`+
  v.map(x=>`<tr><td class="ru">${esc(x.ru)}</td><td>${esc(x.tr||"")}</td><td>${esc(x.de)}</td><td>${spk(x.ru)}</td></tr>`).join("")+`</table>`;
}
function ytEmbed(id){return id?`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="Erklärvideo" allowfullscreen loading="lazy"></iframe></div>`:"";}
/* ---------- Seiten ---------- */
async function pStart(){
  const data=await Promise.all(LEVELS.map(l=>load(l[0])));
  app.innerHTML=`<section class="hero"><h1>РУССКИЙ ОНЛАЙН</h1><p>Russisch lernen – von den ersten Buchstaben bis zum Niveau C1. Kostenlos, ohne Anmeldung, auf Handy und Computer.</p>
  <a class="btn" href="#/alphabet">Mit dem Alphabet beginnen</a><a class="btn ghost" href="#/level/a1">Zum A1-Kurs</a></section>
  <h2>Wähle deinen Einstieg</h2><div class="grid">
  <a class="card" href="#/alphabet"><h3>Alphabet</h3><p>Kyrillisch lesen, hören und transkribieren.</p></a>`+
  LEVELS.map((l,i)=>{const d=data[i]||{};return `<a class="card lv-${l[0]}" href="#/level/${l[0]}"><h3>${l[1]} – ${l[2]}</h3><p>${(d.lessons||[]).length} Lektionen · ${(d.reading||[]).length} Lesetexte · ${(d.listening||[]).length} Hörtexte · ${(d.vocab||[]).length} Vokabeln</p></a>`;}).join("")+
  `</div><h2>So lernst du hier</h2><div class="grid">
  <div class="card"><h3>Lernen</h3><p>Lektionen mit Wortschatz, Grammatik und Dialogen.</p></div>
  <div class="card"><h3>Lesen</h3><p>Texte mit Übersetzung zum Aufklappen und Fragen.</p></div>
  <div class="card"><h3>Hören</h3><p>Dialoge und Texte mit Sprachausgabe und Aufgaben.</p></div>
  <div class="card"><h3>Üben</h3><p>Quiz, Lückentexte und Vokabeltrainer mit sofortiger Rückmeldung.</p></div></div>
  <h2>Mehr entdecken</h2><div class="grid"><a class="card" href="#/themen"><h3>Themenwelt</h3><p>Wortschatz nach Themen quer durch alle Niveaus.</p></a>
  <a class="card" href="#/landeskunde"><h3>Landeskunde</h3><p>Geografie, Geschichte, Kultur – mit Lesetexten.</p></a></div>
  <p class="muted">Jeden Freitag kommen automatisch neue Materialien hinzu.</p>`;
}
async function pAlphabet(){
  const d=await load("alphabet");
  if(!d){app.innerHTML="<p>Daten nicht gefunden.</p>";return;}
  app.innerHTML=`<h1>Das kyrillische Alphabet</h1><p>Klicke auf ▶, um die Aussprache zu hören. <b>Transliteration</b> = wissenschaftliche Umschrift, <b>Aussprache</b> = Hilfe für Deutschsprachige.</p>
  <div class="panel"><table><tr><th>Buchstabe</th><th>Transliteration</th><th>Aussprache</th><th>Beispielwort</th><th></th></tr>`+
  d.letters.map(l=>`<tr><td class="big">${esc(l.up)} ${esc(l.lo)}</td><td>${esc(l.tr)}</td><td>${esc(l.hint)}</td><td class="ru">${esc(l.word)} <span class="muted">(${esc(l.word_de)})</span></td><td>${spk(l.word)}</td></tr>`).join("")+`</table></div>
  <h2>Besonderheiten</h2>`+d.notes.map(n=>`<details><summary>${esc(n.title)}</summary><p>${esc(n.text)}</p></details>`).join("")+
  `<h2>Kleiner Lesetest</h2>`+d.exercises.map(exHTML).join("");
  reg(d.exercises);
}
async function pLevel(lv,tab){
  const meta=LEVELS.find(l=>l[0]===lv);
  if(!meta){app.innerHTML="<p>Unbekanntes Niveau.</p>";return;}
  const d=await load(lv);
  if(!d){app.innerHTML=`<h1>${meta[1]}</h1><p>Für dieses Niveau sind noch keine Inhalte vorhanden.</p>`;return;}
  tab=tab||"lernen";
  const T=[["lernen","Lernen"],["lesen","Lesen"],["hoeren","Hören"],["ueben","Üben"],["wortschatz","Wortschatz"]];
  let h=`<h1>${meta[1]} – ${meta[2]}</h1><div class="tabs">`+T.map(t=>`<button data-tab="${t[0]}" class="${t[0]===tab?"act":""}">${t[1]}</button>`).join("")+`</div>`;
  const dn=done();const all=(d.exercises||[]);const nd=all.filter(e=>dn[e.id]).length;
  h+=`<p class="muted">Fortschritt Übungen: ${nd} von ${all.length} richtig gelöst</p><div class="bar"><i style="width:${all.length?100*nd/all.length:0}%"></i></div>`;
  if(tab==="lernen"){
    (d.lessons||[]).forEach((L,i)=>{
      reg(L.exercises||[]);
      h+=`<details><summary>Lektion ${i+1}: ${esc(L.title)} – ${esc(L.title_de)}</summary>
      <h3>Lernziele</h3><ul>${(L.goals||[]).map(g=>`<li>${esc(g)}</li>`).join("")}</ul>
      <h3>Neue Wörter</h3>${vocabTable(L.vocab||[])}
      ${L.grammar?`<h3>Grammatik: ${esc(L.grammar.title)}</h3><p>${esc(L.grammar.text)}</p>`+(L.grammar.examples||[]).map(x=>`<p class="ru">${esc(x.ru)} ${spk(x.ru)} <span class="de">= ${esc(x.de)}</span></p>`).join(""):""}
      ${L.video?`<h3>Erklärvideo</h3>${ytEmbed(L.video)}`:""}
      ${L.dialog?`<h3>Dialog</h3>${dialogHTML(L.dialog,"dl-"+esc(L.id))}`:""}
      ${(L.exercises||[]).length?`<h3>Übungen</h3>`+L.exercises.map(exHTML).join(""):""}
      ${(L.homework||[]).length?`<h3>Hausaufgabe</h3><ul>${L.homework.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}</details>`;
    });
    if(!(d.lessons||[]).length)h+="<p>Noch keine Lektionen.</p>";
  }
  if(tab==="lesen"){
    (d.reading||[]).forEach(r=>{reg(r.questions||[]);
      h+=`<details><summary>${esc(r.title)} <span class="badge">${esc(r.type||"Text")}</span></summary>
      <p class="ru" style="white-space:pre-line">${esc(r.text_ru)}</p>${spk(r.text_ru)}
      ${toggle("tr-"+esc(r.id),"Übersetzung anzeigen","Übersetzung schließen",`<p class="de" style="white-space:pre-line">${esc(r.text_de)}</p>`)}
      ${r.glossary?`<h3>Worterklärungen</h3>${vocabTable(r.glossary)}`:""}
      <h3>Fragen zum Text</h3>${(r.questions||[]).map(exHTML).join("")}</details>`;});
    if(!(d.reading||[]).length)h+="<p>Noch keine Lesetexte.</p>";
  }
  if(tab==="hoeren"){
    h+=`<p class="muted">Höre zuerst ohne Text zu, lies dann mit und beantworte die Fragen. Die Sprachausgabe nutzt eine russische Stimme deines Geräts.</p>`;
    (d.listening||[]).forEach(r=>{reg(r.questions||[]);
      h+=`<details><summary>${esc(r.title)} <span class="badge">${esc(r.type||"Dialog")}</span></summary>
      <button class="btn sec" data-playall='${esc(JSON.stringify(r.lines.map(l=>l.ru)))}'>▶ Anhören</button> <button class="btn ghost" onclick="speechSynthesis&&speechSynthesis.cancel()">■ Stopp</button>
      ${toggle("tx-"+esc(r.id),"Text einblenden","Text ausblenden",r.lines.map(l=>`<p class="ru"><span class="badge">${esc(l.who||"")}</span>${esc(l.ru)} ${spk(l.ru)}</p>`).join(""))}
      ${toggle("tt-"+esc(r.id),"Übersetzung anzeigen","Übersetzung schließen",r.lines.map(l=>`<p class="de">${esc(l.de)}</p>`).join(""))}
      <h3>Fragen</h3>${(r.questions||[]).map(exHTML).join("")}</details>`;});
    if(!(d.listening||[]).length)h+="<p>Noch keine Hörtexte.</p>";
  }
  if(tab==="ueben"){
    reg(all);
    h+=`<p>Alle Übungen dieses Niveaus. Neue kommen jeden Freitag dazu.</p>`+all.map(exHTML).join("");
    if(!all.length)h+="<p>Noch keine Übungen.</p>";
  }
  if(tab==="wortschatz"){
    h+=`<div class="tabs"><button id="vmList" class="act">Liste</button><button id="vmFlash">Karteikarten</button><button id="vmQuiz">Vokabelquiz</button></div><div id="vbox"></div>`;
    app.innerHTML=h;vocabUI(d.vocab||[]);return;
  }
  app.innerHTML=h;
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function vocabUI(v){
  const box=$("#vbox");const set=id=>{["vmList","vmFlash","vmQuiz"].forEach(x=>$("#"+x).classList.toggle("act",x===id));};
  function list(){set("vmList");const topics=[...new Set(v.map(x=>x.topic||"Allgemein"))];
    box.innerHTML=`<input class="fill" id="vq" placeholder="Suchen …"> <select id="vt" class="fill" style="width:auto"><option value="">Alle Themen</option>${topics.map(t=>`<option>${esc(t)}</option>`).join("")}</select><div class="panel" id="vl"></div>`;
    const r=()=>{const q=norm($("#vq").value),t=$("#vt").value;$("#vl").innerHTML=vocabTable(v.filter(x=>(!t||(x.topic||"Allgemein")===t)&&(!q||norm(x.ru+" "+x.de).includes(q))));};
    $("#vq").oninput=r;$("#vt").onchange=r;r();}
  function flash(){set("vmFlash");if(!v.length){box.innerHTML="<p>Keine Vokabeln.</p>";return;}
    let order=shuffle(v),i=0,back=false;
    const draw=()=>{const x=order[i];box.innerHTML=`<div class="panel flash" id="fc">${back?`<div class="big">${esc(x.de)}</div>`:`<div class="big">${esc(x.ru)}</div><div class="muted">${esc(x.tr||"")}</div>`}<p class="muted">Tippen zum Umdrehen · ${i+1}/${order.length}</p></div><button class="btn ghost" id="fs">▶ Anhören</button><button class="btn sec" id="fn">Nächste Karte</button>`;
      $("#fc").onclick=()=>{back=!back;draw();};$("#fs").onclick=()=>speak(x.ru);$("#fn").onclick=()=>{i=(i+1)%order.length;back=false;draw();};};draw();}
  function quiz(){set("vmQuiz");if(v.length<4){box.innerHTML="<p>Zu wenige Vokabeln für ein Quiz.</p>";return;}
    let n=0,score=0;const rounds=Math.min(10,v.length);const qs=shuffle(v).slice(0,rounds);
    const next=()=>{if(n>=rounds){box.innerHTML=`<div class="panel"><h2>Ergebnis: ${score} von ${rounds}</h2><button class="btn" id="again">Nochmal</button></div>`;$("#again").onclick=quiz;return;}
      const x=qs[n];const opts=shuffle([x].concat(shuffle(v.filter(y=>y.de!==x.de)).slice(0,3)));
      box.innerHTML=`<div class="panel"><p class="muted">Frage ${n+1}/${rounds}</p><div class="big">${esc(x.ru)} ${spk(x.ru)}</div><p>Was bedeutet das?</p>`+opts.map((o,k)=>`<button class="opt" data-k="${k}">${esc(o.de)}</button>`).join("")+`<div class="fb"></div></div>`;
      box.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{if(box.dataset.lock)return;box.dataset.lock=1;const ok=opts[+b.dataset.k]===x;if(ok)score++;
        box.querySelectorAll(".opt").forEach((bb,k)=>{if(opts[k]===x)bb.classList.add("right");});if(!ok)b.classList.add("wrong");
        setTimeout(()=>{delete box.dataset.lock;n++;next();},ok?700:1500);});};next();}
  $("#vmList").onclick=list;$("#vmFlash").onclick=flash;$("#vmQuiz").onclick=quiz;list();
}
async function pThemen(){
  const ds=await Promise.all(LEVELS.map(l=>load(l[0])));const by={};
  ds.forEach((d,i)=>(d&&d.vocab||[]).forEach(x=>{const t=x.topic||"Allgemein";(by[t]=by[t]||[]).push(Object.assign({lv:LEVELS[i][1]},x));}));
  const keys=Object.keys(by).sort();
  app.innerHTML=`<h1>Themenwelt</h1><p>Wortschatz nach Themen – quer durch alle Niveaus.</p>`+
  keys.map(k=>`<details><summary>${esc(k)} <span class="badge">${by[k].length} Wörter</span></summary><table><tr><th>Niveau</th><th>Russisch</th><th>Deutsch</th><th></th></tr>${by[k].map(x=>`<tr><td><span class="badge">${x.lv}</span></td><td class="ru">${esc(x.ru)}</td><td>${esc(x.de)}</td><td>${spk(x.ru)}</td></tr>`).join("")}</table></details>`).join("");
}
async function pLandeskunde(){
  const d=await load("landeskunde");
  if(!d||!d.articles){app.innerHTML="<h1>Landeskunde</h1><p>Noch keine Artikel.</p>";return;}
  app.innerHTML=`<h1>Landeskunde</h1><p>Lesetexte über Russland und die russischsprachige Welt.</p>`+d.articles.map(a=>{reg(a.questions||[]);
    return `<details><summary>${esc(a.title)} <span class="badge">${esc(a.level)}</span> <span class="badge">${esc(a.topic||"")}</span></summary><p class="ru" style="white-space:pre-line">${esc(a.text_ru)}</p>${spk(a.text_ru)}
    ${toggle("lk-"+esc(a.id),"Übersetzung anzeigen","Übersetzung schließen",`<p class="de" style="white-space:pre-line">${esc(a.text_de)}</p>`)}
    <h3>Fragen</h3>${(a.questions||[]).map(exHTML).join("")}</details>`;}).join("");
}
function pAbout(){app.innerHTML=`<h1>Über uns &amp; Kontakt</h1><div class="panel"><p>РУССКИЙ ОНЛАЙН ist eine kostenlose Lernplattform für Russisch von A1 bis C1. Die Materialien werden KI-gestützt erstellt und laufend erweitert. Fehler können trotz automatischer Prüfung vorkommen – bitte melde sie.</p><p>Kontakt: <b>[HIER E-MAIL EINTRAGEN]</b></p></div>`;}
function pImpressum(){app.innerHTML=`<h1>Impressum</h1><div class="panel"><p><b>[Name und Anschrift des Betreibers eintragen]</b></p><p>E-Mail: [eintragen]</p><p class="muted">Hinweis: Für eine öffentliche Website in Deutschland ist ein vollständiges Impressum gesetzlich vorgeschrieben (§ 5 DDG).</p></div>`;}
function pDatenschutz(){app.innerHTML=`<h1>Datenschutz</h1><div class="panel"><p>Diese Website setzt keine Cookies und speichert keine personenbezogenen Daten auf Servern. Dein Lernfortschritt wird nur lokal in deinem Browser (localStorage) gespeichert.</p><p>Gehostet wird die Seite bei GitHub Pages (GitHub Inc.); dabei können technisch bedingt IP-Adressen in Server-Logs verarbeitet werden. Eingebettete YouTube-Videos werden im datensparsamen Modus (youtube-nocookie.com) geladen, aber erst beim Laden der Seite mit Video.</p><p class="muted">[Bitte rechtlich prüfen und ergänzen.]</p></div>`;}
/* ---------- Router ---------- */
async function route(){
  const p=(location.hash||"#/").replace(/^#\/?/,"").split("/");
  document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("act",a.getAttribute("href")==="#/"+p.slice(0,p[0]==="level"?2:1).join("/")));
  window.scrollTo(0,0);
  try{
    if(!p[0])await pStart();
    else if(p[0]==="alphabet")await pAlphabet();
    else if(p[0]==="level")await pLevel(p[1],p[2]);
    else if(p[0]==="themen")await pThemen();
    else if(p[0]==="landeskunde")await pLandeskunde();
    else if(p[0]==="about")pAbout();
    else if(p[0]==="impressum")pImpressum();
    else if(p[0]==="datenschutz")pDatenschutz();
    else app.innerHTML="<h1>Seite nicht gefunden</h1><a href='#/'>Zur Startseite</a>";
  }catch(e){app.innerHTML="<p>Fehler beim Laden der Seite.</p>";console.error(e);}
}
window.addEventListener("hashchange",route);route();
