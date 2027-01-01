# Plan: Frontend für magic-arena-ev

Status: von zwei Agenten geprüft (Anforderungen/Architektur und Betrieb), Befunde eingearbeitet. Das Design steht in [design.md](design.md).

## 1. Anforderungen

### Vorgegeben

| Nr. | Anforderung |
|-----|-------------|
| A1  | Übersichtsseite mit Liste aller Events: Name, max. Siege, max. Niederlagen, Startgebühr mit Währungssymbol |
| A2  | Jedes Event ist anklickbar und führt zur Detailseite |
| A3  | Button „Event anlegen“ führt auf eine eigene Seite |
| A4  | Anlegen: oben zwei Felder für max. Siege und max. Niederlagen |
| A5  | Anlegen: je möglicher Siegzahl (0 bis max. Siege) eine Zeile, in der Preise eingetragen werden |
| A6  | Preis-Events werden aus einem Dropdown gewählt, Namen alphabetisch sortiert |
| A7  | Speichern validiert zuerst im Frontend; nur wenn alles gültig ist, geht ein POST ans Backend |
| A8  | Detailseite lädt die Bewertung für Winrate 0,5, mit Ladeanimation |
| A9  | Graph: Wahrscheinlichkeit je Siegzahl |
| A10 | EV als Zahl, grün wenn positiv, rot wenn negativ |
| A11 | Winrate steht als 50 % in einem Eingabefeld; nach einer Änderung löst Verlassen des Felds (blur) einen neuen Request aus |
| A12 | Deutsch und Englisch |
| A13 | Fehlerbehandlung und Ladezustände auf jeder Seite |
| A14 | Barrierefrei, ausreichende Kontraste, mit geringem Aufwand |
| A15 | Frontend im eigenen Container, im selben Docker-Netzwerk wie das Backend |
| A16 | Erreichbar über eine Adresse ohne „localhost“, die auf den eigenen Rechner zeigt |
| A17 | Testgetrieben, mit festgelegten Qualitätsregeln |
| A18 | Open-Source-Designbibliothek; Flutter oder Vue.js mit begründeter Wahl |

### Aus dem Backend abgeleitet

- Ein Event braucht auch **Name** und **Startgebühr** (Betrag und Währung). Die
  Maske bekommt diese Felder zusätzlich zu A4.
- Der **EV** ist `expectedNetWinnings` (erwarteter Preiswert minus Startgebühr).
  Nur er kann negativ werden. Preiswert und Startgebühr stehen als Herleitung
  daneben.
- Nicht jede Währungskombination hat einen Wechselkurs (422). Kurse gibt es nur
  für €→Gems, $→€ und $→Gems. Solche Events lassen sich anlegen, aber nicht
  bewerten und auch nicht löschen.
- Texte in Fehlerantworten sind uneinheitlich: Bean Validation folgt dem
  `Accept-Language` des Requests, Domain-Meldungen sind immer englisch. Das
  Frontend übersetzt deshalb anhand des **Statuscodes** und zeigt Servertexte nur
  als Zusatz bei unerwarteten 400ern.
- Preise kommen nur nach Siegzahl sortiert an, innerhalb einer Siegzahl ist die
  Reihenfolge zufällig. Das Frontend sortiert fest: Geldpreise vor Preis-Events,
  dann Währung und Betrag bzw. Name.
- Ändern und Löschen gibt es im Backend nicht, also auch nicht im Frontend.

### Regeln für Eingaben

| Feld | Regel | Grund |
|------|-------|-------|
| Name | Pflicht, ohne Leerzeichen am Rand, höchstens 255 Zeichen | DB-Spalte; länger ergäbe einen 500er |
| Max. Siege | ganze Zahl 1 bis 15 | siehe unten |
| Max. Niederlagen | ganze Zahl 1 bis 7 | siehe unten |
| Startgebühr | 0 oder mehr, höchstens 2 Nachkommastellen, höchstens 999.999.999 | 0 ist gültig (Day 2); DB-Spalte `NUMERIC(19,4)` |
| Geldpreis | größer als 0, sonst wie Startgebühr | 0 wäre kein Preis |
| Preis-Event | Auswahl Pflicht | |
| Preise je Siegzahl | keine doppelten, Vergleich nach Zahlenwert | Backend lehnt sie ab (400) |
| Winrate | 0 bis 100 %, höchstens eine Nachkommastelle | |

