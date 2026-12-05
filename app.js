
const levels=[["A1","Anfänger","Alphabet · Begrüßung · Familie · Zahlen"],["A2","Grundlagen","Reisen · Einkaufen · Gesundheit · Vergangenheit"],["B1","Mittelstufe","Beruf · Medien · Umwelt · Gesellschaft"],["B2","Fortgeschritten","Politik · Wirtschaft · Geschichte · Kultur"],["C1","Kompetent","Fachsprache · Debatten · Stilistik · Idiomatik"]];
const grid=document.querySelector("#levels");if(grid)grid.innerHTML=levels.map(x=>`<a class="card" href="level.html?level=${x[0]}"><b>${x[0]}</b><h3>${x[1]}</h3><p>${x[2]}</p><small>Stufe öffnen →</small></a>`).join("");
function say(t){if(!window.speechSynthesis)return alert("Sprachausgabe nicht verfügbar.");let u=new SpeechSynthesisUtterance(t);u.lang="ru-RU";u.rate=.85;speechSynthesis.speak(u)}window.say=say;
