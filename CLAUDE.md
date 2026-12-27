# Training Guy Dashboard – Uleedung fir Claude Code

Persönlechen Trainings-Dashboard vum Guy (Laafen, Vëlo, Kraft, Schwammen). Statesch Säit iwwer **GitHub Pages** vum Branch `main` (Root). All Push op `main` geet bannent 1–2 Minutte live, et gëtt keng Freigab. Dofir all Ännerung virum Push gutt nokucken.

- Guy: https://pugu-prog.github.io/training-guy-dashboard/
- Trainer (read-only): https://pugu-prog.github.io/training-guy-dashboard/trainer.html
- Kommunikatioun mam Guy an all Texter op der Säit: **Lëtzebuergesch**. De Guy schreift kuerz Korrekturen; Diagnos, Editéieren, Verifikatioun an Push mécht Claude eegestänneg.

## ⚠️ Zwee Pläng – fest Zouuerdnung (Guy, 29.11.2026)

- **An dëse Dashboard kënnt NËMME de perséinleche Plang `Guy 1.N.pdf`** (iCloud `Guy Training/Plang/`; N ass net onbedéngt d'Wochennummer).
- **`Programm SauerBeen NN`** (iCloud `Guy Training/Laafen Plang/`, NN = Kalennerwoch) ass de **Gruppeplang**. E gehéiert an
  d'Lafen-Auswerttool (SauerBeen-Chats), **ni** heihin (och net an `trainer.html` oder `training.ics`).
- Ier e Plang vun Hand publizéiert gëtt: an engem Saz froen („Datei X → Zil Y, richteg?“) an d'Jo ofwaarden, och wann
  den Optrag vun engem anere Chat kënnt. Passen Optrag an Datei net zesummen: froen, net bauen.
  (`wochewiessel.py` mat `Guy 1.N.pdf` bleift automatesch.)

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Guy-Usiicht (mat Jotform-iFrame, "Trainingsprogramm Guy, Woch N"-Kaart, .ics-Knäppchen) |
| `trainer.html` | Trainer-Usiicht: selwecht Struktur, **ouni** Jotform-iFrame/Reload-Knäppchen, mat "Trainer-Usiicht"-Tag, ouni Trainingsprogramm-Kaart |
| `data/current-week.json` | Steiert de Sync: aktuell Woch, 7 Datumer, Baselines |
| `sync_results.py` | Gëtt vun `.github/workflows/results-sync.yml` all 3 Stonnen (Cron `0 */3 * * *` UTC) gestart; schreift Jotform-Resultater an d'oppe Woch |
| `training.ics` | Statesche Kalenner fir déi aktuell Woch |
| `app.js`, `app.css` | Tab-Leiste, Heute-Kaart, Wochenring, Form-Ampel, Schong-Balken (béid Säiten). Liest nëmmen den Dag-Raster + `data/current-week.json` + `data/shoes.json`. No Ännerungen `?v=N` an béide HTML-Dateien eropsetzen. |
| `verlauf.js` | Tab Verlauf (béid Säiten), zënter 21.11. (Phase 3 Stufe A): Wochenbalken (12 Wochen, `WEEK_HISTORY`), Serie (Wochen mat ≥ 4 Deeg mat Resultat), Kalenner-Heatmap (aus Archiv-Wochen + aktueller Woch + `data/current-week.json`, antippen = Dag). Liest NËMMEN ëffentlech Daten, baut `<div id="verlaufExtra">` am `#tab-verlauf` (leer am HTML, net beréieren). Archiv-`<summary>` MUSS „Woch N &middot; D. - D. Monat JJJJ“ bleiwen (Datum gëtt dorausser gelies). No Ännerungen `?v=N`. |
| `eegen.js` | Eege Trainingen aus dem Guy senger App (Mark „Eegen“) op Heute, Woche an am Archiv (béid Säiten). Just uweisen, kuck „Eege Trainingen“ ënnen. No Ännerungen `?v=N` an béide HTML-Dateien. |
| `data/eegen.json`, `eegen_publizeieren.py` | Ëffentlech Kopie vun den eegene Trainingen. Gëtt AUTOMATESCH geschriwwen, net vun Hand änneren. |
| `data/shoes.json` | Schong-Kilometer (Numm, Modell, km, leschte Laf; keng Strava-Rohdaten). Gëtt AUTOMATESCH vun `~/Claude/Automatiounen/training-fit/shoes_update.py` geschriwwen (run.sh, all 30 Min., commit+push mam Mac-Git). Net vun Hand änneren. |
| `analyse.js`, `analyse.css` | Tab "Analyse" (béid Säiten): entschlësselt `data/analyse.enc.json` am Browser a mécht d'Charts. No Ännerungen `?v=N` an béide HTML-Dateien eropsetzen (Cache). |
| `data/analyse.enc.json` | FIT-Analyse, AES-256-GCM-verschlësselt (PBKDF2-SHA256, 600 000 Ronnen). Gëtt vun `analyse_verschlesselen.py` gemaach. |
| `analyse_verschlesselen.py` | Liest `~/Claude/Apps/training-fit-cloud/bericht/{sessions,jotform}-Guy.json` (vu `bericht.py`) a verschlësselt se. Passwuert tippt de Guy selwer (getpass) |
| `coros-zreck.html` | Réckspronk no der Coros-Umeldung an d'App „Training Guy“ (registréiert Redirect-Adress). Numm a Plaz net änneren, näischt dobäilueden. |
| `manifest.json`, Icons, `.nojekyll` | änneren net |

**Regel:** `index.html` an `trainer.html` ëmmer zesummen änneren (selwecht Day-Grid, Archiv, `WEEK_HISTORY`, Gesamt Iwwersiicht).

**Seitenopbau (zënter 21.11.2026, Phase 2 „Tabs“):** Kapp (h1, `.sub`) → 4 Panelen `<section class="tabpanel" id="tab-…">` am `.wrap` → Footer; **ënnen fixéiert Tab-Leiste** `<nav class="bnav" id="bnav">` (ausserhalb vum `.wrap`): **Heute · Woche · Verlauf · Analyse · Material** (Hash `#heute` `#woche` `#verlauf` `#analyse` `#material`; kee/onbekannte Hash = Heute, `#iwwersiicht` = Heute). Handy-Héichten: Heute ≈ 1 Écran, Woche ≈ 1200 px, Verlauf ≈ 1900 px, Material ≈ 1400 px. Inhalt:
- `#tab-heute`: nëmmen `<div id="heute">`, gëtt vun `app.js` gefëllt (Haut-Kaart aus dem Dag-Raster, Wochenring Sessiounen gemaach/geplangt + 7 Punkten, Form-Ampel NËMMEN wann de Analyse-Schlëssel um Apparat gespäichert ass (`window.TrainingAnalyse.silentForm()` aus `analyse.js`), aktuell Schong aus `data/shoes.json`). Keng `day`/`stat`-Klassen do dran, domat de Sync se net beréiert.
- `#tab-woche`: Titel „Trainingsprogramm Guy, Woch N“ + 3 Stats + **Dag-Raster** (`<div class="days" style="margin-top:16px;">`, NËMMEN EEN Kéier; `sync_results.py` schreift d'Resultater nëmmen hei).
- `#tab-verlauf`: `<div id="verlaufExtra">` (vun `verlauf.js` gefëllt) → „Auswertung“ → „Statistiken“ (`#statsDetails`, gëtt beim Wiesselen op den Tab opgemaach, dann zeechent d'Grafik) → „Gesamt Iwwersiicht“ → **Archiv** (NËMMEN ofgeschloss Wochen, 4 leschten eenzel, méi al am Block `#olderWeeks`; `<p class="empty" id="archive-hint">` ass de Schluss).
- `#tab-material`: „Schong“ (`#schuhe`, Balken pro Paar) → „Méi“ (`.menu-body`: Trainer-Link/iPhone-Hiwäis/Kalenner-.ics/Kraft-Programm; Trainer-Säit ouni Trainer-Link/iPhone/Kalenner) → „Resultater aginn“ (`#formDetails`, Jotform-iFrame erëscht beim Opmaachen, `data-src`; nëmmen index.html).
`wochewiessel.py` hänkt vun dëser Struktur of: 1. `<div class="stats">`-Block direkt virun `<div class="days" style="margin-top:16px;">` (mat Leerzeil dertëscht), `<h2>Archiv</h2>` … `<p class="empty" id="archive-hint">`, `WEEK_HISTORY`-Zeil „Woch N“ als lescht. D'`<section>`-Wrapper stinn mat 2 Leerzeechen Aréckung; **Inhalt net nei aréckelen**. Archiv-Entrée vun enger ofgeschlossener Woch: `<details class="week"><summary>Woch N &middot; …</summary>`, `week-comment`, `stats-mini`, `<div class="days">` (Dag-Kaarten op eng Zeil).

## Tab "Analyse" (verschlësselt)

- Zënter 21.11. (Phase 3 Stufe A): Kaart „Rampe a Belaaschtung“ (Rampenrate = Fitness-Änderung pro Woch, Akut:Chronisch = Middegkeet:Fitness als Korridor 0,8–1,3, hrTSS-Basis) an Sektioun „Bestleeschtungen“ (beschte Segment 1/5/10 km, Hallefmarathon aus `best_*_s` vun `bericht.py`, längste Laf/Vëlofaart, Trend lescht 90 Deeg). Nëmmen am verschlësselten Tab. **Stufe B (Daten statt HTML, `weeks.json`) ass NET gebaut** (zevill Risiko virum Wochewiessel).

- Tabs uewen: `<nav class="tabs">` mat `#iwwersiicht` / `#analyse`, Container `<div id="analyse"></div>` (gëtt vu JS gefëllt, keng `day`/`stat`-Klassen, domat de Sync en net beréiert).
- D'FIT-Donnéeën (Pulszonen, TSS, Drift, Watt) sinn Gesondheetsdonnéeën: **ni onverschlësselt** an dëse Repo. Passwuert ni an Dateien, Commits oder am Chat.
- Aktualiséieren geet **automatesch**: Workflow `analyse.yml` am privaten Repo `pugu-prog/training-fit` (no all FIT iwwer `fit.yml`, an all 3 Stonnen um :10, also 10 min nom Resultater-Sync). E rechent `bericht.py`, verschlësselt mam Secret `ANALYSE_PASSWUERT` a pusht `data/analyse.enc.json` mam Secret `DASHBOARD_TOKEN` ("Analyse aktualiséiert (automatesch)"). Nëmme bei neien Donnéeën gëtt e Commit.
- Vun Hand: `python3 analyse_verschlesselen.py` (Mac-Fënster fir d'Passwuert). Passt d'Passwuert net zur bestoender Datei, brécht d'Script of; neit Passwuert nëmme mat `--nei-passwuert` (dann och de Secret änneren).
- **Mobilitéit & Stabi** (Kuerzbefehl „Stabi FIT“, Notiz `Typ: Mobilitéit`): just an der Analyse (Kaart, Stonnen pro Woch, Minutte pro Dag), ni am Jotform an ni an den Dag-Kaarten.
- **Spazéieren** (FIT-Sport Goen/Wanderen, zënter 27.11.): erkannt aus dem FIT selwer (egal wéi eropgelueden). `bericht.py` setzt `sport: Spazéieren` a läscht Belaaschtung/Effizienz/Rekorder. Just an der Analyse (Kachel, Kaart km pro Dag, Tabell); zielt net bei Trainingsstonnen a Form, ni am Jotform/an den Dag-Kaarten.
- "Op dësem Apparat verhalen" späichert e net-exportéierbare WebCrypto-Schlëssel an der IndexedDB; "Spären" läscht en.
  Dee gespäicherte Schlëssel hänkt um **Salt** vun `analyse.enc.json`: `analyse_verschlesselen.py` muss dofir bei all Update den Salt vun der bestoender Datei behalen (nëmmen den IV ass nei), soss muss de Guy no all Sync (3 h) d'Passwuert nei tippen. Net erëm op `os.urandom` fir de Salt änneren, ausser bei `--nei-passwuert`. iOS (Safari an Homescreen-App hunn getrennte Späicher; ITP kann no 7 Deeg ouni Notzung läschen) brauch dann nach eemol d'Passwuert.

## Eege Trainingen (zënter 30.11.2026, vum Guy fräiginn: „ja sichtbar“)

- Wee: App „Training Guy“ → privat `training-fit/app/eegen-trainingen.json` → Workflow `eegen.yml` do (bei all Ännerung, Reserv all 3 Stonnen um :20; Secret `DASHBOARD_TOKEN`) → `eegen_publizeieren.py` → `data/eegen.json` hei → `eegen.js`. Siichtbar ongeféier 1–3 Minutten nom Späicheren.
- **Ëffentlech** sinn nëmmen `date`, `sport`, `minutes`, `note`, `movedFrom`. Näischt méi derbäisetzen ouni dem Guy säi Jo; keng Gesondheetsdonnéeën (d'App weist beim Notizfeld drop hin). Geläscht oder geännert Entréeë bleiwen an der ëffentlecher Git-Geschicht.
- Op „Heute“ gëtt et fir haut nëmmen EE Feld: déi eege Trainingen stinn an der Kaart vun haut (op engem oppenen Dag amplaz „Oppen“); eege Felder kréien nëmme méi spéit Deeg (Guy, 30.11.).
- Geännert a geläscht gëtt nëmmen an der App. De Plang vum Coach (HTML, `training.ics`) bleift onverännert: `eegen.js` setzt d'Felder eréischt am Browser dobäi (Klassen `eg-…`), dofir beréieren `sync_results.py` a `wochewiessel.py` se ni. Si zielen net bei Resultater, Wochenring oder Totalen.
- An der App selwer mécht `eegen.js` näischt (`window.ReactNativeWebView`): do weist d'App se mat „Änneren“.

## Ausgesinn zënter 27.12.2026 (vum Guy fräiginn)

- Heute: grousst gréngt Feld (`.hero`), Wocheleescht mat Sportsymbol an Hoken (`.strip`), Zuelen aus der leschter `WEEK_HISTORY`-Zeil (`.tiles`). Woch: Dag-Kaarten als Lëscht mat Datum a Symbol (`.wk`, dobäigesat vun `app.js`). Sonnepunkt un der Iwwerschrëft. Grousst Feld, Wocheleescht a Kaarten hunn d'Faarf vun der Sportaart (`.s-laaf`, `.s-velo`, `.s-schwamm`, `.s-kraft`, `.s-rescht`; Guy wëll d'Faarwen). D'HTML-Muster vum Sync bleift onverännert; `eegen.js` an d'App brauchen `.card.hd`, `.hd-top .type`, `.hd-desc`.

⚠️ D'App „Training Guy“ weist „Haut“ a „Woch“ zënter 27.12.2026 selwer a liest dofir `index.html` (Dag-Raster, Resultat-Blocken, `WEEK_HISTORY`) a `data/current-week.json` (`training-app-test/src/dashData.ts`). Ännert d'Muster, muss d'App matgoen.

## Externt

- **Jotform** Form `261891471293060` ("Training Guy - Resultater"): Felder Datum, Status (Gemaach/Ausgelooss), Grond, Aktivitéit (Laafen / Rad / Kraft / Schwammen), Phase (Warmup / Training / Race / Cooldown), Distanz (Komma), Zäit, Max HF, AVG HF, Elevatioun, Gefill (1–5), Bemierkung. Min HF ass zënter 15.07.2026 verstoppt (feelt bei neie Submissiounen, dat ass kee Feeler).
- API-Schlëssel: GitHub-Secret `JOTFORM_API_KEY`. Fir lokal ze testen: `export JOTFORM_API_KEY=...` (vum Guy froen; ni committen).
- **Trainingsplang-PDFs** (Lëtzebuergesch, vum Coach, ronn all Sonndeg): Google-Drive-Dossier "Training Guy" (ID `1p2U8mZdlpf268cg3Nnt5UKT_pICW3jo9`), oder de Guy gëtt den PDF direkt. Den PDF ass d'Wourecht fir wéi en Dag wéi eng Sessioun huet.

## Dag-Karten

Struktur (aktuell Woch, op e puer Zeilen):
```html
<div class="day laaf main">
  <div class="day-head"><span class="day-name">Mëttwoch</span><span class="badge">18:00</span></div>
  <span class="type type-laaf">Laafen</span>
  <div class="desc">4km
5x1600m (60s Paus)
2km</div></div>
```
Am Archiv steet déiselwecht Kaart op enger Zeil. `sync_results.py` fënnt Deeg iwwer `<div class="day ` + `<span class="day-name">Weekday</span>`. Dës Muster net änneren.

Typen (Klass op `.day` + Badge `.type-*`):
- `laaf`: Laafen, gréng `#1d9e75`
- `kraft`: Kraft, mof `#7f77dd`
- `velo`: Vëlo, orange `#ef9f27`
- `schwamm`: Schwammen, hellblo `#2fa8c9` (zënter 28.09.2026)
- `rescht`: Rescht/Congé, gro `#b4b2a9`

Sessioune mat Auerzäit (meeschtens déi 2 Haaptsessiounen) kréien zousätzlech `main` an e `<span class="badge">18:00</span>`.
Daagnimm: Méindeg, Dënschdeg, Mëttwoch, Donneschdeg, Freideg, Samschdeg, Sonndeg (PDF-Schreifweisen wéi "Freides"/"Samsdes" normaliséieren).
Zousaz an der Woch (z. B. "an och nach schwammen"): an der bestoender `.desc` mat `+ Schwammen: …` dobäischreiwen, keng nei Kaart.

## Resultat-Blocken (normalerweis mécht dat de Sync)

- Ausgelooss: `<div class="result result-off">Ausgelooss - {Grond}<span class="result-note">{Bemierkung}</span></div>`
- Gemaach: zouklappbar
```html
<details class="result result-done"><summary class="result-summary">&#10003; 12,47 km &middot; Laafen<span class="chev">&#9656;</span></summary><span class="result-note">1:13:38 Gesamt &middot; 96m Héicht<br>WU: 4,05 km &middot; 23:27 &middot; HF bis 160 (&#216; 153)<br>TR: …<br>CD: …<br>Gefill 3/5<br>Bemierkung1 &middot; Bemierkung2</span></details>
```
  Phase-Tags: Warmup→WU, Training→TR, Race→Race, Cooldown→CD. Bei e puer Sportarten op engem Dag gëtt et eng Zeil pro Sport ("Rad + Schwammen"). Nëmmen `&#10003;` an Text benotzen, keng Emojien a keng faarweg Punkten (de Guy huet dat ausdrécklech refuséiert).
  HF: `HF min-max (&#216; avg)` / `HF bis max (&#216; avg)` / `HF &#216; avg` / guer näischt. Dat muss mat `fmt_hf`/`fmt_hf_range` am `sync_results.py` iwwereneestëmmen.
- Wann een de Format ännert, muss en am Script **an** an dëser Datei geännert ginn.

## Wochewiessel (wann en neie PDF kënnt)

1. PDF liesen, Datumer Méindeg–Sonndeg vun der neier Woch bestëmmen, all Dag klasséieren.
2. **Al Woch ofschléissen** (an index.html + trainer.html):
   - Hir Resultater sinn schonn am Dag-Raster uewen (vum Sync). Op komplett kontrolléieren (Jotform); dono gëtt de Raster (Dag-Kaarten mat Resultater) d'Basis vum Archiv-Entrée.
   - Am neien Archiv-Entrée direkt nom `<summary>` e `<p class="week-comment">` mat 2–3 Sätz derbäisetzen: gemaach/ausgelooss, km pro Sport, Ø HF, Ø Gefill, wat an de Bemierkungen opfält.
   - Säin `<details>` ass zou (kee `open`).
   - Am `WEEK_HISTORY` déi definitiv Wäerter androen (laafen/velo/schwammen km, stonnen, total).
3. **Nei Woch bauen:**
   - Uewen: "Aktuell Woch: Woch N &middot; 5. - 11. Oktober 2026", d'Stats-Kaarten (Sessiounen, Laafdeeg, Haaptsessiounen) an den Day-Grid.
   - `index.html`: Kaart "Trainingsprogramm Guy, Woch N".
   - Archiv: d'ALT Woch kënnt als zouenen Entrée uewen an d'Archiv (Resultater aus dem Raster, Kommentar, `.stats-mini` mat den definitive Totalen); déi nei Woch kritt KENG Archiv-Kopie. Wochen am Archiv: déi 4 leschten eenzel, den Rescht am Block `#olderWeeks`. Al Woche **ni läschen**. (De Skript `wochewiessel.py` mécht dat automatesch: `insert_archive`.)
   - `WEEK_HISTORY` an **béide** Dateien: `{ label: "Woch N", laafen: 0, velo: 0, schwammen: 0, stonnen: 0, total: 0 }`.
4. ⚠️ **Bekannte Bug (scho 2× geschitt):** Ni Resultat-Markup (`<details class="result …">`, `result-off`) vun der aler Woch an déi nei Woch kopéieren. Déi nei Woch fänkt **ouni** Resultat-Blocken un, ausser et gëtt schonn eng richteg Submissioun mat engem Datum an där Woch.
5. **`data/current-week.json` aktualiséieren (Pflicht!):** `week_number`, `week_label`, 7 `days` (Format `YYYYMMDD`), `hours_baseline`/`km_baseline` = al Baseline + exakt Totale vun der ofgeschlossener Woch (aus de Submissiounen summéiert, net déi gerënnt Wäerter vun der Säit), `activity_baselines` d'selwecht pro Sport (velo=Jotform "Rad", laafen, kraft (nëmmen Stonnen), schwammen). D'Zomm vun de 4 km muss genee `km_baseline` ginn. Wann een dëse Schrëtt vergësst, schreift de Sync weider an déi al Woch.
6. **`training.ics`** nei generéieren: VCALENDAR/VTIMEZONE-Header behalen, een `VEVENT` pro Dag, `UID:training-{YYYYMMDD}-{index}@guy`. Mat Auerzäit: `DTSTART;TZID=Europe/Luxembourg:…T180000` + 1 h; ouni: `DTSTART;VALUE=DATE` / `DTEND;VALUE=DATE` (nächsten Dag). SUMMARY/DESCRIPTION escapen: `\` → `\\`, `;` → `\;`, `,` → `\,`, Zeilenëmbroch → literal `\n`. Richteg Zeilenëmbréch an engem Wäert hunn op iOS den Import futti gemaach.
7. "Gesamt Iwwersiicht" (Wochen, Gesamt Distanz/Stonnen, Vëlo/Laafen/Kraft/Schwammen) **net vun Hand änneren**. De Sync rechent se aus de Baselines.

Wann een een Dag am Plang ännert/tauscht: béid HTML-Dateien (aktuell + Archiv), `training.ics` (SUMMARY/DESCRIPTION tauschen, DTSTART an UID bleiwen um Kalennerdatum). Resultater bleiwen op hirem richtegen Datum.

## Push & Verifikatioun

- Virum Push: `git pull --rebase origin main`. De Bot commit all 3 Stonnen ("Resultater-Sync"), et kann also Konflikter ginn.
- Timing-Fal: Leeft e Sync, deen virun dengem Push ausgecheckt huet, nach no dengem Push weider, da rechent en nach mat der aler Script-Logik. Dat korrigéiert sech beim nächste Laf. Wann et direkt richteg muss sinn: Workflow manuell starten (`workflow_dispatch`).
- Virum Push: `git diff` liesen, besonnesch den Day-Grid vun der neier Woch (keng Resultater!).
- No dem Push: `curl -sL https://raw.githubusercontent.com/pugu-prog/training-guy-dashboard/<sha>/index.html | sha256sum` mat der lokaler Datei vergläichen.
- Python-Syntax-Check no Ännerungen um Script: `python3 -c "import ast;ast.parse(open('sync_results.py').read())"`.
- Lokal testen (mat API-Schlëssel): `JOTFORM_API_KEY=… python3 sync_results.py` an duerno `git diff`. **Net** onopgefuerdert pushen.

## Commit-Messagen

Kuerz, op Lëtzebuergesch, z. B. `Woch 14: archive Woch 13, start new week` oder `Woch 13: Méindeg Schwammen amplaz Rescht`.

## Geplangt: `.fit`-Import mat Detail-Usiicht (nach net gebaut)

Zil: `.fit`-Dateien (Auer/Vëlo-Computer) importéieren, fir **exakt km pro Dag** an eng **Detail-Usiicht pro Sessioun**.

- **Input:** De Guy leet `.fit`-Dateien an e Dossier (Virschlag `fit/`, iwwer GitHub-Web oder Handy eropgelueden). Eng GitHub Action (bestoend `results-sync.yml` erweideren oder en eegene Workflow) parst se, z. B. mat `fitdecode`/`fitparse`.
- **Zouuerdnung:** Sport (Laafen/Rad/Schwammen/…) an Datum aus der Datei → Dag an der oppener Woch, iwwer `data/current-week.json`. Dës Sessioun zielt an d'km/Stonnen-Totalen an an d'Baselines, genee wéi eng Jotform-Submissioun. **Keng Duebelzielung:** Wann et fir déiselwecht Sessioun och e Jotform-Entrée gëtt, eng kloer Reegel festleeën (z. B. `.fit` gewënnt bei km/Zäit/HF, Jotform liwwert nëmmen Gefill + Bemierkung).
- **Detail-Usiicht** (geet op, wann een um Resultat-Block vum Dag klickt):
  - Kaart mat der Streck (Leaflet + OpenStreetMap; Libs nëmmen vu cdnjs/jsdelivr)
  - Kurven: Häerzfrequenz an Tempo iwwer d'Zäit, beim Vëlo och Héichteprofil (Chart.js ass schonn agebonnen)
  - Splits pro km (Zäit, Ø HF, Héichtemeter); beim Schwammen pro Längt/Intervall
- **Privatsphär (wichteg, d'Säit ass ëffentlech):** Op der Kaart déi éischt an déi lescht ~300 m vun der Streck ewechloossen (sou datt de Start/Doheem net ze gesinn ass). Nëmmen eng reduzéiert, ofgeleet JSON pro Sessioun publizéieren (z. B. `data/sessions/YYYYMMDD-N.json`, Track ausgedënnt), **net déi rau `.fit`-Dateien**. Déi rau Dateien nom Veraarbechten aus dem Repo läschen oder ni committen (z. B. Upload an e privaten Drive/Release a just d'JSON publizéieren). Mam Guy ofklären, ier en Track live geet.
- `index.html` an `trainer.html` béid upassen; Resultat-Block-Format a Faarwen wéi uewen beschriwwen behalen.
- **Ufank:** Beim Guy no enger Beispill-`.fit` vum Laafen a vum Schwammen froen, an no sengem Apparat (Garmin/Polar/Wahoo/Apple …), ier eppes gebaut gëtt.

## Paket-Takt in diesem Projekt

- **Stand:** `data/current-week.json` an dës Datei. **Liwwerung:** Commit op `main` (`git pull --rebase origin main`), GitHub Pages ass no 1–2 Min. live. **Prüfung:** `git diff` liesen, Python-Syntax-Check, bei JS lokal am Browser (Mac + Handy-Gréisst), nom Push SHA-Verglach mat `curl`.
- Keng Versiounsnummer ausser `?v=N` bei `analyse.js`/`analyse.css` (béid HTML-Dateien). Keng Gegenprüfer-Agenten néideg, ausser bei Verschlësselung/Datenverloscht.

## Wochewiessel AUTOMATESCH (zënter 16.11.2026, ouni Claude, ouni Token)

- Script `~/Claude/Automatiounen/training-plan/wochewiessel.py`, gestart vun `~/Claude/Automatiounen/training-fit/run.sh` (launchd-Agent „Training FIT“, all 30 Min. + wann `FIT/` ännert; huet Full Disk Access fir iCloud). Log: `training-plan/wochewiessel.log`, Mac-Notifikatioun bei Erfolleg/Feeler.
- **Et steet ËMMER eng aktuell Woch um Dashboard (Guy, 30.11.2026: „Das muss immer möglich sein, dass da was steht“).** Ass haut no dem Sonndeg vun der aktueller Woch, gëtt déi nei Woch N gebaut: aus dem Plang `Plang/Guy 1.x.pdf`, soss als **oppe Woch** (7× „Oppen“ / „Gëtt vun Dag zu Dag decidéiert“, `"open": true` an `current-week.json`). Kënnt e Plang fir déi lafend oppe Woch no, gi just d'Deeg, Stats an `training.ics` ersat (Resultater bleiwen). **Zënter 14.12.2026 entscheet den Datum vum PDF, net d'Nummer:** Erstellungsdatum Freideg virdrun bis Donneschdeg an der Woch (`plan_for_week`); de Coach zielt anescht wéi den Dashboard ("Guy 1.23" war de Plang fir Woch 24).
- Seet de Guy an enger oppener Woch, wat un engem Dag drop steet, an d'Dag-Kaart vun der Hand androen (béid HTML + `training.ics`). E spéidere PDF fir déi Woch iwwerschreift dat.
- Beim Wiessel: al Woch finaliséieren (Jotform → Resultater, Kommentar aus Zuelen, Baselines), nei Woch aus dem PDF (pypdf, Deeg Meindes…Sonndes, Klassifikatioun laaf/velo/schwamm/rescht), `current-week.json`, `training.ics`, commit + push (Git-Login vum Mac, Jotform-Schlëssel aus Schlësselbund `jotform-api`).
- Ofhängegkeet: Mac un/wakeg; fir e Plang muss de PDF an `Plang/` landen (Guy kopéiert en dohinner). Net-erkannt Dag → Notifikatioun „kontrolléier …“. Test: `WW_REPO=<Klon op ale Stand> python3 wochewiessel.py --dry-run` (pusht näischt).
- Handaarbecht (Woch ouni Plang, Plang-Ännerung mëtt an der Woch) bleift wéi uewen beschriwwen.
- Den aale Scheduled Task `training-guy-wochewiessel` ass ofgeschalt, de Cowork-Skill `training-guy-dashboard-update` weist elo hei hin.

## Wochewiessel an der CLOUD (zënter 21.12.2026, ouni Mac)

- Skript `wochewiessel_cloud.py` + Workflow `.github/workflows/wochewiessel.yml` (GitHub Actions, Secret `JOTFORM_API_KEY`). Mécht dat selwecht wéi de Mac-Skript (Archiv, `WEEK_HISTORY`, Baselines aus Jotform, `current-week.json`, `training.ics`), baut op `sync_results.py` op.
- **Wee vum Plang (Standard):** De Guy leet `Guy 1.N.pdf` (nëmmen de persénleche Plang!) am Handy an de Google-Drive-Dossier „Training Guy“. Scheduled Task „Training guy: Plang aus Drive an Cloud-Wochewiessel“ (3× am Dag, 7:17/13:17/19:17) kopéiert de PDF-Text als `plang/Guy 1.N.txt` (1. Zeil `Erstellt: JJJJ-MM-TT` = Drive-Upload-Datum) an `main`; dee Push start de Workflow. Alternativ: PDF direkt an `plang/` eroplueden (github.com). iCloud geet net (kee Zougrëff vun der Cloud). Dossier `plang/` ass ëffentlech.
- **Woch vum PDF:** Erstellungsdatum (PDF-Metadaten, soss Commit-Datum): Freideg-Sonndeg = nächst Woch, Méindeg-Donneschdeg = dës Woch. Eng nei Woch gëtt NËMMEN gebaut, wann déi aktuell eriwwer ass (haut > Sonndeg); e fréie Plang waart am Dossier a gëtt vum Reserv-Cron (all 3 Stonnen, :20) opgeholl.
- Kee Plang bis Méindeg: oppe Woch (`"open": true`). E spéideren Upload ersetzt d'Dag-Kaarten, Resultater bleiwen. Op der lafender Woch (net oppen) ersetzt NËMME ee neien Upload/manuelle Start d'Kaarten, ni de Cron.
- Net erkannte Dag/Sport: Workflow feelt, näischt ännert sech, e Issue „Wochewiessel feelt“ kënnt per Email. Erfollegsmeldung: zouene Issue „Woch N: …“.
- Vun Hand: Actions → Wochewiessel → Run workflow (optional Plang-Datei). Lokal Test: `python3 wochewiessel_cloud.py --plan plang/X --today YYYY-MM-DD --offline --dry-run` (ouni Jotform, ännert keng Baselines).
- De Mac-Skript `wochewiessel.py` däerf net méi parallel lafen (soss Duebel-Wiessel): ofschalten.

## Schong (zënter 21.11.2026)

- **Zënter 21.12.2026 an der Cloud (ouni Mac):** `training-fit/shoes_config.json` (Master) + `training-fit/shoes_update_cloud.py`, gestart als Schrëtt vun `analyse.yml` (no all FIT, an all 3 Stonnen), schreift `data/shoes.json` hei (Commit „Schong-Kilometer aktualiséiert (automatesch)“). Selwecht Rechnen wéi de Mac-Skript (Resultat identesch geprüft). Neie Schong: Eintrag an `training-fit/shoes_config.json` + Label an `training-fit/schong.txt`. Ongeziilte Schong am FIT (net an der Config) gëtt net gezielt. Mac-Skript `shoes_update.py` ofschalten (soss Duebel-Commits).
- (Ältere Beschreiwung vum Mac-Wee:)
- Master: `~/Claude/Automatiounen/training-fit/shoes_config.json` (Paar-Lëscht mat Spëtznimm, Startkilometer = Strava-Gear-Totalen bis 20.11.2026, `baseline_from`, Warnung 600 km, rout 800 km, `legacy_overrides`). Ab `baseline_from` zielt `shoes_update.py` d'Kilometer aus den FIT-Sessiounen (`context.shoe` am Cloud-Klon `training-fit-cloud/sessions/Guy`). **Kee Strava-Abruff op der Säit** (Strava erlaabt keng ëffentlech Usiicht vun de Rohdaten).
- Dialog-/Kuerzbefehl-Lëscht: `state.json` „shoes“ (Mac) a `schong.txt` (Cloud), Format `Mark Modell Versioun – Spëtznumm` (`fit_feedback.split_shoe` schneit de Spëtznumm fir den PDF of). Neit Paar: Eintrag an `shoes_config.json` + Label an déi zwou Lëschten.
- Test: `python3 shoes_update.py --dry-run` (dréckt d'JSON, pusht näischt).