**Warum 15 und 7?** Die MathLib rechnet Fakultäten mit `Long` und läuft ab 21!
über. Ab `maxWins + maxLosses > 22` liefert das Backend stillschweigend falsche
Wahrscheinlichkeiten, auch negative (nachgerechnet: 15/7 korrekt, 16/7 ergibt in
Summe 0,887). Mit 15 und 7 bleibt jede Kombination im gültigen Bereich, ohne dass
eine Regel über zwei Felder nötig ist. Reale Events liegen darunter. Die Ursache
muss in der MathLib behoben werden und gehört nicht zu diesem Vorhaben.

Zahlen werden nach der eingestellten Sprache gelesen („1.500“ ist deutsch 1500,
englisch 1,5). Nach dem Verlassen des Felds erscheint der Wert formatiert, damit
ein Irrtum vor dem Speichern auffällt.

### Entscheidungen zu offenen Punkten

| Frage | Entscheidung | Grund |
|-------|--------------|-------|
| Sprache | Browsersprache, sonst Englisch; Umschalter in der Kopfzeile; Wahl bleibt im `localStorage` | `<html lang>` und Seitentitel folgen der Sprache |
| Reihenfolge der Übersicht | Alphabetisch, wie im Dropdown | Neue Events stünden sonst immer unten |
| Nach dem Speichern | Weiter zur Detailseite des neuen Events, mit Erfolgsmeldung | Der EV ist das, was man danach wissen will |
| Max. Siege verringert, obwohl darüber Preise stehen | Zeilen verschwinden, Eingaben bleiben im Speicher und kommen beim Erhöhen zurück. Sie werden weder geprüft noch gesendet, ein Hinweis nennt sie | Beim Tippen von „12“ steht kurz „1“ im Feld, das darf nichts löschen |
| Max. Siege leer oder ungültig | Die letzte gültige Zeilenzahl bleibt | wie oben |
| Vorbelegung | 7 Siege, 3 Niederlagen, Währung Gems | Häufigster Fall (Premier Draft) |
| Abweichende Währungen | Hinweis im Formular, sobald eine Preiswährung (auch die eines Preis-Events) von der Startgebühr abweicht: Das Event ist ohne Wechselkurs nicht bewertbar. Blockiert nicht | Das Frontend kennt die Kurse nicht und baut sie nicht nach |
| Währungen innerhalb eines Preis-Events | Lösen im Formular keinen Hinweis aus | Ob das Preis-Event auswertbar ist, zeigt dessen eigene Seite. Sonst käme der Hinweis schon bei „Limited Championship“, das auswertbar ist |
| Enter im Winrate-Feld | Wirkt wie blur | |
| Blur ohne Änderung | Kein Request | A11: „Wird das Feld bearbeitet“ |
| Ungültige Winrate | Meldung am Feld, kein Request | |
| Ergebnis und Eingabe passen nicht zusammen | Das Ergebnis nennt immer seine eigene Winrate („bei 50 % Winrate“), gelesen aus der Antwort | Sonst stünde nach einem Fehler 60 % über dem EV für 50 % |
| Neue Winrate, während noch geladen wird | Alter Request wird abgebrochen, das gilt nicht als Fehler | Ein altes Ergebnis darf kein neues überschreiben |
| Preise auf der Detailseite | Stehen in der Tabelle neben den Wahrscheinlichkeiten | Die Tabelle ist ohnehin als Alternative zum Graphen nötig; sonst sähe man angelegte Preise nie wieder |
| EV-Farbe | Aus dem gerundeten, angezeigten Wert; genau 0 ist neutral. Zusätzlich Vorzeichen, Symbol und Text | Farbe darf nicht das einzige Merkmal sein (WCAG 1.4.1) |
| Sehr kleine Wahrscheinlichkeiten | „< 0,1 %“ | 0,0 % sähe nach unmöglich aus |

Bewusst nicht dabei: dunkles Design (nicht gewünscht, verdoppelt die Prüfungen),
Events ändern/löschen, Winrates pro Preis-Event (bietet das Backend noch nicht
an), Suche und Seitenaufteilung, Anmeldung. Zur Anmeldung sagt `CLAUDE.md`
„spätestens mit einem Frontend“. Solange die Container nur an `127.0.0.1` hängen, ist der
Verzicht vertretbar; vor einem Betrieb im Netz muss sie kommen.

## 2. Technologie

**Entscheidung: Vue 3 mit TypeScript, Nuxt UI 4 als Designbibliothek.**

### Vue statt Flutter

