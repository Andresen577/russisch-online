"use strict";
(() => {
  const alphabetPage = document.querySelector("#abc");
  if (!alphabetPage) return;

  const letters = [
    ["А","а","a","wie „a“ in „Mama“"],["Б","б","b","wie „b“ in „Ball“"],["В","в","v","wie „w“ in „Wasser“"],
    ["Г","г","g","wie „g“ in „Garten“"],["Д","д","d","wie „d“ in „Dach“"],["Е","е","je/e","wie „je“ in „Jena“"],
    ["Ё","ё","jo","wie „jo“ in „Joghurt“"],["Ж","ж","zh","stimmhaftes „sch“"],["З","з","z","stimmhaftes „s“"],
    ["И","и","i","wie „i“ in „Igel“"],["Й","й","j","kurzes „j“"],["К","к","k","wie „k“ in „Kind“"],
    ["Л","л","l","wie „l“ in „Lampe“"],["М","м","m","wie „m“ in „Mama“"],["Н","н","n","wie „n“ in „Nase“"],
    ["О","о","o","wie „o“ in „Ofen“"],["П","п","p","wie „p“ in „Papa“"],["Р","р","r","gerolltes „r“"],
    ["С","с","s","wie „s“ in „Sonne“"],["Т","т","t","wie „t“ in „Tisch“"],["У","у","u","wie „u“ in „U-Bahn“"],
    ["Ф","ф","f","wie „f“ in „Foto“"],["Х","х","ch","wie „ch“ in „Bach“"],["Ц","ц","ts","wie „ts“ in „Matsche“"],
    ["Ч","ч","tsch","wie „tsch“ in „Tschechei“"],["Ш","ш","sch","wie „sch“ in „Schule“"],["Щ","щ","scht","weicheres „sch“"],
    ["Ъ","ъ","'","Hartzeichen"],["Ы","ы","y","dumpfes „i“"],["Ь","ь","'","Weichheitszeichen"],
    ["Э","э","e","offenes „e“"],["Ю","ю","ju","wie „ju“ in „Juni“"],["Я","я","ja","wie „ja“ in „Jacht“"]
  ];

  const lessons = [
    {title:"Grundlage: А Б В Г Д", goal:"Großbuchstaben und Aussprache", letters:["А","Б","В","Г","Д"], q:"Welches Wort beginnt mit А?", options:["дОМ","мама","сон"], answer:1},
    {title:"Vokale Е Ё Ю Я", goal:"Halbvokale und Vokalreihen", letters:["Е","Ё","Ю","Я"], q:"Welcher Buchstabe steht am Wortanfang von Яблоко?", options:["Я","Ю","Е"], answer:0},
    {title:"Grundkonsonanten Ж З И Й", goal:"Stimmhafte Laute und Й", letters:["Ж","З","И","Й"], q:"Wie klingt Ж?", options:["wie „z“","stimmhaftes „sch“","wie „j“"], answer:1},
    {title:"Konsonanten К Л М Н", goal:"Lesen kurzer Wörter", letters:["К","Л","М","Н"], q:"Welches Wort bedeutet „Mama“?", options:["мама","папа","Нина"], answer:0},
    {title:"О П Р С Т", goal:"Schriftbild und Wortlesung", letters:["О","П","Р","С","Т"], q:"Welches Wort bedeutet „Papa“?", options:["папа","мама","Таня"], answer:0},
    {title:"U F H: У Ф Х", goal:"Wortakzent und Lautform", letters:["У","Ф","Х"], q:"Wie wird Х gesprochen?", options:["wie „ch“ in Bach","wie „f“","wie „h“"], answer:0},
    {title:"Zischlaute Ц Ч Ш Щ", goal:"Zischlaute unterscheiden", letters:["Ц","Ч","Ш","Щ"], q:"Welcher Laut steht in Чай?", options:["tsch","ts","sch"], answer:0},
    {title:"Besonderheiten Ъ Ы Ь", goal:"Hard- und Softzeichen", letters:["Ъ","Ы","Ь"], q:"Welches Zeichen trennt zwei Wortbestandteile?", options:["Ь","Ъ","Ы"], answer:1},
    {title:"Offenes Э", goal:"Э hören und lesen", letters:["Э"], q:"Wie klingt Э?", options:["offenes „e“","wie „ö“","wie „ü“"], answer:0},
    {title:"Wörter lesen", goal:"Einwortsätze und Alltagswörter", letters:["А","Е","О","У","М","П","Р","С","Т"], q:"Was bedeutet дом?", options:["Haus","Baum","Tisch"], answer:0},
    {title:"Kurze Sätze", goal:"Leseflüssigkeit", letters:["В","Д","К","Н","Б","Л","Х","Я","Й"], q:"Вода bedeutet?", options:["Wasser","Feuer","Schnee"], answer:0},
    {title:"Alphabetprüfung", goal:"Alle 33 Buchstaben sicher erkennen", letters:letters.map(x=>x[0]), q:"Wie viele Buchstaben hat das russische Alphabet?", options:["33","32","31"], answer:0}
  ];

  let ruVoice = null;
  function voices() {
    const available = speechSynthesis?.getVoices?.() || [];
    ruVoice = available.find(v => /^ru/i.test(v.lang)) || null;
  }
  if ("speechSynthesis" in window) {
    voices(); speechSynthesis.onvoiceschanged = voices;
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) return alert("Sprachausgabe wird in diesem Browser nicht unterstützt.");
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ru-RU";
    if (ruVoice) utterance.voice = ruVoice;
    utterance.rate = 0.85;
    speechSynthesis.speak(utterance);
  }

  const controls = lessons.map((lesson, index) => {
    const cards = lesson.letters.map(letter => `<button class="letter-card" data-say="${letter}" type="button"><strong>${letter}</strong><span>anhören</span></button>`).join("");
    const options = lesson.options.map((option, optionIndex) => `<button type="button" class="mc-option" data-answer="${optionIndex}">${option}</button>`).join("");
    return `<article class="lesson-panel" data-lesson="${index}">
      <h2>${index + 1}. ${lesson.title}</h2><p>${lesson.goal}</p>
      <div class="letter-grid">${cards}</div>
      <div class="mini-exercise"><h3>Übung ${index + 1}</h3><p>${lesson.q}</p><div class="options">${options}</div><p class="feedback" aria-live="polite"></p></div>
    </article>`;
  }).join("");

  alphabetPage.innerHTML = `<header class="alphabet-head"><p class="eyebrow">DER ERSTE SCHRITT</p><h1>Das kyrillische Alphabet</h1><p>33 Buchstaben · Aussprache · Übungen</p></header>${controls}`;

  alphabetPage.addEventListener("click", event => {
    const sayButton = event.target.closest("[data-say]");
    if (sayButton) speak(sayButton.dataset.say);

    const option = event.target.closest(".mc-option");
    if (!option) return;
    const panel = option.closest("[data-lesson]");
    const lesson = lessons[Number(panel.dataset.lesson)];
    const chosen = Number(option.dataset.answer);
    const feedback = panel.querySelector(".feedback");
    panel.querySelectorAll(".mc-option").forEach(button => button.classList.remove("correct","wrong"));
    option.classList.add(chosen === lesson.answer ? "correct" : "wrong");
    feedback.textContent = chosen === lesson.answer ? "Richtig!" : `Nicht ganz. Richtige Antwort: ${lesson.options[lesson.answer]}`;
  });
})();
