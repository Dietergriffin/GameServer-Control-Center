# GameServer Control Center (GSCC)

**Kostenlose, selbst gehostete Gameserver-Verwaltung für Windows – öffentliche Beta 0.3.2.**

GSCC ist ein eigenständiges Open-Source-Projekt für alle, die eigene Dedicated Gameserver auf einem Windows-Rootserver betreiben möchten. Statt jeden Server einzeln über SteamCMD, Batchdateien und Konfigurationsdateien zu pflegen, verwaltet man die unterstützten Instanzen zentral über ein Desktop-Dashboard. Kein Hosting-Abonnement, keine KI-Anbindung, kein FiveM oder RedM.

> **Beta / Testversion:** Die Software ist noch in Entwicklung. Die Setup-EXE ist nicht digital signiert und wurde noch nicht vollständig auf Windows Server 2022 oder mit Microsoft Defender validiert. Bitte zunächst auf einer Testmaschine verwenden, Spielstände sichern und bei einer Malwareerkennung nicht ausführen. Nicht alle katalogisierten Spiele lassen sich bereits starten, konfigurieren oder sicher stoppen.

## Download

- **[GSCC V0.3.2 für Windows herunterladen (ZIP)](https://github.com/Dietergriffin/GameServer-Control-Center/releases/download/v0.3.2-beta/GSCC_V0.3.2_Windows.zip)** – fertiger Installer und Quellcode in einem Paket.
- [Alle Releases](https://github.com/Dietergriffin/GameServer-Control-Center/releases)
- [SHA-256-Prüfsumme](SHA256.txt)
- [Vollständige Installations- und Bedienungsanleitung](README_DE.md)
- [Build- und Testbericht](TEST_REPORT.md)

Für die Installation das fertige ZIP aus dem Release herunterladen (nicht das automatisch erzeugte GitHub-Quellcode-Archiv). Das ZIP vollständig entpacken; die Setup-EXE befindet sich darin. Der Ordner GSCC_Source im Archiv enthält alle Projektdateien und Drittanbieterhinweise. Prüfe zunächst das ZIP in PowerShell mit `Get-FileHash .\GSCC_V0.3.2_Windows.zip -Algorithm SHA256` und vergleiche es mit der Prüfsumme. Eine passende Prüfsumme stellt die Dateiintegrität fest, ist aber kein Nachweis einer Malwareprüfung.

## Was bereits enthalten ist

| Bereich | Aktueller Entwicklungsstand |
|---|---|
| SteamCMD | Katalog mit 116 Einträgen; Installation und Update je nach Steam-Zugang, Betriebssystem und Verfügbarkeit |
| Gameserver | Mehrere Instanzen; Startadapter für Satisfactory, Palworld, Valheim, Rust, V Rising und Enshrouded in Vorschau |
| Verwaltung | Status, Ereignisse, Diagnose, automatische Überwachung und unterstützte Firewallregeln |
| Satisfactory | Erkennung/Import, Stable oder Experimental, Live-Einstellungen über API inkl. Auto-Pause; sichere Neustarts abhängig vom Adapter |
| Automatisierung | Optionale 24/7-Windows-Aufgabe, Watchdog und geplante Neustarts für unterstützte Adapter |
| Minecraft | Modrinth-Suche mit Pagination, Fabric, Forge, NeoForge, Quilt; Vorbereitung kompatibler Serverpakete und tägliche Versionsprüfung |
| CurseForge | Eigener genehmigter Entwickler-API-Key oder offizieller Server-ZIP-Download mit manuellem Import |
| Weitere Modquellen | Links zu Steam Workshop und weiteren Anbietern, beispielsweise Arma 3 / Altis Life; noch keine allgemeine automatische Installation |

## Installation

1. Windows Server 2022 mit Desktop Experience (64 Bit) verwenden. Administratorrechte, Node.js 22+, .NET Framework 4.8, WebView2 Runtime und SteamCMD sind Voraussetzungen. Fehlende Komponenten können teilweise über offizielle Anbieter bezogen werden.
2. Release-ZIP herunterladen, Prüfsumme vergleichen, vollständig entpacken und Sicherheitsprüfung durchführen.
3. Setup starten und Einrichtungsassistent ausfüllen. Standardordner: `C:\GameServerControl`. Vorhandenes SteamCMD und optional bestehende Satisfactory-Installation auswählen. Neue Gameserver liegen standardmäßig in `C:\GameServers`.
4. Optional die Windows-Startaufgabe für 24/7-Betrieb einrichten. Nur dazu sind Windows-Anmeldedaten nötig. Das GSCC-Admin-Passwort bei der erstmaligen Einrichtung kopieren und sicher aufbewahren.
5. GSCC über Desktop/Startmenü öffnen und anmelden. Die lokale Oberfläche ist auch unter `http://127.0.0.1:8766` erreichbar.
6. Im Spielekatalog ein unterstütztes Spiel auswählen oder nach bereits vorhandenen Servern suchen.

## Update einer bestehenden GSCC-Version

- Spielstände und `C:\GameServerControl\data` sichern.
- Alle verwalteten Gameserver kontrolliert stoppen; Downloads abschließen, GSCC-Fenster schließen.
- Die Stop-Funktion der **bereits installierten** Version verwenden, nicht jene aus einem neu entpackten Setup-Ordner. Ab 0.3.1 ist die native Stop-EXE vorgesehen; ältere Versionen haben ggf. nur das PowerShell-Skript.
- Bei Standardinstallation: `C:\GameServerControl\Stop_GSCC.bat`. Fehlt `GSCC_Stop.exe`, bei einer bestätigten älteren Installation das vorhandene `C:\GameServerControl\desktop\StopManager.ps1` als Administrator nutzen. Keine Windows-Sicherheitsrichtlinie umgehen.
- Erst nach Beenden des Managers das neue Setup starten und denselben Installationsordner auswählen. Nicht vorher deinstallieren. Bestehende GSCC-Konfiguration und Spielstände sollen erhalten bleiben.

Mehr dazu in [README_DE.md](README_DE.md).

## Grenzen und Sicherheit

- Der Katalog ist keine Garantie für Windows-Kompatibilität. Sichere Stopps, Spielparameter, Import und Neustarts sind nicht allgemein für jedes Spiel implementiert.
- Minecraft-Modpacks werden heruntergeladen und vorbereitet. Ein vollständiger automatischer Minecraft-Serverstart, Loader-Installation für Forge/NeoForge/Quilt und produktive Weltmigration sind noch offen. Updates werden separat vorbereitet; manuell importierte ZIP-Dateien werden nicht entpackt oder ausgeführt.
- Der Manager läuft mit Administratorrechten. Nur vertrauenswürdige Serverdateien verwenden und Installationsordner vor unberechtigten Änderungen schützen. Port 8766 nicht öffentlich freigeben. Passwörter, API-Keys, Logs und Spielstände niemals auf GitHub veröffentlichen.
- Bei Sicherheitsmeldungen Windows Defender oder SmartScreen nicht deaktivieren. Siehe [SECURITY.md](SECURITY.md).

## Entwicklung

ZIP entpacken und in den darin enthaltenen Projektordner GSCC_Source wechseln.

```bash
npm run check
npm test
```

59 automatisierte Tests bestanden. Native Windows-Installation, Defender-Test und vollständige Spieltests stehen aus. Siehe [Build-Anleitung](BUILD_RELEASE.md) und [Roadmap](ROADMAP.md).

## Lizenz und Feedback

GSCC-Quellcode steht unter der [MIT-Lizenz](LICENSE). Microsoft-WebView2-Hinweise befinden sich in dem Ordner third-party im Quellcodearchiv. GSCC ist nicht mit Valve, Mojang, Microsoft, CurseForge oder den genannten Spieleherstellern verbunden. Spiele, Logos und Modpacks gehören ihren jeweiligen Rechteinhabern. Spielgrafiken werden zur Laufzeit über die jeweiligen Quellen geladen.

Fehler und Verbesserungsvorschläge sind willkommen. Bitte im Repository einen Issue erstellen und Betriebssystem, GSCC-Version, Spiel und nachvollziehbare Schritte angeben – ohne Zugangsdaten oder andere private Informationen. Sicherheitsprobleme bitte nicht öffentlich mit ausnutzbaren Details melden.
