# Setup-Fix für v0.1.0

Diese Ausgabe ändert nur den Installations- und Startpfad. Die Oberfläche bleibt
v0.1.0. Die bisherigen Spielserver und das Datenverzeichnis werden nicht ersetzt.

## Bereits abgebrochene Einrichtung fortsetzen
Entpacke das neue ZIP an einen neuen Ort. Starte dort Install_GSCC.bat als
Administrator. Das Standardziel ist weiterhin C:\GameServerControl.

Der Installer erkennt eine vorherige GSCC-Installation anhand von package.json,
ergänzt fehlende Distributionsdateien und aktualisiert ausschließlich die
Setup-/Startdateien. Er kopiert kein data/-Verzeichnis. Das bestehende Passwort,
Konfiguration, Instanzdaten und Verschlüsselungsschlüssel bleiben erhalten.
Ist das GSCC-Passwort verloren, kann es ausdrücklich neu erzeugt werden,
wenn der Manager nicht läuft. Bestehende Windows-Aufgaben werden wiederverwendet.

Wird die Windows-Kennwortabfrage abgebrochen, bleibt die Konfiguration erhalten.
Die Registrierung kann später wiederholt werden. Ohne Aufgabe kann man
C:\GameServerControl\Start_GSCC.bat als Administrator starten; das
Konsolenfenster muss offen bleiben.

Bei vorhandenem, aber beschädigtem Schlüssel oder unbekanntem Installationsordner
bricht das Setup ab, statt fremde Daten zu überschreiben. Nicht den Datenordner
löschen! Windows-Praxistest weiterhin erforderlich.
