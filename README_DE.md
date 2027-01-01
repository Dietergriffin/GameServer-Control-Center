# GameServer Control Center 0.3.2 – Desktop Edition

## Erst lesen
Windows Server 2022 Desktop Experience, SteamCMD, Node.js 22+, .NET Framework 4.8,
WebView2 Runtime. Diese Version enthält ein vorkompiliertes 64-Bit-Desktopprogramm
und ein reguläres NSIS-Setup. Der frühere selbst entwickelte EXE-Entpacker ist
nicht enthalten. Die neue Installationsdatei ist noch nicht digital signiert
und wurde nicht live unter Windows Server getestet. Kein Defender-Testergebnis
vorhanden. Bei einer Erkennung nicht starten; Meldung dokumentieren und zur
Prüfung an den Hersteller übermitteln. Keine Sicherheitsrichtlinien ändern.

## Installation
1. Gameserver kontrolliert stoppen; GSCC-Manager separat beenden (falls aktiv).
2. GSCC_Setup_V0.3.2_x64.exe starten. Windows-Administratorrechte sind erforderlich.
   NSIS installiert die vorbereiteten Dateien in den geschützten Ordner
   `C:\Program Files\GSCC Installer\0.3.2` und öffnet den Einrichtungsassistenten.
3. Standardpfade: `C:\GameServerControl`,
   `C:\Users\Administrator\Documents\steamcmd\steamcmd.exe`,
   `C:\GameServers`, `C:\satisfactoryserver`.
4. Bestehende GSCC 0.1.0, 0.2.0, 0.2.1, 0.2.2, 0.3.0, 0.3.1 und 0.3.2 werden erkannt. Konfiguration, Schlüssel,
   Passwort, Instanzen, Backups, Spielstände und Gameserver werden nicht gelöscht.
   Der Manager muss vorher beendet sein, Setup stoppt keine Spiele automatisch.
5. Vorhandene Node.js-/SteamCMD-Installationen werden erkannt. Optional lädt das
   Setup fehlende Komponenten von den offiziellen Anbietern. Microsoft WebView2
   SDK-DLLs sind enthalten; die Runtime wird bei Bedarf offiziell geladen und
   ihre Authenticode-Signatur vor dem Start überprüft. Es wird keine Software
   während der Installation kompiliert. Windows PowerShell-Richtlinien gelten unverändert.
6. Das optionale 24/7-Start-Task kann eingerichtet bzw. erneuert werden. Nur dann
   muss das Windows-Kennwort eingegeben werden; Abbruch verändert das Passwort nicht.
   Ältere GSCC-Startaufgaben mit abweichender Skriptrichtlinie werden nicht durch
   die neue Startlogik gestartet. Bei Bedarf im Setup ausdrücklich erneuern.
7. Bestehendes GSCC-Passwort bleibt gültig. Nur bei Neuanlage oder ausdrücklich
   gewählter Passwort-Zurücksetzung wird ein neues angezeigt. Das neue Fenster ermöglicht Anzeigen/Verbergen, Passwort kopieren und alle Zugangsdaten kopieren. Speichere sie im Passwortmanager; GSCC schreibt keine Klartext-Datei. Alternativ: Passwort anzeigen, Text markieren und Strg+C drücken. Im älteren Windows-Meldungsfenster der Version 0.2.1 kopiert Strg+C den Meldungstext, solange es geöffnet ist. Bestätige erst danach.
8. GSCC über Desktop/Startmenü öffnen. Der Manager läuft separat und kann auch
   nach Schließen des Desktopfensters weiterlaufen. Für Betrieb nach Windows-Start
   die optionale Startaufgabe einrichten.
9. Reparatur/Update: das Setup erneut starten. Deinstallation über Windows
   Einstellungen/Systemsteuerung. `data`, Spiele und Backups bleiben erhalten.

## Erweiterung 0.3.0
- Firewall-Fehler behoben: PowerShell unterscheidet die Variablen `$Action` und
  `$action` nicht. Operationsparameter und Firewall-Aktion sind jetzt getrennt.
- Kurze Serverstatus- und Ereignismeldungen; Details nur in der Logansicht.
  Alte gespeicherte technische Statusmeldungen werden ebenfalls zusammengefasst.
- 63 zusätzliche Rechercheprofile (Spiele, Varianten, Proxys) aus dem Abgleich
  der öffentlich gelisteten G-PORTAL-PC-Angebote. Sie sind getrennt als geplant,
  zu prüfen oder Zugang zu prüfen markiert. Nicht installierbar, keine geratenen IDs.
- Neues Menü „Mods & Modpacks“: Live-Suche über Modrinth nach Minecraft-Version,
  Loader und Server-Kompatibilität. Eine Auswahl kann als JSON-Entwurf gespeichert
  werden; es werden keine Moddateien heruntergeladen oder ausgeführt.