| Kriterium | Flutter Web | Vue 3 |
|-----------|-------------|-------|
| Barrierefreiheit | Zeichnet auf ein Canvas; die Struktur für Screenreader ist standardmäßig aus | Echtes HTML, das Screenreader, Tastatur und Browser-Zoom direkt verstehen |
| Erstes Laden | Allein die Engine ca. 1,2 bis 2,3 MB (komprimiert) | Laufzeit ca. 16 bis 27 kB, dazu die UI-Bibliothek |
| Formulare, Textauswahl | Nachgebaut | Browserstandard |
| Tests | axe und Playwright sehen nur die Semantik-Ebene | Vitest, Playwright und axe arbeiten direkt |
| Werkzeuge | SDK-Download 1,9 GB | Node-Download 41 MB |
| Sprache | Dart, näher an Java | TypeScript, ebenfalls statisch typisiert |

A14 (barrierefrei bei geringem Aufwand) entscheidet: Mit Vue ist das der
Normalfall, mit Flutter Zusatzarbeit. Flutter wäre die bessere Wahl, wenn native
Apps für Android und iOS geplant wären.

### Designbibliothek

| Bibliothek | Lizenz | Bewertung |
|------------|--------|-----------|
| **Nuxt UI 4** | MIT | Gewählt. Baut auf Reka UI (WAI-ARIA-Muster) und Tailwind auf, deutsche Texte enthalten, Formularprüfung mit zod, ohne Nuxt in Vue nutzbar |
| Vuetify 4 | MIT | Zweite Wahl. Solide, sieht aber nach Material Design aus |
| shadcn-vue | MIT | Maximale Freiheit, aber der Komponentencode gehört dann uns |
| PrimeVue 5 | kommerziell | Ausgeschlossen, braucht seit Version 5 einen Lizenzschlüssel |

### Weitere Bausteine

| Zweck | Wahl | Hinweis |
|-------|------|---------|
| Build | Vite 8, TypeScript `~6.0.3` | TypeScript 7 wird von `typescript-eslint` noch nicht unterstützt |
| Routing, Übersetzung | vue-router 5, vue-i18n 11 | |
| Validierung | zod 4 | Prüft die Antworten des Backends gegen die Typen aus `domain` |
| Tests | Vitest 5, Testing Library, MSW 3, Playwright mit axe | Playwright nutzt das installierte Edge |
| Laden von Daten | eigenes kleines Composable | Für vier Requests lohnt keine Bibliothek |
| Graph | eigenes SVG/HTML mit Tabelle als Alternative | Ein Balkendiagramm braucht keine Chart-Bibliothek |
| Laufzeit | Node 26 LTS zum Bauen, `nginx/nginx-unprivileged:1.30-alpine` zum Ausliefern | Node wird nur im Build gebraucht. Das bekanntere `nginxinc/…` ist archiviert |

Alle Abhängigkeiten der App haben freizügige Open-Source-Lizenzen (MIT, ISC,
Apache-2.0, BSD). Zwei reine Entwicklungswerkzeuge (axe-core, lightningcss) stehen
unter MPL-2.0, ebenfalls Open Source, und werden nicht ausgeliefert.

### Bekannte Stolpersteine

- Grün und Rot der Bibliothek verfehlen auf Weiß den Mindestkontrast (2,4:1 und
  3,8:1). Wir setzen eigene, dunklere Töne.
- Icons würden zur Laufzeit von einem fremden Server geladen. Wir bündeln sie, es
  gibt keine externen Requests (auch keine Google Fonts).
- Playwright unterstützt Windows 10 offiziell nicht mehr. Das wird gleich zu
  Beginn mit dem installierten Edge ausprobiert, nicht erst am Ende.
- `http://….test` ist kein „Secure Context“. `crypto.randomUUID` und
  `navigator.clipboard` gibt es dort nicht, im Entwicklungsserver aber schon. Eine
  ESLint-Regel verbietet sie.
- Auf dem Rechner liegt Node 14. `engines` und `engine-strict` verhindern eine
  versehentliche Installation damit.

## 3. Aufbau

```
frontend/
  Dockerfile, nginx/          Container
  e2e/                        Playwright gegen den echten Stack, mit axe
  src/
    api/                      HTTP-Client, DTO-Typen, ApiError
    domain/                   reine Funktionen ohne Vue: Geld, Winrate,
                              Event-Entwurf, Validierung, Sortierung
    composables/              Lade-/Fehlerzustand eines Requests
    components/               wiederverwendbare Bausteine
    pages/                    Übersicht, Anlegen, Detail, Nicht gefunden
    i18n/                     de, en, Formatierung
```

