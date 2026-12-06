"use strict";
(() => {
  const app = document.querySelector("#app");
  const categories = ["Erkennen", "Aussprache", "Lesen", "Schreiben"];
  const normalize = value => String(value || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();

  async function renderAlphabetLessons() {
    if (!location.hash.startsWith("#/alphabet")) return;
    try {
      const response = await fetch("alphabet_lessons.json");
      if (!response.ok) throw new Error("Alphabetlektionen konnten nicht geladen werden.");
      const data = await response.json();
      if (!Array.isArray(data.lessons)) throw new Error("Alphabetlektionen sind ungültig.");
      app.insertAdjacentHTML("beforeend", `<section class="alpha-course"><h2>12 interaktive Alphabetlektionen</h2><p>Jede Lektion verbindet Buchstabenerkennung, Aussprache, Lesen und Schreiben. Klicke auf einen Buchstaben, um ihn anzuhören.</p>${data.lessons.map((lesson, lessonIndex) => `
        <details class="alpha-lesson" ${lessonIndex === 0 ? "open" : ""}>
          <summary>${lessonIndex + 1}. ${lesson.title}</summary><p>${lesson.goal}</p>
          <div class="alpha-letters">${lesson.letters.map(letter => `<button class="alpha-letter" type="button" data-say="${letter}">${letter}<small>▶ anhören</small></button>`).join("")}</div>
          ${lesson.exercises.map((exercise, exerciseIndex) => `<div class="panel alpha-exercise" data-lesson="${lessonIndex}" data-exercise="${exerciseIndex}"><h3>${exercise.category}</h3><p>${exercise.q}</p>${exercise.type === "mc" ? exercise.options.map((option, optionIndex) => `<button class="alpha-option" type="button" data-option="${optionIndex}">${option}</button>`).join("") : `<label>Antwort <input class="fill alpha-input" type="text" autocomplete="off" autocapitalize="off"></label>`}<button class="btn sec alpha-check" type="button">Prüfen</button><p class="fb alpha-feedback" aria-live="polite"></p></div>`).join("")}
        </details>`).join("")}</section>`);

      app.querySelectorAll(".alpha-option").forEach(button => button.addEventListener("click", () => {
        button.closest(".alpha-exercise").querySelectorAll(".alpha-option").forEach(option => option.classList.remove("sel"));
        button.classList.add("sel");
      }));
      app.querySelectorAll(".alpha-check").forEach(button => button.addEventListener("click", () => {
        const box = button.closest(".alpha-exercise");
        const lesson = data.lessons[Number(box.dataset.lesson)];
        const exercise = lesson.exercises[Number(box.dataset.exercise)];
        const chosen = exercise.type === "mc" ? Number(box.querySelector(".alpha-option.sel")?.dataset.option) : box.querySelector(".alpha-input").value;
        const correct = exercise.type === "mc" ? chosen === exercise.answer : normalize(chosen) === normalize(exercise.answer);
        const feedback = box.querySelector(".alpha-feedback");
        feedback.className = `fb alpha-feedback ${correct ? "ok" : "no"}`;
        feedback.textContent = correct ? "✔ Richtig!" : `✘ Noch nicht. Richtige Antwort: ${exercise.type === "mc" ? exercise.options[exercise.answer] : exercise.answer}`;
      }));
    } catch (error) {
      app.insertAdjacentHTML("beforeend", "<p class=\"fb no\">Die Alphabetlektionen konnten nicht geladen werden.</p>");
      console.error(error);
    }
  }

  window.addEventListener("hashchange", renderAlphabetLessons);
  renderAlphabetLessons();
})();
