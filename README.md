# Aufbau-Tracker

Aufbau-Tracker ist eine statische mobile-first PWA zum Tracken von Gewicht, Tagesroutine, Sporttagen, YFood-Anzahl und kurzen Notizen. Die App laeuft ohne Login, Backend, Datenbank, externe API oder Build-Step. Alle Daten werden lokal im Browser per `localStorage` gespeichert.

## Lokal testen

Direkt testen:

1. `index.html` im Browser oeffnen.
2. Tagesdaten eintragen.
3. Checkliste abhaken.
4. Export/Import im Bereich `Backup` pruefen.

Fuer die PWA- und Offline-Funktion ist ein lokaler Webserver noetig, weil Service Worker nicht ueber `file://` laufen:

```bash
python -m http.server 8080
```

Wenn der Server im Ordner gestartet wird, der `aufbau-tracker` enthaelt, danach oeffnen:

```text
http://localhost:8080/aufbau-tracker/
```

Wenn der Server direkt im App-Ordner `aufbau-tracker` gestartet wird, stattdessen oeffnen:

```text
http://localhost:8080/
```

## GitHub Pages veroeffentlichen

1. Den Ordner `aufbau-tracker` als GitHub-Repository hochladen oder als Unterordner in ein Pages-Repo legen.
2. In GitHub unter `Settings -> Pages` die Quelle auswaehlen.
3. Branch und Ordner festlegen, z. B. `main` und `/root`.
4. Die ausgegebene GitHub-Pages-URL oeffnen.

Die App ist vollstaendig statisch und funktioniert auf GitHub Pages ohne Server-Code.

## Auf dem iPhone zum Home-Bildschirm hinzufuegen

1. Die GitHub-Pages-URL in Safari oeffnen.
2. Teilen-Menue oeffnen.
3. `Zum Home-Bildschirm` waehlen.
4. Namen bestaetigen.

Beim Start vom Home-Bildschirm wirkt die App wie eine kleine lokale App. Offline-Nutzung funktioniert, sobald Safari die Dateien mindestens einmal geladen und der Service Worker sie zwischengespeichert hat.

## Backups

Die Daten liegen nur lokal im Browser. Wenn Browserdaten geloescht werden oder ein anderes Geraet genutzt wird, sind die Eintraege dort nicht automatisch vorhanden.

Regelmaessig im Bereich `Backup` eine JSON-Datei exportieren. Diese Datei kann spaeter wieder importiert werden. Beim Import fragt die App vorher nach, wenn vorhandene Datumseintraege ersetzt werden.
