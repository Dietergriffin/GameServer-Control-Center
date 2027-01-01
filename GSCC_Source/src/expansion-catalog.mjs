// Comparison snapshot: publicly listed G-PORTAL PC products, 2027-01-01.
// This is an evaluation list, not an installer list. Never use these entries as
// managed server adapters or construct a guessed Steam app ID from their name.
const rows=[
 ['minecraft-java','Minecraft Java Edition','Mojang/Microsoft – eigener Download','next','Vanilla, Fabric, Forge, NeoForge, Paper; Mods/Modpacks; Lizenz bestätigen.'],
 ['minecraft-bedrock','Minecraft Bedrock Edition','Mojang/Microsoft – eigener Download','next','Windows x64 Dedicated Server; Add-ons getrennt von Java-Mods.'],
 ['bungeecord','BungeeCord','Minecraft-Proxy','next','Proxy/Mehrserver-Netzwerk, keine Spielwelt.'],
 ['hytale','Hytale','Hersteller – Java-Server','next','Offizielles Serverhandbuch; Konto/Autorisierung und Java-Version beachten.'],
 ['factorio','Factorio','Hersteller – Lizenz erforderlich','next','Windows-Spielpaket im Headless-Modus, offizielles Modportal.'],
 ['beammp','BeamMP','Eigenständiger BeamMP-Server','next','Windows-Server verfügbar; BeamMP-Konfiguration und Schlüssel beachten.'],
 ['terraria','Terraria','Separate/Spielserver-Distribution prüfen','next','Terraria und tModLoader getrennt prüfen.'],
 ['vintage-story','Vintage Story','Hersteller-Distribution prüfen','next','Serverpaket, Lizenz und Modportal einzeln verifizieren.'],
 ['farming-simulator-25','Landwirtschafts-Simulator 25','GIANTS – Lizenz/Serverpaket prüfen','next','Lizenzanforderungen, Dedicated-Server-Webverwaltung und ModHub prüfen.'],
 ['farming-simulator-22','Landwirtschafts-Simulator 22','GIANTS – Lizenz/Serverpaket prüfen','next','Versionsspezifischer Dedicated Server.'],
 ['farming-simulator-19','Landwirtschafts-Simulator 19','GIANTS – Lizenz/Serverpaket prüfen','check','Ältere Version, aktuelle Verfügbarkeit prüfen.'],
 ['farming-simulator-17','Landwirtschafts-Simulator 17','GIANTS – Lizenz/Serverpaket prüfen','check','Ältere Version.'],
 ['farming-simulator-15','Landwirtschafts-Simulator 15','GIANTS – Lizenz/Serverpaket prüfen','check','Ältere Version.'],
 ['farming-simulator-13','Landwirtschafts-Simulator 2013','GIANTS – Lizenz/Serverpaket prüfen','check','Ältere Version.'],
 ['assetto-corsa-competizione','Assetto Corsa Competizione','Steam-/Hersteller-Server prüfen','check','Nicht mit Assetto Corsa (2014) verwechseln.'],
 ['assetto-corsa-evo','Assetto Corsa EVO','Steam-/Hersteller-Server prüfen','check','Verfügbarkeit für private Hosts prüfen.'],
 ['black-myth-mp','Black Myth: Wukong MP','Drittanbieter-Mod prüfen','check','Kein offizieller Dedicated-Server behauptet.'],
 ['skyrim-together','Skyrim Together Reborn','Drittanbieter-Mod prüfen','check','Eigene Serverdistribution und Modlizenz prüfen.'],
 ['starbound','Starbound','Steam – mit Spiel bereitgestelltes Serverprogramm prüfen','check','Kein eigener Startadapter vorhanden.'],
 ['battlefield-3','Battlefield 3','Hostingpartner/Autorisierung prüfen','restricted','Nur hinzufügen, wenn offiziell privat hostbar; kein Umgehen von Zugangsbeschränkungen.'],
 ['battlefield-4','Battlefield 4','Hostingpartner/Autorisierung prüfen','restricted','Keine frei installierbare Edition vorausgesetzt.'],
 ['battlefield-hardline','Battlefield Hardline','Hostingpartner/Autorisierung prüfen','restricted','Keine frei installierbare Edition vorausgesetzt.'],
 ['dune-awakening','Dune: Awakening','Hostingpartner/Autorisierung prüfen','restricted','G-PORTAL-Angebot belegt keinen privaten Serverdownload.'],
 ['hell-let-loose','Hell Let Loose','Hostingpartner/Autorisierung prüfen','restricted','G-PORTAL-Angebot belegt keinen privaten Serverdownload.'],
 ['path-of-titans','Path of Titans','Hersteller-Zugang/Autorisierung prüfen','check','Private Hostbedingungen klären.'],
 ...[
 ['airsoft-online','Airsoft Online'],['aloft','Aloft'],['cubic-odyssey','Cubic Odyssey'],['day-of-dragons','Day of Dragons'],['day-of-infamy','Day of Infamy'],['deadlock','Deadlock'],['deadside','Deadside'],['dimraeth','Dimraeth'],['dragonhold','Dragonhold'],['duckside','DUCKSIDE'],['echoes-of-elysium','Echoes of Elysium'],['kingdoms-connected','Kingdoms Connected'],['last-oasis','Last Oasis'],['leap','LEAP'],['life-is-feudal','Life is Feudal: Your Own'],['longvinter','Longvinter'],['medieval-engineers','Medieval Engineers'],['motor-town','Motor Town: Behind the Wheel'],['out-of-action','Out of Action'],['over-the-top','Over The Top: WWI'],['portal-knights','Portal Knights'],['romestead','Romestead'],['saleblazers','Saleblazers'],['scp-5k','SCP: 5K'],['scum','SCUM'],['ships-at-sea','Ships At Sea'],['starrupture','StarRupture'],['stormforge','Stormforge'],['subsistence','Subsistence'],['survive-the-nights','Survive the Nights'],['war-of-rights','War of Rights'],['windrose','Windrose'],['world-titans-war','World Titans War'],
 ].map(([id,name])=>[id,name,'Distribution und Berechtigung offen','check','Anbieterangebot vorhanden; offizielle Windows-Selfhosting-Quelle noch prüfen.']),
 ['cs16','Counter-Strike 1.6','GoldSrc – spezifisches Profil','check','Generischer GoldSrc-Katalogeintrag vorhanden, separates Spielprofil fehlt.'],
 ['dod-source','Day of Defeat: Source','Source – spezifisches Profil','check','Generischer Source-Katalogeintrag vorhanden, separates Spielprofil fehlt.'],
 ['arma-apex','Arma 3 Apex / Epoch / Exile','Varianten/Mods zu Arma 3','check','Arma 3 bereits erfasst; getrennte Profile und Modverwaltung fehlen.'],
 ['conan-enhanced','Conan Exiles Enhanced','Versionsvariante zu Conan Exiles','check','Conan Exiles bereits erfasst; Enhanced-Distribution gesondert prüfen.'],
 ['isle-gateway','The Isle – Gateway','Versionsvariante zu The Isle','check','The Isle bereits erfasst; Zweig und Map-Profil gesondert prüfen.']
];
const artApp={"factorio": 427520, "beammp": 284160, "terraria": 105600, "farming-simulator-25": 2300320, "farming-simulator-22": 1248130, "farming-simulator-19": 787860, "farming-simulator-17": 447020, "farming-simulator-15": 313160, "assetto-corsa-competizione": 805550, "assetto-corsa-evo": 3058630, "black-myth-mp": 2358720, "skyrim-together": 489830, "starbound": 211820, "dune-awakening": 1172710, "hell-let-loose": 686810, "airsoft-online": 2932450, "aloft": 1660080, "cubic-odyssey": 3400000, "day-of-dragons": 1088090, "day-of-infamy": 447820, "deadlock": 1422450, "deadside": 895400, "dimraeth": 2402680, "dragonhold": 1510330, "duckside": 2682580, "echoes-of-elysium": 2644050, "last-oasis": 903950, "life-is-feudal": 290080, "longvinter": 1635450, "medieval-engineers": 333950, "motor-town": 1369670, "out-of-action": 1670780, "over-the-top": 2778610, "portal-knights": 374040, "romestead": 1805320, "saleblazers": 1419850, "scp-5k": 872670, "scum": 513710, "ships-at-sea": 1266540, "starrupture": 1631270, "stormforge": 2826790, "subsistence": 418030, "survive-the-nights": 541300, "war-of-rights": 424030, "windrose": 3041230, "world-titans-war": 1691480, "cs16": 10, "dod-source": 300, "arma-apex": 107410, "isle-gateway": 376210, "farming-simulator-13": 220260, "battlefield-3": 1238820, "battlefield-4": 1238860, "battlefield-hardline": 1238880, "conan-enhanced": 440900, "leap": 906930};
const artUrl={"minecraft-java": "https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/key-art/Hero-Image_Vanilla_Standard_1200x675.jpg", "minecraft-bedrock": "https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/key-art/Hero-Image_Vanilla_Standard_1200x675.jpg", "hytale": "https://hytale.com/images/logo.webp", "path-of-titans": "https://pathoftitans.com/pot/images/share.png", "kingdoms-connected": "https://kingdomsconnected.com/images/og.jpg", "vintage-story": "https://media.vintagestory.at/monthly_2019_07/android-chrome-512x512.png?v=1711633522", "leap": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906930/header.jpg?t=1729087108", "farming-simulator-13": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/220260/header.jpg?t=1786455293"};
export const expansionCatalog=Object.freeze(rows.map(([id,name,provider,stage,note])=>Object.freeze({id,name,provider,stage,note,artApp:artApp[id]||null,artUrl:artUrl[id]||null,installable:false})));