Abhängigkeiten zeigen wie im Backend nach innen: `pages → components →
composables → api/domain`. `domain` kennt weder Vue noch HTTP und liefert
Übersetzungsschlüssel statt Texte. Eine ESLint-Importregel erzwingt das.

| Route | Seite | Backend |
|-------|-------|---------|
| `/` | Übersicht | `GET /api/events` |
| `/events/new` | Anlegen | `GET /api/events` (Dropdown), `POST /api/events` |
| `/events/:id` (nur Ziffern) | Detail | `GET /api/events/{id}`, `GET /api/events/{id}/evaluation`, bei Preis-Events `GET /api/events` für deren Namen |

### Zustände

Ein Request ist `idle`, `loading`, `success` oder `error`. Beim Laden und im
Fehlerfall bleibt das letzte erfolgreiche Ergebnis verfügbar. Event, Bewertung und
Namen der Preis-Events haben je einen eigenen Zustand.

| Situation | Anzeige |
|-----------|---------|
| Erstes Laden | Platzhalter in der Form des Inhalts (Skeleton), für Screenreader angesagt |
| Neue Winrate | Bisheriges Ergebnis bleibt in gedämpften Farben stehen, dazu Ladeanzeige; kein Springen |
| Fehler bei neuer Winrate | Meldung mit „Erneut versuchen“; altes Ergebnis bleibt mit seiner Winrate beschriftet |
| Kein Event vorhanden | Hinweis mit Button „Event anlegen“ |
| Laden: Netzwerk weg, 5xx, Antwort kein JSON | Meldung mit „Erneut versuchen“ |
| Unbekannte oder ungültige Event-ID | „Event nicht gefunden“ mit Link zur Übersicht |
| 422 | „Dieses Event lässt sich nicht auswerten“ mit den beteiligten Währungen; Eckdaten und Preise bleiben sichtbar |
| Namen der Preis-Events nicht ladbar | Ersatztext „Event #4“ |
| Anlegen: Eventliste fürs Dropdown nicht ladbar | Meldung mit „Erneut laden“; Geldpreise bleiben nutzbar |
| Anlegen: noch kein anderes Event | Hinweis statt leerem Dropdown |
| Speichern: Eingaben ungültig | Fehler an jedem Feld, Fokus auf das erste; kein Request |
| Speichern läuft | Button gesperrt mit Ladeanzeige, kein Doppelklick möglich |
| Speichern: 409 | Fehler am Feld „Name“, Fokus dorthin |
| Speichern: 400, 5xx, Netzwerk | Meldung am Formular, Eingaben bleiben. Erneut senden nur über „Speichern“ |

## 4. Container und Adresse

```
Browser ── http://magic-arena-ev.test ──► frontend (nginx, Port 80)
                                            ├─ /            statische Dateien
                                            └─ /api, /v3, /swagger-ui ──► backend:8080 ──► postgres:5432
```

- `docker-compose.yml` bekommt `backend` und `frontend`, alle Dienste im
  gemeinsamen Netzwerk `magic-arena`.
- Beide liegen im Compose-Profil `app`. `docker compose up -d` startet damit
  weiterhin nur Postgres für `bootRun`. Den ganzen Stack startet
  `docker compose --profile app up -d --build`.
- Projektname und Volume bleiben gleich, vorhandene Daten bleiben erhalten.
- **Backend-Image:** JRE 21 plus das auf dem Host gebaute `bootJar`. Ein JDK 21 ist
  dort ohnehin Pflicht; das spart über 1 GB für JDK-Image und Gradle-Cache (auf C:
  sind nur 5 GB frei). Der Java-Code bleibt unverändert.
- **Entwicklung:** Vite leitet `/api` an `localhost:8080` weiter, also an `bootRun`.

### nginx

- Reicht `/api`, `/v3` und `/swagger-ui` durch. Browser und API haben denselben
  Ursprung, **CORS ist nicht nötig**. Der Host-Header wird weitergegeben, sonst
  zeigt `Location` auf `http://backend`.
- Löst den Namen `backend` zur Laufzeit neu auf, sonst droht nach einem Neubau des
  Backends dauerhaft 502.
- `/assets/` ohne Fallback und dauerhaft cachebar (Dateinamen enthalten einen Hash).
  Alle anderen Pfade fallen auf `index.html` zurück, das nie gecacht wird.
- Sicherheitsheader: Content-Security-Policy ohne fremde Quellen, `nosniff`,
  `Referrer-Policy`. Inline-Styles müssen erlaubt sein, Nuxt UI braucht sie.