- Minecraft-Installation und automatische Mod-Installation sind noch nicht
  implementiert. Dafür zuerst die neue Provider- und Benutzer-Isolation fertigstellen.
- Bei Satisfactory nach dem Upgrade auf Version 0.3.0 den vorhandenen Eintrag
  verwenden. Keinen neuen Server erzeugen und keine Spielstände löschen. Falls
  die Instanz aus ist, auf Start klicken. Bei einer erneuten Meldung Diagnose öffnen.

## Neuer Katalog
- 116 Steam-Servereinträge: Suchfeld, Filter, paginierte Spielgrafiken, App-IDs.
- Satisfactory, Palworld, Valheim, Rust, V Rising und Enshrouded haben
  Startadapter; Windows-Spieltests sind noch offen.
- Satisfactory und Palworld haben geplanten sicheren Stopp per Spiel-API.
  Valheim, Rust, V Rising und Enshrouded: Startadapter in Vorschau, kein
  implementierter sicherer Stopp oder geplanter Neustart.
- Alle anderen Einträge sind Download/Update-Kandidaten. Kein automatischer
  Start, keine behauptete individuelle Einstellungsunterstützung, keine
  automatische Firewallfreigabe. SteamCMD muss den Download bestätigen;
  bei fehlendem Konto, fehlender Lizenz oder Linux-only schlägt er sicher fehl.
- Eigene App-IDs und JSON-App-Listen ergänzen den persistenten Katalog. Keine automatische
  Ausführung beliebiger EXE/Argumente. Die Liste ist nicht garantiert
  vollständig oder für Windows verifiziert.
- Steam Store Titelbilder werden im Programm über HTTPS geladen, keine
  geklauten Grafikdateien im ZIP. Fehlende Bilder erhalten eine Ersatzkarte.

## Vorhandene Server
Serversuche prüft lokale Datenträger, bekannte Startprogramme, laufende
Prozesse und Steam-Manifeste (begrenzt; keine Vollständigkeitsgarantie).
Satisfactory-Import verändert keine Spieldateien und keinen Spielstand.
Nur eine Satisfactory-Instanz pro Windows-Profil (Save-Isolation).
Für alle anderen Vorinstallationen ist der sichere Import noch nicht freigegeben.

## Satisfactory weiterlaufen lassen
Im Spiel-Servermanager als Admin ein API-Token mit
`server.GenerateAPIToken` erstellen. In GSCC > Live-Einstellungen verbinden,
Zertifikat prüfen, Live-Optionen laden. Auto-Pause deaktivieren, damit die
Welt ohne Spieler weiterläuft. Weitere Einstellungen je nach Spieladapter.
Neustarts nur nach sicherem Shutdown. Uhrzeiten in Windows-Ortszeit;
bei unbekannter Spielerzahl wird das Zeitfenster standardmäßig übersprungen.

## Sicherheit
Manager nutzt 127.0.0.1; keinen Port 8766 öffentlich freigeben. Spiele erhalten
nur verwaltete Regeln für die bekannten Ports, Provider-Firewall separat.
GSCC-Manager läuft mit Windows-Administratorrechten. Nur vertrauenswürdige
Spiele und Serverdateien verwenden. Keine arbitrary shell. Passwörter und
API-Schlüssel bleiben lokal, Diagnoseexport ohne Rohlogs und Zugangsdaten.
Windows-Aufgabe mit eigenem Windows-Profil für die Saves.
Uninstall-Eintrag entfernt Programmkomponenten, nicht Spielstände oder data/.
## Quellen
- Valve: https://partner.steamgames.com/doc/sdk/uploading/distributing_gs
- SteamDB: https://steamdb.info/sub/17906/apps/ (Kandidaten, nicht alle Apps sind Server)
- https://gamezservers.com/tools/steamcmd (App-ID-Quervergleich)
- https://github.com/Robomikel/Steam-Server-Manager/blob/master/README.md (App-ID-Quervergleich)
- https://wiki.facepunch.com/rust/creating-a-server
- https://github.com/StunlockStudios/vrising-dedicated-server-instructions
- https://enshrouded.zendesk.com/hc/en-us/articles/16055441447709-Dedicated-Server-Configuration
- https://satisfactory.wiki.gg/wiki/Dedicated_servers/HTTPS_API
- https://docs.palworldgame.com/settings-and-operation/configuration/
- https://valheim.com/support/a-guide-to-dedicated-servers/
- https://www.nuget.org/packages/Microsoft.Web.WebView2/

## Neu in V0.3.1

- Modrinth-Suche: vorherige/nächste Seite, 20/40/60 Ergebnisse, alle Minecraft-Versionen
  und alle Loader (Fabric, Forge, NeoForge, Quilt) oder gezielte Filter.
