#!/usr/bin/env python3
"""Prüft alle Lerndaten in *.json im Repository-Root. Exit-Code 1 bei Fehlern."""
import json, re, sys, os

CYR = re.compile(r"[а-яёА-ЯЁ]")
LEVELS = ["a1", "a2", "b1", "b2", "c1"]
ALPHABET = list("АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ")
ROOT = os.path.dirname(os.path.abspath(__file__))


def check_ex(ex, where, ids, errs):
    if not isinstance(ex, dict):
        errs.append(f"{where}: Übung ist kein Objekt"); return
    i = ex.get("id")
    if not i or not isinstance(i, str):
        errs.append(f"{where}: Übung ohne id"); return
    if i in ids:
        errs.append(f"{where}: doppelte id {i}")
    ids.add(i)
    if not ex.get("q"):
        errs.append(f"{i}: Frage fehlt")
    t = ex.get("type")
    if t == "mc":
        o = ex.get("options")
        if not isinstance(o, list) or len(o) < 2 or len(set(o)) != len(o):
            errs.append(f"{i}: options ungültig")
        elif not isinstance(ex.get("answer"), int) or not (0 <= ex["answer"] < len(o)):
            errs.append(f"{i}: answer außerhalb der Optionen")
    elif t == "fill":
        if not isinstance(ex.get("answer"), str) or not ex["answer"].strip():
            errs.append(f"{i}: fill ohne answer")
    else:
        errs.append(f"{i}: unbekannter Typ {t}")


def check_vocab(v, where, errs):
    for x in v:
        if not (x.get("ru") and x.get("de")):
            errs.append(f"{where}: Vokabel unvollständig {x}")
        elif not CYR.search(x["ru"]):
            errs.append(f"{where}: Vokabel ohne Kyrillisch {x['ru']}")


def check_lines(lines, where, errs):
    if not isinstance(lines, list) or not lines:
        errs.append(f"{where}: lines fehlen"); return
    for l in lines:
        if not CYR.search(l.get("ru", "")) or not l.get("de"):
            errs.append(f"{where}: Zeile ohne ru/de")


def validate_level(d, name="?"):
    errs, ids = [], set()
    for L in d.get("lessons", []):
        w = f"{name}/lesson {L.get('id')}"
        for k in ("id", "title", "title_de"):
            if not L.get(k): errs.append(f"{w}: {k} fehlt")
        check_vocab(L.get("vocab", []), w, errs)
        if L.get("dialog"): check_lines(L["dialog"], w, errs)
        for ex in L.get("exercises", []): check_ex(ex, w, ids, errs)
    for R in d.get("reading", []):
        w = f"{name}/reading {R.get('id')}"
        if not CYR.search(R.get("text_ru", "")) or not R.get("text_de"):
            errs.append(f"{w}: Text unvollständig")
        if not R.get("questions"): errs.append(f"{w}: keine Fragen")
        for ex in R.get("questions", []): check_ex(ex, w, ids, errs)
    for H in d.get("listening", []):
        w = f"{name}/listening {H.get('id')}"
        check_lines(H.get("lines"), w, errs)
        if not H.get("questions"): errs.append(f"{w}: keine Fragen")
        for ex in H.get("questions", []): check_ex(ex, w, ids, errs)
    check_vocab(d.get("vocab", []), f"{name}/vocab", errs)
    for ex in d.get("exercises", []): check_ex(ex, f"{name}/exercises", ids, errs)
    return errs


def validate_alphabet(data, lessons):
    errs = []
    letters = data.get("letters", [])
    actual = [letter.get("up") for letter in letters if isinstance(letter, dict)]
    if len(actual) != 33 or len(set(actual)) != 33 or set(actual) != set(ALPHABET):
        errs.append("alphabet: erwartet werden genau die 33 russischen Buchstaben")
    for index, letter in enumerate(letters):
        where = f"alphabet/letter {index + 1}"
        if not all(letter.get(key) for key in ("up", "lo", "tr", "hint", "word", "word_de")):
            errs.append(f"{where}: unvollständige Buchstabeneinträge")
    entries = lessons.get("lessons", [])
    if len(entries) != 12:
        errs.append(f"alphabet_lessons: erwartet werden 12 Lektionen, gefunden: {len(entries)}")
    ids, covered = set(), set()
    required_categories = {"Erkennen", "Aussprache", "Lesen", "Schreiben"}
    for index, lesson in enumerate(entries):
        where = f"alphabet_lessons/lesson {index + 1}"
        for key in ("id", "title", "goal"):
            if not lesson.get(key): errs.append(f"{where}: {key} fehlt")
        lesson_id = lesson.get("id")
        if lesson_id in ids: errs.append(f"{where}: doppelte id {lesson_id}")
        ids.add(lesson_id)
        lesson_letters = lesson.get("letters", [])
        if not lesson_letters: errs.append(f"{where}: keine Buchstaben")
        for char in lesson_letters:
            if char not in ALPHABET: errs.append(f"{where}: unbekannter Buchstabe {char}")
            covered.add(char)
        exercises = lesson.get("exercises", [])
        categories = {exercise.get("category") for exercise in exercises if isinstance(exercise, dict)}
        if categories != required_categories:
            errs.append(f"{where}: benötigt werden die Kategorien Erkennen, Aussprache, Lesen und Schreiben")
        for exercise_index, exercise in enumerate(exercises):
            ex_where = f"{where}/exercise {exercise_index + 1}"
            if not isinstance(exercise, dict):
                errs.append(f"{ex_where}: Übung ist kein Objekt"); continue
            if not exercise.get("q"): errs.append(f"{ex_where}: Frage fehlt")
            if exercise.get("type") == "mc":
                options = exercise.get("options")
                answer = exercise.get("answer")
                if not isinstance(options, list) or len(options) < 2 or len(set(options)) != len(options):
                    errs.append(f"{ex_where}: options ungültig")
                elif not isinstance(answer, int) or not 0 <= answer < len(options):
                    errs.append(f"{ex_where}: answer außerhalb der Optionen")
            elif exercise.get("type") == "fill":
                if not isinstance(exercise.get("answer"), str) or not exercise["answer"].strip():
                    errs.append(f"{ex_where}: fill ohne answer")
            else:
                errs.append(f"{ex_where}: unbekannter Typ {exercise.get('type')}")
    if covered != set(ALPHABET):
        errs.append("alphabet_lessons: Lektionen decken nicht alle 33 Buchstaben ab")
    return errs


def main():
    errs = []
    for lv in LEVELS:
        p = os.path.join(ROOT, lv + ".json")
        try:
            with open(p, encoding="utf-8") as source: d = json.load(source)
        except Exception as e:
            errs.append(f"{lv}: {e}"); continue
        errs += validate_level(d, lv)
    for f in ("alphabet", "landeskunde"):
        try:
            with open(os.path.join(ROOT, f + ".json"), encoding="utf-8") as source: data = json.load(source)
            if f == "alphabet":
                with open(os.path.join(ROOT, "alphabet_lessons.json"), encoding="utf-8") as source: lessons = json.load(source)
                errs += validate_alphabet(data, lessons)
        except Exception as e:
            errs.append(f"{f}: {e}")
    if errs:
        print("\n".join(errs)); print(f"{len(errs)} Fehler"); sys.exit(1)
    print("Alle Daten gültig.")


if __name__ == "__main__":
    main()
