// Public provider directory. A link is not a verified installation adapter.
export const sources=[
 {game:'Minecraft Java',name:'Modrinth',type:'Mods / Modpacks',url:'https://modrinth.com/modpacks',stage:'Live-Suche, Paketvorbereitung'},
 {game:'Minecraft Java',name:'CurseForge',type:'Mods / Modpacks / Serverpacks',url:'https://www.curseforge.com/minecraft/modpacks',stage:'Live-Suche mit eigenem API-Key; offizielle Downloadseite'},
 {game:'Minecraft Java',name:'Fabric',type:'Modloader',url:'https://fabricmc.net/use/server/',stage:'Server-Launcher'},
 {game:'Minecraft Java',name:'Forge',type:'Modloader',url:'https://files.minecraftforge.net/',stage:'Installer / Quelle'},
 {game:'Minecraft Java',name:'NeoForge',type:'Modloader',url:'https://neoforged.net/',stage:'Installer / Quelle'},
 {game:'Minecraft Java',name:'Quilt',type:'Modloader',url:'https://quiltmc.org/en/install/server/',stage:'Installer / Quelle'},
 {game:'Minecraft Java',name:'FTB',type:'Modpacks',url:'https://www.feed-the-beast.com/modpacks',stage:'Offizieller Serverinstaller prüfen'},
 {game:'Minecraft Java',name:'PaperMC',type:'Plugins / Server',url:'https://papermc.io/downloads',stage:'Quelle'},
 {game:'Arma 3',name:'Steam Workshop',type:'Mods / Missionen / Sammlungen',url:'https://steamcommunity.com/app/107410/workshop/',stage:'Workshop-Quelle'},
 {game:'Arma 3',name:'Altis Life – AsYetUntitled',type:'RP-Framework, Mission, Datenbank',url:'https://github.com/AsYetUntitled/Framework/releases',stage:'Original-Releases; separater Setup-Adapter nötig'},
 {game:'Arma 3',name:'Altis Life Einrichtung',type:'Datenbank / extDB / PBO',url:'https://github.com/AsYetUntitled/Framework/wiki/Setup-Server',stage:'Anleitung, keine automatische Ausführung'},
 {game:'Satisfactory',name:'Satisfactory Mod Repository',type:'Mods',url:'https://ficsit.app/',stage:'SML / SMM, Dedicated-Server-Kompatibilität prüfen'},
 {game:'Factorio',name:'Factorio Mod Portal',type:'Mods',url:'https://mods.factorio.com/',stage:'Lizenz / Token prüfen'},
 {game:'Landwirtschafts-Simulator',name:'GIANTS ModHub',type:'Mods / Maps',url:'https://www.farming-simulator.com/mods.php',stage:'Spielversion und Serverlizenz prüfen'},
 {game:'ARK: Survival Ascended',name:'CurseForge',type:'Mods',url:'https://www.curseforge.com/ark-survival-ascended',stage:'Spielintegration prüfen'},
 {game:'ARK: Survival Evolved',name:'Steam Workshop',type:'Mods / Maps',url:'https://steamcommunity.com/app/346110/workshop/',stage:'Workshop-Quelle'},
 {game:'DayZ',name:'Steam Workshop',type:'Mods / Maps',url:'https://steamcommunity.com/app/221100/workshop/',stage:'Workshop-Quelle'},
 {game:'Project Zomboid',name:'Steam Workshop',type:'Mods / Maps',url:'https://steamcommunity.com/app/108600/workshop/',stage:'Workshop-Quelle'},
 {game:'Space Engineers',name:'Steam Workshop',type:'Mods / Maps',url:'https://steamcommunity.com/app/244850/workshop/',stage:'Workshop-Quelle'},
 {game:'Valheim',name:'Thunderstore',type:'Mods / BepInEx',url:'https://thunderstore.io/c/valheim/',stage:'Drittanbieter; Versionen und Abhängigkeiten prüfen'},
 {game:'Terraria',name:'tModLoader Workshop',type:'Mods',url:'https://steamcommunity.com/app/1281930/workshop/',stage:'tModLoader-Server prüfen'},
 {game:'Rust',name:'uMod',type:'Plugins',url:'https://umod.org/games/rust',stage:'Plugin-Loader und Kompatibilität prüfen'},
 {game:'Minecraft Bedrock',name:'Minecraft Add-ons',type:'Bedrock Add-ons',url:'https://www.minecraft.net/en-us/add-ons',stage:'Separate Bedrock-Integration'}
];
export const featuredPacks=[{provider:'curated',id:'create-live-4',title:'Create Live 4',description:'Original von Blizzor · Minecraft 1.19.2 · Fabric · Serverpack 1.7.2 (274,5 MB).',serverSide:'required',downloads:0,version:'1.19.2',loader:'fabric',url:'https://www.curseforge.com/minecraft/modpacks/create-live_4/files/4615389',projectId:846307,serverFileId:4615389}];
