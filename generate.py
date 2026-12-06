#!/usr/bin/env python3
"""Wöchentliche Inhaltserzeugung für РУССКИЙ ОНЛАЙН (Gemini-API, nur Standardbibliothek).

Umgebungsvariablen:
  GEMINI_API_KEY  (Pflicht)  – kostenloser Schlüssel aus Google AI Studio
  GEMINI_MODEL    (optional) – Standard: gemini-2.5-flash
Aufruf:  python scripts/generate.py [a1 a2 ...]
"""
import json, os, sys, time, datetime, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from validate import validate_level, LEVELS, ROOT

KEY = os.environ.get("GEMINI_API_KEY", "")
MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
STAMP = datetime.date.today().strftime("%Y%m%d")
DESC = {
    "a1": "Anfänger (CEFR A1): sehr kurze, einfache Sätze, Grundwortschatz, Präsens",
    "a2": "Grundkenntnisse (CEFR A2): einfache Alltagstexte, Vergangenheit und Futur, Fälle Nominativ bis Präpositiv in einfachen Mustern",
    "b1": "Mittelstufe (CEFR B1): zusammenhängende Texte zu vertrauten Themen, Nebensätze, Meinungen",
    "b2": "Fortgeschritten (CEFR B2): komplexe Texte, abstrakte Themen, Partizipien und Gerundien",
    "c1": "Kompetente Sprachverwendung (CEFR C1): anspruchsvolle Fach- und Stiltexte, Idiomatik, Register",
}


def call(prompt, retries=4):
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.7},
    }).encode()
    for n in range(retries):
        req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = json.load(r)
            return json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            print(f"  HTTP {e.code}: {msg}")
            if e.code in (429, 500, 503):
                time.sleep(20 * (n + 1)); continue
            return None
        except Exception as e:
            print("  Fehler:", e); time.sleep(10)
    return None


SCHEMA = """Antworte NUR mit JSON in genau dieser Form (alle Texte auf Russisch bzw. Deutsch wie angegeben):
{
 "lesson": {"title": "russischer Titel", "title_de": "deutscher Titel", "goals": ["3 Lernziele auf Deutsch"],
   "vocab": [{"ru":"","tr":"Aussprache in lateinischer Lautschrift mit Betonung","de":"","topic":"Thema"}] (8 Einträge),
   "grammar": {"title":"","text":"Erklärung auf Deutsch, 2-4 Sätze","examples":[{"ru":"","de":""}] (3 Einträge)},
   "dialog": [{"who":"Name","ru":"","de":""}] (4-6 Zeilen),
   "exercises": 3 Übungen,
   "homework": ["2 kurze Aufgaben auf Deutsch"]},
 "reading": 2 Lesetexte: {"title":"russisch","type":"Textsorte deutsch","text_ru":"","text_de":"","questions": 3 Übungen},
 "listening": 2 Hörtexte: {"title":"russisch","type":"Dialog/Nachricht/Durchsage…","lines":[{"who":"","ru":"","de":""}],"questions": 2-3 Übungen},
 "vocab": 10 weitere Vokabeln zum Thema (Format wie oben, mit "topic"),
 "exercises": 6 allgemeine Übungen (Vokabeln und Grammatik des Themas)
}
Übungsformat: {"type":"mc","q":"Frage auf Deutsch","options":["A","B","C"],"answer":<Index der richtigen Option, 0-basiert>}
oder {"type":"fill","q":"Aufgabe mit Lücke ___","answer":"russische Lösung in Kleinbuchstaben"}.
Bei mc genau EINE richtige Option; die richtige Position variieren. Bei fill nur eindeutige Lösungen verwenden."""


def make_prompt(lv, topic, avoid, problems=None):
    p = (f"Du bist Russischlehrer für deutschsprachige Lernende. Erstelle neues Lernmaterial für das Niveau {lv.upper()} – {DESC[lv]}.\n"
         f"Wochenthema: {topic}.\nVermeide diese bereits vorhandenen Titel: {avoid}.\n"
         "Das Russisch muss grammatisch korrekt, natürlich und dem Niveau angemessen sein. Keine erfundenen Fakten. "
         "Keine Namen realer Privatpersonen. Politisch neutral.\n" + SCHEMA)
    if problems:
        p += f"\nDie letzte Fassung hatte diese Probleme, vermeide sie: {problems}"
    return p


def assign_ids(lv, c):
    L = c["lesson"]; base = f"{lv}-{STAMP}"
    L["id"] = base + "-l"
    for k, ex in enumerate(L.get("exercises", [])): ex["id"] = f"{base}-l-e{k}"
    for k, r in enumerate(c.get("reading", [])):
        r["id"] = f"{base}-r{k}"
        for j, ex in enumerate(r.get("questions", [])): ex["id"] = f"{r['id']}-q{j}"
    for k, r in enumerate(c.get("listening", [])):
        r["id"] = f"{base}-h{k}"
        for j, ex in enumerate(r.get("questions", [])): ex["id"] = f"{r['id']}-q{j}"
    for k, ex in enumerate(c.get("exercises", [])): ex["id"] = f"{base}-u{k}"