- CurseForge: optionale Live-Suche und veröffentlichte Serverpack-Versionen
  mit eigenem offiziell beantragten API-Key. Der Key muss für den
  GSCC-Manager-Prozess als Umgebungsvariable `GSCC_CURSEFORGE_API_KEY` verfügbar
  sein. Kein Schlüssel wird mitgeliefert oder im Dashboard offengelegt.
  Wenn kein Key vorliegt oder der Autor Downloads beschränkt, den offiziellen
  Projektlink benutzen. Keine Download-Restriktionen umgehen.
- Create Live 4: Original von Blizzor, MC 1.19.2/Fabric, Serverpack 1.7.2,
  CurseForge Projekt 846307, Serverdatei 4615389.
- Serverdateien vorbereiten: für Modrinth-MRPACK-Dateien lädt GSCC kompatible
  erforderliche Serverdateien, Manifest/Overrides und das passende offizielle
  Minecraft-JAR in einen neuen Ordner unter `C:\GameServerControl\data\minecraft-downloads`
  (bzw. deinem geschützten GSCC-Installationsverzeichnis). Optional markierte Dateien werden
  nicht automatisch heruntergeladen. Externe Downloadquellen können abgelehnt
  werden; Prüfsummen und Pfade werden geprüft. Bei Fabric wird außerdem der
  offizielle Launcher geladen. Bei Forge, NeoForge und Quilt bleibt die
  Loader-Installation separat. Bei CurseForge wird ausschließlich das vom Autor
  freigegebene Server-ZIP mit API-Prüfsumme heruntergeladen, nicht ausgeführt.
  Kein vollständiger Minecraft-Startadapter: Java, Launcher-Installation,
  EULA-Zustimmung, Firewall, Standardbenutzer und Start müssen separat eingerichtet werden.
- Einmal täglich Versionsprüfung für registrierte vorbereitete Pakete (während
  der Manager läuft); manuell zusätzlicher Check möglich. Bei neueren Release-Dateien
  derselben Minecraft-/Loader-Version (soweit bekannt) wird eine neue
  Downloadoption angezeigt. Fortschritt/Restzeit beruhen auf empfangenen Bytes.
  Updates werden in neue Verzeichnisse geladen, nicht auf laufenden Server angewendet.
  Weitere Spielanbieter sind Quellenlinks, keine fertig implementierten
  Mod-Adapter oder automatischen Update-Prüfungen.
- Bilder: offizielle Steam-Header, Spiel-App-ID-Korrekturen und Herstellerbilder
  live nachladen; lokale Platzhalter bei nicht gefundenen/nicht erreichbaren Motiven.
- `GSCC_Stop.exe` im Installationsordner und Menü Manager > Manager kontrolliert
  beenden; prüft verwaltete Spielprozesse, SteamCMD und Paketdownloads. Die
  kompatible Stop-BAT ruft die native EXE auf. Ein bereits beendeter Prozess
  wird übersprungen. Die Start- und Setup-Routinen verwenden weiterhin PowerShell
  ohne Richtlinienänderung.
- Die Windows-EXEs sind nicht digital signiert. SmartScreen kann die unbekannte
  Herausgeberschaft melden. Nicht Defender oder SmartScreen abschalten.

## Neu in V0.3.2
- Neutrale Modpack-Seite ohne fest angeheftetes Beispielpaket. Passende bekannte
  Serverpaket-Links erscheinen nur bei Suche oder ausdrücklich gewählter Linkliste.
- CurseForge: unter Mods & Modpacks > CurseForge verbinden kann ein für das Projekt
  genehmigter Entwickler-API-Key getestet, gespeichert oder entfernt werden.
  Offizieller Antrag: https://support.curseforge.com/support/solutions/articles/9000208346 .
  Der Schlüssel wird nur an die offizielle CurseForge-API gesendet und lokal
  mit AES-256-GCM in data/provider-credentials.json verschlüsselt. Der
  bestehende GSCC-Schlüssel in data/key und die Windows-Ordnerberechtigungen
  schützen ihn vor gewöhnlichem Zugriff; Administratoren haben weiterhin Zugriff.
  Keine API-Schlüssel teilen, veröffentlichen oder im Git-Repository speichern.
  Die Umgebungsvariable bleibt als Alternative verfügbar. Ein erfolgreicher
  API-Test ist keine Garantie für Downloadfreigaben der einzelnen Autoren.
- Ohne API-Key: offizielle Downloadseite im Browser öffnen und das vom Autor
  veröffentlichte Server-ZIP bis 2 GB im Dashboard importieren. GSCC prüft
  die ZIP-Buchenden und Größe, speichert das unveränderte Archiv mit SHA-256
  in einem neuen geschützten Ordner; es wird weder entpackt noch ausgeführt.
  Die Herkunft wird nicht automatisch verifiziert, keine automatische
  Versionsprüfung für manuell importierte Dateien. Keine Downloadbeschränkungen umgehen.
- Vollständige Minecraft-Installation und sicherer Serverstart bleiben offen.
