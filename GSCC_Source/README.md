# GameServer Control Center 0.3.2 — Desktop Edition
Windows SteamCMD management and staged Minecraft modpack downloads. The new Windows setup is compiled with the standard
NSIS installer toolchain. The GSCC desktop host is a precompiled 64-bit .NET
Framework 4.8 Windows Forms application using Microsoft's WebView2 libraries.
New credential dialog includes explicit show/hide, copy, and save confirmation. The NSIS window is hidden while the visible settings assistant runs.
It does not compile software during installation and does not change Windows
PowerShell execution policy or Windows Defender settings.

Read [German setup documentation](README_DE.md) and [the build and test report](docs/TEST_REPORT.md).
116 catalog entries / six start adapter previews; individual game compatibility
and actual Windows execution require validation. No FiveM, RedM or AI.
MIT project source; WebView2 redistribution notices are in third-party/.

0.3.1 adds game-cover URL repairs, paginated Modrinth and optional CurseForge
search, server-pack preparation, a daily version monitor for prepared packs,
23 provider links, and a native Windows stop utility. It does not execute
third-party Minecraft mods as administrator or activate updates over live worlds.
See README_DE.md for limitations and installation.

0.3.2 removes the pinned example card, adds encrypted local CurseForge API-key
configuration and a manual ZIP import (stored inert, not extracted or executed).
