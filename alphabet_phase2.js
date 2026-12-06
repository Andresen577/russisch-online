"use strict";
const $=s=>document.querySelector(s);
const app=$("#app");
let ruVoice=null;
function pickVoice(){const v=window.speechSynthesis?.getVoices?.()||[];ruVoice=v.find(x=>/^ru/i.test(x.lang))||null}
if(window.speechSynthesis){pickVoice();window.speechSynthesis.onvoiceschanged=pickVoice}
function speak(text){if(!window.speechSynthesis)return alert("Sprachausgabe wird in diesem Browser nicht unterstützt.");const u=new SpeechSynthesisUtterance(text);u.lang="ru-RU";if(ruVoice)u.voice=ruVoice;u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}
function esc(s){return String(s==null?"":s).replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}
async function load(name){const r=await fetch("alphabet.json?v="+Date.now());if(!r.ok)throw 0;return r.json()}
function lessonHTML(l){return `<article class="panel"><h2>${esc(l.title)}</h2><p>${esc(l.goal)}</p><div class="alphabet-grid">${l.letters.map(up=>`<button class="letter-card" data-say="${esc(up)}"><b>${esc(up)}</b><small>${esc(up.toLowerLowerCase?.()||up)}</small></button>`).join("")}</div></article>`}
function exerciseHTML(){return `<article class="panel"><h2>Interaktive Kontrolle</h2><label>Schreibe den Buchstaben А: <input id="writeTest" autocomplete="off"></label><button id="checkWrite" class="btn">Prüfen</button><p id="writeFb"></p><button class="btn ghost" id="listenTest">▶ Buchstabe hören</button></article>`}
async function pAlphabet(){const d=await load("alphabet");let h=`<h1>Alphabetisierung – 12 Lektionen</h1><p>Hören, Lesen, Erkennen und Schreiben.</p>`;h+=d.lessons.map(lessonHTML).join("")+exerciseHTML();app.innerHTML=h;document.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>speak(b.dataset.say));document.querySelector("#listenTest").onclick=()=>speak("А");document.querySelector("#checkWrite").onclick=()=>{const v=$("#writeTest").value.trim();const fb=$("#writeFb");if(v==="А"||v==="а"){fb.textContent="✔ Richtig!";fb.style.color="green"}else{fb.textContent="✘ Leider falsch. Richtig ist А oder а.";fb.style.color="red"}}}
window.routeAlphabet=pAlphabet;
