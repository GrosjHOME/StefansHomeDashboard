# 🏠 Stefans Home Dashboard

Live-Dashboard für die Haustechnik in Wittenbach (Lauperswil BE): PV-Anlage,
Wallbox mit E-Auto, Holzschnitzelheizung und Boiler – dazu eine Solarprognose
mit Geräte-Empfehlungen. Rein clientseitig, ohne Build: eine HTML-Datei, die die
Daten direkt aus ThingSpeak und Open-Meteo lädt.

**➜ [Dashboard öffnen](https://grosjhome.github.io/StefansHomeDashboard/)** ·
aktualisiert sich im Takt des jeweiligen Loggers (die Seite lernt je Gerät aus den letzten Meldungen, wann die nächste Messung kommt, und ruft kurz danach ab – meist alle 60 s, bei der PV-Anlage nachts alle 3 Minuten; die Kopfzeile zählt rückwärts bis dahin, ist der Takt unbekannt oder bleibt die erwartete Messung aus, wird alle 60 s geladen) und sofort beim Zurückkehren in die App (die „Stand vor x s“-Hinweise an Grafiken und Gruppen zählen das Alter der Messung und ticken jede Sekunde) · als App installierbar (Android, Windows, iOS)

**Inhalt:** [Ansichten](#ansichten) · [Datenfluss](#datenfluss) ·
[Projektstruktur](#projektstruktur) · [ThingSpeak-Kanäle](#thingspeak-kanäle) ·
[Deployment](#deployment) · [Als App installieren](#als-app-installieren-pwa) · [Android-Widget](#android-widget-32) · [PV-Anteil am Laden](#pv-anteil-am-laden) ·
[PV-Morgenprognose](#pv-morgenprognose-cloudflare) · [Asche-Prognose](#asche-prognose-cloudflare) · [Schnitzel-Prognose](#schnitzel-prognose-cloudflare) · [Geräte-Zähler](#geräte-zähler-cloudflare) · [Wächter](#wächter-cloudflare) · [Monatsbericht](#monatsbericht-pi-skript) · [ID.3-Ladezustand (Tibber-Poller)](#id3-ladezustand-tibber-poller) ·
[Nutzung](#nutzung) · [Herkunft](#herkunft)

## Ansichten

| Tab | Was man sieht |
|---|---|
| 🏠&nbsp;**Übersicht** | **Heute auf einen Blick**, die Startseite (ohne `#tab` in der Adresse): sieben Kacheln, Tippen öffnet den Bereich · **PV** (Leistung jetzt, Energie heute; grün ab 1 kW; darunter **Wohin geht der Solarstrom heute** als schmaler Balken – grün Auto, blau Boiler, orange Grundlast des Hauses, grau Netz & sonstiges Haus – mit den kWh und dem **Tagesverlauf** (nur der laufende Tag, ab Beginn der PV-Erzeugung, gestapelt in denselben Farben; Umschalter **kW** = momentane Leistung, Mittel je 5 min, die Oberkante ist die PV-Leistung, bzw. **kWh** = aufaddiert seit dem Morgen, Wahl im Browser gemerkt; Antippen zeigt die Werte zur Uhrzeit). Auto und Boiler gleich gerechnet wie im Tab PV; Grundlast = Annahme je Monat aus dem Tab Nutzung (Dezember 0.7 kW), zählt nur, soweit nach Auto und Boiler PV übrig ist; der Rest ging ins Netz oder an weitere Geräte im Haus (ohne Hauszähler nicht zu trennen). Alle 10 min neu) · **Nutzung** (das Wichtigste der Tageskarten aus dem Tab Nutzung, gleich gerechnet: heute, solange das Solarfenster noch kommt, und morgen, am Abend morgen und übermorgen; je Tag kWh mit Sonnen-Symbol, Überschuss, Solarfenster, Ampel-Punkte für Waschmaschine 🧺, Geschirrspüler 🍽️, Tumbler 🌀, Auto 🚗 und Boiler 💧 – Programm und Dauer beim Darüberfahren – und was das Auto laden kann; Rand grün, wenn am ersten Tag alle Geräte passen, orange bei einem Teil; alle 5 min neu) · **Auto & Wallbox** (Akku in %, Reichweite, Wallbox lädt / eingesteckt / nicht eingesteckt; rot unter 20 %, orange unter 40 %) · **Boiler** (Mitte und unten, lädt; rot unter 40 °C, orange unter 45 °C) · **Heizung** (Feuer brennt oder nur noch Glut, Kessel oben, Abgas; rot unter 50 °C, orange unter 60 °C; ausserhalb der Heizsaison „Sommerpause", sind die Daten älter als 1 h „Zustand unbekannt") · **Aschebox & Bunker** (Füllstand und Tage bis voll bzw. bis zum Auffüllen, gleich gerechnet wie im Tab Heizung; öffnet die Heizung) · **Pumpwerk** (Zustand, Störung rot, Einschaltungen und Laufzeit heute). Der farbige linke Rand ist die Ampel; ist die neueste Meldung zu alt (PV und Boiler 45 min, Heizung 60 min, Auto 90 min, Pumpwerk 20 min), wird er grau mit „keine aktuellen Daten". Aktualisierung jede Minute, Aschebox und Bunker alle 10 min |
| ☀️&nbsp;**PV&#8209;Anlage** | Aktuelle Leistung gegen die Soll-Leistung aus der Prognose (Soll-Strich, Toleranzband ±10 %, mindestens ±0,5 kW, Farbverlauf orange → grün) · Energie heute/gestern/Monat/Jahr · **Sonnenstunden** im Zeitraum: eine Messung zählt als Sonne, wenn die PV mindestens 60 % dessen liefert, was die Anlage zur selben Viertelstunde an einem klaren Tag bringt (höchstes Viertelstunden-Mittel der letzten 21 Tage, darin stecken Jahreszeit, Neigung und Verschattung im Tal; unter 1 kW zählt nichts) – Nebel und Regen zählen so nicht mehr mit (früher: jede Minute über 500 W); in Klammern zum Vergleich die Sonnenscheindauer von Open-Meteo (Modell, WMO: direkte Sonne ab 120 W/m²); Viertelstunden-Mittel je Tag im Browser (`pv_q15u_…`, Viertelstunde nach Sonnenzeit = UTC, damit die Zeitumstellung den Bezug nicht verschiebt). Nach langer Nebelzeit ohne klaren Tag in den letzten 21 Tagen ist der Bezug zu tief und zählt eher zu viel · Leistungsverlauf (heute mit der Morgenprognose von 06:00, blau gestrichelt) · Energie nach Tagen (mit 3-Tage-Prognose und Min/Max desselben Kalendertags der Vorjahre), Monaten und Jahren (laufende Periode gegen Ø und Min/Max **aller** Jahre ab 2014) · PV-Arbeit je Jahr · Strom und Spannung je MPP-Tracker · Tracker-Strom mittags zur Verlust-Diagnose · **Leistungsfaktor** (Ertrag ÷ Einstrahlung aus dem Open-Meteo-Archiv, wetterbereinigt, in % von 2014–16) · **Wohin geht der Solarstrom?** (Fluss-Bild für Heute, Gestern, Monat, Jahr; bei **Monat** Auswahl von Jahr und Monat, bei **Jahr** Auswahl des Jahres, ab dem Anlegen des Boiler-Kanals; frühere Monate und Jahre mit der PV-Erzeugung wie bei der Energie nach Monaten und Jahren: PV-Erzeugung aus den Zählern der PV-Steuerung, aufgeteilt auf Boiler und Auto – deren PV-Teil wie bei «PV-Anteil Boiler» und «PV-Anteil am Laden» – und den Rest für Haus und Netz, der sich ohne Hauszähler nicht trennen lässt; die Tageswerte von Boiler und Auto teilen sich die Abrufe, für einen Monat holt sie die Ansicht selbst, fürs ganze Jahr der Knopf «Daten … laden» einmal) |
| 🚗&nbsp;**Wallbox** | Zwei Gruppen mit eigener Aktualität: **Wallbox** (Ladeleistung, PV-Ladevorgabe, Ladestrom-Vorgabe mit den Grenzen 6 A und 16 A gestrichelt, **Phasen** – 1- oder 3-phasig, Verbindung, geladene Menge) und **Auto** (VW ID.3 via Tibber: Ladezustand, Ziel, Reichweite, Verbindung = Stecker + Ladestatus, Restladezeit) · Verläufe · in der Grafik Ladestrom-Vorgabe ist die Linie orange = 1-phasig, blau = 3-phasig, grau = lädt nicht. **Eingänge:** Die Kachel zeigt, ob einer der fünf digitalen Eingänge der Wallbox den Strom begrenzt («Strom −100 % (IN5 Stromlimit 0 %)», rot) oder das Laden sperrt, sonst «keine Begrenzung» (grün). Die Werte meldet die Steuerung kodiert in Feld 2 (Kodierung im README von WallboxWeidmuller, Abschnitt «Digitale Eingänge der Wallbox»); die Funktion der fünf Eingänge steht in `WB_EINGAENGE` in `dashboard/index.html` und ist bei einer Änderung in der Wallbox-Konfiguration nachzuführen. **Phasen:** Meldet die Steuerung die Phasenzahl in Feld 2 (Phasenzahl ist der Anteil unter 10 des kodierten Werts), gilt diese. Sonst leitet das Dashboard sie her: Die Regelung (Repo WallboxWeidmuller) rechnet den Ladestrom (Feld 6) je nach Phasen anders aus der geglätteten Leistung (Feld 7); welche Rechnung Feld 6 trifft, ist die Phasenzahl, und zieht das Auto mehr, als 1-phasig geht, ist es 3-phasig. Die Werte der Regelung stehen an einer Stelle, `WB_REGEL` in `dashboard/index.html`, und müssen bei einer Änderung in `Config.h` der Wallbox nachgeführt werden **Veraltete Daten:** Schreibt die Steuerung nicht mehr in den Kanal (dort stehen dann nur noch die stündlichen HSH-Einträge), zeigt die Gruppe Wallbox die letzten bekannten Werte (bis 300 Einträge zurück) und ein rotes «⚠ veraltet – Stand vor …» ab 20 min Alter, statt leerer Kacheln. · **PV-Anteil am Laden** je Ladevorgang und Monat (siehe [PV-Anteil am Laden](#pv-anteil-am-laden)) |
| 🔥&nbsp;**Heizung** | **Kessel & Schnitzel** (Symbol: 🔥 Flamme = Feuer brennt, glühende Kohle = nur noch Glut; Kessel oben/mitte (unter Kessel oben Min/Max seit dem letzten Reset an der Steuerung; der Logger sendet beide abwechselnd in Feld 5), Abgas, Schnitzel-Füllstand, Temperatur vor dem Bunker) mit Veraltet-Warnung nur in der Heizsaison (Okt–Apr, sonst „Sommerpause") · **Brennbetrieb im Zeitraum**: Heizzyklen, Gluterhaltung (Glutstösse), Brennzeit, Ø Heizzyklus mit der **kürzesten Pause** darunter (vom Ende des Feuers bis zum Start des nächsten Heizzyklus; Feuer aus = Ende des Abgas-Hochplateaus, das Abgas liegt mehr als 15 K unter der Spitze des Zyklus, eine Doppelspitze bleibt ein Feuer; Start = Abgas mehr als 30 K über Kessel oben. Nicht das Zyklusende unter 20 K – das liegt bei dieser Heizung fast am Talboden kurz vor dem nächsten Start. Glutstösse zählen nicht, ein beim Zeitraumbeginn schon laufender Zyklus auch nicht), **Austragung** (h) und **Störungszeit Austragung** (min), **Auslastung** = Brennanteil des Zeitraums, direkt aus den Heizungsdaten gerechnet (in Klammern vorübergehend der Wert des ThingSpeak-Skripts „TS" zum Gegenprüfen) (**Brennzeit** = Beginn bis Feuer aus, das Auskühlen des Abgases zählt nicht; bei Kälte beginnt ein neuer Zyklus auch ohne Abkühlen unter Kessel + 20 K – siehe [Brennzeit und Auslastung](#brennzeit-und-auslastung). Zählung der Heizzyklen wie in HeizungTiba `docs/Heizzyklen-Auswertung-2010-2026.xlsx`: Abgas − Kessel > 30 K bis < 20 K, ab 60 s und 45 K, unter 5 min = Glutstoss; bei heissem Kessel zusätzlich Abgas-Sprung ab 30 K, der binnen 5 min abklingt) · **Heizzyklen & Gluterhaltung** (gestapelte Balken: unten Heizzyklen, oben Glutstösse, gezählt wie die Kennzahlen; Umschalter wie die PV-Energie: **Tage** = letzte 30 Tage je Tag, **Monate** = September bis Mai einer wählbaren Heizsaison, **Saisons** = je Heizsaison 1.9.–31.5.; bei Monaten und Saisons **Ø je Tag**, damit angebrochene und kurze Monate vergleichbar sind, Summen im Tooltip; blaue Linie rechts = **Heizzyklen je Heizgradtag** (20/12), zeigt, ob die Heizung bei gleicher Kälte öfter taktet – je Tag ab 2, je Monat/Saison ab 10 Heizgradtagen. Rot gestrichelt ganz rechts die **Ø Aussentemperatur** (Tagesmittel von Open-Meteo, bei Monaten und Saisons gemittelt über die gezählten Tage), auch im Tooltip und in der Notiz unter der Grafik. Violette Rauten mit gestrichelter Linie markieren die **Programmversionen** der Heizungssteuerung (Repo HeizungTiba, «Heizung Release note.txt», massgebend ist das Datum dort; nur Änderungen, die das Brennverhalten betreffen können) – der Tooltip nennt Version, Datum und Änderung, mehrere Versionen im selben Balken stehen als Zahl neben der Raute; bei Saisons zählt der Sommer zur folgenden Saison. Neue Versionen in `HEIZ_VERSIONEN` in `dashboard/index.html` nachführen. Die laufende Saison holt die Ansicht selbst, frühere Saisons der Knopf «Saison … laden» einmal (grosser Download), danach stehen sie auch in der Saison-Bilanz; Tageswerte im Browser, `hz_tag4_…` mit Glutstoss-Zählung `glut`, ältere Einträge ohne sie werden dafür einmal neu geholt) · Verläufe, darunter die **Temperatursteigung** (°C pro Minute von Kessel oben und mitte, über 6 min geglättet; Lesefehler der Fühler wie 0.0 oder -127 werden herausgefiltert) und der **Füllstand mit der Schnitzel-Austragung** (Feld 6 des Loggers: hellgrüner Streifen unten = Automatik an, blauer Bereich = Austragung läuft, Höhe = Füllmodus wenig/normal/viel, violett = von Hand, rot = Störung) · **Aschebox**: geschätzter Füllstand und voraussichtlicher Leerungstag aus der Brennzeit (Kapazität aus den eingetragenen Leerungen, Verbrauch voraus aus der Temperaturprognose), Knopf **Asche geleert** · **Schnitzel-Bunker** (20 m³): Füllstand aus der Laufzeit der Austragung, voraussichtlicher Tag zum Auffüllen (bei 10 %), Lagerbestand (80 m³), Knöpfe **Bunker aufgefüllt** und **Lager gefüllt** · darunter der **Verlauf** mit Umschalter *Asche / Schnitzel-Bunker / Lager / Saison* (letzte Leerungen, Auffüllungen, Lager-Einträge bzw. die **Saison-Bilanz** mit Vergleich zu früheren Wintern) · **🧹 Kessel-Reinigung**: Abgas-Spitze der Heizzyklen jetzt, nach und vor der letzten Reinigung, Anstieg seither (grün bis +20 K, orange bis +30 K, ab +30 K «Reinigung empfohlen»), ab 5 Tagen nach der Reinigung die Schätzung, wann +30 K erreicht sind; Grafik der letzten 30 Tage mit Raute am Reinigungstag; Knöpfe **Kessel gereinigt** und **Abgasfühler gereinigt** (Messsprung des sauberen Fühlers wird abgezogen; siehe [Kessel-Reinigung](#kessel-reinigung)) |
| 💧&nbsp;**Boiler** | Temperaturen Mitte/Unten mit den Schaltschwellen der Steuerung (Laden ein < 45 °C, aus > 58 bzw. 63 °C) · **Temperatursteigung** (°C pro Minute, über 20 min geglättet: Aufheizen, Auskühlen, Warmwasser-Entnahme) · Ladeleistung gegen Einschaltschwelle und PV · geladene Menge · **PV-Anteil Boiler** (Umschalter **Tage / Monate / Jahre** wie beim PV-Anteil am Laden: kWh fürs Warmwasser, gestapelt grün aus PV und orange Netz, Tooltip mit Anteil und Ladezeit, oben laufender Monat und letzte 30 Tage; Schätzung ohne Hauszähler: der Boiler hat Vorrang vor der Wallbox, vom PV-Strom geht zuerst die an der Wallbox eingestellte Hausreserve ab; Tageswerte im Browser `boi_tag1_…`, bis 70 fehlende Tage holt die Ansicht selbst, sonst der Knopf «Jahr … laden»; die Jahresauswahl reicht bis zum Anlegen des Boiler-Kanals) · **PV-Abfrage der Steuerung** (Status der PV-Abfrage des Boiler-Arduinos: Statuscode, Lesefehler seit dem Start, PV-Wert, mit dem die Steuerung rechnet; Diagramm mit rotem Band bei fehlgeschlagener Abfrage, siehe Repo `Boiler_A`) |
| 🚰&nbsp;**Pumpwerk** | Frischwasser-Pumpwerk (Biral HPE Combo, Arduino-Logger im Repo `PumpwerkBiral`): Pumpenzustand in vier Stufen (**Ein** = gerade gestartet, **Läuft**, **Aus** = gerade ausgegangen, **Steht**; aus Signal und Zählern der letzten Minute abgeleitet), das Symbol im Titel folgt dem Zustand (**grün = Ein/Läuft**, **blau = Aus/Steht**, **rot = Störung**, grau = keine aktuellen Daten), Störung, Einschaltungen und Laufzeit heute und gesamt (Verschleiss), Störzeit · Zeitraum-Kennzahlen zur Schalthäufigkeit: **Max. Starts pro Stunde**, **Ø Laufdauer je Start**, **Kurzläufe unter 30 s** (Anteil der Starts, bei denen die Pumpe insgesamt weniger als 30 s lief; ein Lauf über eine Minutengrenze zählt als ein Lauf) und **Kürzeste Pause** (exakt gemessen: der Logger misst jede Pause auf die Millisekunde und meldet sie über den HausBroker an den Cloudflare Worker (`/pumpwerk`); ohne Messung im Zeitraum eine Schätzung aus den Minutenwerten, die Zusatzzeile sagt, was gilt) · **Tagesübersicht** der letzten 14 Tage (je Tag Starts, Laufzeit, Ø Laufdauer je Start, Max. Starts pro Stunde, Anteil Kurzläufe, Nachtstarts 0–5 Uhr; unabhängig vom gewählten Zeitraum) · **Einschaltungen & Laufzeit** (Umschalter wie die Heizzyklen: **Tage** = letzte 30 Tage je Tag, **Monate** eines wählbaren Kalenderjahres und **Jahre** als Ø je Tag; gestapelt unten blau die Läufe, oben orange die Kurzläufe unter 30 s, grüne Linie rechts = Laufzeit in Minuten je Tag; Tooltip mit Nachtstarts 0–5 Uhr, ab 10 orange, ab 20 rot; Tageswerte im Browser `pw_tag1_…`, nie vor dem Anlegen des Kanals, die Jahresauswahl reicht ebenso weit; fehlen höchstens 70 Tage, holt die Ansicht sie selbst, sonst der Knopf «Jahr … laden») · Grafiken: **Laufsekunden pro Minute** (aus den sekundengenauen Zählern, mit Markern für Einschaltungen), Laufzeit heute, **Laufzeit je Lauf** (Liniengrafik: ein Punkt je Lauf, direkt verbunden, rot gestrichelte Linie bei 30 s) und dieselbe Grafik **mit Pumpenstatus** (blasser Streifen = Pumpe läuft, aus den Zählern berechnet), Einschaltungen heute, Störung, Gesamt (Laufzeit + Einschaltungen) |
| 🗓️&nbsp;**Nutzung** | 7-Tage-Solarprognose (Open-Meteo, stündlich an den letzten 14 Tagen kalibriert, heute mit Nowcast) · Tageskarten mit Empfehlungen für Waschmaschine (Programme Normal 1 h 05 / Wolle 2 h / Eco 3 h – pro Tag das längste, das ins Solarfenster passt; Normal und Wolle mit geschätzten Verbrauchswerten), Geschirrspüler, Tumbler, Auto und Boiler · Knopf **Details** je Tag: Überschuss mit Geräteschwellen und Startfenster je Programm im Tagesverlauf (nach Gerät gruppiert, mit Symbolen 🧺 🍽️ 🌀) |

**Zeitraum:** Oben rechts wählt man in PV, Wallbox, Heizung, Boiler und Pumpwerk zwischen **3 h**, **Heute** (ab Mitternacht), **24 h** und dem Knopf **7 Tage ▾** mit Auswahlmenü (**10 min**, **1 h**, **3 h**, **6 h**, **12 h**, **3 T** und – unter dem Strich – **Heute**, **24 h**, **7 Tage**; der Knopf zeigt zuletzt gewählten Eintrag). Der gewählte Zeitraum **bleibt beim Wechsel zwischen den Tabs erhalten**. Der Knopf **📅** öffnet ein Feld für einen **freien Zeitraum**: Startdatum, Startzeit und Dauer (10 min, 1 h, 3 h, 6 h, 12 h, 24 h, 3 Tage oder 7 Tage – wie im Auswahlmenü), mit **Anzeigen** übernehmen. Der Zeitraum gilt für alle Grafiken und Zeitraum-Kennzahlen des Tabs (ThingSpeak liefert je Abfrage höchstens 8000 Einträge: **7 Tage** werden darum in Tagesfenstern geholt – abgeschlossene Tage bleiben im Speicher, beim Aktualisieren kommt nur der laufende Tag neu –, der freie Zeitraum in 3-Tage-Fenstern; vergangene freie Zeiträume bleiben im Speicher). Die Übersicht und der Tab Nutzung haben keinen Zeitraum (Nutzung ist eine Prognose).

**Lücken in den Verläufen:** Kommen in einer Linie mehr als dreimal so lange wie üblich keine Daten, ist dieser Abschnitt **gepunktet** statt durchgezogen, und eine Fläche darunter (z. B. PV-Leistung) ist dort unterbrochen. So sehen fehlende Daten, etwa bei einem Netzaussetzer der Steuerung, nicht wie ein echter Verlauf aus. «Üblich» ist der Abstand der Nachbarpunkte (Median von je 8 davor und danach, 15 s Toleranz): Bei der PV zählt darum der 3-Minuten-Takt der Nacht nicht als Lücke, bei der Heizung mit ihrem Minutentakt ab etwa 3 Minuten und 15 Sekunden schon. Das gilt für die Zeitreihen in PV (Leistung, Strom, Spannung), Wallbox, Heizung, Boiler und Pumpwerk. Ausgenommen sind Stufen, Balken, Schwellen, Prognosen (gestrichelt) und Reihen mit einzelnen Ereignissen wie **Laufzeit je Lauf**, bei denen lange Pausen normal sind. Der Code steht in `lueckenAbschnitte()` und der Option `luecken` von `lineChart()` in `dashboard/index.html`.

**Layout:** Ab **1100 Pixeln Breite** zeigen PV, Wallbox, Heizung, Boiler und Pumpwerk zwei Spalten (Kennzahl-Gruppen nebeneinander, Grafiken paarweise). Zwischen 1100 und 1279 Pixeln stehen je Gruppe drei statt fünf Kacheln in einer Reihe, damit die Beschriftungen Platz haben. Die Breite meint die Browserbreite ohne Gerätepixel: Ein Bildschirm mit 1920×1200 und 150 % Windows-Skalierung hat 1280, mit 175 % nur 1097. Darunter (Handy, Tablet hochkant) bleibt alles einspaltig. Die 7 Tageskarten im Tab Nutzung stehen erst ab 1500 Pixeln in einer Reihe.

## Datenfluss

Das System hat zwei Hälften: den **Weg der Messwerte** (Arduino-Steuerungen, Raspberry Pi «HausBroker», ThingSpeak) und den
**Weg über den Cloudflare Worker** (Einträge von Hand, Pumpwerk-Ereignisse, Wächter, Monatsbericht, Dashboard).

**1. Messwerte und Raspberry Pi**

```mermaid
flowchart LR
  TI["Tibber<br/>(VW ID.3)"]
  TS1[("ThingSpeak<br/>ID.3-Kanal")]
  ARD["Arduino-Steuerungen<br/>PV · Wallbox · Heizung<br/>Boiler · Pumpwerk"]
  TS2[("ThingSpeak<br/>Kanäle der Steuerungen")]
  CFW["Cloudflare Worker<br/>zuhause"]

  subgraph PI["HausBroker (Raspberry Pi, Heimnetz)"]
    direction TB
    TP["Tibber-Poller<br/>alle 5 min"]
    MQ["Mosquitto<br/>MQTT-Broker"]
    BR["Bridge"]
    LG["Logger<br/>SQLite auf USB-Stick"]
  end

  TI --> TP
  TP --> TS1
  TP -->|"haus/auto/…"| MQ
  ARD <-->|"MQTT"| MQ
  ARD -->|"Messwerte"| TS2
  MQ --> LG
  MQ <--> BR
  BR -->|"Pumpwerk-Ereignisse"| CFW
  CFW -->|"Asche-Prognose"| BR
```

Die Steuerungen schreiben ihre Werte weiter direkt nach ThingSpeak und melden sie zusätzlich per MQTT an den HausBroker (Repo
[HausBroker](https://github.com/GrosjHOME/HausBroker)). Der Pi sammelt alles im **Logger** (SQLite auf einem USB-Stick) und
gibt Werte zwischen den Steuerungen weiter (Wallbox und Boiler lesen die PV-Leistung lokal, die Heizung die Asche-Prognose). Der
**Tibber-Poller** holt den Ladezustand des VW ID.3 und schreibt ihn in den ID.3-Kanal und nach MQTT. Die **Bridge** meldet jedes
Ein- und Ausschalten des Pumpwerks (mit der auf die Millisekunde gemessenen Pause bzw. Laufzeit) gebündelt an den Worker und holt von dort
die Asche-Prognose für die Austragungssteuerung. ThingSpeak läuft unverändert weiter; fehlt der exakte Pumpwerk-Wert, zeigt das
Dashboard die bisherige Schätzung.

**2. Cloudflare Worker, Dashboard und E-Mail**

```mermaid
flowchart LR
  SRC[("ThingSpeak und Open-Meteo<br/>Messwerte, Wetter")]
  DB["Dashboard<br/>GitHub Pages · PWA · Android-Widget"]
  MB["Monatsbericht<br/>Raspberry Pi, Timer"]
  BRI["Bridge<br/>Raspberry Pi"]
  RS["Resend<br/>E-Mail an dich"]

  subgraph CF["Cloudflare Worker zuhause"]
    direction TB
    KV["/heizung · /geraete · /prognose<br/>Speicher: KV"]
    D1["/pumpwerk<br/>Speicher: D1"]
    WA["Wächter<br/>Cron alle 30 min"]
  end

  SRC --> DB
  SRC --> WA
  SRC --> MB
  KV <-->|"Einträge, Geräte, Prognose"| DB
  D1 -->|"Pumpwerk-Ereignisse"| DB
  BRI -->|"Ereignisse"| D1
  KV -->|"Asche-Prognose"| BRI
  WA <--> KV
  KV --> MB
  WA -->|"Störungs-Mail"| RS
  MB -->|"Monatsbericht"| RS
```

Das Dashboard liest ThingSpeak und Open-Meteo direkt und ruft nur den Worker auf (`/prognose`, `/heizung`, `/geraete`, `/pumpwerk`).
Geschrieben wird vom Dashboard nur in `/heizung` (Asche-Leerungen, Bunker, Lager, Reinigungen; mit Token), `/geraete` (Meldung des Geräts) und `/wallbox` (Reserveleistung, Vorrang Boiler/Auto und Ladeziel an der Wallbox, mit Token).
Der **Wächter** im Worker liest ThingSpeak, Open-Meteo und die Einträge der Heizung und schickt bei Störungen eine E-Mail über Resend.
Der **Monatsbericht** läuft nicht im Worker, sondern auf dem Pi (die kostenlose Stufe erlaubt dem Worker zu wenig Rechenzeit) und holt
dieselben Quellen. Was jede Datei **liest** und **schreibt**, steht in der Tabelle weiter unten.

### Cloudflare Worker (Nachfolger von Val Town)

Val Town ist seit dem **10.12.2026 schreibgeschützt** (Code und Einstellungen lassen sich nicht mehr ändern) und schaltet am
**10.1.2027** ab. Alles, was Dashboard und HausBroker-Bridge von aussen erreichen müssen, läuft deshalb in **einem Cloudflare
Worker** (Ordner `cloudflare/`, Name `zuhause`); die Schnittstellen sind dieselben wie bei Val Town, nur die Adressen sind neu:

| Pfad | früher (Val Town) | Speicher |
|---|---|---|
| `/heizung` | `heizung.ts` – Asche-Leerungen, Schnitzel-Bunker/Lager, Kessel- und Abgasfühler-Reinigungen, Asche-Prognose | Workers KV |
| `/pumpwerk` | `pumpwerk.ts` – Pumpwerk-Ereignisse der Bridge | D1 (SQLite) |
| `/geraete` | `geraete.ts` – Geräte-Zähler | Workers KV |
| `/wallbox` | `wallbox.ts` – Reserveleistung der Wallbox, Vorrang Boiler/Auto und Ladeziel an der Wallbox per App (neu, kein Val-Town-Vorgänger) | D1 (SQLite) |
| `/prognose` | `prognose.ts` + `morgens.ts` – PV-Morgenprognose (Zeitplan 04–08 UTC stündlich) | Workers KV |
| `/waechter` | `waechter.ts` – E-Mail bei Störungen (Cron alle 30 min; `POST /waechter` mit Token ist ein Probelauf) | Workers KV |
| `/import` | – einmalige Übernahme der Daten von Val Town (abgeschlossen) | – |

Der Worker läuft unter `https://zuhause.zuhause-worker.workers.dev`. **Stand 15.12.2026:** Die Daten sind von Val Town übernommen
(Heizung, 11'248 Pumpwerk-Ereignisse, 72 Prognose-Tage, Geräte-Zähler; geprüft: gleich viele Einträge, gleiche Inhalte), das Dashboard
und die HausBroker-Bridge (`HEIZUNG_URL`, `PUMPWERK_URL` in `/etc/hausbroker/bridge.env`) zeigen auf den Worker, und der **Wächter**
läuft dort (Cron alle 30 min, E-Mail über Resend). Der **Monatsbericht** läuft nicht im Worker, sondern als Skript auf dem
Raspberry Pi (siehe [Monatsbericht](#monatsbericht-pi-skript)). Der Tibber-Poller für den ID.3 läuft ebenfalls auf dem Pi
(Repo [HausBroker](https://github.com/GrosjHOME/HausBroker)). Auf Val Town läuft bis zum 10.1.2027 noch das Alte weiter; es lässt sich dort
nicht mehr abschalten, aber Dashboard und Bridge lesen von dort nichts mehr.

`cloudflare/src/plattform.ts` stellt `blob` (KV), `sqlite` (D1) und `env()` (Secrets) bereit, damit der Code von Val Town fast
unverändert läuft.

**Grenzen der kostenlosen Stufe** (der Grund für die Aufteilung): 10 ms Rechenzeit und etwa 50 Abrufe je Aufruf, 1000 Schreibzugriffe
(KV) pro Tag. Der Wächter hält sich daran (er holt Tage in kleinen Portionen nach, die erste Prognose steht deshalb erst nach einigen
Läufen). Für den Monatsbericht, der einen ganzen Monat Minutendaten auswertet, reicht die Rechenzeit nicht (Fehler 1102).

**Einrichtung (einmalig):**
1. Konto auf dash.cloudflare.com anlegen, unter *Workers & Pages* die eigene Subdomain wählen – der Worker heisst dann
   `https://zuhause.<subdomain>.workers.dev`.
2. *Storage & Databases → KV*: Namespace `zuhause` anlegen; *Storage & Databases → D1*: Datenbank `zuhause` anlegen. Die beiden
   IDs (keine Geheimnisse) in `cloudflare/wrangler.toml` eintragen (`KV_ID_EINTRAGEN`, `D1_ID_EINTRAGEN`).
3. *My Profile → API Tokens → Create Token*, Vorlage **Edit Cloudflare Workers**, zusätzlich *Account → D1 → Edit*. Den Token und
   die Account-ID (rechts auf *Workers & Pages*) im GitHub-Repo unter *Settings → Secrets and variables → Actions* als
   `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` speichern. Ab dann rollt die Action *Cloudflare Worker* jede Änderung an
   `cloudflare/` auf `main` aus (auch von Hand: *Actions → Cloudflare Worker → Run workflow*). Stand 15.12.2026: Diese beiden Secrets sind
   noch nicht gesetzt (die Action endet dann nur mit einem Hinweis); der Worker wird von Hand ausgerollt: `npx wrangler deploy` im Ordner `cloudflare`.
4. Im Worker die **Secrets** anlegen (`npx wrangler secret put <NAME>` im Ordner `cloudflare`, oder im Dashboard unter
   *Workers & Pages → zuhause → Settings → Variables and Secrets*): `ASCHE_TOKEN` (derselbe Wert wie früher in Val Town),
   `PUMPWERK_TOKEN` (derselbe Wert wie in `/etc/hausbroker/bridge.env`) und für den Wächter `RESEND_API_KEY`, `WAECHTER_MAIL_AN`,
   `PUMPWERK_READ_KEY` (siehe [Wächter](#wächter-cloudflare)).
5. Daten übernehmen, z. B. auf dem Pi (fragt den Token ab, wiederholt bis fertig). Soll der Import nochmals von vorn beginnen (erneuter Abgleich),
   hängt man **nur beim ersten Aufruf** `?neu=1` an die Adresse; bei jedem Aufruf beginnt er sonst immer wieder bei Schritt 1:
   ```
   read -s T; until curl -fsS -X POST -H "X-Asche-Token: $T" https://zuhause.<subdomain>.workers.dev/import | tee /dev/stderr | grep -q '"fertig":true'; do sleep 1; done
   ```
6. Umschalten (erledigt): Dashboard auf die neuen Adressen (`ASCHE.URL`, `PV.PROGNOSE_URL`, `PUMPWERK_EREIGNISSE.URL`, `GERAETE.URL` in
   `dashboard/index.html`), in `/etc/hausbroker/bridge.env` `HEIZUNG_URL=https://zuhause.<subdomain>.workers.dev/heizung` und
   `PUMPWERK_URL=…/pumpwerk`, Bridge neu starten (`sudo systemctl restart hausbroker-bridge`).

Lokal testen: `cd cloudflare && npm install && npx wrangler dev` (Tokens für den Test in `cloudflare/.dev.vars`, nicht im Repo).

### Val Town (Vorgänger, bis 10.1.2027)

Bis 12/2026 steckte alles, was auf einem Server laufen muss, im Val **GrosjeansHomeDashboard**
(val.town, Konto `steffgrosjean`), jede Datei mit eigenem Trigger, mit gemeinsamem Blob-Speicher. Die Tabelle zeigt, wo jede
Datei heute läuft; die Spalten «liest/schreibt» unten gelten unverändert für die Cloudflare-Fassung (Blob = Workers KV,
SQLite = D1, E-Mail über Resend).

| Datei im Val | Aufgabe | Trigger | Heute |
|---|---|---|---|
| `id3.ts` | ID.3-Ladezustand von Tibber → ThingSpeak | Cron alle 15 min | Pi: `tibber/tibber_poller.py` im Repo [HausBroker](https://github.com/GrosjHOME/HausBroker) (alle 5 min; Vorlage für Val Town: `scripts/valtown_id3_tibber.ts`, abgelöst) |
| `prognose.ts` | PV-Morgenprognose rechnen und ausliefern | HTTP | Worker `/prognose`: `cloudflare/src/prognose.ts` |
| `morgens.ts` | Prognose um 06:00 anstossen | Cron `0 4-8 * * *` | Worker, Cron `0 4-8 * * *`: `cloudflare/src/morgens.ts` |
| `waechter.ts` | E-Mail bei Störungen | Cron alle 30 min | Worker, Cron `*/30 * * * *`: `cloudflare/src/waechter.ts` (alte Kopie: `scripts/valtown_waechter/waechter.ts`) |
| `monatsbericht.ts` | Monatsbericht per E-Mail (am 1.) | Cron täglich, z. B. 07:10 | Pi: `monatsbericht/monatsbericht.py` im Repo HausBroker (Timer täglich 07:10; alte Kopie: `scripts/valtown_waechter/monatsbericht.ts`) |
| `heizung.ts` | von Hand eingetragene Werte der Heizung speichern: Asche-Leerungen, Auffüllen des Schnitzel-Bunkers, Lager (früher `asche.ts`) | HTTP | Worker `/heizung`: `cloudflare/src/heizung.ts` |
| `geraete.ts` | Geräte-Zähler: wie viele verschiedene Geräte das Dashboard benutzen (Anzeige im Info-Fenster ℹ️) | HTTP | Worker `/geraete`: `cloudflare/src/geraete.ts` |
| `pumpwerk.ts` | Pumpwerk-Ereignisse (Ein-/Ausschalten mit exakter Pause bzw. Laufzeit) von der Bridge auf dem Pi entgegennehmen (POST, Token `PUMPWERK_TOKEN`) und ausliefern (GET); Speicher: SQLite | HTTP | Worker `/pumpwerk`: `cloudflare/src/pumpwerk.ts` |

**Was jede Datei liest und schreibt:**

| Datei | Liest | Schreibt |
|---|---|---|
| `id3.ts` | Tibber (Data API); Blob `tibber_refresh_token` (beim ersten Start die Umgebungsvariable `TIBBER_REFRESH_TOKEN`) | ThingSpeak (ID.3-Kanal); Blob `tibber_refresh_token` (erneuerter Token) |
| `prognose.ts` | ThingSpeak (PV-Kanal, mit Lese-Key); Open-Meteo (Einstrahlung); Blob `pv_prognose_<Datum>` | Blob `pv_prognose_<Datum>` (die Prognose des Tages) |
| `morgens.ts` | – (ruft die Rechnung in `prognose.ts` auf) | – (gespeichert wird über `prognose.ts`) |
| `waechter.ts` | ThingSpeak (alle überwachten Kanäle, das Pumpwerk mit Lese-Key aus `PUMPWERK_READ_KEY`); Open-Meteo (Temperaturprognose); Endpunkt `prognose.ts` (Kontrolle der 06:00-Prognose); Blobs `schnitzel_daten` (Auffüllungen und Lager aus `heizung.ts`), `asche_leerungen` (Leerungen aus `heizung.ts`), `schnitzel_tage`, `asche_tage`, `waechter_status` | Blobs `schnitzel_tage` (Austragung je Tag), `asche_tage` (Brennzeit je Tag), `asche_prognose` (Prognose der Aschebox für den HausBroker) und `waechter_status` (offene Meldungen); **E-Mail** an das Konto |
| `monatsbericht.ts` | ThingSpeak (PV, Wallbox, Boiler, Heizung, Pumpwerk mit `PUMPWERK_READ_KEY`, ganzer Vormonat); Open-Meteo (Temperaturen); Blobs `asche_leerungen`, `schnitzel_daten`, `monatsbericht_gesendet`; Rechnungen aus `waechter.ts` (Import im selben Val) | Blob `monatsbericht_gesendet` (welcher Monat schon verschickt ist); **E-Mail** an das Konto |
| `heizung.ts` | Blobs `asche_leerungen`, `schnitzel_daten` und `asche_prognose` (Lesen für jeden, auch das Dashboard und die Bridge des [HausBroker](https://github.com/GrosjHOME/HausBroker); der GET enthält das Feld `prognose`: `erstellt`, `prozent`, `tageBisVoll`, `quelle`; `null` ausserhalb der Heizsaison oder ohne Leerung; nach dem Eintragen einer neuen Leerung steht dort sofort `0 %` mit `quelle: leerung`, bis der Wächter neu rechnet) | dieselben Blobs: Leerungen, Auffüllungen, Lager eintragen oder löschen (**nur mit Token** `ASCHE_TOKEN` im Header `X-Asche-Token`) |
| `geraete.ts` | Blob `geraete` (öffentlich nur Zahlen, Einzelheiten mit Token) | Blob `geraete` (Meldung eines Geräts per POST; Entfernen nur mit Token) |
| `pumpwerk.ts` | SQLite-Tabelle `pumpwerk_ereignis` (öffentlich lesbar: Ereignisse und kürzeste Pause im Zeitraum) | SQLite-Tabelle `pumpwerk_ereignis` (POST der HausBroker-Bridge, nur mit Token `PUMPWERK_TOKEN`; doppelte Ereignisse werden ignoriert, Ereignisse über 400 Tage gelöscht) |

Das Dashboard selbst liest ThingSpeak und Open-Meteo direkt und ruft nur `prognose.ts`, `heizung.ts`, `geraete.ts` und `pumpwerk.ts` (im Worker) auf.
Geschrieben wird vom Dashboard nur in `heizung.ts` (mit Token) und `geraete.ts` (Meldung des Geräts).
Der Quelltext im Repo ist massgebend: Änderungen am Worker hier machen und ausrollen (`npx wrangler deploy` im Ordner `cloudflare`, oder
automatisch durch die Action *Cloudflare Worker*).
Details: [ID.3-Ladezustand](#id3-ladezustand-tibber-poller) ·
[PV-Morgenprognose](#pv-morgenprognose-cloudflare) · [Asche-Prognose](#asche-prognose-cloudflare) · [Schnitzel-Prognose](#schnitzel-prognose-cloudflare) · [Geräte-Zähler](#geräte-zähler-cloudflare) · [Wächter](#wächter-cloudflare) · [Monatsbericht](#monatsbericht-pi-skript).

## Projektstruktur

| Pfad | Zweck |
|---|---|
| `dashboard/index.html` | Das Dashboard: Single-Page-App mit Tabs, Dark-Mode, eigene Charts direkt aus der ThingSpeak-API (keine iframes), Auto-Refresh im Takt des Loggers (meist 60 s) |
| `dashboard/manifest.webmanifest` | PWA-Manifest: App-Name, Icons, Farben, Startadresse |
| `dashboard/sw.js` | Service Worker: macht die Seite installierbar, startet auch ohne Netz (die letzten Daten merkt sich die Seite selbst) |
| `dashboard/icons/` | App-Icons (SVG-Quellen + PNGs 192/512, randlos für Android, Apple-Icon) |
| `android-widget/` | Android-App mit 3×2-Widget (Live-Werte), gebaut von `.github/workflows/android-widget.yml` |
| `index.html` | Weiterleitung auf `dashboard/` |
| `thingspeak-dashboard/` | Früheres Dashboard mit ThingSpeak-iframes (Frameset) |
| `scripts/valtown_id3_tibber.ts` | ID.3-Poller für Val Town – **abgelöst** durch den Pi-Poller im Repo HausBroker (Val Town bekommt von Tibber nur noch 403) |
| `cloudflare/` | Cloudflare Worker `zuhause` (Nachfolger von Val Town): Heizung, Pumpwerk, Geräte, PV-Morgenprognose, Wächter – siehe [Cloudflare Worker](#cloudflare-worker-nachfolger-von-val-town) |
| `scripts/valtown_waechter/` | Alte Val-Town-Kopien von Wächter und Monatsbericht (abgelöst; die Rechnungen des Monatsberichts stehen jetzt in Python im Repo HausBroker) |
| `scripts/tibber_token_neu.ps1` | Frischen Tibber-Refresh-Token erzeugen |
| `scripts/id3_tibber_cloud.py` | Früherer GitHub-Actions-Poller (Reserve) |
| `scripts/thingspeak_trigger_id3.m` | ThingSpeak-TimeControl-Auslöser (Alternative) |
| `scripts/thingspeak_hsh_auslastung.m` | ThingSpeak-Skript für die HSH-Auslastung (stündlich, Brennanteil der letzten 6 h) |
| `.github/workflows/id3-tibber.yml` | GitHub-Workflow des früheren Pollers – **deaktiviert** |

## ThingSpeak-Kanäle

| Kanal | Inhalt | Hinweis |
|---|---|---|
| 172430 | PV-Anlage | Read-Key im Code (`KEYS`) |
| 172228 | Wallbox, HSH-Auslastung | |
| 172428 | Holzschnitzelheizung | sendet nur in der Heizsaison |
| 502977 | Boiler | Felder 1–4: Temperaturen, Ladeleistung, Einschaltschwelle; Felder 5–7: Status der PV-Abfrage (5 = Statuscode, 200 = OK, 1 = veraltet, sonst Fehlercode; 6 = Lesefehler seit Start; 7 = PV-Wert der Steuerung), im Kanal aktivieren |
| 3510388 | Tracker-Tagesmittel | 2. Account, Mittags-Mittelwert je MPP-Tracker |
| 3514838 | VW ID.3 (E-Auto) | Ladezustand via Tibber, siehe unten |
| 3484334 | Pumpwerk (Biral) | Kanal privat, Read-Key im Code (`KEYS` in `dashboard/index.html`); beschrieben vom Arduino-Logger |

### HSH-Auslastung (ThingSpeak-Skript)

Feld 1 im Wallbox-Kanal 172228 („HSH-Auslastung", stündlich) schreibt ein
**MATLAB-Skript in ThingSpeak** (MATLAB Analysis + TimeControl), nicht ein Arduino.
Das Dashboard rechnet die **Auslastung** inzwischen selbst aus den Heizungsdaten und zeigt den Wert dieses Skripts vorübergehend in Klammern („TS") zum Gegenprüfen.

**Die alte Formel** (`mean(Abgas) − 1.1·min(Abgas) − 0.7·max(0, max − 200)` über die
letzten 360 Einträge) ist nachgerechnet und reproduziert die ThingSpeak-Werte exakt
(Abweichung 0.00). Sie ist aber **kein Zeitanteil**, sondern ein Temperaturmass:

| Problem | Folge |
|---|---|
| Der kälteste Wert im Fenster zählt (Min.) | Nach einem Heizungsstart steht der kalte Anlauf (z. B. 19 °C) ~6 h im Fenster: am 08.10.2026 zeigte sie bis 15 Uhr bis zu **70 %**, gemessen waren 37 %. Mit dem Verlassen des Fensters sprang sie auf 32 %. |
| Bei Dauerbetrieb steigt das Minimum | Die Formel fällt gegen 0, obwohl die Heizung dauernd brennt |
| Fühler-Lesefehler (0.0, −127) | Das Minimum wird 0 oder −127: Wert steht auf 100 % bzw. 1 % |
| „Letzte 360 Einträge" statt 6 Stunden | Nach Pausen reicht das Fenster über Tage oder Monate zurück |
| Mittlere Abweichung zum echten Brennanteil | **11 Punkte** (236 Fälle aus 2023–25, Korrelation 0.72); am 22.11.2023 stand sie bei 30 %, die Heizung brannte 87 % |
| Schreibkonflikte | Der Wallbox-Arduino schreibt jede Minute in denselben Kanal. Ein Wert, der innerhalb von 15 s danach kommt, wird abgelehnt: etwa jede vierte Stunde fehlt. |

**Neues Skript:** [`scripts/thingspeak_hsh_auslastung.m`](scripts/thingspeak_hsh_auslastung.m)
liefert den **Anteil der Zeit, in dem die Heizung in den letzten 6 Stunden gebrannt
hat**, mit derselben Logik wie die Brennzeit im Dashboard (Brennphasen v2: ab Abgas − Kessel über 30 K bis zum
Ende des Abgas-Hochplateaus, siehe [Brennzeit und Auslastung](#brennzeit-und-auslastung)), zeitgewichtet, ohne Lesefehler und mit Wiederholung beim Schreiben.
Auf den 236 Referenzfällen weicht es im Mittel **0.5 Punkte** vom gemessenen
Brennanteil ab. Einrichtung: Inhalt in das bestehende ThingSpeak-Skript einfügen und
die Platzhalter `<READ_API_KEY_HEIZUNG>` und `<WRITE_API_KEY_WALLBOX>` durch die
echten Schlüssel ersetzen. **Die Schlüssel gehören nicht ins Repo** (öffentlich).
Frühere Werte im Kanal bleiben nach der alten Formel stehen.

## Deployment

Ausgeliefert über **GitHub Pages** – Quelle: Branch `main`, Ordner `/ (root)`,
HTTPS erzwungen.

- Jeder Push nach `main` löst den eingebauten Pages-Build aus (*pages build and
  deployment* im Actions-Tab); nach 1–2 Minuten ist die neue Version live. Eine
  eigene Workflow-Datei braucht es dafür nicht.
- Live-URL: <https://grosjhome.github.io/StefansHomeDashboard/> – die Root-`index.html`
  leitet auf `dashboard/` weiter.

### Als App installieren (PWA)

Das Dashboard ist eine **Progressive Web App**: einmal installiert, öffnet es wie
eine eigene App – mit Icon, eigenem Fenster und ohne Browserleiste. Updates kommen
automatisch mit jedem Push nach `main`, kein Store nötig.

| Gerät | So geht's |
|---|---|
| **Android** | Live-URL in **Chrome** öffnen → Menü ⋮ → **App installieren** (bzw. *Zum Startbildschirm hinzufügen* → *Installieren*). Die App „Zuhause" erscheint in der App-Liste. |
| **Windows** | Live-URL in **Edge** öffnen → Menü … → **Apps** → **Diese Website als App installieren** (in Chrome: Installieren-Symbol in der Adressleiste). Danach im Startmenü und anheftbar an die Taskleiste. |
| **iPhone/iPad** | Live-URL in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**. |

**Ohne Verbindung (offline):** Die App startet auch ohne Netz und zeigt die **letzten gespeicherten Werte** statt leerer
Kacheln, mit dem orangen Hinweis „📴 Keine Verbindung – letzte gespeicherte Werte (Stand …)“ unter der Kopfzeile. Dazu
merkt sich die Seite jede erfolgreiche Datenabfrage (ThingSpeak, Open-Meteo, Cloudflare Worker) im Cache des Browsers
(`zuhause-daten-v1`, je Abfrage höchstens alle 5 min neu, älter als 3 Tage wird weggeräumt). Das gilt auch, wenn nur
ThingSpeak nicht antwortet. Sobald wieder Daten aus dem Netz kommen, verschwindet der Hinweis; kommt die Verbindung zurück,
lädt die Seite sofort neu. Werte aus diesem Cache werden nie in die Tages-Caches (Aschebox, Saison-Bilanz, PV-Anteil,
PV-Tageswerte) übernommen, damit kein halber Tag fest gespeichert bleibt.

Technik: `manifest.webmanifest` (Name „Grosjeans Zuhause", Kurzname „Zuhause",
Modus *standalone*) und `sw.js`. Der Service Worker lädt immer **zuerst aus dem
Netz** – Änderungen sind also sofort da; der Zwischenspeicher dient nur als
Rückfall ohne Verbindung (die Seite startet dann, die Live-Daten fehlen).
Daten-APIs anderer Server (ThingSpeak, Open-Meteo) fasst er nicht an. Bei
Änderungen an `sw.js` die Cache-Version (`zuhause-v1`) hochzählen.

**Updates:** Die Live-Daten laufen im Takt der Logger (meist alle 60 s). Ob es eine neue Dashboard-Version
gibt, prüft die App **höchstens einmal pro Woche**: beim Zurückwechseln in die App
oder stündlich, solange sie offen ist. Den Zeitpunkt der letzten Prüfung merkt
sich der Browser. Dazu vergleicht sie den Fingerabdruck der Seite (ETag von GitHub
Pages) mit dem beim Laden. Nur wenn er sich geändert hat, lädt sie neu, im selben
Tab. **Sofort** geht es über **ℹ️ oben rechts → „Nach Updates suchen"** oder mit
F5. Nach einem Merge dauert es durch Pages-Build und Browser-Cache bis zu ~15 min.

**Info-Fenster (ℹ️ oben rechts):** zeigt die App-Version, den Autor (Stefan
Grosjean), ob das Dashboard als App oder im Browser läuft, die letzte Update-Prüfung,
die Datenquellen und Links zum Android-Widget und zu GitHub. Der Knopf **📱 Geräte** zeigt die Geräte-Zahlen ([Geräte-Zähler](#geräte-zähler-cloudflare)). Der Knopf **🏠 Pi-Webseite** öffnet die Seite des Raspberry Pi
([HausBroker](https://github.com/GrosjHOME/HausBroker): Live-Ansicht aller MQTT-Werte und der Schalter «Vorrang Boiler/Auto»). Da das Dashboard über https
läuft und der Pi (`http://192.168.0.50:8080/`) nur im Heimnetz mit http erreichbar ist, blockiert der Browser einen Rahmen; sie öffnet deshalb in einem
**neuen Tab**. Sie geht zu Hause im WLAN und unterwegs über Tailscale (VPN auf dem Pi und auf dem Handy): Dort gibt es die Heimadresse nicht, der Pi heisst `hausbroker` (`PI.URL_VPN`, `http://hausbroker:8080/`). Beim Öffnen prüft das Dashboard beide Adressen gleichzeitig und nimmt die erste erreichbare; kommt keine durch, stehen beide als Link im Hinweis. Mit einer https-Adresse des Pi (`PI.URL` in `dashboard/index.html`) erscheint sie stattdessen direkt im Fenster. Chrome verlangt seit 2026 eine Erlaubnis, bevor eine Seite aus dem Internet ein Gerät im Heimnetz öffnet («Lokales Netzwerk»); in der installierten App erschien ohne sie nur eine schwarze Seite. Das Dashboard fragt die Erlaubnis deshalb vorher ab und löst bei Bedarf die Frage von Chrome aus (danach erscheint der Link «Pi-Webseite öffnen»); ist der Zugriff verboten oder der Pi nicht erreichbar, steht im Info-Fenster ein Hinweis, wie man ihn erlaubt (im Chrome-Browser: Symbol links neben der Adresse → Berechtigungen → «Lokales Netzwerk» → Zulassen, gilt auch für die App). Der Knopf **📖 Anleitung**
zeigt diese README in der App: Sie wird beim Öffnen von GitHub Pages geladen (nach einem
Merge also sofort aktuell, ohne Verbindung nicht verfügbar) und von einem kleinen
eingebauten Markdown-Umsetzer dargestellt; das Inhaltsverzeichnis springt zu den
Abschnitten. Schliessen mit ✕, dem Knopf am Ende, Esc oder der Zurück-Taste des
Handys. Die Version ist das
Veröffentlichungsdatum der Seite, z. B. `2026.10.08`. Sie kommt automatisch aus
GitHub Pages (Last-Modified), von Hand ist nichts hochzuzählen.
App-Name und Icon aktualisieren Android/Windows selbst (kann bis zu einem Tag
dauern); auf dem iPhone muss die App dafür neu zum Home-Bildschirm hinzugefügt
werden.

> [!NOTE]
> Pages verlangt bei diesem Konto ein **öffentliches** Repo. Im Code liegen nur
> ThingSpeak-**Lese**-Keys – keine Schreib-Keys, keine Passwörter.

## Android-Widget (3×2)

Eine PWA kann unter Android kein Widget mit Live-Daten liefern. Dafür gibt es die
kleine App in `android-widget/`: Sie besteht nur aus einem **3×2-Widget** für den
Startbildschirm und zeigt

| Zeile | Quelle |
|---|---|
| **Geräte jetzt einschalten** (gross, zuoberst): „2 von 3" + freie Leistung | gleiche Rechnung wie „Jetzt: n von 3 gleichzeitig" im Tab Nutzung (Open-Meteo-Prognose, 14-Tage-Kalibrierung, Nowcast, Boiler/Auto mit Vorrang) |
| ☀️ PV-Leistung | Kanal 172430 |
| 💧 Boiler (Ladeleistung, „Wartet auf PV", „Aus") | Kanal 502977 |
| 🚗 Wallbox (Ladeleistung, „Lädt nicht", „Getrennt") | Kanal 172228 |
| 🔋 ID.3 Ladezustand → Soll-Ladezustand · Reichweite | Kanal 3514838 |

**Aktualisierung:** von selbst alle **15 min** (das kürzeste, was Android im
Hintergrund erlaubt, und nur mit Netz). **Antippen** des Widgets lädt sofort neu.
Rechts oben zeigt es die Uhrzeit des Stands. Die **Kopfzeile** (Titel, Uhrzeit, Knopf **↗**) öffnet das Dashboard. In der **Heizsaison** steht links in der Kopfzeile statt „Zuhause" die Kessel-Temperatur oben und der Schnitzel-Füllstand (z. B. „🔥 78 °C · 🪵 7 %"). Das Symbol zeigt den Zustand: **🔥 Flamme = Feuer brennt** (Abgas mehr als 30 K über dem Kessel, Ende unter 20 K), **glühende Kohle = nur noch Glut**. Sendet die Heizung seit mehr als 60 min nichts (Sommer), steht dort wieder „Zuhause". Das Widget wird dadurch nicht grösser. Rechts neben dem Titel steht das **Pumpwerk**: der blaue Wasserhahn mit Becher wie im Dashboard, **grün = Pumpe läuft** (Momentaufnahme der letzten Minutenmeldung), **blau = steht**, **rot = Störung**, dahinter die Einschaltungen seit Mitternacht (z. B. „12"). Meldet der Logger seit mehr als 30 min nichts, sind Symbol und Zahl ausgeblendet.

**Installation:**

1. Auf dem Handy die APK laden:
   <https://github.com/GrosjHOME/StefansHomeDashboard/releases/download/widget-latest/Zuhause-Widget.apk>
2. Öffnen und Installation erlauben. Android fragt einmalig, ob der Browser
   bzw. Dateimanager *Apps aus unbekannten Quellen* installieren darf.
   Play Protect warnt eventuell vor einer unbekannten App: *Trotzdem installieren*.
3. Die App **„Zuhause Widget"** einmal öffnen. Dabei wird die Hintergrund-Aktualisierung
   eingeplant.
4. Auf dem Startbildschirm lange drücken, dann *Widgets* → **Zuhause Widget** → auf
   3×2 ziehen. Die Grösse lässt sich danach anpassen.
5. Ist der **Datensparmodus** an, sperrt Android der App im Hintergrund das Internet.
   Das Widget zeigt dann „Datensparmodus" statt Werten. Abhilfe: In der App
   *App-Einstellungen öffnen* → *Mobile Daten* → **Uneingeschränkte Datennutzung**
   einschalten.

**Fehlersuche:** In der App zeigt **Jetzt testen**, ob der Abruf grundsätzlich
klappt. Darunter stehen die letzte Hintergrund-Aktualisierung und mögliche
Einschränkungen durch Datensparmodus oder Akku.

**Updates:** Jeder Push (auch von einem Branch) mit Änderungen in `android-widget/` oder an der Workflow-Datei baut über den Workflow
`.github/workflows/android-widget.yml` eine neue APK und ersetzt das Release
`widget-latest`. Die neue APK einfach über die alte installieren; das Widget
bleibt dabei erhalten.

Technik: Kotlin, `AppWidgetProvider` + `RemoteViews`, WorkManager für den
15-min-Takt, keine weiteren Bibliotheken. Ab Android 10. Hell/Dunkel folgt dem
System.

> [!NOTE]
> Der **Signatur-Schlüssel** `android-widget/keystore/zuhause-widget.jks` ist
> absichtlich eingecheckt. Das Passwort steht in `app/build.gradle.kts`. So
> entsteht jede APK mit derselben Signatur, und Updates lassen sich über die
> installierte Version installieren. Für eine selbst installierte Hobby-App, die
> nur öffentliche Daten zeigt, ist das in Ordnung. Für den Play Store taugt der
> Schlüssel nicht. Der Workflow erzeugt ihn beim ersten Build selbst, falls er
> fehlt.

## PV-Anteil am Laden

Der Bereich **☀️ PV-Anteil am Laden** im Tab *Wallbox* zeigt, wie viel der Ladeenergie fürs Auto vom Dach kam. Bedienung wie
die Grafik **Energie** der PV-Anlage: Umschalter **Ladevorgänge / Monate / Jahre** (auf dem Handy «Ladungen»), bei *Monate*
die Auswahl **Letzte 12 Monate** oder ein Jahr. Oben steht der laufende Monat und die letzten 30 Tage, jeweils mit der Zahl **Mal eingesteckt**.

- **Ladevorgänge:** die letzten 12, je vom Einstecken bis zum Ausstecken (über Mitternacht zählt als einer): PV-Anteil mit
  Balken (ab 70 % grün, ab 30 % orange, darunter rot), geladene kWh, davon PV, angeschlossene Dauer.
- **Monate / Jahre:** gestapelte Balken wie bei der PV-Energie – unten **grün der PV-Teil**, oben **orange der Netz-Teil**,
  darüber die geladenen kWh, unten «Okt 26» bzw. das Jahr. Zeigen/Tippen: Zeitraum, kWh, davon PV mit Anteil in %, Netz und
  Anzahl Ladevorgänge und wie oft eingesteckt wurde. Ein Jahr erscheint, sobald seine Monate geladen sind.
- **Eingesteckt oder Ladevorgang?** *Eingesteckt* zählt jedes Einstecken (Verbindung 66/67 nach 65), auch wenn dabei nicht geladen
  wurde. Ein *Ladevorgang* ist ein solches Einstecken mit mindestens 0,1 kWh geladener Menge, deshalb ist die Zahl kleiner.
  Einträge ohne Status (die Wallbox sendet etwa stündlich einen leeren) werden übersprungen.
- **Rechnung:** Einen Hauszähler gibt es nicht. Geschätzt wird wie in der Regelung der Wallbox (Repo WallboxWeidmuller):
  **PV-Überschuss = PV-Leistung − Boiler − Reserve** (Poti an der Wallbox; Standard «Boiler zuerst»); die Wallbox sendet diesen Wert jede Minute in
  Feld 3 von Kanal 172228. Je Minute zählt von der Ladeleistung (Feld 4) höchstens der Überschuss als PV, der Rest als
  Netzstrom. Ist die Reserve negativ gestellt (bewusst mit Netzstrom laden), zählt höchstens PV − Boiler (Kanäle 172430
  Feld 1 und 502977 Feld 3). Integriert wie «Geladene Menge» (Trapez, Lücken unter 2 h). Die Grundlast des Hauses steckt nur
  so weit drin, wie die Reserve sie abdeckt.
- **Ladeziel an der Wallbox:** Im Tab Wallbox (Kachel «Ladeziel an der Wallbox»: Schieber 30–100 %, feste Werte 50 / 80 / 100 %, «Aus»;
  auch von unterwegs: Dashboard → `POST /wallbox` mit `{ "ladeziel": "aus" | 30…100 }` → HausBroker-Bridge → MQTT
  `haus/wallbox/ladeziel_soll`). Hat das Auto den Ladezustand erreicht (Tibber-Poller, alle 5 min), gibt die Wallbox 0 A vor (ausser bei 100 %: dann begrenzt die Wallbox nicht, das Auto beendet das Laden selbst). Das Ziel
  im Auto selbst wird nicht verändert (VW lässt fremde Programme nicht mehr zu) und muss höher stehen; ohne aktuellen Ladezustand
  lädt die Wallbox ohne Grenze. Die Kachel zeigt, womit die Wallbox rechnet (`offen`, `erreicht`, `kein_wert`).
- **Vorrang Boiler/Auto:** Im Tab Wallbox (Kachel «Vorrang PV-Strom», auch von unterwegs: Dashboard → `POST /wallbox` mit
  `{ "vorrang": "boiler" | "auto" }` → HausBroker-Bridge → MQTT `haus/prioritaet`; die Kachel zeigt, ob Boiler und Wallbox es
  übernommen haben) oder auf der Pi-Seite ([HausBroker](https://github.com/GrosjHOME/HausBroker)) lässt sich auf «Auto zuerst»
  umstellen; die Wallbox zieht den Boiler dann nicht ab (Überschuss = PV − Reserve), der Boiler dafür die Ladeleistung des
  Autos. Der Modus steht nur im lokalen MQTT, nicht in ThingSpeak: **Die Auswertungen des Dashboards berücksichtigen die Einstellung nicht** und rechnen immer mit
  «Boiler zuerst». Bei «Auto zuerst» bleibt die Schätzung für das Auto brauchbar (Feld 3 ist dann PV − Reserve), der **PV-Anteil des
  Boilers** ist eher zu hoch geschätzt (die Reserve wird aus Feld 3 abgeleitet). Für die Gerätetipps im Tab Nutzung spielt die
  Reihenfolge keine Rolle, Boiler und Auto zählen beide vor den Geräten.
- **Daten:** automatisch ab dem 1. des Vormonats. Was eine gewählte Ansicht zusätzlich braucht (letzte 12 Monate, ein Jahr,
  bei *Jahre* alles ab Januar 2024, seit das Auto an der Wallbox lädt), holt sie einmal von ThingSpeak, monatsweise nacheinander mit Anzeige «lädt …» – ein
  grösserer Download, besser im WLAN. Bricht es ab, geht es beim nächsten Umschalten weiter. Tageswerte im Browser (`lade_tag1_…` mit Versionsstempel `v:2`; ältere Tage ohne Stempel werden beim Lesen ohne Neuladen repariert (Stücke mit höchstens 5 min Abstand wieder zusammengesetzt); geladene Monate in `lade_monate`, Auswahl des Umschalters in `ld_tab`);
  Tage mit einer Fehlerantwort von ThingSpeak werden nicht gemerkt.

## PV-Morgenprognose (Cloudflare)

Jeden Morgen um **06:00** rechnet der Cloudflare Worker die PV-Leistung für den
ganzen Tag in **15-Minuten-Schritten** und friert sie ein. Das Dashboard zeigt sie
in der Grafik **Leistung** (Ansicht *Heute*) als **blau gestrichelte Linie** und
nimmt sie als **Soll** am Balken *Aktuelle Leistung*. So bleibt den ganzen Tag
sichtbar, was am Morgen erwartet wurde. Die Live-Prognose ändert sich dagegen mit
jedem Wetter-Update. Fehlt die Morgenprognose, rechnet der Balken wie bisher live.

| | |
|---|---|
| **Ort** | Cloudflare Worker `zuhause` (siehe [Cloudflare Worker](#cloudflare-worker-nachfolger-von-val-town); bis 12/2026 Val Town) |
| **Dateien** | `prognose.ts` (Trigger **HTTP**: Rechnung + Abruf) und `morgens.ts` (Trigger **Cron** `0 4-8 * * *`) |
| **Quelltext** | `cloudflare/src/prognose.ts`, `morgens.ts` – Cloudflare Worker (bis 12/2026 Val Town) |
| **Speicher** | Blob `pv_prognose_YYYY-MM-DD` je Tag (bleibt erhalten, `?datum=…` liefert ältere Tage) |
| **Web-Adresse** | <https://zuhause.zuhause-worker.workers.dev/prognose> – im Dashboard `PV.PROGNOSE_URL` |

**Rechnung:**
- **Einstrahlung:** Open-Meteo liefert die Einstrahlung auf die Modulfläche (45°,
  Süd; nachgemessen im Oktober 2026, davor war 60° eingestellt) im 15-min-Raster.
- **Umrechnung in kW:** Je Tagesstunde gilt der Median von *Ist-Leistung ÷
  Einstrahlung* der letzten 15 Tage, zwischen den Stunden linear interpoliert.
  Darin stecken die Verschattung im Tal und die Begrenzung der Wechselrichter.
- **Zeitzuordnung:** Open-Meteo-Strahlung ist das Mittel des *vorangehenden*
  Intervalls (Stempel 13:15 = 13:00–13:15), ThingSpeak-Stundenmittel tragen den
  Stempel des Intervall*beginns*. Die Rechnung ordnet beide passend zu.

**Zeitplan:** Der Cron läuft stündlich von 04 bis 08 Uhr UTC. Er rechnet beim
ersten Lauf ab 06:00 Ortszeit, also im Sommer wie im Winter um 06:00. Die
weiteren Läufe holen die Rechnung nur nach, falls ein Lauf gescheitert ist. Fragt
das Dashboard nach 06:00 und es gibt noch keine Prognose, rechnet `prognose.ts`
sofort. Die Legende zeigt dann die tatsächliche Uhrzeit.

<details>
<summary><b>Einrichtung Schritt für Schritt</b></summary>

1. Nichts einzurichten: `prognose.ts` und `morgens.ts` sind Teil des Cloudflare Workers (`/prognose`, Cron `0 4-8 * * *` in `cloudflare/wrangler.toml`);
   ausgerollt wird mit `npx wrangler deploy` im Ordner `cloudflare` (siehe [Cloudflare Worker](#cloudflare-worker-nachfolger-von-val-town)).
2. Secrets braucht es keine. Der PV-Lese-Key ist derselbe öffentliche wie im Dashboard.
3. Test: `https://zuhause.zuhause-worker.workers.dev/prognose` im Browser öffnen. Nach 06:00 kommt
   JSON mit `datum`, `tagesKwh` und 96 `punkte`; `/prognose?liste=1` zeigt die gespeicherten Tage.
4. Die Adresse steht im Dashboard bei `PV.PROGNOSE_URL` (`dashboard/index.html`).

Der Worker ist öffentlich. Die Web-Adresse liefert nur die Prognose, also öffentliche Daten. Mehr als eine Rechnung pro Tag kann niemand auslösen.

</details>

**Prognose gegen Ist:** In *Energie → Tage* steht auf jedem Tagesbalken ein
**blauer Strich** auf der Höhe der Morgenprognose dieses Tages. Der Tooltip zeigt
Prognose und Abweichung, die Legende die mittlere Abweichung der abgeschlossenen
Tage. Die Werte kommen aus `prognose.ts?liste=60`.

## Brennzeit und Auslastung

Seit 26.11.2026 (Brennphasen v2) gilt im Dashboard, im Wächter, im Monatsbericht und im ThingSpeak-Skript «HSH-Auslastung» dieselbe Regel:

- **Beginn** eines Feuers wie bisher: Abgas mehr als 30 K über Kessel oben (zählt ab 60 s und 45 K Spitze).
- **Feuer aus** = Ende des Abgas-Hochplateaus: der letzte Messwert, der höchstens 15 K unter der Spitze des Zyklus liegt (eine
  Doppelspitze bleibt ein Feuer). **Brennzeit** = Beginn bis Feuer aus; das Auskühlen des Abgases danach brennt nicht.
  **Auslastung** = Brennzeit ÷ Zeitraum, **Ø Heizzyklus** = mittlere Brenndauer je Heizzyklus, **kürzeste Pause** = Feuer aus bis
  zum nächsten Beginn.
- **Neuer Zyklus ohne Abkühlen:** Bei Kälte startet die Heizung neu, bevor das Abgas unter Kessel + 20 K fällt (es bleibt um 100 °C).
  Ist das Abgas mindestens 40 K unter die Spitze gefallen und steigt danach wieder um 30 K über das Tal, beginnt am Tal ein neuer Zyklus –
  **aber nur, wenn der Kessel im Tal nicht mehr steigt** (Kessel oben höchstens 0.5 K über dem Wert 5 min vorher, seit 16.12.2026).
  Beim echten Neustart ist das Feuer aus und der Kessel steht oder fällt; flackert die Flamme mitten im Feuer, steigt er weiter.
- **Spitze und Feuer aus** werden aus dem Median der letzten 3 Abgaswerte bestimmt (seit 16.12.2026), damit einzelne flackernde
  Spitzen das Feuer nicht zu früh beenden. Tal und Neustart bleiben auf den gemessenen Werten.
- Heizzyklus oder Glutstoss wie bisher nach der Dauer vom Beginn bis zum Phasenende (ab 5 min Heizzyklus); Glutstösse zählen ganz.

**Warum:** Vorher endete eine Phase erst bei Abgas − Kessel unter 20 K. Damit zählte jedes Auskühlen des Abgases als Brennzeit, und
bei Kälte (kurze Pausen) lief eine Phase stundenlang durch: z. B. am 26.11.2026 von 16 bis 22 Uhr 4 statt 9 Heizzyklen, Auslastung
97 % statt 47 %. Die Aschebox schätzte deshalb nach kalten Tagen zu voll (148 %). Die Brennzeit ist jetzt kleiner als vorher –
«Brennzeit pro Leerung» rechnet die Aschebox aus den eingetragenen Leerungen neu, die Prognose bleibt in sich stimmig.

**Abgasfühler gereinigt (13.12.2026):** Der saubere Fühler misst rund 15 K höher und folgt dem Flackern der Flamme (Sprünge ~12
statt ~8 K pro Minute). Mit der alten Regel teilte das Dashboard dadurch 6–8 Feuer pro Tag in zwei (14.12.: 34 statt 27 Heizzyklen),
und die Brennzeit fiel zu tief aus (14.12.: 5.1 statt ~8 h). Mit beiden Ergänzungen oben stimmen die Heizzyklen vom 8.10. bis 16.12.
mit den Aufheizungen von Kessel oben überein; die echten Neustarts an den kalten Tagen Ende November bleiben, die Brennzeit vor dem
13.12. steigt um 5–8 %. Das Dashboard verwirft dafür einmal alle Tageswerte im Browser (`hz_tag4_…`, `hz_split4_…`, `hz_bilanz2`,
Merker `hz_regel_kessel`); die laufende Saison holt es selbst neu, frühere Saisons der Knopf «Saison … laden».

**Umstellung:** Die Tageswerte im Browser heissen jetzt `hz_tag4_…` (Teilungen `hz_split4_…`, geladene Saisons `hz_bilanz2`); die
alten (`hz_tag3_…`, `hz_split3_…`, `hz_bilanz`) entfernt das Dashboard einmal. Die laufende Saison holt es neu, frühere Saisons der
Knopf «Saison … laden» bei Bedarf. Der Wächter rechnet seine Tageswerte (Blob `asche_tage`, Version 2) ebenfalls neu. Wächter
und Monatsbericht verwenden dieselbe Regel. In ThingSpeak das MATLAB-Skript «HSH-Auslastung» durch
`scripts/thingspeak_hsh_auslastung.m` (Schlüssel wieder eintragen).

## Asche-Prognose (Cloudflare)

Die Aschebox der Schnitzelheizung wird von Hand geleert. Der Bereich **Aschebox**
im Tab *Heizung* schätzt, wie voll sie ist und wann sie geleert werden muss.
Oben steht der Füllstand gross mit farbigem Balken (grün, ab 70 % orange, ab 90 % rot) und darunter der voraussichtliche
Tag, an dem die Box voll ist. Die übrigen Werte folgen als kompakte Liste in zwei Gruppen, ab 1100 Pixeln Breite neben dem
Füllstand und als zwei Spalten (auf dem Handy nacheinander):
- **Seit der Leerung:** Brennzeit, Austragung, Zeitpunkt der letzten Leerung.
- **Volle Box und Raten:** Austragung pro Leerung und Brennzeit pro Leerung (Laufzeit der Schnitzel-Austragung bzw.
  Brennzeit zwischen zwei Leerungen, je Leerung auf die volle Box hochgerechnet, Median über die Leerungen der Saison;
  die Brennzeit ist die Kapazität), Ø Brennzeit je Tag der letzten 14 Tage und Brennzeit je Heizgradtag. So steht breit die Austragung bzw.
  Brennzeit seit der Leerung neben ihrem Wert für die volle Box.

**Rechnung:**
- **Mass:** Asche entsteht aus den verbrannten Schnitzeln, deren Menge der
  **Brennzeit** folgt (Abgas − Kessel > 30 K, dieselbe Zählung wie die Heizzyklen).
  Die **Austragung** (Laufzeit der Schnitzelförderung, Feld 6) läuft als zweites
  Mass mit. Je Tag werden beide einmal gerechnet und im Browser gespeichert.
- **Kapazität (= 100 %):** Brennzeit zwischen zwei Leerungen, hochgerechnet auf
  100 % aus dem **Füllstand beim Leeren** (Median aller Intervalle, angezeigt als „Brennzeit pro Leerung“; der Median, weil es pro Saison nur wenige
  Leerungen gibt und ein geschätzter Füllstand daneben oder eine Lücke im Logger sonst die Prognose verschiebt): Wer bei 50 %
  leert, dessen Brennzeit zählt doppelt. Das erste Intervall beginnt am **Saisonstart** (erster Tag ab 1. September mit
  Feuer), dort ist die Box leer. Die **Uhrzeit der Leerung** teilt den Leerungstag: Brennzeit und Austragung davor zählen zum alten, danach zum neuen Intervall (der Tag wird dazu einmal minutengenau geholt und im Browser gemerkt, `hz_split4_…`). Das Datum und die Uhrzeit trägt man beim Eintragen ein (Standard: jetzt); ist das Zeitfeld leer, gilt 12:00.
  Mit jeder Leerung wird die Kapazität genauer – Rinde, Feuchte und
  Herkunft der Schnitzel ändern die Asche je Brennstunde.
- **Füllstand:** Brennzeit seit der letzten Leerung ÷ Kapazität.
- **Prognose:** Brennzeit je **Heizgradtag** (20/12, aus dem Tagesmittel der
  Aussentemperatur in 2 m) der letzten 14 Tage × Heizgradtage aus der
  7-Tage-Prognose von Open-Meteo, weiter weg deren Mittel. Daraus der Tag, an dem
  die Box voll ist (100 %).
  Zeigt der Füllstand 100 % (ab 99,5 %), heisst es «jetzt leeren» (Dashboard: «jetzt (Box
  voll)»); reicht die heute noch erwartete Brennzeit bis zur vollen Box, «voll heute».
  Der Wächter rechnet gleich.
- **Füllstand beim Leeren:** Auswahlbox 10–100 % in 10-%-Schritten (Standard 90 %, im Browser gemerkt). Sie gilt als Füllstand der Leerung, die man mit **Asche geleert** einträgt. Die Prognose rechnet davon unabhängig immer bis zur vollen Box (100 %).
- **«Aschebox – letzte Leerungen»:** Je Leerung der Füllstand beim Leeren (gross, mit farbigem Balken wie der Füllstand oben), die Tage seit der vorherigen (bzw. dem Saisonstart), die Brennzeit und die Austragung im Intervall und die Brennzeit auf 100 % hochgerechnet (die letzten 10), oben die laufende Periode. Auf dem Handy als kompakte Liste (je Leerung zwei Zeilen), ab 1100 Pixeln Breite als Tabelle. Die Leerungen stehen im Worker-Speicher (KV-Schlüssel `asche_leerungen`) (Zeitpunkte und Füllstand je Leerung); Tage und Brennzeiten werden daraus im Browser gerechnet, die Tageswerte je Tag liegen im `localStorage` (`hz_tag4_…`).
  Mit dem **Umschalter** im Kopf des Bereichs (**Asche / Schnitzel-Bunker / Lager**, Auswahl im Browser gemerkt, `hz_verlauf`) zeigt derselbe Platz stattdessen
  die **letzten Auffüllungen** des Bunkers (Füllstand vorher, eingefüllte Menge, Austragung im Intervall, Verbrauch je Stunde) oder die
  **Lager-Einträge** (Bestand danach mit grünem Balken, 80 m³ = voll, rot erst bei leerem Lager; seither entnommen, Anzahl Auffüllungen); jeweils oben die laufende Periode.
- **«Saison-Bilanz»** (vierter Knopf im Umschalter): je Heizsaison (1. September bis 31. Mai) Brennzeit, **Heizgradtage**
  (20/12, Tagesmittel aus dem Open-Meteo-Archiv), **Brennzeit je Heizgradtag** (wie viel die Heizung für dieselbe Kälte brennt –
  vergleichbar zwischen milden und kalten Wintern, kleiner ist besser), Austragung, Schnitzel (geschätzt = Austragung × aktueller
  Verbrauch je Stunde Austragung bzw. dem Startwert 0.5 m³/h, darunter die eingetragenen Auffüllungen; über 90 m³ je Saison orange markiert, weil das nur mit zugekauften Schnitzeln vorkommt; dazu ein Balken wie bei Asche und Bunker: 90 m³ = voll, grün, darüber orange, rot ohne Daten) und Asche-Leerungen. Oben der Vergleich mit der
  Vorsaison **bis zum gleichen Tag** (Heizgradtage, Brennzeit, Brennzeit je Heizgradtag in %).
  Die laufende Saison rechnet das Dashboard aus den Tageswerten, die die Aschebox ohnehin im Browser hat; geladen wird erst,
  wenn man auf «Saison» schaltet. **Frühere Saisons** lädt der Knopf «Saison … laden» einmal von ThingSpeak (alle Minutenwerte,
  monatsweise nacheinander – ein grösserer Download, besser im WLAN); danach liegen die Tageswerte im Browser (`hz_tag4_…`,
  geladene Saisons in `hz_bilanz2`, Temperaturen abgeschlossener Saisons in `hz_temp_<Jahr>`). Bricht ein Abruf ab, bleiben die
  fertigen Monate gemerkt; Tage mit einer Fehlerantwort von ThingSpeak werden nicht gemerkt und beim nächsten Mal neu geholt.
  «grob» = weniger als etwa 1000 Messungen je Tag (frühere Winter sendete der Logger teils nur alle 30 min) – die Brennzeit ist
  dann zu klein. «*» bei den Heizgradtagen = Temperaturen fehlen für mehr als eine Woche.

**E-Mail:** Der [Wächter](#wächter-cloudflare) rechnet gleich wie das Dashboard und meldet sich, wenn die Box in höchstens
**2 Tagen** voll ist (nur in der Heizsaison Okt–Apr; Betreff „🪣 Zuhause: Aschebox leeren“, täglich als Erinnerung). Nach dem
Eintragen der Leerung kommt „✅ Zuhause: Aschebox leeren erledigt“. Ohne eingetragene Leerung (noch keine Kapazität) meldet er nichts.
Er speichert die Brennzeit je Tag und den Saisonstart im Blob `asche_tage` und holt je Lauf höchstens 15 fehlende Tage von
ThingSpeak (beim ersten Mal ab dem 1. September also ein paar Läufe, bis die erste Prognose steht).

| | |
|---|---|
| **Ort** | Cloudflare Worker `zuhause` (siehe [Cloudflare Worker](#cloudflare-worker-nachfolger-von-val-town); bis 12/2026 Val Town) |
| **Datei** | `heizung.ts` (Trigger **HTTP**; früher `asche.ts`, speichert auch die [Schnitzel](#schnitzel-prognose-cloudflare)) |
| **Quelltext** | `cloudflare/src/heizung.ts` – Cloudflare Worker (bis 12/2026 Val Town) |
| **Speicher** | Blob `asche_leerungen`: `leerungen` (Zeitpunkte, UTC) und `anteile` (Füllstand beim Leeren in %, fehlt = 100 %); Blob `schnitzel_daten`: Auffüllungen des Bunkers und Lager (siehe [Schnitzel-Prognose](#schnitzel-prognose-cloudflare)) |
| **Umgebungsvariable** | `ASCHE_TOKEN` – frei gewähltes Passwort; nur wer es kennt, kann Leerungen, Auffüllungen und Lager-Einträge eintragen oder löschen |
| **Gelöschte Einträge** | Der Worker bewahrt Gelöschtes auf: die letzten zehn Asche-Leerungen (Feld `geloescht` im GET: Zeit, Füllstand, wann gelöscht) und die letzten 30 Bunker-Auffüllungen, Lager-Einträge und Reinigungen (Blob `heizung_papierkorb`, Feld `papierkorb`: Art, Zeit, Wert, wann gelöscht). Das Dashboard zeigt sie 30 Tage lang in der jeweiligen Kachel mit dem Knopf «Wiederherstellen» |
| **Web-Adresse** | im Dashboard `ASCHE.URL` (leer = Leerungen nur im jeweiligen Browser) |

<details>
<summary><b>Einrichtung Schritt für Schritt</b></summary>

1. Nichts anzulegen: `heizung.ts` ist Teil des Cloudflare Workers (`/heizung`, Speicher KV); ausgerollt wird mit `npx wrangler deploy`
   im Ordner `cloudflare`.
2. Das Secret **`ASCHE_TOKEN`** setzen (frei gewähltes Passwort, z. B. 16 Zeichen): `npx wrangler secret put ASCHE_TOKEN`
   im Ordner `cloudflare`. Der Wert wird abgefragt und steht nirgends im Repo.
3. Test: `https://zuhause.zuhause-worker.workers.dev/heizung` im Browser öffnen, es kommt
   ein JSON mit `leerungen`, `anteile`, `schnitzel`, `reinigungen` und `prognose`.
4. Die Adresse steht im Dashboard bei `ASCHE.URL` (`dashboard/index.html`).
5. Im Dashboard (Tab *Heizung*, Bereich *Aschebox*) das Datum wählen und
   **Asche geleert** drücken. Beim ersten Mal fragt das Dashboard nach dem
   Token und merkt ihn sich im Browser (je Gerät einmal). Mit **Letzte Leerung
   löschen** lässt sich ein Fehleintrag entfernen.

Lesen ist öffentlich (Leerungen mit Füllständen, Auffüllungen und Lager-Einträge), Schreiben braucht den Token.
Solange `ASCHE.URL` leer ist, werden Leerungen nur im jeweiligen Browser
gespeichert und sind auf anderen Geräten nicht sichtbar.

</details>

## Heizzyklen 2014/15 bis 2017/18 (SD-Logs und neu gerechnete Tageswerte)

Das Diagramm «Heizzyklen & Gluterhaltung» (Ansicht Monate/Saisons) reicht bis zur Saison 2014/15 zurück. Für die ersten vier Saisons
stehen die Tageswerte fest im Dashboard (Konstante `HZ_SD` in `dashboard/index.html`), es wird nichts von ThingSpeak geladen.

- **25.12.2014 bis 16.5.2017 (SD-Logs)**: ThingSpeak hatte damals weder den Abgasfühler (erst seit 3.5.2017) noch brauchbare Daten. Die
  Werte stammen aus den SD-Karten-Logs der Steuerung (`HZ\<Jahr>\<Monat>\<Tag>.TXT`, 5-s-Takt, Zeile `H:M:S;t1;Wert;t2;Wert;…`,
  t1 = Kessel oben). Gezählt sind die Hochpunkte der Kesseltemperatur mit 4 K Gegenbewegung (gleiche Methode wie in
  `Heizzyklen-Auswertung-2010-2026.xlsx`, dort Tag für Tag identisch reproduziert). Auf Tagen mit Abgasfühler liegt diese Zählung bei
  98 % der heutigen Regel (917 Tage verglichen, 2017 bis 2022). Gluterhaltung ist so nicht erkennbar, darum 0. Diese Balken haben ein
  «*», der Tooltip nennt die Anzahl der so gezählten Tage.
- **17.5.2017 bis 31.5.2018 (ThingSpeak, neu gerechnet)**: die Dashboard-Regel (Abgasfühler, mit Gluterhaltung) auf den ThingSpeak-Daten.
  Bis Sommer 2018 kam ThingSpeak im 20-s-Takt (rund 4300 Einträge je Tag); mit den 3-Tage-Fenstern des Dashboards (höchstens 8000
  Einträge je Abfrage) fiel jeder dritte Tag aus und die Randtage waren angeschnitten (Saison 2017/18 zu tief). Darum einmal mit
  Tagesfenstern gerechnet und fest eingetragen. Gegenprobe: auf den 219 Tagen der Heizperiode Ø 26.8 Heizzyklen je Tag gegen 26.7 in
  der Excel-Auswertung. Der Abruf von ThingSpeak (`ASCHE.tage`, z. B. für die Saison-Bilanz) nimmt für Zeiten vor Juli 2018 ebenfalls
  Tagesfenster; bereits im Browser gemerkte Tage bleiben unverändert.
- **Zählregel**: wie bei den späteren Saisons alle Tage vom 1.9. bis 31.5. mit mindestens 20 Stunden Messdaten, auch ohne Heizung
  (sie senken den Schnitt, darum liegt er unter dem Schnitt der reinen Heizperiode). Ausgelassen ist der 1.11. bis 1.12.2015 (Uhr der
  Steuerung falsch, die Dateien enthalten 2 bis 3 verschiedene Tage, das Datum ist nicht zuzuordnen).
- **Lücken**: 2014 liegen nur die Tage ab 25.12. vor, für 2018 gibt es keine SD-Daten, ThingSpeak hat von Mitte Juni bis August 2018
  keine Daten. Programmversionen vor Mai 2017 sind nicht datiert, darum gibt es dort keine violetten Marker. Die Saison-Bilanz
  (`hz_bilanz2`) enthält die Saisons 2014/15 bis 2016/17 nicht.
- **Neu erzeugen**: die Tabelle wurde einmalig gerechnet (Skripte nicht im Repo); die SD-Dateien selbst liegen nicht im Repo.

## Kessel-Reinigung

Belag im Wärmetauscher lässt weniger Wärme ins Wasser, das Abgas wird heisser. Nach der Reinigung vom 12.11.2026 fielen die
Abgas-Spitzen von etwa 200 auf etwa 150 °C, bei gleich schnellem Aufheizen des Kessels. Mit dem Belag steigen sie wieder an –
daran zeigt der Bereich **🧹 Kessel-Reinigung** im Tab Heizung, wann es wieder Zeit ist.

- **Kennzahl je Tag:** Median der Abgas-Spitzen der Heizzyklen (höchster Abgaswert je Zyklus; Glutstösse zählen nicht). Sie steht
  mit den anderen Tageswerten im Browser (`hz_tag4_…`, Feld `asp`); ältere Einträge ohne sie werden für die letzten 30 Tage einmal
  neu geholt (dieselbe Abfrage wie die Grafik Heizzyklen, sie wird geteilt).
- **Nach der Reinigung** = Median der ersten bis zu 3 Tage nach dem Reinigungstag (der Tag selbst ist gemischt), **Vor der Reinigung**
  = die 3 Tage davor, **jetzt** = die letzten bis zu 3 Tage mit Heizzyklen (heute bis jetzt eingeschlossen). Nach einer Reinigung
  zählen dafür **nur Tage nach dem Reinigungstag**, sonst flösse der alte Belag ein (Fehlalarm am Tag nach der Reinigung).
- **Anstieg** = jetzt − nach der Reinigung, beurteilt erst ab dem 3. Tag nach der Reinigung (`REINIGUNG.MIN_TAGE`; vorher steht der Bezug
  noch nicht fest und die Anzeige sagt das): bis +20 K grün, bis +30 K orange, ab +30 K rot = **Reinigung empfohlen**
  (`REINIGUNG.WARN` / `REINIGUNG.ROT` in `dashboard/index.html`). Ab 5 Tagen nach der Reinigung schätzt eine Gerade durch die
  Tageswerte, in wie vielen Tagen +30 K erreicht sind.
- Die Balken der letzten 30 Tage sind nach demselben Anstieg eingefärbt (grau = noch keine Reinigung davor), die Raute markiert den
  Reinigungstag. Auch andere Schnitzel (Feuchte) oder die Luft verschieben die Abgastemperatur – die Anzeige ist ein Hinweis.
- **Kessel gereinigt** trägt die Reinigung mit Datum und Uhrzeit ein, **Letzten Eintrag löschen** nimmt den neuesten Eintrag
  (Kessel oder Fühler) zurück. Gespeichert im Worker von `heizung.ts` (Blob `kessel_reinigungen`, gleicher Token wie die
  Asche-Leerungen; GET liefert `reinigungen`, POST/DELETE `{ art: "reinigung", zeit }`).
- **Abgasfühler gereinigt:** Ein sauberer Fühler misst höher (13.12.2026: rund +15 K, ohne Änderung am Kessel) – sonst sähe der
  Kessel danach schmutziger aus. Ab dem Tag nach der Fühler-Reinigung wird deshalb der Sprung abgezogen: **Versatz** = Median der
  ersten bis zu 3 Tage danach − Median der letzten bis zu 3 Tage davor (ohne den Reinigungstag, davor nur Tage nach der letzten
  Kessel-Reinigung); mehrere Fühler-Reinigungen summieren sich. Die Grafik zeigt die korrigierten Werte (orange Raute am Tag), der
  Tooltip auch den gemessenen Wert. Gespeichert im Worker (Blob `fuehler_reinigungen`; GET liefert `fuehlerReinigungen`,
  POST/DELETE `{ art: "fuehler", zeit }`). Kennt der Worker das Feld noch nicht, bleibt die Fühler-Reinigung im Browser.

**Einrichtung:** Nichts einzustellen, `heizung.ts` ist Teil des Cloudflare Workers (`/heizung`). Läuft dort eine ältere Fassung ohne
Reinigungen, speichert das Dashboard Reinigungen nur im Browser und zeigt einen Hinweis – an eine alte Fassung schickt es nichts, weil
sie eine Reinigung sonst als Asche-Leerung speichern würde.

## Schnitzel-Prognose (Cloudflare)

Die Schnitzel kommen aus dem **80-m³-Lager** (50 m entfernt, mit dem Weidemann) in den **20-m³-Bunker** über der
Heizung. Von dort fördert die **Austragung** sie in den 2-m³-Behälter vor dem Kessel, dessen Füllstand der Logger
misst. Der Bereich **Schnitzel-Bunker** im Tab *Heizung* schätzt, wie voll der Bunker ist und wann er aufgefüllt
werden muss (bei **10 %**, ≈ 2 m³ Reserve).

**Rechnung** (im Dashboard und gleich im Wächter):
- **Mass:** die Laufzeit der Austragung (Feld 6, wie bei der Asche), je Tag gezählt und gespeichert.
- **Störungszeit:** Meldet die Austragung eine Störung (Feld 6 = 0,2, im Diagramm rot: zu lange gelaufen), zählt der **ganze
  Lauf bis zur Störung** plus die Störungsminuten als **Störungszeit** und nicht als Austragung – die Austragung hat in
  dieser Zeit nichts gefördert (Beispiel 9.10.2026: 60 min Lauf + 13 min rot = 73 min Störungszeit, der Füllstand des
  2-m³-Behälters fiel dabei auf null). Das gilt für Asche und Schnitzel, im Dashboard und im Wächter. Angezeigt als
  «Störungszeit seit Auffüllen» im Schnitzel-Bunker und als KPI «Störungszeit Austragung» (zusammen mit «Austragung»)
  im Tab *Heizung* über den gewählten Zeitraum, wie die Störzeit bei der Pumpe. **Mai bis August** zählt weder Austragung noch
  Störungszeit (der Logger sendet dann nur zu Testzwecken, z. B. 22.7.2026: ganzer Tag rot).
- **Verbrauch je Stunde Austragung:** je Intervall zwischen zwei Auffüllungen 20 m³ × (100 % − Rest vor dem
  Auffüllen) ÷ Austragung im Intervall; Median der Intervalle. Die **Uhrzeit** teilt den Auffülltag wie bei der Asche.
- **Startwert**, solange es noch kein ganzes Intervall gibt: **0.5 m³ je Stunde Austragung** – aus der Saison-Bilanz: ein Winter hat 130–150 h Austragung bei normal ca. 70 m³ (höchstens ~90 m³, mehr nur mit zugekauften Schnitzeln). Der frühere Startwert 1 m³/h hätte 130–150 m³ je Saison ergeben.
- **Inhalt jetzt** = 20 m³ − Verbrauch seit dem letzten Auffüllen (danach gilt der Bunker als voll).
- **Prognose** bis 10 %: Austragung je Heizgradtag der letzten 14 Tage × Heizgradtage der 7-Tage-Prognose, danach
  deren Mittel.
- **Lager:** «Lager gefüllt» setzt den Bestand (Standard 80 m³), jedes Auffüllen zieht 20 m³ × (100 % − Rest) ab.
  Angezeigt: Bestand, für wie viele Auffüllungen (je 18 m³, von 10 % auf 100 %) er reicht und etwa bis wann
  (weit voraus nur grob, da die Temperaturprognose nur 7 Tage reicht).

**Erfassung** wie bei der Asche: *Aufgefüllt am*, *Uhrzeit* und *Rest vorher* (0–90 %) → **Bunker aufgefüllt**;
*Lager gefüllt am* und *Bestand danach* → **Lager gefüllt**; jeweils mit **Löschen** für Fehleinträge. Gespeichert
in `heizung.ts` (Blob `schnitzel_daten`: `auffuellungen` + `rest`, `lager` + `bestand`), Schreiben mit demselben
Token `ASCHE_TOKEN` wie die Asche. Das Dashboard schreibt nur, wenn `heizung.ts` die Schnitzel-Daten kennt (sonst zeigt es einen Hinweis).

**E-Mail:** Der Wächter meldet sich, wenn das Auffüllen in höchstens **2 Tagen** fällig ist (nur in der Heizsaison Okt–Apr; Betreff
„🪵 Zuhause: Schnitzel-Bunker auffüllen“), und nach dem Eintragen des Auffüllens mit „✅ Zuhause: Schnitzel-Bunker auffüllen erledigt“. Er speichert
die Austragung je Tag im Blob `schnitzel_tage` und holt je Lauf höchstens 25 fehlende Tage von ThingSpeak.

**Einrichtung:** `heizung.ts` (früher `asche.ts`) und `waechter.ts` laufen im Cloudflare Worker. Neue Secrets braucht es keine. Im Dashboard das letzte Auffüllen (Datum, Uhrzeit, geschätzter Rest) und den Lagerbestand eintragen.

## Geräte-Zähler (Cloudflare)

Die Seite **«📱 Geräte»** (Knopf im Info-Fenster ℹ️ oben rechts, neben der Anleitung) zeigt, **von wie vielen Geräten**
das Dashboard benutzt wird, und ob dabei immer dasselbe Gerät kommt. Sie öffnet sich im selben Fenster wie die
Anleitung und schliesst mit ✕, «Schliessen», Esc, Klick daneben oder der Zurück-Taste.

- **Kennung:** Jedes Gerät (genauer: jeder Browser) bekommt eine zufällige Kennung (16 Hex-Zeichen) im
  `localStorage`. Sie bleibt, bis man den Browser-Speicher löscht. In einem privaten Fenster gibt es keine Kennung
  und keine Meldung.
- **Meldung:** Beim Öffnen und beim Zurückkehren in die App meldet sich das Gerät bei `geraete.ts`, höchstens alle
  30 Minuten. Gespeichert werden nur die Kennung und grobe Angaben: **Browser, Betriebssystem, App oder Browser,
  Bildschirmgrösse, Sprache**, dazu erster und letzter Besuch und die Zahl der Besuche. Keine IP-Adresse, keine Namen.
- **Anzeige:** Drei Abschnitte. **«Dieses Gerät»**: die eigene Kennung und die Angaben dieses Browsers.
  **«Geräte insgesamt»**: heute / 7 Tage / 30 Tage / seit Beginn. **«Alle Geräte»**: eine Tabelle mit Kennung (8 Zeichen),
  Gerät (Browser, Betriebssystem, App oder Browser), Bildschirm, erstem und letztem Besuch und Zahl der Besuche; die
  eigene Zeile ist markiert. Die Tabelle erscheint nur, wenn auf dem Gerät das Passwort der Aschebox gespeichert ist.
  Gleiche Kennung = dasselbe Gerät; gleiche Angaben bei wechselnder Kennung = ein Gerät, dessen Browser-Speicher
  gelöscht wurde.

| | |
|---|---|
| **Ort** | Cloudflare Worker `zuhause` (siehe [Cloudflare Worker](#cloudflare-worker-nachfolger-von-val-town); bis 12/2026 Val Town) |
| **Datei** | `geraete.ts` (Trigger **HTTP**) |
| **Quelltext** | `cloudflare/src/geraete.ts` – Cloudflare Worker (bis 12/2026 Val Town) |
| **Speicher** | Blob `geraete` (höchstens 100 Geräte) |
| **Umgebungsvariable** | `ASCHE_TOKEN` (dieselbe wie bei der Aschebox): nur damit liefert der Worker die Geräteliste, ohne sie nur die Zahlen |
| **Web-Adresse** | im Dashboard `GERAETE.URL` |

Die Meldung selbst braucht kein Passwort (jeder, der die Adresse kennt, könnte also erfundene Geräte melden – bei
100 Einträgen ist Schluss). Lesen der Zahlen ist öffentlich, die Einzelheiten nur mit Passwort.

## Reserveleistung der Wallbox per App (Cloudflare)

Die Wallbox lädt mit **PV − Boiler − Reserve**. Die Reserve bestimmt standardmässig das **Poti** an der Wallbox (±11,25 kW).
Im Wallbox-Tab des Dashboards gibt es die Karte **«🔌 Reserveleistung beim Laden»**: Schieber und Eingabefeld
(−11 bis +11 kW), Schnellwahl (−5, −3, 0, 0,5, 1, 1,5, 2, 3 kW), **«Setzen»** und **«Zurück auf Poti»**. Das geht auch **von unterwegs**
(Mobilfunk), weil der Wunsch nicht direkt zum Pi geht, sondern über den Worker.

- **Weg:** Dashboard → `POST /wallbox` (Worker) → die HausBroker-Bridge auf dem Pi holt ihn alle ~10 s → MQTT `haus/wallbox/reserve_soll`
  (retained) → Wallbox (Regelzyklus bis 1 min). Rückwärts meldet die Bridge, womit die Wallbox rechnet
  (`reserve_leistung_w`, `reserve_quelle`, `reserve_poti_w`); die Karte zeigt das und «von der Wallbox übernommen».
- **Wer gilt:** Der App-Wert ersetzt das Poti, bis **«Zurück auf Poti»** gedrückt wird (kein Ablauf). Ausserdem gilt wieder das Poti, wenn
  das Poti an der Wallbox **in weniger als 5 s von über +10 kW auf unter −10 kW** gewischt wird (ein Impuls; ein dauerhaft auf −10 kW
  stehendes Poti löst nichts aus), und automatisch, wenn der Broker ausfällt. Änderungen auf der Heimseite (Impuls, Regler auf der
  Pi-Webseite) meldet die Bridge an den Worker zurück, damit das Dashboard nie einen veralteten Wunsch zeigt.
- **Konflikte:** Jede Änderung zählt `rev` hoch. Die Bridge schreibt nur mit `basisRev`; war inzwischen etwas Neueres in der App, antwortet der
  Worker 409 und der neuere Wunsch gewinnt.
- **Worker-API:** `GET /wallbox` (öffentlich) → `{ soll: "poti" | Watt, rev, geaendert, quelle, ist: { w, quelle, poti_w, zeit } | null }`.
  `POST /wallbox` mit Header `X-Asche-Token` und `{ "soll": "poti" | Watt }` (−11000 … 11000); mit Header `X-Pumpwerk-Token` (nur die Bridge)
  zusätzlich `basisRev` und `ist`.

| | |
|---|---|
| **Ort** | Cloudflare Worker `zuhause`, Pfad `/wallbox` |
| **Quelltext** | `cloudflare/src/wallbox.ts`; Karte: `RESERVE` in `dashboard/index.html` |
| **Speicher** | D1-Tabelle `wallbox_reserve` (eine Zeile; wird beim ersten Aufruf angelegt) |
| **Secrets** | keine neuen: `ASCHE_TOKEN` (Dashboard, gleiches Passwort wie bei Asche/Schnitzel) und `PUMPWERK_TOKEN` (Bridge) |
| **Gegenstücke** | Wallbox-Firmware (Repo WallboxWeidmuller, «Reserveleistung per App») und HausBroker (Bridge `WALLBOX_URL`, ACL, Web-Seite) |

## Wächter (Cloudflare)

Die Datei `cloudflare/src/waechter.ts` prüft alle 30 Minuten, ob alles läuft, und schickt bei Störungen
eine **E-Mail über Resend** an die Adresse des Resend-Kontos. Im Code steht keine Adresse: Empfänger und API-Key
stehen als Secrets `WAECHTER_MAIL_AN` und `RESEND_API_KEY` im Worker. (Bis 12/2026 lief der Wächter auf Val Town.)

| Prüfung | Störung, wenn … |
|---|---|
| PV-Anlage, Wallbox, Boiler (Kanäle 172430, 172228, 502977) | seit 45 min kein neuer Wert |
| Pumpwerk-Logger (Kanal 3484334) | seit 20 min kein neuer Wert (der Logger sendet jede Minute) |
| Pumpwerk-Störung | Feld 6 meldet «Störung» (Kontakt offen) |
| ID.3 (Kanal 3514838) | seit 90 min kein neuer Wert, z. B. Tibber-Token-Kette gerissen |
| Heizung (Kanal 172428) | in der Heizsaison (Okt–Apr) seit 2 h kein neuer Wert |
| Kesseltemperatur oben | in der Heizsaison unter 50 °C (Feld 1; Lesefehler der Fühler wie 0.0 oder -127 zählen nicht) |
| SD-Karte der PV-Steuerung | Feld 7 meldet Fehler |
| PV-Morgenprognose | ab 07:00 keine Prognose von heute oder nicht um 06:00 erstellt |
| Schnitzel-Bunker | in der Heizsaison: Auffüllen (Rest 10 %) in höchstens 2 Tagen fällig, siehe [Schnitzel-Prognose](#schnitzel-prognose-cloudflare) |
| Aschebox | in der Heizsaison: Box in höchstens 2 Tagen voll, siehe [Asche-Prognose](#asche-prognose-cloudflare) |
| Pumpwerk: Leck-Verdacht (Hinweis) | ab 05:00: letzte Nacht (0–5 Uhr) mindestens 3× so viele Starts oder 3× so viel Laufzeit wie der Median der 14 Nächte davor, und mindestens 8 Starts bzw. 15 min (Betreff „💧 Zuhause: Pumpwerk prüfen (Leck-Verdacht)“); Nächte im Blob `pumpe_naechte`, braucht `PUMPWERK_READ_KEY` |
| Pumpwerk: Dauerlauf | die Pumpe läuft seit rund 60 min ohne Pause (Leck, offener Hahn oder Trockenlauf); mit der Bestätigung über zwei Läufe kommt die Mail nach etwa 90 min, längeres Giessen löst also nicht sofort aus |

**Wann eine Mail kommt:**
- **Neue Störung:** Eine Störung zählt erst, wenn sie zwei Läufe hintereinander
  besteht. Einzelne Aussetzer lösen keinen Alarm aus.
- **Wieder in Ordnung:** Eine Mail meldet, was behoben ist.
- **Erinnerung:** Einmal täglich, solange etwas gestört ist.
- **Hinweise (Aschebox, Schnitzel-Bunker, Leck-Verdacht Pumpwerk):** Sie sind keine Störung und stehen in der Mail unter «Hinweis». Ist nur ein Hinweis offen, lautet der Betreff „🪣 Zuhause: Aschebox leeren“ bzw. „🪵 Zuhause: Schnitzel-Bunker auffüllen“ (beide: „… Aschebox leeren und Schnitzel-Bunker auffüllen“), sonst „⚠ Zuhause: 1 Störung · Aschebox leeren“. Nach dem Eintragen im Dashboard kommt „✅ Zuhause: … erledigt“.
- **Kann nicht gerechnet werden** (ThingSpeak oder Open-Meteo nicht erreichbar): Ein schon gemeldeter Hinweis bleibt stehen, es kommt keine falsche Entwarnung.

| | |
|---|---|
| **Ort** | Cloudflare Worker `zuhause`, Datei `cloudflare/src/waechter.ts` (Probelauf: `POST /waechter`, nur mit Token) |
| **Takt** | Cron Trigger `*/30 * * * *` (UTC), läuft nur, wenn die Variable `WAECHTER_AN` in `wrangler.toml` auf `"1"` steht |
| **Quelltext** | `cloudflare/src/waechter.ts` (alte Val-Town-Kopie: `scripts/valtown_waechter/waechter.ts`) |
| **Speicher** | Blob `waechter_status` (gemeldete Störungen, Verdachtsfälle des letzten Laufs, Zeit der letzten Mail); Blob `schnitzel_tage` (Austragung je Tag, mit Versionsstempel); Blob `asche_tage` (Brennzeit je Tag, Teilung der Leerungstage, Saisonstart) |

<details>
<summary><b>Einrichtung Schritt für Schritt</b></summary>

1. **Mail-Versand (Resend):** Konto auf resend.com anlegen (kostenlos, ohne eigene Domain), unter *API Keys* einen Key erzeugen.
   Der Absender ist `onboarding@resend.dev`; die kostenlose Stufe liefert damit nur an die Adresse des Resend-Kontos.
2. **Secrets im Worker** (von Hand, die Werte nie ins Repo oder in den Chat):
   ```
   cd cloudflare
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put WAECHTER_MAIL_AN
   npx wrangler secret put PUMPWERK_READ_KEY
   ```
   `WAECHTER_MAIL_AN` = die Adresse des Resend-Kontos; `PUMPWERK_READ_KEY` = der Lese-Key des privaten Pumpwerk-Kanals 3484334
   (aus `Secrets.h` im Repo PumpwerkBiral; ohne ihn meldet der Wächter das Pumpwerk als «nicht abrufbar»).
3. **Mail testen:** `POST /waechter?mailtest=1` mit dem Header `X-Asche-Token` schickt eine Testmail.
4. **Probelauf:** `POST /waechter` (gleicher Header) rechnet alles und liefert das Ergebnis als JSON, ohne Mail und ohne den Störungsstatus zu ändern.
   Die Tages-Caches und die Asche-Prognose schreibt er wie jeder Lauf (das ist der echte Wert, kein Testwert).
5. **Einschalten:** in `wrangler.toml` `WAECHTER_AN = "1"` setzen und neu ausrollen. Die erste Mail kommt erst beim zweiten Lauf
   mit derselben Störung.

</details>

### Monatsbericht (Pi-Skript)

Das Skript `monatsbericht/monatsbericht.py` im Repo [HausBroker](https://github.com/GrosjHOME/HausBroker) läuft auf dem Raspberry Pi
(systemd-Timer täglich 07:10) und schickt am **1. jedes Monats** eine Mail mit dem Vormonat (fällt ein Lauf aus, bis zum 5. nachgeholt;
gemerkt in `/var/lib/hausbroker-monatsbericht/`). Betreff „📊 Zuhause: Monatsbericht Oktober 2026“. Inhalt:

- ☀️ **PV-Ertrag** (Monatszähler der PV-Steuerung) gegen den gleichen Monat im Vorjahr
- 🚗 **Laden**: kWh ins Auto, davon aus PV, wie oft eingesteckt – gleiche Schätzung wie «PV-Anteil am Laden»
- 💧 **Boiler**: kWh fürs Warmwasser, davon aus PV, Ø je Tag – wie «PV-Anteil Boiler»
- 🔥 **Heizung** (wenn sie gebrannt hat): Heizzyklen, Gluterhaltung, Brennzeit, Heizgradtage, Brennzeit und Heizzyklen je Heizgradtag;
  Asche-Leerungen und Bunker-Auffüllungen (vom Worker, `/heizung`)
- 🚰 **Pumpwerk**: Einschaltungen, Laufzeit, Ø Laufdauer je Start, Nachtstarts (0–5 Uhr), Minuten mit Störung

**Warum auf dem Pi:** Der Bericht wertet einen ganzen Monat Minutendaten von fünf ThingSpeak-Kanälen aus. Die kostenlose Stufe von Cloudflare
erlaubt einem Worker 10 ms Rechenzeit je Aufruf (Fehler 1102), und Val Town fällt weg. Die Rechnungen sind eine 1:1-Übertragung von
`scripts/valtown_waechter/monatsbericht.ts` und `waechter.ts`; für Oktober und November 2026 liefern beide Fassungen denselben Text. Der Versand
läuft wie beim Wächter über Resend. Einrichtung, Probelauf (`--dry-run`, `--test-mail`) und Tests: im README des HausBroker-Repos, Abschnitt
«Monatsbericht per E-Mail (Pi-Skript)». Der alte Val-Town-Bericht lässt sich nicht mehr abschalten und kann am 1.1.2027 noch eine zweite Mail schicken (Fusszeile «Val Town»).

## ID.3-Ladezustand (Tibber-Poller)

Ein Poller liest die Daten des VW ID.3 über die Tibber Data API und schreibt sie
in Kanal 3514838. Das Dashboard zeigt in der Wallbox-Ansicht „⚠ veraltet", wenn
seit 60 min kein neuer Wert kam.

| Feld | Inhalt |
|---|---|
| field1 | Ladezustand (SoC) in % |
| field2 | Reichweite in km |
| field4 | Ziel-Ladezustand in % |
| field5 | Ladestatus (1 = lädt) |
| field6 | Stecker (1 = verbunden) |
| field7 | Restladezeit in Minuten bis zum Ziel-Ladezustand (0 = lädt nicht) |

> [!IMPORTANT]
> Tibber-Refresh-Tokens sind **Einmal-Tokens**: jeder Refresh liefert einen neuen,
> der alte stirbt. Der Poller sichert deshalb nach jedem Lauf den neuen Token.

### Auf dem Pi (aktiv)

Der Poller läuft seit 12/2026 auf dem Raspberry Pi: `tibber/tibber_poller.py` im Repo [HausBroker](https://github.com/GrosjHOME/HausBroker)
(systemd-Timer alle **5 Minuten**). Er schreibt dieselben ThingSpeak-Felder wie bisher (das Dashboard blieb unverändert) und zusätzlich
retained nach MQTT (`haus/auto/…`). Die Token-Kette (Einmal-Tokens, siehe oben) liegt in `/var/lib/hausbroker-tibber/tibber_token.json`.
Einrichtung, Neustart der Kette und Tests: README im HausBroker-Repo, Abschnitt «ID.3-Ladezustand von Tibber (Pi-Poller)». Frischen Token erzeugt
`scripts/tibber_token_neu.ps1`. Kontrolle im Betrieb: Dashboard → Wallbox → «🚗 Auto (ID.3, via Tibber)», ThingSpeak Kanal 3514838 (alle 5 min ein
Eintrag), `journalctl -u hausbroker-tibber` auf dem Pi.

**Fehlerbilder:** Meldet `journalctl -u hausbroker-tibber` `invalid_grant` oder «Kein gültiger Refresh-Token mehr», ist die Token-Kette gerissen: mit
`scripts/tibber_token_neu.ps1` einen neuen Token erzeugen, in `/etc/hausbroker/tibber.env` eintragen und die Statusdatei löschen
(`sudo rm /var/lib/hausbroker-tibber/tibber_token.json`). «Kein Fahrzeug mit Ladezustand gefunden» heisst: Der ID.3 ist in der Tibber-App
nicht mehr verbunden. Bleibt der ThingSpeak-Kanal stehen, zuerst die Netzwerkverbindung des Pi prüfen (am 14.12.2026 war ein Ethernet-Kabel locker).

### Früher auf Val Town (03.10.2026 bis 12/2026, abgelöst)

Val Town bekommt von Tibber seit kurzem nur noch `403 Forbidden` und schaltet am 10.1.2027 ab; der Poller ist deshalb auf den Pi umgezogen.
Die folgende Beschreibung gilt für den alten Val-Town-Poller und bleibt als Hintergrund stehen.

GitHub Actions führt Zeitpläne nur „best effort" aus – gemessen Okt. 2026: statt
alle 15 min nur etwa **alle 5 h**. Deshalb läuft der Poller auf
[Val Town](https://www.val.town) (Gratis-Plan, Cron ab 15 min). Seit der
Umstellung kommt zuverlässig alle 15 min ein Wert (96 statt ~5 pro Tag).

| | |
|---|---|
| **Ort** | val.town, Konto `steffgrosjean`, Val **GrosjeansHomeDashboard** (früher „VW" bzw. „VW-Tibber"), Datei `id3.ts` (früher `main.ts`) |
| **Takt** | Cron-Trigger alle 15 Minuten |
| **Quelltext** | `scripts/valtown_id3_tibber.ts` – das Repo ist die Vorlage: hier ändern, dann in den Val kopieren |
| **Token-Speicher** | val-eigener Blob-Speicher, Schlüssel `tibber_refresh_token` |
| **Neuer Token** | `scripts/tibber_token_neu.ps1` |

**Kontrolle im Betrieb**

- **Dashboard** → Wallbox → Gruppe „🚗 Auto (ID.3, via Tibber)": „Stand vor …"
  unter 15 min; nach 60 min ohne neuen Wert rot „⚠ veraltet".
- **Val Town**: jeder Lauf mit Log in der Run-Historie des Vals.
- **ThingSpeak** Kanal 3514838: ein Eintrag alle 15 min.

<details>
<summary><b>Was ein Lauf macht</b></summary>

1. **Refresh-Token wählen:** zuerst den im Blob gespeicherten; wird der abgelehnt,
   den aus der Umgebungsvariable `TIBBER_REFRESH_TOKEN`.
2. **Bei Tibber tauschen** (`thewall.tibber.com/connect/token`) gegen einen
   Access-Token. Dabei liefert Tibber einen **neuen** Refresh-Token – der wird
   **sofort** im Blob gesichert (3 Versuche), bevor irgendetwas anderes passiert.
3. **Fahrzeug suchen:** `/homes` → `/devices` → das Gerät mit
   `storage.stateOfCharge`.
4. **Nach ThingSpeak schreiben** (Kanal 3514838, Felder siehe oben).
5. **Log:** „Versuche … Token, Länge N Zeichen" → „OK mit …" →
   „SoC=…% Ziel=…% … km … → ThingSpeak-Eintrag N". Der Token selbst wird nie
   ausgegeben, nur seine Herkunft und Länge.

`TIBBER_REFRESH_TOKEN` dient damit nur dem **Start bzw. Neustart**: Im Betrieb
lebt die Token-Kette im Blob (Val Town kann Umgebungsvariablen vom Code aus nicht
ändern).

</details>

<details>
<summary><b>Öffentlich oder privat?</b></summary>

Im Gratis-Plan kann ein Val nur **Public** sein. Sichtbar ist damit nur der
**Code** – der steht ohnehin öffentlich auf GitHub. **Privat bleiben**:

- die **Umgebungsvariablen** – andere sehen nur ihre Namen, nicht die Werte,
- der **Blob-Speicher** – er gehört zu diesem Val; wer den Code kopiert, hat einen
  eigenen, leeren Speicher,
- die **Auslösung** – ein Cron-Val hat keine Web-Adresse, von aussen kann ihn
  niemand starten.

</details>

<details>
<summary><b>Einrichtung Schritt für Schritt</b></summary>

1. **Konto** auf val.town anlegen (gratis).
2. **New val** → Name `GrosjeansHomeDashboard` → Sichtbarkeit **Public**
   (*Private*/*Unlisted* gibt es im Gratis-Plan nicht) → *Create val*.
3. **Code:** die Vorlagen-Datei `main.ts` in `id3.ts` umbenennen, öffnen und den
   **gesamten Inhalt ersetzen** durch `scripts/valtown_id3_tibber.ts`. Den Vorlagen-Code nicht stehen lassen – sonst
   gibt es zwei `export default` und der Val startet nicht. → *Save*.
4. **Trigger:** oben rechts *+ Add trigger* → **Cron**. „Cron" ist in der neuen
   Oberfläche ein Trigger, kein Dateityp. Er steht danach auf **Paused** – erst
   nach dem Test aktivieren (Schritt 8).
5. **Umgebungsvariablen** (Seitenleiste → *Environment variables*), Namen exakt so:

   | Name | Wert / Herkunft |
   |---|---|
   | `TIBBER_CLIENT_ID` | Client-ID der Tibber-App (Tibber-Developer-Zugang) |
   | `TIBBER_CLIENT_SECRET` | Client-Secret der Tibber-App |
   | `TS_WRITE_KEY` | ThingSpeak → Kanal 3514838 → *API Keys* → *Write API Key* |
   | `TIBBER_REFRESH_TOKEN` | frisch mit dem Skript erzeugt (Schritt 6) |

6. **Refresh-Token erzeugen** – in einem eigenen Terminalfenster, da das Skript
   Eingaben verlangt:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\tibber_token_neu.ps1
   ```

   - Client-ID und Client-Secret eingeben → der Browser öffnet die
     Tibber-Anmeldung → anmelden und zustimmen.
   - Der Browser landet auf „localhost – Seite nicht erreichbar". **Das ist
     richtig.** Die **komplette Adresse** aus der Adresszeile kopieren
     (`http://localhost:8123/callback?code=…&state=…`) und **im Skript**
     einfügen – nicht in Val Town.
   - ⚠️ **Der Wert hinter `code=` ist nicht der Refresh-Token**, nur ein
     Einmal-Code (wenige Minuten gültig). Ihn direkt in Val Town einzutragen führt
     zu `invalid_grant`. Erst das Skript tauscht ihn bei Tibber gegen den
     Refresh-Token.
   - Meldung „OK: neuer Refresh-Token ist in der Zwischenablage" → den Inhalt der
     Zwischenablage als `TIBBER_REFRESH_TOKEN` einfügen (nur einfügen, nichts
     davor oder danach). Der Token erscheint nie auf dem Bildschirm und wird
     nirgends gespeichert.
   - GitHub-Secrets lassen sich nicht auslesen – deshalb ein neuer Token statt
     des bisherigen.
7. **Test:** *Run* → im Log muss „SoC=…% … → ThingSpeak-Eintrag …" stehen, und in
   ThingSpeak Kanal 3514838 erscheint ein neuer Eintrag.
8. **Cron aktivieren:** in der CRON-Zeile das Regler-Symbol → **15 Minuten**
   (`*/15 * * * *`; Val-Town-Crons rechnen in UTC, für einen 15-min-Takt egal) →
   *Paused* aufheben.
9. **GitHub-Workflow deaktivieren** (Actions → *ID.3 SoC (Tibber) → ThingSpeak* →
   *Disable workflow*), damit nur ein Poller läuft. ✅ *Erledigt am 03.10.2026.*

</details>

<details>
<summary><b>Fehlerbilder und Neustart</b></summary>

| Im Log | Ursache | Abhilfe |
|---|---|---|
| `Token-Refresh HTTP 400 … invalid_grant`, danach „Kein gültiger Refresh-Token mehr" | Token-Kette gerissen (Token verbraucht oder nach längerer Pause abgelaufen) – oder beim Einrichten der `code=`-Wert statt des Tokens eingetragen | Schritt 6 wiederholen, neuen Token als `TIBBER_REFRESH_TOKEN` eintragen, *Run*. Den Blob muss man nicht löschen: der Val fällt automatisch auf die Umgebungsvariable zurück. |
| `invalid_client` | Client-ID oder -Secret falsch | Werte in Schritt 5 prüfen |
| `Umgebungsvariable … fehlt` | Variable fehlt oder ist anders geschrieben | Namen exakt wie in der Tabelle |
| `ThingSpeak hat den Eintrag abgelehnt (… "0")` | Write-Key falsch – oder zwei Läufe innerhalb von 15 s (Gratis-Limit von ThingSpeak, z. B. zweimal kurz nacheinander *Run*) | Key prüfen bzw. kurz warten |
| `Kein Fahrzeug mit Ladezustand gefunden` | ID.3 in der Tibber-App nicht (mehr) verbunden | in der Tibber-App neu verbinden („Volkswagen") |
| „Länge N Zeichen" auffällig kurz | Token beim Kopieren abgeschnitten | neu erzeugen und einfügen |

Jeder Lauf erneuert den Token – solange der Cron läuft, bleibt die Kette lebendig.
Pausiert der Val länger, kann der letzte Token ablaufen; dann hilft der Neustart
über Schritt 6.

</details>

### Reserve: GitHub-Workflow (deaktiviert)

Der frühere Weg: Workflow `.github/workflows/id3-tibber.yml` mit
`scripts/id3_tibber_cloud.py`, Token-Rotation über das GitHub-Secret
`TIBBER_REFRESH_TOKEN`. **Seit 03.10.2026 deaktiviert**, weil GitHub den
`schedule` nur etwa alle 5 h ausführt.

> [!WARNING]
> Nur reaktivieren, wenn der Pi-Poller ausfällt: dann im GitHub-Secret
> `TIBBER_REFRESH_TOKEN` einen frischen Token eintragen (die alte Kette ist tot). Ausserdem müssen die Secrets
> `TIBBER_CLIENT_ID`, `TIBBER_CLIENT_SECRET`, `TS_WRITE_KEY`, `GH_PAT` (Fine-grained PAT mit „Secrets: write“ auf dieses Repo)
> vorhanden sein. Der alte Poller schreibt die Restladezeit (Feld 7) nicht. Den Pi-Timer anhalten
> (`sudo systemctl stop hausbroker-tibber.timer`), damit nicht beide schreiben.

<details>
<summary><b>Reserve im 15-min-Takt: per ThingSpeak TimeControl auslösen</b></summary>

Per API ausgelöste Läufe (`workflow_dispatch`) startet GitHub sofort – eine
ThingSpeak-TimeControl kann so den Takt vorgeben (kostenlos):

1. **Token erstellen:** GitHub → Settings → Developer settings → Personal access
   tokens → *Fine-grained tokens* → *Generate new token*.
   - Repository access: *Only select repositories* → `StefansHomeDashboard`
   - Permissions → Repository → **Actions: Read and write** (sonst nichts)
   - Ablaufdatum wählen und im Kalender notieren (danach neuen Token eintragen).
2. **MATLAB Analysis anlegen:** ThingSpeak → Apps → *MATLAB Analysis* → *New* →
   *Custom (no starter code)*. Name z. B. „ID.3-Poller auslösen". Inhalt von
   `scripts/thingspeak_trigger_id3.m` einfügen und den Platzhalter
   `github_pat_HIER_EINTRAGEN` durch den Token ersetzen. **Den echten Token nie
   ins Repo committen – es ist öffentlich.** *Save and Run* → unten muss
   „ID.3-Workflow ausgelöst" stehen, und im Actions-Tab erscheint ein Lauf mit
   Ereignis *workflow_dispatch*.
3. **TimeControl anlegen:** ThingSpeak → Apps → *TimeControl* → *New
   TimeControl*: Frequency *Recurring*, Recurrence *Minute*, alle **15** Minuten,
   Action *MATLAB Analysis* → die Analyse aus Schritt 2. Fuzzy Time aus.

Mit der Gratis-Lizenz deaktiviert ThingSpeak wiederkehrende TimeControls, wenn
man sich 60 Tage nicht eingeloggt hat – spätestens dann zeigt das Dashboard
„⚠ veraltet".

</details>

## Nutzung

Einfach die [Live-URL](https://grosjhome.github.io/StefansHomeDashboard/) öffnen –
die Seite aktualisiert sich im Takt der Logger (meist alle 60 s). Alternativ statisch selbst hosten (der
Datenabruf läuft über die öffentliche ThingSpeak-API). Ein direktes Öffnen als
lokale Datei (`file://`) funktioniert auf Android-Browsern nicht mehr – dafür ist
das Pages-Hosting da.

## Herkunft

Ausgegliedert aus dem Firmware-Repo `GrosjHOME/PV-Anlage` (das Haus-Dashboard
gehörte thematisch nicht ins PV-Firmware-Repo). Die Git-Historie des `HP/`-Ordners
wurde per `git subtree split` übernommen.