def review(lv, c):
    r = call("Du bist muttersprachlicher Russischlehrer und Lektor. Prüfe dieses Lernmaterial (Niveau "
             f"{lv.upper()}) streng auf: Grammatikfehler im Russischen, falsche Übersetzungen, falsche Betonung/Aussprachehilfe, "
             "falsche Lösungen bei den Übungen (answer-Index!), mehrdeutige Aufgaben, sachliche Fehler.\n"
             'Antworte nur als JSON: {"ok": true|false, "problems": ["konkrete Probleme"]}\n\n' + json.dumps(c, ensure_ascii=False))
    if not isinstance(r, dict): return False, ["Prüfung lieferte kein Ergebnis"]
    return bool(r.get("ok")), r.get("problems", [])


def generate_level(lv):
    path = os.path.join(ROOT, "data", lv + ".json")
    d = json.load(open(path, encoding="utf-8"))
    plan = json.load(open(os.path.join(os.path.dirname(__file__), "plan.json"), encoding="utf-8"))[lv]
    topic = plan[len(d.get("lessons", [])) % len(plan)]
    avoid = "; ".join(l["title_de"] for l in d.get("lessons", []))
    problems = None
    for attempt in range(2):
        print(f"[{lv}] Versuch {attempt+1}, Thema: {topic}")
        c = call(make_prompt(lv, topic, avoid, problems))
        if not isinstance(c, dict) or "lesson" not in c: problems = "ungültiges JSON-Format"; continue
        try:
            assign_ids(lv, c)
            cand = {"lessons": [c["lesson"]], "reading": c.get("reading", []), "listening": c.get("listening", []),
                    "vocab": c.get("vocab", []), "exercises": c.get("exercises", [])}
        except Exception as e:
            problems = f"Strukturfehler: {e}"; continue
        errs = validate_level(cand, lv)
        if errs: problems = "; ".join(errs[:6]); print("  Validierung:", problems); continue
        ok, pr = review(lv, cand)
        if not ok: problems = "; ".join(map(str, pr[:6])); print("  Lektorat:", problems); continue
        known = {x["ru"] for x in d.get("vocab", [])}
        cand["vocab"] = [x for x in cand["vocab"] if x["ru"] not in known]
        d.setdefault("lessons", []).extend(cand["lessons"])
        d.setdefault("reading", []).extend(cand["reading"])
        d.setdefault("listening", []).extend(cand["listening"])
        d.setdefault("vocab", []).extend(cand["vocab"])
        d.setdefault("exercises", []).extend(cand["exercises"])
        tmp = path + ".tmp"
        json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        os.replace(tmp, path)
        print(f"[{lv}] OK – neue Inhalte gespeichert.")
        return True
    print(f"[{lv}] ÜBERSPRUNGEN (kein fehlerfreies Ergebnis).")
    return False


def generate_landeskunde():
    path = os.path.join(ROOT, "data", "landeskunde.json")
    d = json.load(open(path, encoding="utf-8"))
    titles = "; ".join(a["title"] for a in d.get("articles", []))
    lvl = ["A2", "B1", "B2", "C1"][len(d.get("articles", [])) % 4]
    c = call(f"Schreibe einen Landeskunde-Lesetext über Russland oder die russischsprachige Welt (Geografie, Geschichte, Kultur oder Gesellschaft) auf Niveau {lvl}. "
             f"Nur gesicherte Fakten, neutral. Bereits vorhanden: {titles}. Antworte nur als JSON: "
             '{"title":"russisch","level":"' + lvl + '","topic":"Geografie|Geschichte|Kultur|Gesellschaft","text_ru":"","text_de":"deutsche Übersetzung",'
             '"questions":[3 Übungen: {"type":"mc","q":"deutsch","options":[3 Strings],"answer":<Index>}]}')
    if not isinstance(c, dict): print("[landeskunde] kein Ergebnis"); return
    c["id"] = f"lk-{STAMP}"
    for j, ex in enumerate(c.get("questions", [])): ex["id"] = f"{c['id']}-q{j}"
    cand = {"reading": [{"id": c["id"], "text_ru": c.get("text_ru", ""), "text_de": c.get("text_de", ""), "questions": c.get("questions", [])}]}
    errs = validate_level(cand, "landeskunde")
    if errs: print("[landeskunde] Validierung:", errs[:4]); return
    ok, pr = review(lvl.lower(), cand)
    if not ok: print("[landeskunde] Lektorat:", pr); return
    d["articles"].append(c)
    tmp = path + ".tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, path)
    print("[landeskunde] OK")


def main():
    if not KEY:
        print("GEMINI_API_KEY fehlt – siehe ANLEITUNG.md"); sys.exit(2)
    levels = [a for a in sys.argv[1:] if a in LEVELS] or LEVELS
    results = {}
    for lv in levels:
        results[lv] = generate_level(lv); time.sleep(5)
    if not sys.argv[1:]: generate_landeskunde()
    print("Zusammenfassung:", results)
    if not any(results.values()): sys.exit(3)


if __name__ == "__main__":
    main()