### Start und Ausfall

- Healthchecks: Postgres per `pg_isready`, Backend per `GET /api/events`, Frontend
  über eine eigene statische Antwort.
- Nur das Backend wartet auf Postgres. Das Frontend wartet nicht auf das Backend:
  Fällt es aus, sieht man die Fehlerseite statt „Verbindung abgelehnt“.
- Kein `restart`: Mit `on-failure` startete Docker das Backend nach einem Neustart des
  Rechners von selbst, aber ohne Postgres.
- Container laufen ohne root und ohne zusätzliche Rechte. Das Backend veröffentlicht keinen Port, so kollidiert
  es nicht mit `bootRun`. Alle veröffentlichten Ports hängen nur an `127.0.0.1`,
  künftig auch der von Postgres (bisher im ganzen LAN erreichbar). `bootRun` lauscht
  dagegen wie bisher auf allen Netzwerkadressen.

### Adresse

- `.test` ist für lokale Zwecke reserviert (RFC 6761) und kann nie eine echte
  Domain werden. `.dev` und `.app` erzwingen HTTPS, `.local` gehört mDNS, Dienste
  wie `localtest.me` brauchen fremdes DNS.
- Nötig ist einmalig `127.0.0.1 magic-arena-ev.test` in der hosts-Datei. Ein Skript
  trägt das ein (wiederholbar, mit Rückgängig-Option). Es braucht Admin-Rechte und
  wird deshalb **vom Nutzer** gestartet.
- Bis dahin funktioniert `http://magic-arena-ev.localhost` ohne Einrichtung.
- Der Port ist über `FRONTEND_PORT` änderbar, Standard 80.

## 5. Qualitätsregeln

`npm run check` prüft alles, was ohne Docker geht. `npm run test:e2e` prüft gegen
den echten Stack.

| Regel | Erzwungen durch |
|-------|-----------------|
| Test zuerst: Jede Fachfunktion und jede Komponente mit Verhalten beginnt mit einem fehlschlagenden Test | Arbeitsweise, Review |
| TypeScript `strict`, kein `any`, keine Non-null-Assertions | `vue-tsc`, ESLint |
| Keine Warnungen; Regeln für Vue, TypeScript und Barrierefreiheit | ESLint |
| Schichten: `domain` importiert weder Vue noch `api` | ESLint-Importregel |
| Einheitliche Formatierung | Prettier |
| Zeilenabdeckung mindestens 80 %, wie im Backend | Vitest |
| Kein sichtbarer Text im Code; `de` und `en` haben dieselben Schlüssel | ESLint, Test |
| Tests greifen über Rolle und Beschriftung zu, wie ein Screenreader | Review |
| Antworten des Backends passen zum erwarteten Format | zod an der API-Grenze; Testdaten stammen aus echten Antworten |
| Keine axe-Verstöße (WCAG 2.2 A/AA) auf jeder Seite und in jedem Zustand | Playwright mit vorgegebenen Antworten, dadurch auch Leer-, Lade- und Fehlerzustände |
| Komponenten höchstens etwa 200 Zeilen, Logik in `domain` oder Composables | Review |

Die e2e-Tests laufen in einem **eigenen Compose-Projekt** (`magic-arena-e2e`) mit
Wegwerf-Datenbank im Arbeitsspeicher und eigenem Port. Das Backend kann nichts
löschen, Test-Events blieben sonst für immer in der echten Datenbank.

## 6. Vorgehen

Nach jedem Schritt prüfen unabhängige Agenten das Ergebnis. Weiter geht es erst,
wenn alle schweren Befunde behoben sind.

| Schritt | Ergebnis | Review |
|---------|----------|--------|
| 1. Plan | dieses Dokument | Anforderungen/Architektur, Betrieb |
| 2. Design | Entwürfe aller Seiten und wichtigen Zustände auf einer Design-Leinwand, Farb- und Kontrasttabelle in `design.md` | Bedienbarkeit, Barrierefreiheit |
| 3a. Grundgerüst | Projekt, Qualitätswerkzeuge, Playwright-Probe mit Edge, API-Client, Fachlogik, i18n | |
| 3b. Seiten | Übersicht, Detail, Anlegen | |
| 3c. Container | Dockerfiles, Compose, nginx, Adresse | |
| 4. Zusammenspiel | e2e-Tests gegen den echten Stack | Korrektheit, Barrierefreiheit/Tests, Betrieb/Sicherheit |
| 5. Abschluss | README und `CLAUDE.md` aktualisiert | |
