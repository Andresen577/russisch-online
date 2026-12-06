# Anleitung: Ausbau von РУССКИЙ ОНЛАЙН

## 1. Neue Dateien in dein Repository bringen
1. Entpacke das ZIP auf deinem Computer.
2. Öffne dein Repository `russisch-online` auf github.com → **Add file → Upload files**.
3. Ziehe den **Inhalt** des Ordners hinein (index.html, Ordner css, js, data, scripts, .github). Wichtig: Der Ordner `.github` ist auf manchen Systemen unsichtbar; unter macOS mit Cmd+Shift+. einblenden, unter Windows „Ausgeblendete Elemente“ aktivieren.
4. Bestehende Dateien überschreiben, dann **Commit changes**.
5. Nach 1–2 Minuten ist die Seite aktualisiert (Strg+F5 zum Neuladen).

## 2. Freitags-Automatik einschalten
1. Gratis-Schlüssel holen: https://aistudio.google.com → **Get API key**.
2. Im Repository: **Settings → Secrets and variables → Actions → New repository secret**
   Name: `GEMINI_API_KEY`, Wert: dein Schlüssel.
3. **Settings → Actions → General → Workflow permissions** → „Read and write permissions“ aktivieren.
4. Test: Reiter **Actions → „Wöchentliche neue Lerninhalte“ → Run workflow**. Nach einigen Minuten erscheint ein Commit „Neue Lerninhalte …“.
5. Danach läuft es jeden Freitag von selbst.

Pro Lauf entstehen pro Niveau: 1 Lektion, 2 Lesetexte, 2 Hörtexte, 10 Vokabeln, 6 Übungen, dazu 1 Landeskunde-Artikel.

## 3. Qualitätssicherung (automatisch)
- `scripts/validate.py` prüft Struktur, eindeutige IDs, gültige Lösungen.
- Ein zweiter KI-Durchgang prüft Russisch, Übersetzung und Lösungen. Fällt Material durch, wird es verworfen und nichts veröffentlicht – die Seite bleibt dann unverändert.
- Eine Fehlerfreiheit kann trotzdem nicht garantiert werden. Empfehlung: Stichproben und eine Fehler-Meldeadresse auf der Seite.

## 4. Platzhalter ausfüllen (wichtig vor der öffentlichen Nutzung)
In `js/app.js` die Funktionen `pAbout`, `pImpressum`, `pDatenschutz`: Name, Anschrift, E-Mail eintragen. Für Deutschland ist ein Impressum Pflicht.

## 5. Grenzen
- Audio ist die Sprachausgabe deines Browsers (ru-RU). Auf manchen Geräten fehlt eine russische Stimme – dann erscheint keine Wiedergabe.
- Das Gratis-Kontingent der Gemini-API kann sich ändern. Falls der Modellname nicht mehr gilt, im Workflow `GEMINI_MODEL` als Umgebungsvariable setzen.
- Videos: In einer Lektion `"video": "YOUTUBE_ID"` ergänzen, dann erscheint der Player.

## 6. Lokal testen
`python -m http.server 8000` im Ordner starten, dann http://localhost:8000 öffnen (direktes Öffnen der HTML-Datei lädt keine Daten).
