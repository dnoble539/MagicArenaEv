# Design: Frontend für magic-arena-ev

Entwürfe aller Seiten und Zustände: [Design-Leinwand „Magic Arena EV“](https://claude.ai/artifact/ByZERyHpRUc7EMpZtNneQk)
(privat, nur für den Eigentümer sichtbar). Übersicht, Detail und Anlegen sind dort
bedienbar.

Figma war in der Arbeitsumgebung nicht angebunden, deshalb entstand der Entwurf auf
einer vergleichbaren Design-Leinwand.

## Idee

Ein ruhiges, helles Werkzeug, bei dem eine Frage im Mittelpunkt steht: Lohnt sich
dieses Event?

- **Bilanz-Punkte** sind das wiederkehrende Motiv: gefüllte Punkte für Siege,
  Kreuze für Niederlagen, wie die Bilanz in einem Arena-Event. Sie stehen immer
  neben der Zahl, nie statt ihr, und sind für Screenreader ausgeblendet.
- **Grün und Rot gehören dem EV.** Rot erscheint sonst nur bei Fehlern, Grün nur in
  der Erfolgsmeldung. Akzentfarbe ist Kobaltblau.
- Keine Logos, Kartenbilder oder Symbole aus Magic: The Gathering. Die
  Währungssymbole sind selbst gezeichnet.

## Farben

Kontraste berechnet, Mindestwert nach WCAG 2.2 AA in Klammern.

| Verwendung | Farbe | auf | Kontrast |
|------------|-------|-----|----------|
| Text | `#141B2D` | Grund `#F3F5F9` | 15,7 (4,5) |
| Nebentext | `#525C75` | Fläche `#FFFFFF` / Grund | 6,7 / 6,1 (4,5) |
| Link | `#213AA3` | Grund | 8,8 (4,5) |
| Button, Balken, Fokusring | `#2B4ACB` | Weiß | 7,1 (4,5) |
| EV positiv | `#15703C` | Fläche / `#E4F4EA` | 6,2 / 5,4 (4,5) |
| EV negativ, Fehler | `#B3261E` | Fläche / `#FCECEB` | 6,5 / 5,7 (4,5) |
| Hinweis | `#704600` | `#FFF3D9` | 7,4 (4,5) |
| Feldrahmen | `#78829B` | Fläche / Grund | 3,8 / 3,5 (3) |
| Gem-Symbol | `#0E7C86` | Fläche | 5,0 (3) |

Trennlinien (`#D8DDE8`) und Platzhalter (`#E3E7EF`) sind reine Dekoration.

## Schrift und Maße

- Überschriften: Bricolage Grotesque 700. Alles andere: Inter 400/500/600. Beide
  unter der SIL Open Font License, im Projekt mitgeliefert.
- Fließtext 16 px, kleinste Schrift 14 px. Zahlen in Spalten mit gleich breiten
  Ziffern.
- Inhalt höchstens 1120 px breit, Karten mit 16 px Radius, Felder mit 10 px.
- Buttons und Felder mindestens 44 px hoch. Links im Text und in Tabellen mindestens
  24 px (WCAG 2.5.8).

## Verhalten

| Element | Regel |
|---------|-------|
| Listenzeile | Der Name ist der Link, die ganze Zeile ist klickbar |
| Tabellen | Spaltenbreiten nach Inhalt, in einem Container mit `overflow-x: auto`. Nie Inhalte abschneiden: Eine angeschnittene Zahl liest sich falsch |
| Lange Namen | Umbruch an jeder Stelle (`overflow-wrap: anywhere`); ab 60 Zeichen kleinere Überschrift |
| Winrate | Übernahme bei blur und Enter. Beim Nachladen bleibt das Ergebnis stehen: EV und Beschriftungen in Nebentext-Farbe, Balken in `#78829B`, daneben „Wird berechnet …“. Keine Deckkraft, sie zerstört den Kontrast |
| EV-Zahl | Ab 11 Zeichen kleinere Schrift |
| Graph | Ein Farbton. Alle Balken beschriftet, solange jeder mindestens 50 px Platz hat; sonst nur der erste höchste und die volle Siegzahl, weitere beim Überfahren oder Antippen. Wird es eng, steht nur jede zweite oder dritte Siegzahl an der Achse. Beschriftungen sind weiß hinterlegt |
| Kein Wechselkurs | Winrate, EV und Graph entfallen, die Meldung nennt die Währungen, die Tabelle zeigt nur Preise |
| Platzhalter beim Laden | Gleiche Spalten und Höhen wie der Inhalt, damit nichts springt |
| Anlegen | Max. Siege und Niederlagen zuerst, auch am Handy nebeneinander. Neuer Geldpreis übernimmt die zuletzt gewählte Währung |
| Enter im Betragsfeld | Springt zum Betrag der nächsten Siegzahl und legt ihn bei Bedarf an. Enter sendet das Formular nie ab, denn Speichern ist endgültig |
| Aktionsleiste | Klebt am unteren Rand: Speichern, Abbrechen, Serverfehler, Anzahl der Fehler mit „Zum nächsten Fehler“, Kurzfassung der Hinweise (sie selbst stehen oft außerhalb des Fensters), Hinweis „lassen sich nicht ändern oder löschen“. `scroll-padding-bottom`, damit sie kein fokussiertes Feld verdeckt |
| Seite verlassen mit Eingaben | Rückfrage „Eingaben verwerfen?“, beim Schließen des Tabs die des Browsers |
| Fehler am Feld | Roter Rahmen (2 px), Symbol und Text; der Text ersetzt den Hinweis zum Wertebereich. Geprüft wird beim Verlassen und beim Speichern, nicht beim Tippen |
| Währungen | Gem- und Münzsymbol, `€`, `$`; in Auswahllisten zusätzlich ausgeschrieben |
| Bewegung | Nur Ladeanzeigen. Bei „Bewegung reduzieren“ sind sie praktisch aus |

## Barrierefreiheit

**Ansagen.** In `App.vue` steht dauerhaft eine unsichtbare `role="status"`-Region, ein
Composable `announce(text)` schreibt hinein. Angesagt werden Laden, Ergebnis
(„Erwartungswert bei 57 % Winrate: +338,36 Gems, im Schnitt ein Gewinn“),
Ladefehler, ungültige Winrate, neue Fehler an einem verlassenen Feld, Anzahl der
Formularfehler, neu erschienene Hinweise und „Event gespeichert“. Beim Wechsel der
Seite oder Sprache wird die Region geleert.

**Fokus.**

| Auslöser | Fokus danach |
|----------|--------------|
| Seitenwechsel | `h1` (`tabindex="-1"`); sie existiert immer, auch beim Laden |
| Preis hinzugefügt | neues Betragsfeld bzw. neue Event-Auswahl |
| Preis entfernt | Button „Geldpreis“ derselben Siegzahl |
| Speichern mit Fehlern | erstes `[aria-invalid="true"]` in der Seite |
| „Erneut versuchen“ | Button bleibt beim Laden stehen, nach Erfolg auf die `h1` |
| Enter in der Winrate | bleibt im Feld; das Feld wird beim Laden nicht gesperrt |
| Speichern läuft | Button mit `aria-disabled` statt `disabled`, Felder bleiben frei (`:loading-auto="false"`) |

**Namen und Struktur.**

- Seitentitel je Seite: „Limited Championship – Magic Arena EV“.
- Zugängliche Namen enthalten den sichtbaren Text: „Geldpreis bei 3 Siegen
  hinzufügen“, „Betrag, Preis 1 bei 3 Siegen“, „Preis 1 bei 3 Siegen entfernen“.
- Ein `UFormField` je Bedienelement. Startgebühr und jede Siegzahl sind eine Gruppe.
- Doppelter Preis: Der Fehler steht am zweiten der beiden.
- Gem- und Münzsymbol tragen immer den Währungsnamen als unsichtbaren Text.
- Der Graph ist für Screenreader ausgeblendet, ein Satz verweist auf die Tabelle. Die
  Tabelle nennt ihre Winrate in der `caption`.
- Die Erfolgsmeldung nach dem Speichern steht fest unter der `h1`, kein Toast.

**Vorgaben von Nuxt UI, die zu schwach sind und überschrieben werden.**

- `--ui-border-accented: #78829B` (sonst 1,5:1), `--ui-text-dimmed: #525C75` (sonst
  2,6:1).
- Fokus überall `outline: 3px solid #2B4ACB; outline-offset: 2px`.
- Markierter Eintrag in Auswahllisten: weiße Schrift auf `#2B4ACB`.
- Windows-Kontrastmodus (`forced-colors`): Balken als SVG mit `currentColor`, echte
  Rahmen für Felder und Buttons, gewählte Sprache in `Highlight`.

axe erkennt fehlende Ansagen, Fokussprünge und Seitentitel nicht. Dafür gibt es
eigene Playwright-Tests.

## Review

Zwei Agenten haben den ersten Entwurf geprüft (Bedienbarkeit, Barrierefreiheit). Beide
gaben ihn mit Änderungen frei, ohne Blocker; die Regeln oben enthalten ihre Befunde.
Bewusst nicht übernommen, um den Aufwand klein zu halten:

- „Rückgängig“ nach dem Entfernen eines Preises: Es geht höchstens ein Betrag verloren.
- „Mehr anzeigen“ bei sehr langen Namen: Umbruch und kleinere Schrift genügen.

Drei weitere Agenten haben den fertigen Code geprüft (Logik, Barrierefreiheit und
Tests, Betrieb und Sicherheit), wieder ohne Blocker. Bewusst nicht übernommen:

- Scrollposition nach „Zurück“ zur Übersicht: erst bei sehr langen Listen spürbar.
- Enter nach einer gescheiterten Berechnung: „Erneut versuchen“ steht direkt daneben.
- Images per Digest festlegen: müsste gepflegt werden.
