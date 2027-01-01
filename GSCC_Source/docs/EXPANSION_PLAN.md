# GSCC – Provider- und Mod-Architektur (Entwicklungsplan)

## Ziel
Ein eigenständiges, lokal installiertes Windows-Gameserverpanel, mit einer
klaren Spielebibliothek, Unterstützung verschiedener Installationsanbieter,
pro Spiel passenden Einstellungen, Versionswahl und Modverwaltung. Der
Funktionsumfang orientiert sich an einer Gamehosting-Plattform, die Gestaltung
bleibt eigenständig. Kein Mietshop, keine Bezahlfunktion, kein FiveM/RedM, keine KI.

## Status der 0.3.0
- 116 bestehende Steam-Katalogeinträge, davon sechs Startadapter-Vorschauen.
- 63 getrennte Rechercheprofile (10 priorisierte Profile, 48 zu prüfen, fünf
  mit besonderem Autorisierungsbedarf); nicht mit aktiven Adaptern verwechseln.
- Modrinth-Suche und manuelle JSON-Auswahl sind vorhanden; keine Downloads,
  kein Minecraft-Installer, keine Modloader-Ausführung.

## Reihenfolge
1. Windows-Installation, Prozessüberwachung, Firewall und sichere Stops stabilisieren.
2. Privilegientrennung: eigener eingeschränkter Worker (Windows-Benutzerkonto pro
   Server oder entsprechend isolierter Dienst), minimale Ordnerrechte, getrennte
   IPC für Firewall/Prozesskontrolle; keine untrusted Mods als Administrator.
3. Provider-Vertrag: `discover`, `listVersions`, `install`, `update`, `start`, `stop`,
   `configure`, `health`, `backup`, `restore`; Features/Caps pro Spiel/Version.
   Quellen: SteamCMD, offizieller HTTPS-Download, Java-Provider, lokale lizensierte
   Gamepakete. Feste Host-Allowlist, Checksummen, Signatur wo vorhanden, keine
   beliebigen Shell-Befehle, keine automatische Umgehung von EULAs oder Kontozugängen.
4. Minecraft Java: offizielle Versionen, passendes Java, EULA explizit akzeptieren,
   isolierter Serverordner, Welt, RAM, Slots, Schwierigkeit, Seed, Whitelist,
   Operatoren, MOTD, online-mode standardmäßig aktiv, Firewall, Start, sauberer
   Stopp, Backup, später Paper/Spigot und Fabric/Forge/NeoForge.
5. Modrinth: echte veröffentlichte Versions-ID auswählen; Loader und Spielversion
   prüfen, Server/Client-Kompatibilität und Abhängigkeiten auflösen, Konflikte
   melden; Dateien nur von verifizierten Anbietern mit Hash-Prüfung herunterladen.
   Vor Installation Änderungsliste anzeigen, offline sichern und atomar einspielen.
   Modpacks mit separater Serverliste, Lizenz- und Verfügbarkeitsprüfung. Kein
   fremder ZIP-Pfad außerhalb der Instanz. Kein automatischer Start ungeprüften Codes.
6. Minecraft Bedrock getrennt, danach Factorio, Hytale und weitere bestätigte
   Selbsthosting-Anbieter. Jede Version hat eigene Tests und Einstellungsformen.
7. Später zusätzliche Steam-Workshop-Integrationen nur für unterstützte Spiele;
   Steam-Entitlements und Modlizenzen beachten.

## Quellen des Abgleichs
G-PORTAL PC-Angebote (2027-01-01): https://www.g-portal.com/de/gameserver/index
Minecraft Java: https://www.minecraft.net/de-de/download/server
Minecraft Bedrock: https://help.minecraft.net/hc/en-us/articles/49914677714957
Hytale: https://support.hytale.com/hc/en-us/articles/45326769420827-Hytale-Server-Manual
Factorio: https://direct.factorio.com/support/faq und https://wiki.factorio.com/Mod_portal_API
BeamMP: https://docs.beammp.com/server/create-a-server/
Modrinth: https://docs.modrinth.com/api/operations/searchprojects/ und
https://docs.modrinth.com/api/operations/getprojectversions/

Ein Hoster-Angebot ist kein Beweis, dass Spieler die Serverdateien frei auf ihrem
eigenen Windows-Rechner installieren dürfen. Bei unklarer Lizenz, Serverplattform,
Konto oder exklusivem Partnerzugang bleibt das Profil gesperrt.
